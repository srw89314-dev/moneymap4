from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date as date_type

from database import get_db
import models
import schemas

router = APIRouter(prefix="/api/emergency-fund", tags=["emergency-fund"])

MILESTONE_PERCENTS = [25, 50, 75, 100]


def _get_or_create_settings(db: Session) -> models.EmergencyFundSettings:
    settings = db.query(models.EmergencyFundSettings).first()
    if not settings:
        settings = models.EmergencyFundSettings(monthly_essential_expenses=0, target_months=6)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


def _recommendation(percent_funded: float, months_covered: float, target_months: int) -> str:
    if percent_funded >= 100:
        return (
            "Your emergency fund is fully funded. Consider redirecting extra "
            "savings toward high-interest debt or investments."
        )
    if percent_funded >= 75:
        return f"You're close — just a bit more to reach your {target_months}-month cushion."
    if percent_funded >= 50:
        return "You're halfway there. Keep contributions consistent to build momentum."
    if percent_funded >= 25:
        return "Good start. Even small, regular contributions compound quickly here."
    return "Every dollar counts — start with a small, automatic monthly transfer."


@router.get("/summary", response_model=schemas.EmergencyFundSummary)
def get_summary(db: Session = Depends(get_db)):
    settings = _get_or_create_settings(db)
    transactions = (
        db.query(models.EmergencyFundTransaction)
        .order_by(models.EmergencyFundTransaction.transaction_date.desc())
        .all()
    )
    current_balance = round(sum(t.amount for t in transactions), 2)
    target_amount = round(settings.monthly_essential_expenses * settings.target_months, 2)
    months_covered = (
        round(current_balance / settings.monthly_essential_expenses, 1)
        if settings.monthly_essential_expenses > 0
        else 0.0
    )
    percent_funded = (
        round(min(current_balance / target_amount, 1.5) * 100, 1) if target_amount > 0 else 0.0
    )

    milestones = [
        schemas.Milestone(
            percent=p,
            reached=percent_funded >= p,
            amount=round(target_amount * (p / 100), 2),
        )
        for p in MILESTONE_PERCENTS
    ]

    return {
        "current_balance": current_balance,
        "monthly_essential_expenses": settings.monthly_essential_expenses,
        "target_months": settings.target_months,
        "target_amount": target_amount,
        "months_covered": months_covered,
        "percent_funded": min(percent_funded, 100.0),
        "milestones": milestones,
        "recommendation": _recommendation(percent_funded, months_covered, settings.target_months),
        "transactions": transactions,
    }


@router.put("/settings")
def update_settings(payload: schemas.EmergencyFundSettingsUpdate, db: Session = Depends(get_db)):
    settings = _get_or_create_settings(db)
    settings.monthly_essential_expenses = payload.monthly_essential_expenses
    settings.target_months = payload.target_months
    db.commit()
    return {"status": "ok"}


@router.post("/transactions", response_model=schemas.EmergencyFundTransactionOut, status_code=201)
def add_transaction(payload: schemas.EmergencyFundTransactionCreate, db: Session = Depends(get_db)):
    txn = models.EmergencyFundTransaction(
        amount=payload.amount,
        note=payload.note,
        transaction_date=payload.transaction_date or date_type.today(),
    )
    db.add(txn)
    db.commit()
    db.refresh(txn)
    return txn


@router.put("/transactions/{txn_id}", response_model=schemas.EmergencyFundTransactionOut)
def update_transaction(
    txn_id: int,
    payload: schemas.EmergencyFundTransactionUpdate,
    db: Session = Depends(get_db),
):
    txn = db.query(models.EmergencyFundTransaction).filter(
        models.EmergencyFundTransaction.id == txn_id
    ).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(txn, field, value)
    db.commit()
    db.refresh(txn)
    return txn


@router.delete("/transactions/{txn_id}", status_code=204)
def delete_transaction(txn_id: int, db: Session = Depends(get_db)):
    txn = db.query(models.EmergencyFundTransaction).filter(
        models.EmergencyFundTransaction.id == txn_id
    ).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    db.delete(txn)
    db.commit()
    return None
