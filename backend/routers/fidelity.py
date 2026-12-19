"""Read-only Fidelity balance sync for MoneyMap's single owner."""

import base64
import hashlib
import hmac
import json
import math
import os
import re
from datetime import datetime, timezone
from urllib.error import HTTPError, URLError
from urllib.request import Request as OutboundRequest, urlopen

import jwt
from cryptography.fernet import Fernet
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from database import Base, SessionLocal, get_db
from models import Asset

router = APIRouter(prefix="/api/fidelity", tags=["fidelity"])
WEBHOOK_PATH = "/api/fidelity/webhook"
FIDELITY_ID = "ins_12"
ASSET_NAMES = {
    ("brokerage", "individual"): "Fidelity Individual Brokerage",
    ("roth", "roth ira"): "Fidelity Roth IRA",
    ("ira", "rollover ira"): "Fidelity Rollover IRA",
}


class FidelityConnection(Base):
    __tablename__ = "fidelity_connection"
    id = Column(Integer, primary_key=True)
    item_id = Column(String, nullable=False, unique=True)
    encrypted_token = Column(String, nullable=False)
    last_sync = Column(DateTime(timezone=True), nullable=True)
    skipped_accounts = Column(Integer, nullable=False, default=0)
    needs_attention = Column(Integer, nullable=False, default=0)


class FidelityAssetLink(Base):
    __tablename__ = "fidelity_asset_links"
    account_id = Column(String, primary_key=True)
    asset_id = Column(Integer, ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, unique=True)


class ExchangeRequest(BaseModel):
    public_token: str = Field(min_length=1, max_length=512)


class PlaidError(Exception):
    def __init__(self, code: str, field: str | None = None):
        self.code = code
        self.field = field


def ready() -> bool:
    return bool(
        os.getenv("PLAID_CLIENT_ID") and os.getenv("PLAID_SECRET")
        and os.getenv("SECRET_KEY") and os.getenv("FRONTEND_URL", "").startswith("https://")
        and os.getenv("RENDER_EXTERNAL_URL", "").startswith("https://")
    )


def plaid(path: str, **body) -> dict:
    if not ready():
        raise PlaidError("UNCONFIGURED")
    request = OutboundRequest(
        "https://production.plaid.com" + path,
        data=json.dumps({
            **body,
            "client_id": os.environ["PLAID_CLIENT_ID"].strip(),
            "secret": os.environ["PLAID_SECRET"].strip(),
        }).encode(),
        headers={"Content-Type": "application/json", "Plaid-Version": "2020-09-14"},
    )
    try:
        with urlopen(request, timeout=12) as response:
            return json.load(response)
    except HTTPError as exc:
        try:
            result = json.load(exc)
            code = result.get("error_code", "UNAVAILABLE")
            known_fields = r"\b(redirect_uri|webhook|client_name|client_user_id|country_codes|products|language|client_id|secret|user)\b"
            match = re.search(known_fields, str(result.get("error_message", "")), re.IGNORECASE)
            field = match.group(1).lower() if match else None
        except (ValueError, OSError):
            code = "UNAVAILABLE"
            field = None
        raise PlaidError(code, field) from None
    except (URLError, TimeoutError, ValueError):
        raise PlaidError("UNAVAILABLE") from None


def token_cipher() -> Fernet:
    key = hmac.digest(os.environ["SECRET_KEY"].encode(), b"moneymap-fidelity-token-v1", "sha256")
    return Fernet(base64.urlsafe_b64encode(key))


def current_connection(db: Session, *, lock: bool = False):
    return db.get(FidelityConnection, 1, with_for_update=lock)


def status(connection) -> dict:
    return {
        "available": ready(),
        "connected": connection is not None,
        "last_sync": connection.last_sync if connection else None,
        "skipped_accounts": connection.skipped_accounts if connection else 0,
        "needs_attention": bool(connection and connection.needs_attention),
    }


def asset_name(account: dict) -> str | None:
    return ASSET_NAMES.get((account.get("subtype"), (account.get("name") or "").strip().casefold()))


def sync_balances(db: Session, connection: FidelityConnection, accounts: list) -> None:
    if any(account.get("type") == "investment" and not account.get("account_id") for account in accounts):
        raise PlaidError("UNAVAILABLE")
    investment_accounts = [account for account in accounts if account.get("type") == "investment"]
    skipped = 0
    for account in investment_accounts:
        account_id = account["account_id"]
        balance = account.get("balances") or {}
        value = balance.get("current")
        if balance.get("iso_currency_code") != "USD" or not isinstance(value, (int, float)) or not math.isfinite(value):
            skipped += 1
            continue
        link = db.get(FidelityAssetLink, account_id)
        asset = db.get(Asset, link.asset_id) if link else None
        if asset is None:
            name = asset_name(account)
            if not name or sum(asset_name(row) == name for row in investment_accounts) != 1:
                skipped += 1
                continue
            matches = db.query(Asset).filter(Asset.name == name, Asset.category == "investment").all()
            if len(matches) > 1 or (
                matches and db.query(FidelityAssetLink).filter_by(asset_id=matches[0].id).first()
            ):
                skipped += 1
                continue
            if not matches and value == 0:
                continue
            asset = matches[0] if matches else Asset(name=name, category="investment", value=0)
            db.add(asset)
            db.flush()
            if link:
                link.asset_id = asset.id
            else:
                db.add(FidelityAssetLink(account_id=account_id, asset_id=asset.id))
        asset.value = round(value, 2)
    connection.last_sync = datetime.now(timezone.utc)
    connection.skipped_accounts = skipped
    connection.needs_attention = 0


@router.get("/status")
def get_status(db: Session = Depends(get_db)):
    return status(current_connection(db))


@router.post("/link-token")
def create_link_token(db: Session = Depends(get_db)):
    connection = current_connection(db)
    if connection and not connection.needs_attention:
        raise HTTPException(409, "Fidelity is already connected.")
    if not ready():
        raise HTTPException(503, "Fidelity is not configured.")
    try:
        product = (
            {"access_token": token_cipher().decrypt(connection.encrypted_token.encode()).decode()}
            if connection else {"products": ["investments"]}
        )
        response = plaid(
            "/link/token/create",
            user={"client_user_id": "moneymap-owner"},
            client_name="MoneyMap",
            country_codes=["US"],
            language="en",
            redirect_uri=os.environ["FRONTEND_URL"].rstrip("/") + "/settings",
            webhook=os.environ["RENDER_EXTERNAL_URL"].rstrip("/") + WEBHOOK_PATH,
            **product,
        )
    except PlaidError as exc:
        code = exc.code
        if not isinstance(code, str) or not code.isascii() or not code.replace("_", "").isalnum() or len(code) > 60:
            code = "UNAVAILABLE"
        detail = f"{code}: {exc.field}" if exc.field else code
        raise HTTPException(502, f"Plaid could not start the connection ({detail}).") from None
    return {"link_token": response["link_token"], "update_mode": connection is not None}


@router.post("/exchange")
def exchange(payload: ExchangeRequest, db: Session = Depends(get_db)):
    if current_connection(db, lock=True):
        raise HTTPException(409, "Fidelity is already connected.")
    try:
        exchange_result = plaid("/item/public_token/exchange", public_token=payload.public_token)
        token = exchange_result["access_token"]
        item = plaid("/item/get", access_token=token)["item"]
        if item.get("institution_id") != FIDELITY_ID:
            plaid("/item/remove", access_token=token)
            raise HTTPException(400, "Select Fidelity to connect to MoneyMap.")
        connection = FidelityConnection(
            id=1, item_id=exchange_result["item_id"], encrypted_token=token_cipher().encrypt(token.encode()).decode()
        )
        db.add(connection)
        db.commit()
    except IntegrityError:
        db.rollback()
        winner = current_connection(db)
        if winner and winner.item_id != exchange_result["item_id"]:
            try:
                plaid("/item/remove", access_token=token)
            except PlaidError:
                pass
        raise HTTPException(409, "Fidelity is already connected.") from None
    except PlaidError:
        raise HTTPException(502, "Plaid could not finish the connection.") from None
    try:
        refresh(db, current_connection(db, lock=True))
    except PlaidError:
        db.rollback()
    return status(current_connection(db))


def refresh(db: Session, connection: FidelityConnection) -> None:
    token = token_cipher().decrypt(connection.encrypted_token.encode()).decode()
    result = plaid("/investments/holdings/get", access_token=token)
    sync_balances(db, connection, result["accounts"])
    db.commit()


@router.post("/sync")
def sync(db: Session = Depends(get_db)):
    connection = current_connection(db, lock=True)
    if not connection:
        raise HTTPException(409, "Connect Fidelity first.")
    try:
        refresh(db, connection)
    except PlaidError as exc:
        if exc.code == "ITEM_LOGIN_REQUIRED":
            connection.needs_attention = 1
            db.commit()
        raise HTTPException(502, "Fidelity balances are temporarily unavailable.") from None
    return status(connection)


def verify_webhook(body: bytes, signature: str) -> dict:
    try:
        key_id = jwt.get_unverified_header(signature)["kid"]
        key = plaid("/webhook_verification_key/get", key_id=key_id)["key"]
        if key.get("expired_at") is not None:
            raise ValueError
        claims = jwt.decode(signature, jwt.PyJWK.from_dict(key), algorithms=["ES256"], options={"require": ["iat"]})
        age = datetime.now(timezone.utc).timestamp() - claims["iat"]
        if not 0 <= age <= 300 or not hmac.compare_digest(
            claims["request_body_sha256"], hashlib.sha256(body).hexdigest()
        ):
            raise ValueError
        event = json.loads(body)
        if not isinstance(event, dict):
            raise ValueError
    except (jwt.PyJWTError, KeyError, ValueError, TypeError):
        raise HTTPException(401, "Invalid Plaid notification.") from None
    except PlaidError:
        raise HTTPException(503, "Plaid verification is temporarily unavailable.") from None
    return event


def process_webhook(body: bytes, signature: str) -> None:
    event = verify_webhook(body, signature)
    with SessionLocal() as db:
        connection = current_connection(db, lock=True)
        if not connection or event.get("item_id") != connection.item_id:
            return
        if event.get("webhook_type") == "ITEM" and event.get("webhook_code") == "ERROR":
            connection.needs_attention = 1
            db.commit()
        elif event.get("webhook_type") == "HOLDINGS" and event.get("webhook_code") == "DEFAULT_UPDATE":
            try:
                refresh(db, connection)
            except PlaidError as exc:
                if exc.code == "ITEM_LOGIN_REQUIRED":
                    connection.needs_attention = 1
                    db.commit()
                    return
                raise HTTPException(503, "Fidelity balances are temporarily unavailable.") from None


async def webhook_payload(request: Request) -> tuple[bytes, str]:
    signature = request.headers.get("Plaid-Verification")
    if not signature or len(signature) > 4096:
        raise HTTPException(401, "Missing or invalid Plaid notification signature.")
    body = await request.body()
    if len(body) > 65536:
        raise HTTPException(413, "Notification is too large.")
    return body, signature


@router.post("/webhook")
async def webhook(request: Request):
    body, signature = await webhook_payload(request)
    await run_in_threadpool(process_webhook, body, signature)
    return {"received": True}
