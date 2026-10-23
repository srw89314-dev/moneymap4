from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date as date_type
from dateutil.relativedelta import relativedelta

from database import get_db
import models
import schemas

router = APIRouter(prefix="/api/savings-goals", tags=["savings-goals"])


def _to_goal_out(goal: models.SavingsGoal, db: Session) -> schemas.SavingsGoalOut:
    transactions = (
        db.query(models.SavingsGoalTransaction)
        .filter(models.SavingsGoalTransaction.goal_id == goal.id)
        .order_by(models.SavingsGoalTransaction.transaction_date.desc())
        .all()
    )
    current_amount = round(sum(t.amount for t in transactions), 2)
    percent_complete = (
        round(min(current_amount / goal.target_amount, 1.5) * 100, 1)
        if goal.target_amount > 0
        else 0.0
    )
    remaining_amount = round(max(goal.target_amount - current_amount, 0), 2)

    monthly_needed = None
    if goal.target_date and remaining_amount > 0:
        months_left = max(
            1,
            (goal.target_date.year - date_type.today().year) * 12
            + (goal.target_date.month - date_type.today().month),
        )
        monthly_needed = round(remaining_amount / months_left, 2)

    return schemas.SavingsGoalOut(
        id=goal.id,
        name=goal.name,
        category=goal.category,
        target_amount=goal.target_amount,
        target_date=goal.target_date,
        current_amount=current_amount,
        percent_complete=min(percent_complete, 100.0),
        remaining_amount=remaining_amount,
        monthly_needed=monthly_needed,
        transactions=transactions,
    )


@router.get("", response_model=list[schemas.SavingsGoalOut])
def list_goals(db: Session = Depends(get_db)):
    goals = db.query(models.SavingsGoal).all()
    return [_to_goal_out(g, db) for g in goals]


@router.post("", response_model=schemas.SavingsGoalOut, status_code=201)
def create_goal(payload: schemas.SavingsGoalCreate, db: Session = Depends(get_db)):
    goal = models.SavingsGoal(**payload.model_dump())
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return _to_goal_out(goal, db)


@router.put("/{goal_id}", response_model=schemas.SavingsGoalOut)
def update_goal(goal_id: int, payload: schemas.SavingsGoalUpdate, db: Session = Depends(get_db)):
    goal = db.query(models.SavingsGoal).filter(models.SavingsGoal.id == goal_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(goal, field, value)
    db.commit()
    db.refresh(goal)
    return _to_goal_out(goal, db)


@router.delete("/{goal_id}", status_code=204)
def delete_goal(goal_id: int, db: Session = Depends(get_db)):
    goal = db.query(models.SavingsGoal).filter(models.SavingsGoal.id == goal_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    db.query(models.SavingsGoalTransaction).filter(
        models.SavingsGoalTransaction.goal_id == goal_id
    ).delete()
    db.delete(goal)
    db.commit()
    return None


@router.post("/{goal_id}/transactions", response_model=schemas.SavingsGoalOut, status_code=201)
def add_transaction(
    goal_id: int, payload: schemas.SavingsGoalTransactionCreate, db: Session = Depends(get_db)
):
    goal = db.query(models.SavingsGoal).filter(models.SavingsGoal.id == goal_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    txn = models.SavingsGoalTransaction(
        goal_id=goal_id,
        amount=payload.amount,
        note=payload.note,
        transaction_date=payload.transaction_date or date_type.today(),
    )
    db.add(txn)
    db.commit()
    return _to_goal_out(goal, db)


@router.put("/transactions/{txn_id}", response_model=schemas.SavingsGoalTransactionOut)
def update_transaction(
    txn_id: int,
    payload: schemas.SavingsGoalTransactionUpdate,
    db: Session = Depends(get_db),
):
    txn = db.query(models.SavingsGoalTransaction).filter(
        models.SavingsGoalTransaction.id == txn_id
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
    txn = db.query(models.SavingsGoalTransaction).filter(
        models.SavingsGoalTransaction.id == txn_id
    ).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    db.delete(txn)
    db.commit()
    return None
