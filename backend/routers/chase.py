"""Sync the owner's supported cash accounts through Plaid."""

import math
import os
from datetime import datetime, timezone
from enum import Enum
from typing import NamedTuple

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from database import Base, SessionLocal, get_db
from models import Asset
from routers.capital_one import CapitalOneCard, apply_card_balances
from routers.fidelity import ExchangeRequest, PlaidError, plaid, ready, status, token_cipher, verify_webhook, webhook_payload

router = APIRouter(prefix="/api/{bank}", tags=["cash connections"])
WEBHOOK_PATH = "/api/chase/webhook"
CLIMATE_WEBHOOK_PATH = "/api/climate-first/webhook"
FIFTH_THIRD_WEBHOOK_PATH = "/api/fifth-third/webhook"
CAPITAL_ONE_WEBHOOK_PATH = "/api/capital-one/webhook"


class Bank(str, Enum):
    chase = "chase"
    climate_first = "climate-first"
    fifth_third = "fifth-third"
    capital_one = "capital-one"


class CashBank(NamedTuple):
    slot: int
    institution_id: str
    label: str
    asset_names: dict[str, tuple[str, ...]]


BANKS = {
    Bank.chase: CashBank(1, "ins_56", "Chase", {
        "checking": ("Chase Checking", "Chase Total Checking"),
        "savings": ("Chase Savings",),
    }),
    Bank.climate_first: CashBank(2, "ins_132411", "Climate First", {
        "savings": ("Climate First Emergency Fund", "Climate First Bank Emergency Fund"),
    }),
    Bank.fifth_third: CashBank(3, "ins_26", "Fifth Third", {
        "checking": ("Fifth Third Momentum Checking", "Fifth Third Checking"),
    }),
    Bank.capital_one: CashBank(4, "ins_128026", "Capital One", {}),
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


def connection_for(db: Session, bank: Bank, *, lock: bool = False):
    return db.get(ChaseConnection, BANKS[bank].slot, with_for_update=lock)


def provider_label(account: dict, label: str) -> str:
    name = " ".join((account.get("name") or "").split())
    if not name:
        return ""
    return name if name.casefold().startswith(label.casefold() + " ") else f"{label} {name}"


def apply_balances(db: Session, connection: ChaseConnection, accounts: list, bank: Bank):
    config = BANKS[bank]
    asset_names = config.asset_names
    if bank == Bank.climate_first:
        recognized_savings = {name.casefold() for name in asset_names["savings"]}
        # Limit Climate First to the personal emergency fund selected in Link.
        allowed = [row for row in accounts if provider_label(row, config.label).casefold() in recognized_savings]
    else:
        allowed = accounts
    eligible = [row for row in allowed if row.get("type") == "depository" and row.get("subtype") in asset_names]
    counts = {subtype: sum(row["subtype"] == subtype for row in eligible) for subtype in asset_names}
    skipped = len(accounts) - len(eligible)
    cash_assets = db.query(Asset).filter_by(category="cash").all()
    recognized = {name.casefold() for labels in asset_names.values() for name in labels}
    recognized.update(provider_label(row, config.label).casefold() for row in eligible)
    unknown_cash_assets = [
        row for row in cash_assets if row.name.casefold().startswith(config.label.casefold() + " ")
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
            canonical = asset_names[subtype][0]
            provided_name = provider_label(account, config.label)
            names = {name.casefold() for name in asset_names[subtype]}
            if provided_name:
                names.add(provided_name.casefold())
            matches = [row for row in cash_assets if " ".join(row.name.split()).casefold() in names]
            if counts[subtype] != 1 or len(matches) > 1 or (
                matches and db.query(ChaseAssetLink).filter_by(asset_id=matches[0].id).first()
            ) or (
                not matches and unknown_cash_assets
            ):
                skipped += 1
                continue
            name = provided_name if bank == Bank.chase and subtype == "savings" and provided_name else canonical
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


def refresh(db: Session, connection: ChaseConnection, bank: Bank):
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
    if bank == Bank.capital_one:
        apply_card_balances(db, connection, accounts)
    else:
        apply_balances(db, connection, accounts, bank)
    db.commit()


@router.get("/status")
def get_status(bank: Bank, db: Session = Depends(get_db)):
    return status(connection_for(db, bank))


@router.get("/cards")
def get_cards(bank: Bank, db: Session = Depends(get_db)):
    if bank != Bank.capital_one:
        raise HTTPException(404, "No linked cards for this bank.")
    return [
        {"name": card.name, "balance": card.balance, "debt_id": card.debt_id}
        for card in db.query(CapitalOneCard).order_by(CapitalOneCard.name).all()
    ]


@router.post("/link-token")
def create_link_token(bank: Bank, db: Session = Depends(get_db)):
    connection = connection_for(db, bank)
    if connection and not connection.needs_attention:
        raise HTTPException(409, f"{BANKS[bank].label} is already connected.")
    if not ready():
        raise HTTPException(503, f"{BANKS[bank].label} is not configured.")
    try:
        filters = (
            {"credit": {"account_subtypes": ["credit card"]}}
            if bank == Bank.capital_one else
            {"depository": {"account_subtypes": list(BANKS[bank].asset_names)}}
        )
        options = (
            {"access_token": token_cipher().decrypt(connection.encrypted_token.encode()).decode()}
            if connection else {
                "products": ["transactions"],
                "transactions": {"days_requested": 30},
                "account_filters": filters,
            }
        )
        result = plaid(
            "/link/token/create",
            user={"client_user_id": "moneymap-owner"},
            client_name="MoneyMap",
            country_codes=["US"],
            language="en",
            redirect_uri=os.environ["FRONTEND_URL"].rstrip("/") + "/settings",
            webhook=os.environ["RENDER_EXTERNAL_URL"].rstrip("/") + f"/api/{bank.value}/webhook",
            **options,
        )
    except PlaidError:
        raise HTTPException(502, f"Plaid could not open the {BANKS[bank].label} connection.") from None
    return {"link_token": result["link_token"], "update_mode": connection is not None}


def remove_unmatched_item(token: str):
    try:
        plaid("/item/remove", access_token=token)
    except PlaidError:
        pass


@router.post("/exchange")
def exchange(bank: Bank, payload: ExchangeRequest, db: Session = Depends(get_db)):
    if connection_for(db, bank, lock=True):
        raise HTTPException(409, f"{BANKS[bank].label} is already connected.")
    token = None
    try:
        exchanged = plaid("/item/public_token/exchange", public_token=payload.public_token)
        token = exchanged["access_token"]
        if plaid("/item/get", access_token=token)["item"].get("institution_id") != BANKS[bank].institution_id:
            remove_unmatched_item(token)
            raise HTTPException(400, f"Select {BANKS[bank].label} to connect these accounts.")
        connection = ChaseConnection(id=BANKS[bank].slot, item_id=exchanged["item_id"], encrypted_token=token_cipher().encrypt(token.encode()).decode())
        db.add(connection)
        db.commit()
    except IntegrityError:
        db.rollback()
        winner = connection_for(db, bank)
        if token and winner and winner.item_id != exchanged["item_id"]:
            remove_unmatched_item(token)
        raise HTTPException(409, f"{BANKS[bank].label} is already connected.") from None
    except PlaidError:
        if token:
            remove_unmatched_item(token)
        raise HTTPException(502, f"Plaid could not finish connecting {BANKS[bank].label}.") from None
    try:
        refresh(db, connection_for(db, bank, lock=True), bank)
    except PlaidError:
        db.rollback()
    return status(connection_for(db, bank))


def handle_refresh_failure(db: Session, connection: ChaseConnection, error: PlaidError, bank: Bank):
    if error.code == "ITEM_LOGIN_REQUIRED":
        connection.needs_attention = True
        db.commit()
        return
    raise HTTPException(503, f"{BANKS[bank].label} balances are temporarily unavailable.") from None


@router.post("/sync")
def sync(bank: Bank, db: Session = Depends(get_db)):
    connection = connection_for(db, bank, lock=True)
    if not connection:
        raise HTTPException(409, f"Connect {BANKS[bank].label} first.")
    try:
        refresh(db, connection, bank)
    except PlaidError as exc:
        handle_refresh_failure(db, connection, exc, bank)
    return status(connection)


def process_webhook(bank: Bank, body: bytes, signature: str):
    event = verify_webhook(body, signature)
    with SessionLocal() as db:
        connection = connection_for(db, bank, lock=True)
        if not connection or event.get("item_id") != connection.item_id:
            return
        change = (event.get("webhook_type"), event.get("webhook_code"))
        if change == ("ITEM", "ERROR"):
            connection.needs_attention = True
            db.commit()
        elif change in {("TRANSACTIONS", "SYNC_UPDATES_AVAILABLE"), ("TRANSACTIONS", "INITIAL_UPDATE")}:
            try:
                refresh(db, connection, bank)
            except PlaidError as exc:
                handle_refresh_failure(db, connection, exc, bank)


@router.post("/webhook")
async def webhook(bank: Bank, request: Request):
    body, signature = await webhook_payload(request)
    await run_in_threadpool(process_webhook, bank, body, signature)
    return {"received": True}
