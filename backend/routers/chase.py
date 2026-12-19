"""Sync balances for the owner's Chase checking and savings accounts."""

import math
import os
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from database import Base, SessionLocal, get_db
from models import Asset
from routers.fidelity import ExchangeRequest, PlaidError, plaid, ready, status, token_cipher, verify_webhook, webhook_payload

router = APIRouter(prefix="/api/chase", tags=["chase"])
WEBHOOK_PATH = "/api/chase/webhook"
CHASE_ID = "ins_56"
ASSET_NAMES = {
    "checking": ("Chase Checking", "Chase Total Checking"),
    "savings": ("Chase Savings",),
}


class ChaseConnection(Base):
    __tablename__ = "chase_connection"
    id = Column(Integer, primary_key=True)
    item_id = Column(String, nullable=False, unique=True)
    encrypted_token = Column(String, nullable=False)
    last_sync = Column(DateTime(timezone=True), nullable=True)
    skipped_accounts = Column(Integer, nullable=False, default=0)
    needs_attention = Column(Boolean, nullable=False, default=False)
    updates_initialized = Column(Boolean, nullable=False, default=False)


class ChaseAssetLink(Base):
    __tablename__ = "chase_asset_links"
    account_id = Column(String, primary_key=True)
    asset_id = Column(Integer, ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, unique=True)


def connection_for(db: Session, *, lock: bool = False):
    return db.get(ChaseConnection, 1, with_for_update=lock)


def provider_label(account: dict) -> str:
    name = " ".join((account.get("name") or "").split())
    if not name:
        return ""
    return name if name.lower().startswith("chase ") else f"Chase {name}"


def apply_balances(db: Session, connection: ChaseConnection, accounts: list):
    eligible = [row for row in accounts if row.get("type") == "depository" and row.get("subtype") in ASSET_NAMES]
    counts = {subtype: sum(row["subtype"] == subtype for row in eligible) for subtype in ASSET_NAMES}
    skipped = len(accounts) - len(eligible)
    cash_assets = db.query(Asset).filter_by(category="cash").all()
    recognized = {name.casefold() for labels in ASSET_NAMES.values() for name in labels}
    recognized.update(provider_label(row).casefold() for row in eligible)
    unknown_chase_assets = [
        row for row in cash_assets if row.name.casefold().startswith("chase ")
        and " ".join(row.name.split()).casefold() not in recognized
        and not db.query(ChaseAssetLink).filter_by(asset_id=row.id).first()
    ]
    imported = 0
    for account in eligible:
        account_id = account.get("account_id")
        balances = account.get("balances") or {}
        value = balances.get("current")
        if (
            not account_id or balances.get("iso_currency_code") != "USD"
            or not isinstance(value, (int, float)) or not math.isfinite(value)
        ):
            skipped += 1
            continue
        link = db.get(ChaseAssetLink, account_id)
        asset = db.get(Asset, link.asset_id) if link else None
        if asset is None:
            subtype = account["subtype"]
            canonical = ASSET_NAMES[subtype][0]
            provided_name = provider_label(account)
            names = {name.casefold() for name in ASSET_NAMES[subtype]}
            if provided_name:
                names.add(provided_name.casefold())
            matches = [row for row in cash_assets if " ".join(row.name.split()).casefold() in names]
            if counts[subtype] != 1 or len(matches) > 1 or (
                matches and db.query(ChaseAssetLink).filter_by(asset_id=matches[0].id).first()
            ) or (
                not matches and unknown_chase_assets
            ):
                skipped += 1
                continue
            name = provided_name if subtype == "savings" and provided_name else canonical
            asset = matches[0] if matches else Asset(name=name, category="cash", value=0)
            db.add(asset)
            db.flush()
            if link:
                link.asset_id = asset.id
            else:
                db.add(ChaseAssetLink(account_id=account_id, asset_id=asset.id))
        asset.value = round(value, 2)
        imported += 1
    if imported:
        connection.last_sync = datetime.now(timezone.utc)
    connection.skipped_accounts = skipped
    connection.needs_attention = False


def refresh(db: Session, connection: ChaseConnection):
    token = token_cipher().decrypt(connection.encrypted_token.encode()).decode()
    if not connection.updates_initialized:
        # The first sync tells Plaid to send update notifications. MoneyMap
        # uses the notifications to check balances and stores no transaction data.
        try:
            plaid("/transactions/sync", access_token=token, cursor="", count=1)
            connection.updates_initialized = True
        except PlaidError as exc:
            if exc.code != "PRODUCT_NOT_READY":
                raise
    accounts = plaid("/accounts/get", access_token=token)["accounts"]
    apply_balances(db, connection, accounts)
    db.commit()


@router.get("/status")
def get_status(db: Session = Depends(get_db)):
    return status(connection_for(db))


@router.post("/link-token")
def create_link_token(db: Session = Depends(get_db)):
    connection = connection_for(db)
    if connection and not connection.needs_attention:
        raise HTTPException(409, "Chase is already connected.")
    if not ready():
        raise HTTPException(503, "Chase is not configured.")
    try:
        options = (
            {"access_token": token_cipher().decrypt(connection.encrypted_token.encode()).decode()}
            if connection else {
                "products": ["transactions"],
                "transactions": {"days_requested": 30},
                "account_filters": {"depository": {"account_subtypes": ["checking", "savings"]}},
            }
        )
        result = plaid(
            "/link/token/create",
            user={"client_user_id": "moneymap-owner"},
            client_name="MoneyMap",
            country_codes=["US"],
            language="en",
            redirect_uri=os.environ["FRONTEND_URL"].rstrip("/") + "/settings",
            webhook=os.environ["RENDER_EXTERNAL_URL"].rstrip("/") + WEBHOOK_PATH,
            **options,
        )
    except PlaidError:
        raise HTTPException(502, "Plaid could not open the Chase connection.") from None
    return {"link_token": result["link_token"], "update_mode": connection is not None}


def remove_unmatched_item(token: str):
    try:
        plaid("/item/remove", access_token=token)
    except PlaidError:
        pass


@router.post("/exchange")
def exchange(payload: ExchangeRequest, db: Session = Depends(get_db)):
    if connection_for(db, lock=True):
        raise HTTPException(409, "Chase is already connected.")
    token = None
    try:
        exchanged = plaid("/item/public_token/exchange", public_token=payload.public_token)
        token = exchanged["access_token"]
        if plaid("/item/get", access_token=token)["item"].get("institution_id") != CHASE_ID:
            remove_unmatched_item(token)
            raise HTTPException(400, "Select Chase to connect these accounts.")
        connection = ChaseConnection(id=1, item_id=exchanged["item_id"], encrypted_token=token_cipher().encrypt(token.encode()).decode())
        db.add(connection)
        db.commit()
    except IntegrityError:
        db.rollback()
        winner = connection_for(db)
        if token and winner and winner.item_id != exchanged["item_id"]:
            remove_unmatched_item(token)
        raise HTTPException(409, "Chase is already connected.") from None
    except PlaidError:
        if token:
            remove_unmatched_item(token)
        raise HTTPException(502, "Plaid could not finish connecting Chase.") from None
    try:
        refresh(db, connection_for(db, lock=True))
    except PlaidError:
        db.rollback()
    return status(connection_for(db))


def handle_refresh_failure(db: Session, connection: ChaseConnection, error: PlaidError):
    if error.code == "ITEM_LOGIN_REQUIRED":
        connection.needs_attention = True
        db.commit()
        return
    raise HTTPException(503, "Chase balances are temporarily unavailable.") from None


@router.post("/sync")
def sync(db: Session = Depends(get_db)):
    connection = connection_for(db, lock=True)
    if not connection:
        raise HTTPException(409, "Connect Chase first.")
    try:
        refresh(db, connection)
    except PlaidError as exc:
        handle_refresh_failure(db, connection, exc)
    return status(connection)


def process_webhook(body: bytes, signature: str):
    event = verify_webhook(body, signature)
    with SessionLocal() as db:
        connection = connection_for(db, lock=True)
        if not connection or event.get("item_id") != connection.item_id:
            return
        change = (event.get("webhook_type"), event.get("webhook_code"))
        if change == ("ITEM", "ERROR"):
            connection.needs_attention = True
            db.commit()
        elif change in {("TRANSACTIONS", "SYNC_UPDATES_AVAILABLE"), ("TRANSACTIONS", "INITIAL_UPDATE")}:
            try:
                refresh(db, connection)
            except PlaidError as exc:
                handle_refresh_failure(db, connection, exc)


@router.post("/webhook")
async def webhook(request: Request):
    body, signature = await webhook_payload(request)
    await run_in_threadpool(process_webhook, body, signature)
    return {"received": True}
