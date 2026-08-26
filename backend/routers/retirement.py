from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
import models
import schemas

router = APIRouter(prefix="/api/retirement", tags=["retirement"])

SAFE_WITHDRAWAL_RATE = 0.04  # the "4% rule"


def _get_or_create_settings(db: Session) -> models.RetirementSettings:
    settings = db.query(models.RetirementSettings).first()
    if not settings:
        settings = models.RetirementSettings()
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


def _project_balance(
    current_savings: float,
    monthly_contribution: float,
    annual_return_pct: float,
    years: int,
) -> list[tuple[int, float]]:
    """Month-by-month compounding, sampled once per year for the chart."""
    monthly_rate = (annual_return_pct / 100) / 12
    balance = current_savings
    timeline = [(0, round(balance, 2))]

    for year in range(1, years + 1):
        for _ in range(12):
            balance += balance * monthly_rate
            balance += monthly_contribution
        timeline.append((year, round(balance, 2)))

    return timeline


def _readiness_score(income_gap: float, desired_income: float) -> int:
    if desired_income <= 0:
        return 0
    if income_gap <= 0:
        return 100  # projected income meets or exceeds the goal
    shortfall_pct = (income_gap / desired_income) * 100
    return max(0, round(100 - shortfall_pct))


@router.get("/summary", response_model=schemas.RetirementSummary)
def get_summary(db: Session = Depends(get_db)):
    s = _get_or_create_settings(db)
    years = max(s.retirement_age - s.current_age, 0)

    timeline = _project_balance(s.current_savings, s.monthly_contribution, s.expected_annual_return, years)
    projected_balance = timeline[-1][1] if timeline else s.current_savings

    sustainable_annual_income = round(projected_balance * SAFE_WITHDRAWAL_RATE, 2)
    income_gap = round(s.desired_annual_income - sustainable_annual_income, 2)
    on_track = income_gap <= 0
    readiness_score = _readiness_score(income_gap, s.desired_annual_income)

    growth_timeline = [
        schemas.RetirementGrowthPoint(age=s.current_age + year, balance=value)
        for year, value in timeline
    ]

    return {
        "current_age": s.current_age,
        "retirement_age": s.retirement_age,
        "years_to_retirement": years,
        "current_savings": s.current_savings,
        "monthly_contribution": s.monthly_contribution,
        "expected_annual_return": s.expected_annual_return,
        "desired_annual_income": s.desired_annual_income,
        "projected_balance": round(projected_balance, 2),
        "sustainable_annual_income": sustainable_annual_income,
        "income_gap": income_gap,
        "on_track": on_track,
        "readiness_score": readiness_score,
        "growth_timeline": growth_timeline,
    }


@router.put("/settings")
def update_settings(payload: schemas.RetirementSettingsUpdate, db: Session = Depends(get_db)):
    s = _get_or_create_settings(db)
    for field, value in payload.model_dump().items():
        setattr(s, field, value)
    db.commit()
    return {"status": "ok"}
