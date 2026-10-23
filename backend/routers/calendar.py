from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import date as date_type, timedelta
import calendar

from database import get_db
import models
import schemas
from routers.budget import ensure_occurrences

router = APIRouter(prefix="/api/calendar", tags=["calendar"])


def _occurrence_in_month(event: models.CalendarEvent, year: int, mon: int) -> date_type | None:
    """Return this event's occurrence date within the given month, or None if it doesn't occur."""
    last_day = calendar.monthrange(year, mon)[1]

    if event.recurrence == "none":
        if event.due_date.year == year and event.due_date.month == mon:
            return event.due_date
        return None

    if event.recurrence == "monthly":
        # Only show occurrences from the event's start month onward
        if (year, mon) < (event.due_date.year, event.due_date.month):
            return None
        day = min(event.due_date.day, last_day)
        return date_type(year, mon, day)

    if event.recurrence == "annual":
        if mon != event.due_date.month:
            return None
        if year < event.due_date.year:
            return None
        day = min(event.due_date.day, last_day)
        return date_type(year, mon, day)

    return None


@router.get("/summary", response_model=schemas.CalendarSummary)
def get_summary(
    month: str = Query(default=None, description="YYYY-MM, defaults to current month"),
    db: Session = Depends(get_db),
):
    if month:
        year, mon = map(int, month.split("-"))
    else:
        today = date_type.today()
        year, mon = today.year, today.month

    all_events = db.query(models.CalendarEvent).all()
    selected_month = f"{year:04d}-{mon:02d}"
    ensure_occurrences(db, selected_month)

    occurrences: list[schemas.CalendarEventOut] = []
    for e in all_events:
        occ_date = _occurrence_in_month(e, year, mon)
        if occ_date:
            occurrences.append(
                schemas.CalendarEventOut(
                    id=e.id,
                    name=e.name,
                    event_type=e.event_type,
                    amount=e.amount,
                    due_date=occ_date,
                    recurrence=e.recurrence,
                    source="calendar",
                    is_paid=False,
                )
            )

    budget_items = (
        db.query(models.BudgetLineItem)
        .filter(models.BudgetLineItem.budget_month == selected_month)
        .filter(models.BudgetLineItem.due_date.is_not(None))
        .filter(models.BudgetLineItem.is_skipped.is_(False))
        .all()
    )
    for item in budget_items:
        occurrences.append(
            schemas.CalendarEventOut(
                id=item.id,
                name=item.name,
                event_type="subscription" if item.category_type == "subscription" else "bill",
                amount=item.actual_amount if item.is_paid and item.actual_amount is not None else item.planned_amount,
                due_date=item.due_date,
                recurrence="monthly" if item.series_id else "none",
                source="budget",
                budget_item_id=item.id,
                is_paid=item.is_paid,
            )
        )

    occurrences.sort(key=lambda o: o.due_date)

    total_bills_due = round(
        sum(
            o.amount or 0
            for o in occurrences
            if o.event_type in ("bill", "subscription", "renewal") and o.amount
        ),
        2,
    )

    today = date_type.today()
    week_from_now = today + timedelta(days=7)
    upcoming_count = sum(1 for o in occurrences if today <= o.due_date <= week_from_now)

    return {
        "month": f"{year:04d}-{mon:02d}",
        "total_bills_due": total_bills_due,
        "upcoming_count": upcoming_count,
        "events": occurrences,
    }


@router.post("", response_model=schemas.CalendarEventOut, status_code=201)
def create_event(payload: schemas.CalendarEventCreate, db: Session = Depends(get_db)):
    event = models.CalendarEvent(**payload.model_dump())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.put("/{event_id}", response_model=schemas.CalendarEventOut)
def update_event(
    event_id: int, payload: schemas.CalendarEventUpdate, db: Session = Depends(get_db)
):
    event = db.query(models.CalendarEvent).filter(models.CalendarEvent.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(event, field, value)
    db.commit()
    db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=204)
def delete_event(event_id: int, db: Session = Depends(get_db)):
    event = db.query(models.CalendarEvent).filter(models.CalendarEvent.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    db.delete(event)
    db.commit()
    return None
