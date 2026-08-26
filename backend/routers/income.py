from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
import models
import schemas

router = APIRouter(prefix="/api/income", tags=["income"])

# Conversion factor to a monthly equivalent for each pay frequency
FREQUENCY_TO_MONTHLY = {
    "weekly": 52 / 12,
    "biweekly": 26 / 12,
    "semimonthly": 2,
    "monthly": 1,
    "annual": 1 / 12,
    "one_time": 0,  # excluded from recurring monthly total
}


def _monthly_equivalent(source: models.IncomeSource) -> float:
    factor = FREQUENCY_TO_MONTHLY.get(source.frequency, 0)
    return round(source.amount * factor, 2)


def _to_out(source: models.IncomeSource) -> schemas.IncomeSourceOut:
    return schemas.IncomeSourceOut(
        id=source.id,
        name=source.name,
        source_type=source.source_type,
        amount=source.amount,
        frequency=source.frequency,
        is_active=source.is_active,
        monthly_equivalent=_monthly_equivalent(source),
    )


@router.get("/summary", response_model=schemas.IncomeSummary)
def get_summary(db: Session = Depends(get_db)):
    sources = db.query(models.IncomeSource).all()
    sources_out = [_to_out(s) for s in sources]

    total_monthly = round(
        sum(s.monthly_equivalent for s in sources_out if s.is_active and s.frequency != "one_time"),
        2,
    )
    one_time_total = round(
        sum(s.amount for s in sources_out if s.frequency == "one_time"), 2
    )
    active_count = sum(1 for s in sources_out if s.is_active and s.frequency != "one_time")

    return {
        "total_monthly_income": total_monthly,
        "one_time_total": one_time_total,
        "active_source_count": active_count,
        "sources": sources_out,
    }


@router.post("", response_model=schemas.IncomeSourceOut, status_code=201)
def create_source(payload: schemas.IncomeSourceCreate, db: Session = Depends(get_db)):
    source = models.IncomeSource(**payload.model_dump())
    db.add(source)
    db.commit()
    db.refresh(source)
    return _to_out(source)


@router.put("/{source_id}", response_model=schemas.IncomeSourceOut)
def update_source(source_id: int, payload: schemas.IncomeSourceUpdate, db: Session = Depends(get_db)):
    source = db.query(models.IncomeSource).filter(models.IncomeSource.id == source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Income source not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(source, field, value)
    db.commit()
    db.refresh(source)
    return _to_out(source)


@router.delete("/{source_id}", status_code=204)
def delete_source(source_id: int, db: Session = Depends(get_db)):
    source = db.query(models.IncomeSource).filter(models.IncomeSource.id == source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Income source not found")
    db.delete(source)
    db.commit()
    return None
