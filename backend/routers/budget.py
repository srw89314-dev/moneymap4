import calendar
import re
from datetime import date as date_type

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database import get_db
import models
import schemas

router = APIRouter(prefix="/api/budget", tags=["budget"])

CATEGORY_ORDER = ["fixed", "variable", "subscription", "savings"]
MONTH_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


def _current_month() -> str:
    today = date_type.today()
    return f"{today.year:04d}-{today.month:02d}"


def _validated_month(month: str | None) -> str:
    value = month or _current_month()
    if not MONTH_RE.match(value):
        raise HTTPException(status_code=422, detail="Month must use YYYY-MM")
    return value


def _due_date(month: str, due_day: int | None) -> date_type | None:
    if due_day is None:
        return None
    year, mon = map(int, month.split("-"))
    day = min(due_day, calendar.monthrange(year, mon)[1])
    return date_type(year, mon, day)


def _previous_month(month: str) -> str:
    year, mon = map(int, month.split("-"))
    if mon == 1:
        return f"{year - 1:04d}-12"
    return f"{year:04d}-{mon - 1:02d}"


def _get_or_create_settings(db: Session) -> models.BudgetSettings:
    settings = db.query(models.BudgetSettings).first()
    if not settings:
        settings = models.BudgetSettings(monthly_income=0)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


def ensure_occurrences(db: Session, month: str) -> None:
    """Materialize each eligible series once for the requested month."""
    series_list = (
        db.query(models.BudgetRecurringSeries)
        .filter(models.BudgetRecurringSeries.start_month <= month)
        .filter(
            (models.BudgetRecurringSeries.end_month.is_(None))
            | (models.BudgetRecurringSeries.end_month >= month)
        )
        .all()
    )
    existing_series_ids = {
        row[0]
        for row in db.query(models.BudgetLineItem.series_id)
        .filter(models.BudgetLineItem.budget_month == month)
        .filter(models.BudgetLineItem.series_id.is_not(None))
        .all()
    }

    changed = False
    for series in series_list:
        if series.id in existing_series_ids:
            continue
        db.add(
            models.BudgetLineItem(
                name=series.name,
                category_type=series.category_type,
                planned_amount=series.planned_amount,
                series_id=series.id,
                budget_month=month,
                due_date=_due_date(month, series.due_day),
                recurrence_type=series.recurrence_type,
                is_paid=False,
                is_skipped=False,
            )
        )
        changed = True
    if changed:
        db.commit()


def _serialize_item(
    item: models.BudgetLineItem,
    series_by_id: dict[int, models.BudgetRecurringSeries],
) -> dict:
    series = series_by_id.get(item.series_id) if item.series_id else None
    return {
        "id": item.id,
        "name": item.name,
        "category_type": item.category_type,
        "planned_amount": item.planned_amount,
        "recurring": series is not None,
        "recurrence_type": item.recurrence_type,
        "frequency": series.frequency if series else None,
        "due_day": series.due_day if series else (item.due_date.day if item.due_date else None),
        "budget_month": item.budget_month,
        "due_date": item.due_date,
        "is_paid": item.is_paid,
        "actual_amount": item.actual_amount,
        "paid_date": item.paid_date,
    }


def _budget_score(income: float, leftover: float, savings_total: float) -> int:
    if income <= 0:
        return 0
    if leftover < 0:
        overage_pct = abs(leftover) / income * 100
        return max(0, round(50 - overage_pct))
    savings_rate = savings_total / income * 100
    score = 60 + min(savings_rate, 20) * 2
    return min(100, round(score))


@router.get("/summary", response_model=schemas.BudgetSummary)
def get_summary(
    month: str | None = Query(default=None, description="YYYY-MM, defaults to current month"),
    db: Session = Depends(get_db),
):
    selected_month = _validated_month(month)
    ensure_occurrences(db, selected_month)
    settings = _get_or_create_settings(db)
    items = (
        db.query(models.BudgetLineItem)
        .filter(models.BudgetLineItem.budget_month == selected_month)
        .filter(models.BudgetLineItem.is_skipped.is_(False))
        .all()
    )
    series_ids = {item.series_id for item in items if item.series_id}
    series_by_id = {
        series.id: series
        for series in db.query(models.BudgetRecurringSeries)
        .filter(models.BudgetRecurringSeries.id.in_(series_ids))
        .all()
    } if series_ids else {}

    categories = []
    savings_total = 0.0
    total_allocated = 0.0
    for cat_type in CATEGORY_ORDER:
        cat_items = [item for item in items if item.category_type == cat_type]
        cat_total = round(sum(item.planned_amount for item in cat_items), 2)
        total_allocated += cat_total
        if cat_type == "savings":
            savings_total = cat_total
        categories.append(
            {
                "category_type": cat_type,
                "total": cat_total,
                "items": [_serialize_item(item, series_by_id) for item in cat_items],
            }
        )

    leftover = round(settings.monthly_income - total_allocated, 2)
    savings_rate = (
        round(savings_total / settings.monthly_income * 100, 1)
        if settings.monthly_income > 0
        else 0.0
    )
    return {
        "month": selected_month,
        "monthly_income": settings.monthly_income,
        "total_allocated": round(total_allocated, 2),
        "leftover": leftover,
        "savings_rate": savings_rate,
        "budget_score": _budget_score(settings.monthly_income, leftover, savings_total),
        "categories": categories,
    }


@router.put("/settings")
def update_settings(payload: schemas.BudgetSettingsUpdate, db: Session = Depends(get_db)):
    settings = _get_or_create_settings(db)
    settings.monthly_income = payload.monthly_income
    db.commit()
    return {"status": "ok"}


@router.post("/items", response_model=schemas.BudgetLineItemOut, status_code=201)
def create_item(payload: schemas.BudgetLineItemCreate, db: Session = Depends(get_db)):
    month = _validated_month(payload.budget_month)
    if payload.recurring and payload.due_day is None:
        raise HTTPException(status_code=422, detail="Recurring items need a due day")
    series = None
    if payload.recurring:
        series = models.BudgetRecurringSeries(
            name=payload.name,
            category_type=payload.category_type,
            planned_amount=payload.planned_amount,
            recurrence_type=payload.recurrence_type,
            frequency=payload.frequency,
            due_day=payload.due_day,
            start_month=month,
        )
        db.add(series)
        db.flush()

    item = models.BudgetLineItem(
        name=payload.name,
        category_type=payload.category_type,
        planned_amount=payload.planned_amount,
        series_id=series.id if series else None,
        budget_month=month,
        due_date=_due_date(month, payload.due_day),
        recurrence_type=payload.recurrence_type if payload.recurring else None,
        is_paid=False,
        is_skipped=False,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _serialize_item(item, {series.id: series} if series else {})


@router.put("/items/{item_id}", response_model=schemas.BudgetLineItemOut)
def update_item(
    item_id: int,
    payload: schemas.BudgetLineItemUpdate,
    scope: str = Query(default="this_month", pattern="^(this_month|future)$"),
    db: Session = Depends(get_db),
):
    item = db.query(models.BudgetLineItem).filter(models.BudgetLineItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Line item not found")
    series = (
        db.query(models.BudgetRecurringSeries)
        .filter(models.BudgetRecurringSeries.id == item.series_id)
        .first()
        if item.series_id
        else None
    )
    values = payload.model_dump(exclude_unset=True)

    for field in ("name", "planned_amount", "recurrence_type"):
        if field in values:
            setattr(item, field, values[field])
    if "due_day" in values:
        item.due_date = _due_date(item.budget_month, values["due_day"])
    if "is_paid" in values:
        item.is_paid = values["is_paid"]
        if not item.is_paid:
            item.actual_amount = None
            item.paid_date = None
    if "actual_amount" in values:
        item.actual_amount = values["actual_amount"]
    if "paid_date" in values:
        item.paid_date = values["paid_date"]

    if scope == "future" and series:
        for field in ("name", "planned_amount", "recurrence_type"):
            if field in values:
                setattr(series, field, values[field])
        if "due_day" in values:
            series.due_day = values["due_day"]
        # Future unpaid occurrences are safe to regenerate from the template.
        (
            db.query(models.BudgetLineItem)
            .filter(models.BudgetLineItem.series_id == series.id)
            .filter(models.BudgetLineItem.budget_month > item.budget_month)
            .filter(models.BudgetLineItem.is_paid.is_(False))
            .delete(synchronize_session=False)
        )

    db.commit()
    db.refresh(item)
    return _serialize_item(item, {series.id: series} if series else {})


@router.delete("/items/{item_id}", status_code=204)
def delete_item(
    item_id: int,
    scope: str = Query(default="this_month", pattern="^(this_month|future)$"),
    db: Session = Depends(get_db),
):
    item = db.query(models.BudgetLineItem).filter(models.BudgetLineItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Line item not found")

    if item.series_id and scope == "future":
        series = (
            db.query(models.BudgetRecurringSeries)
            .filter(models.BudgetRecurringSeries.id == item.series_id)
            .first()
        )
        if series:
            series.end_month = _previous_month(item.budget_month)
        (
            db.query(models.BudgetLineItem)
            .filter(models.BudgetLineItem.series_id == item.series_id)
            .filter(models.BudgetLineItem.budget_month >= item.budget_month)
            .filter(models.BudgetLineItem.is_paid.is_(False))
            .delete(synchronize_session=False)
        )
    elif item.series_id:
        item.is_skipped = True
    else:
        db.delete(item)
    db.commit()
    return None
