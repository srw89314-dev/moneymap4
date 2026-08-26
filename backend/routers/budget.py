from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
import models
import schemas

router = APIRouter(prefix="/api/budget", tags=["budget"])

CATEGORY_ORDER = ["fixed", "variable", "subscription", "savings"]


def _get_or_create_settings(db: Session) -> models.BudgetSettings:
    settings = db.query(models.BudgetSettings).first()
    if not settings:
        settings = models.BudgetSettings(monthly_income=0)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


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
def get_summary(db: Session = Depends(get_db)):
    settings = _get_or_create_settings(db)
    items = db.query(models.BudgetLineItem).all()

    categories = []
    savings_total = 0.0
    total_allocated = 0.0

    for cat_type in CATEGORY_ORDER:
        cat_items = [i for i in items if i.category_type == cat_type]
        cat_total = round(sum(i.planned_amount for i in cat_items), 2)
        total_allocated += cat_total
        if cat_type == "savings":
            savings_total = cat_total
        categories.append(
            {"category_type": cat_type, "total": cat_total, "items": cat_items}
        )

    leftover = round(settings.monthly_income - total_allocated, 2)
    savings_rate = (
        round(savings_total / settings.monthly_income * 100, 1)
        if settings.monthly_income > 0
        else 0.0
    )
    score = _budget_score(settings.monthly_income, leftover, savings_total)

    return {
        "monthly_income": settings.monthly_income,
        "total_allocated": round(total_allocated, 2),
        "leftover": leftover,
        "savings_rate": savings_rate,
        "budget_score": score,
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
    item = models.BudgetLineItem(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/items/{item_id}", status_code=204)
def delete_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(models.BudgetLineItem).filter(models.BudgetLineItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Line item not found")
    db.delete(item)
    db.commit()
    return None
