from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import date as date_type
import calendar

from database import get_db
import models
import schemas

router = APIRouter(prefix="/api/expenses", tags=["expenses"])


def _month_key(value: date_type) -> str:
    return f"{value.year:04d}-{value.month:02d}"


def _budget_category(expense_category: str) -> str:
    if expense_category == "subscriptions":
        return "subscription"
    if expense_category in {"food", "entertainment", "shopping", "health", "other"}:
        return "variable"
    return "fixed"


def _due_date(month: str, due_day: int) -> date_type:
    year, mon = map(int, month.split("-"))
    return date_type(year, mon, min(due_day, calendar.monthrange(year, mon)[1]))


def _series_for(expense: models.Expense, db: Session):
    if not expense.budget_series_id:
        return None
    return (
        db.query(models.BudgetRecurringSeries)
        .filter(models.BudgetRecurringSeries.id == expense.budget_series_id)
        .first()
    )


def _serialize_expense(expense: models.Expense, db: Session) -> schemas.ExpenseOut:
    series = _series_for(expense, db)
    return schemas.ExpenseOut(**{
        "id": expense.id,
        "description": expense.description,
        "amount": expense.amount,
        "category": expense.category,
        "expense_date": expense.expense_date,
        "recurring": series is not None,
        "recurrence_type": series.recurrence_type if series else None,
        "frequency": series.frequency if series else None,
        "due_day": series.due_day if series else None,
    })


def _mark_paid_occurrence(expense: models.Expense, series, db: Session) -> None:
    month = _month_key(expense.expense_date)
    item = (
        db.query(models.BudgetLineItem)
        .filter(models.BudgetLineItem.series_id == series.id)
        .filter(models.BudgetLineItem.budget_month == month)
        .first()
    )
    if not item:
        item = models.BudgetLineItem(
            name=series.name,
            category_type=series.category_type,
            planned_amount=series.planned_amount,
            series_id=series.id,
            budget_month=month,
            due_date=_due_date(month, series.due_day),
            recurrence_type=series.recurrence_type,
            is_skipped=False,
        )
        db.add(item)
    item.name = expense.description
    item.planned_amount = expense.amount
    item.recurrence_type = series.recurrence_type
    item.due_date = _due_date(month, series.due_day)
    item.is_paid = True
    item.actual_amount = expense.amount
    item.paid_date = expense.expense_date


def _create_series(expense: models.Expense, payload, db: Session):
    due_day = payload.due_day or expense.expense_date.day
    series = models.BudgetRecurringSeries(
        name=expense.description,
        category_type=_budget_category(expense.category),
        planned_amount=expense.amount,
        recurrence_type=payload.recurrence_type or "fixed",
        frequency=payload.frequency or "monthly",
        due_day=due_day,
        start_month=_month_key(expense.expense_date),
    )
    db.add(series)
    db.flush()
    expense.budget_series_id = series.id
    _mark_paid_occurrence(expense, series, db)
    return series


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
        "expenses": [_serialize_expense(expense, db) for expense in expenses],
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
    db.flush()
    if payload.recurring:
        _create_series(expense, payload, db)
    db.commit()
    db.refresh(expense)
    return _serialize_expense(expense, db)


@router.put("/{expense_id}", response_model=schemas.ExpenseOut)
def update_expense(
    expense_id: int, payload: schemas.ExpenseUpdate, db: Session = Depends(get_db)
):
    expense = db.query(models.Expense).filter(models.Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    old_date = expense.expense_date
    values = payload.model_dump(exclude_unset=True)
    recurrence_fields = {"recurring", "recurrence_type", "frequency", "due_day"}
    for field, value in values.items():
        if field in recurrence_fields:
            continue
        setattr(expense, field, value)

    series = _series_for(expense, db)
    wants_recurring = values.get("recurring", series is not None)
    if wants_recurring and not series:
        series = _create_series(expense, payload, db)
    elif wants_recurring and series:
        old_month = _month_key(old_date)
        new_month = _month_key(expense.expense_date)
        series.name = expense.description
        series.category_type = _budget_category(expense.category)
        series.planned_amount = expense.amount
        if values.get("recurrence_type"):
            series.recurrence_type = values["recurrence_type"]
        if values.get("frequency"):
            series.frequency = values["frequency"]
        if values.get("due_day"):
            series.due_day = values["due_day"]
        if new_month != old_month:
            old_item = (
                db.query(models.BudgetLineItem)
                .filter(models.BudgetLineItem.series_id == series.id)
                .filter(models.BudgetLineItem.budget_month == old_month)
                .first()
            )
            if old_item and old_item.paid_date == old_date:
                old_item.is_paid = False
                old_item.actual_amount = None
                old_item.paid_date = None
        _mark_paid_occurrence(expense, series, db)
        (
            db.query(models.BudgetLineItem)
            .filter(models.BudgetLineItem.series_id == series.id)
            .filter(models.BudgetLineItem.budget_month > new_month)
            .filter(models.BudgetLineItem.is_paid.is_(False))
            .delete(synchronize_session=False)
        )
    elif not wants_recurring and series:
        month = _month_key(expense.expense_date)
        series.end_month = month
        (
            db.query(models.BudgetLineItem)
            .filter(models.BudgetLineItem.series_id == series.id)
            .filter(models.BudgetLineItem.budget_month > month)
            .filter(models.BudgetLineItem.is_paid.is_(False))
            .delete(synchronize_session=False)
        )
        expense.budget_series_id = None
    db.commit()
    db.refresh(expense)
    return _serialize_expense(expense, db)


@router.delete("/{expense_id}", status_code=204)
def delete_expense(expense_id: int, db: Session = Depends(get_db)):
    expense = db.query(models.Expense).filter(models.Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    if expense.budget_series_id:
        item = (
            db.query(models.BudgetLineItem)
            .filter(models.BudgetLineItem.series_id == expense.budget_series_id)
            .filter(models.BudgetLineItem.budget_month == _month_key(expense.expense_date))
            .first()
        )
        if item and item.paid_date == expense.expense_date:
            item.is_paid = False
            item.actual_amount = None
            item.paid_date = None
    db.delete(expense)
    db.commit()
    return None
