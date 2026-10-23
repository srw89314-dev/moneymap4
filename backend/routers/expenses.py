from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import date as date_type
import calendar

from database import get_db
import models
import schemas

router = APIRouter(prefix="/api/expenses", tags=["expenses"])


@router.get("/summary", response_model=schemas.ExpenseSummary)
def get_summary(
    month: str = Query(default=None, description="YYYY-MM, defaults to current month"),
    db: Session = Depends(get_db),
):
    if month:
        year, mon = map(int, month.split("-"))
    else:
        today = date_type.today()
        year, mon = today.year, today.month

    last_day = calendar.monthrange(year, mon)[1]
    start = date_type(year, mon, 1)
    end = date_type(year, mon, last_day)

    expenses = (
        db.query(models.Expense)
        .filter(models.Expense.expense_date >= start, models.Expense.expense_date <= end)
        .order_by(models.Expense.expense_date.desc())
        .all()
    )

    total_spent = round(sum(e.amount for e in expenses), 2)

    by_category: dict[str, float] = {}
    for e in expenses:
        by_category[e.category] = by_category.get(e.category, 0) + e.amount

    category_breakdown = [
        schemas.CategoryBreakdown(category=cat, total=round(total, 2))
        for cat, total in sorted(by_category.items(), key=lambda x: x[1], reverse=True)
    ]
    biggest_category = category_breakdown[0].category if category_breakdown else None

    return {
        "month": f"{year:04d}-{mon:02d}",
        "total_spent": total_spent,
        "transaction_count": len(expenses),
        "biggest_category": biggest_category,
        "category_breakdown": category_breakdown,
        "expenses": expenses,
    }


@router.post("", response_model=schemas.ExpenseOut, status_code=201)
def create_expense(payload: schemas.ExpenseCreate, db: Session = Depends(get_db)):
    expense = models.Expense(
        description=payload.description,
        amount=payload.amount,
        category=payload.category,
        expense_date=payload.expense_date or date_type.today(),
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return expense


@router.put("/{expense_id}", response_model=schemas.ExpenseOut)
def update_expense(
    expense_id: int, payload: schemas.ExpenseUpdate, db: Session = Depends(get_db)
):
    expense = db.query(models.Expense).filter(models.Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(expense, field, value)
    db.commit()
    db.refresh(expense)
    return expense


@router.delete("/{expense_id}", status_code=204)
def delete_expense(expense_id: int, db: Session = Depends(get_db)):
    expense = db.query(models.Expense).filter(models.Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    db.delete(expense)
    db.commit()
    return None
