from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database import get_db
import models
import schemas

router = APIRouter(prefix="/api/investments", tags=["investments"])

RISK_WEIGHTS = {"conservative": 25, "moderate": 55, "aggressive": 85}


def _to_out(inv: models.Investment) -> schemas.InvestmentOut:
    gain_loss = round(inv.current_value - inv.cost_basis, 2)
    gain_loss_percent = (
        round((gain_loss / inv.cost_basis) * 100, 1) if inv.cost_basis > 0 else 0.0
    )
    return schemas.InvestmentOut(
        id=inv.id,
        name=inv.name,
        account_type=inv.account_type,
        current_value=inv.current_value,
        cost_basis=inv.cost_basis,
        risk_level=inv.risk_level,
        gain_loss=gain_loss,
        gain_loss_percent=gain_loss_percent,
    )


@router.get("/summary", response_model=schemas.InvestmentSummary)
def get_summary(
    annual_return_rate: float = Query(default=7.0, description="Assumed annual return %, for projection"),
    years: int = Query(default=20, ge=1, le=50),
    db: Session = Depends(get_db),
):
    investments = db.query(models.Investment).all()
    accounts_out = [_to_out(i) for i in investments]

    total_value = round(sum(i.current_value for i in investments), 2)
    total_cost_basis = round(sum(i.cost_basis for i in investments), 2)
    total_gain_loss = round(total_value - total_cost_basis, 2)
    total_gain_loss_percent = (
        round((total_gain_loss / total_cost_basis) * 100, 1) if total_cost_basis > 0 else 0.0
    )

    # Risk score: weighted average of each holding's risk level, weighted by its value
    if total_value > 0:
        risk_score = round(
            sum(RISK_WEIGHTS.get(i.risk_level, 55) * i.current_value for i in investments)
            / total_value
        )
    else:
        risk_score = 0

    # Allocation by account type
    by_type: dict[str, float] = {}
    for i in investments:
        by_type[i.account_type] = by_type.get(i.account_type, 0) + i.current_value
    allocation = [
        schemas.AllocationSlice(account_type=t, total=round(v, 2))
        for t, v in sorted(by_type.items(), key=lambda x: x[1], reverse=True)
    ]

    # Projected growth: simple annual compounding on the current total, no new contributions assumed
    projected_growth = []
    rate = annual_return_rate / 100
    balance = total_value
    for year in range(0, years + 1):
        projected_growth.append(schemas.GrowthPoint(year=year, value=round(balance, 2)))
        balance *= 1 + rate

    return {
        "total_value": total_value,
        "total_cost_basis": total_cost_basis,
        "total_gain_loss": total_gain_loss,
        "total_gain_loss_percent": total_gain_loss_percent,
        "risk_score": risk_score,
        "allocation": allocation,
        "projected_growth": projected_growth,
        "accounts": accounts_out,
    }


@router.post("", response_model=schemas.InvestmentOut, status_code=201)
def create_investment(payload: schemas.InvestmentCreate, db: Session = Depends(get_db)):
    inv = models.Investment(**payload.model_dump())
    db.add(inv)
    db.commit()
    db.refresh(inv)
    return _to_out(inv)


@router.put("/{investment_id}", response_model=schemas.InvestmentOut)
def update_investment(
    investment_id: int, payload: schemas.InvestmentUpdate, db: Session = Depends(get_db)
):
    inv = db.query(models.Investment).filter(models.Investment.id == investment_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Investment not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(inv, field, value)
    db.commit()
    db.refresh(inv)
    return _to_out(inv)


@router.delete("/{investment_id}", status_code=204)
def delete_investment(investment_id: int, db: Session = Depends(get_db)):
    inv = db.query(models.Investment).filter(models.Investment.id == investment_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Investment not found")
    db.delete(inv)
    db.commit()
    return None
