from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import date as date_type

from database import get_db
import models
import schemas
from routers.capital_one import additional_card_debts

router = APIRouter(prefix="/api/net-worth", tags=["net-worth"])


@router.get("/summary", response_model=schemas.NetWorthSummary)
def get_summary(db: Session = Depends(get_db)):
    assets = db.query(models.Asset).all()
    debts = db.query(models.Debt).all()
    linked_cards = additional_card_debts(db)
    snapshots = (
        db.query(models.NetWorthSnapshot)
        .order_by(models.NetWorthSnapshot.snapshot_date.asc())
        .all()
    )

    total_assets = round(sum(a.value for a in assets), 2)
    total_liabilities = round(sum(d.balance for d in [*debts, *linked_cards]), 2)
    net_worth = round(total_assets - total_liabilities, 2)

    liabilities = [
        schemas.LiabilityOut(id=d.id, name=d.name, balance=d.balance) for d in debts
    ]
    liabilities.extend(schemas.LiabilityOut(id=-card.id, name=card.name, balance=card.balance) for card in linked_cards)

    return {
        "total_assets": total_assets,
        "total_liabilities": total_liabilities,
        "net_worth": net_worth,
        "assets": assets,
        "liabilities": liabilities,
        "snapshots": snapshots,
    }


@router.post("/assets", response_model=schemas.AssetOut, status_code=201)
def create_asset(payload: schemas.AssetCreate, db: Session = Depends(get_db)):
    asset = models.Asset(**payload.model_dump())
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return asset


@router.put("/assets/{asset_id}", response_model=schemas.AssetOut)
def update_asset(asset_id: int, payload: schemas.AssetUpdate, db: Session = Depends(get_db)):
    asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(asset, field, value)
    db.commit()
    db.refresh(asset)
    return asset


@router.delete("/assets/{asset_id}", status_code=204)
def delete_asset(asset_id: int, db: Session = Depends(get_db)):
    asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    db.delete(asset)
    db.commit()
    return None


@router.post("/snapshot", response_model=schemas.NetWorthSnapshotOut, status_code=201)
def log_snapshot(db: Session = Depends(get_db)):
    assets = db.query(models.Asset).all()
    debts = db.query(models.Debt).all()
    total_assets = round(sum(a.value for a in assets), 2)
    total_liabilities = round(sum(d.balance for d in [*debts, *additional_card_debts(db)]), 2)
    net_worth = round(total_assets - total_liabilities, 2)

    snapshot = models.NetWorthSnapshot(
        snapshot_date=date_type.today(),
        total_assets=total_assets,
        total_liabilities=total_liabilities,
        net_worth=net_worth,
    )
    db.add(snapshot)
    db.commit()
    db.refresh(snapshot)
    return snapshot


@router.delete("/snapshots/{snapshot_id}", status_code=204)
def delete_snapshot(snapshot_id: int, db: Session = Depends(get_db)):
    snapshot = (
        db.query(models.NetWorthSnapshot)
        .filter(models.NetWorthSnapshot.id == snapshot_id)
        .first()
    )
    if not snapshot:
        raise HTTPException(status_code=404, detail="Snapshot not found")
    db.delete(snapshot)
    db.commit()
    return None
