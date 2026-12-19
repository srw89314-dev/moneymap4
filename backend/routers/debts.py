from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
import models
import schemas
from calculations import build_payoff_plan, debt_freedom_score
from routers.capital_one import additional_card_debts, card_for_debt_name

router = APIRouter(prefix="/api/debts", tags=["debts"])


@router.get("", response_model=list[schemas.DebtOut])
def list_debts(db: Session = Depends(get_db)):
    return db.query(models.Debt).all()


@router.post("", response_model=schemas.DebtOut, status_code=201)
def create_debt(debt: schemas.DebtCreate, db: Session = Depends(get_db)):
    card = card_for_debt_name(db, debt.name) if debt.debt_type == "credit_card" else None
    if card and card.debt_id is not None:
        raise HTTPException(409, detail="This linked card already has a debt entry. Edit that entry to change its payoff terms.")
    db_debt = models.Debt(**debt.model_dump())
    db.add(db_debt)
    if card:
        db_debt.balance = card.balance
        db.flush()
        card.debt_id = db_debt.id
    db.commit()
    db.refresh(db_debt)
    return db_debt


@router.put("/{debt_id}", response_model=schemas.DebtOut)
def update_debt(debt_id: int, debt: schemas.DebtUpdate, db: Session = Depends(get_db)):
    db_debt = db.query(models.Debt).filter(models.Debt.id == debt_id).first()
    if not db_debt:
        raise HTTPException(status_code=404, detail="Debt not found")
    for field, value in debt.model_dump(exclude_unset=True).items():
        setattr(db_debt, field, value)
    db.commit()
    db.refresh(db_debt)
    return db_debt


@router.delete("/{debt_id}", status_code=204)
def delete_debt(debt_id: int, db: Session = Depends(get_db)):
    db_debt = db.query(models.Debt).filter(models.Debt.id == debt_id).first()
    if not db_debt:
        raise HTTPException(status_code=404, detail="Debt not found")
    db.delete(db_debt)
    db.commit()
    return None


@router.get("/summary", response_model=schemas.DebtSummary)
def debt_summary(extra_payment: float = 0.0, db: Session = Depends(get_db)):
    debts = db.query(models.Debt).all()
    linked_balance = sum(card.balance for card in additional_card_debts(db))
    debt_dicts = [
        {
            "name": d.name,
            "balance": d.balance,
            "interest_rate": d.interest_rate,
            "minimum_payment": d.minimum_payment,
        }
        for d in debts if d.balance > 0
    ]

    if not debt_dicts and not linked_balance:
        raise HTTPException(status_code=404, detail="No debts on file yet")

    snowball = build_payoff_plan(debt_dicts, "snowball", extra_payment)
    avalanche = build_payoff_plan(debt_dicts, "avalanche", extra_payment)

    total_balance = round(sum(d["balance"] for d in debt_dicts) + linked_balance, 2)
    total_minimum = round(sum(d["minimum_payment"] for d in debt_dicts), 2)
    avg_rate = round(sum(d["interest_rate"] for d in debt_dicts) / len(debt_dicts), 2) if debt_dicts else 0
    score = debt_freedom_score(debt_dicts, min(snowball["months_to_payoff"], avalanche["months_to_payoff"]))

    return {
        "total_balance": total_balance,
        "total_minimum_payment": total_minimum,
        "average_interest_rate": avg_rate,
        "debt_freedom_score": score,
        "snowball": snowball,
        "avalanche": avalanche,
    }
