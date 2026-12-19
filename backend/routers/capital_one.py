"""Balance-only Capital One records. No APR or payment terms are inferred."""

import math
from datetime import datetime, timezone

from sqlalchemy import Column, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Session

from database import Base
from models import Debt


class CapitalOneCard(Base):
    __tablename__ = "capital_one_cards"
    id = Column(Integer, primary_key=True)
    account_id = Column(String, nullable=False, unique=True)
    name = Column(String, nullable=False, unique=True)
    balance = Column(Float, nullable=False)
    debt_id = Column(Integer, ForeignKey("debts.id", ondelete="SET NULL"), nullable=True, unique=True)


CARD_NAMES = {
    "quicksilver": ("Capital One Quicksilver", "Quicksilver"),
    "savor": ("Capital One Savor", "Savor", "Capital One SavorOne", "SavorOne", "Capital One Savor One", "Savor One"),
}


def card_family(account: dict) -> str | None:
    label = " ".join((account.get("name") or "").casefold().split())
    return next((family for family in CARD_NAMES if family in label), None)


def card_for_debt_name(db: Session, name: str):
    label = " ".join(name.casefold().split())
    for aliases in CARD_NAMES.values():
        if label in {alias.casefold() for alias in aliases}:
            return db.query(CapitalOneCard).filter_by(name=aliases[0]).one_or_none()
    return None


def apply_card_balances(db: Session, connection, accounts: list):
    eligible = [row for row in accounts if row.get("type") == "credit" and row.get("subtype") == "credit card"]
    counts = {family: sum(card_family(row) == family for row in eligible) for family in CARD_NAMES}
    by_id = {row.account_id: row for row in db.query(CapitalOneCard).all()}
    by_name = {row.name: row for row in by_id.values()}
    manual = db.query(Debt).filter_by(debt_type="credit_card").all()
    skipped = len(accounts) - len(eligible)
    updated = 0
    for account in eligible:
        account_id = account.get("account_id")
        balance = account.get("balances") or {}
        value = balance.get("current")
        if not account_id or balance.get("iso_currency_code") != "USD" or not isinstance(value, (int, float)) or not math.isfinite(value):
            skipped += 1
            continue
        card = by_id.get(account_id)
        family = card_family(account)
        if not card and (not family or counts[family] != 1 or CARD_NAMES[family][0] in by_name):
            skipped += 1
            continue
        labels = next((labels for labels in CARD_NAMES.values() if card and card.name == labels[0]), None)
        labels = labels or CARD_NAMES.get(family, ())
        aliases = {label.casefold() for label in labels}
        matches = [row for row in manual if " ".join(row.name.casefold().split()) in aliases]
        if len(matches) > 1 or (card and card.debt_id and matches and matches[0].id != card.debt_id):
            skipped += 1
            continue
        if not card:
            card = CapitalOneCard(account_id=account_id, name=labels[0], balance=0)
            db.add(card)
            by_id[account_id] = card
            by_name[card.name] = card
        debt = db.get(Debt, card.debt_id) if card.debt_id else (matches[0] if matches else None)
        card.balance = max(0, round(value, 2))
        if debt:
            debt.balance = card.balance
            card.debt_id = debt.id
        updated += 1
    if updated:
        connection.last_sync = datetime.now(timezone.utc)
    connection.skipped_accounts = skipped
    connection.needs_attention = False


def additional_card_debts(db: Session) -> list[CapitalOneCard]:
    return db.query(CapitalOneCard).filter(CapitalOneCard.debt_id.is_(None), CapitalOneCard.balance > 0).all()
