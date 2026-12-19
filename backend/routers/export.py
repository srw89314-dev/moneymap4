"""
Full-data backup export. Read-only - never modifies anything.

Downloads every table as a zip of CSV files (one file per module), so the
user always has a portable, human-readable copy of everything in MoneyMap
that opens fine in Excel/Google Sheets/Numbers, independent of whatever
database happens to be running behind the app.
"""
import csv
import io
import zipfile
from datetime import datetime

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from database import SessionLocal
import models
from routers.capital_one import CapitalOneCard

router = APIRouter(prefix="/api/export", tags=["export"])

# (filename inside the zip, model). Order roughly matches the sidebar nav so
# the zip contents read naturally.
_EXPORT_MODELS = [
    ("debts", models.Debt),
    ("emergency_fund_settings", models.EmergencyFundSettings),
    ("emergency_fund_transactions", models.EmergencyFundTransaction),
    ("budget_settings", models.BudgetSettings),
    ("budget_line_items", models.BudgetLineItem),
    ("budget_recurring_series", models.BudgetRecurringSeries),
    ("savings_goals", models.SavingsGoal),
    ("savings_goal_transactions", models.SavingsGoalTransaction),
    ("income_sources", models.IncomeSource),
    ("assets", models.Asset),
    ("net_worth_snapshots", models.NetWorthSnapshot),
    ("expenses", models.Expense),
    ("calendar_events", models.CalendarEvent),
    ("investments", models.Investment),
    ("retirement_settings", models.RetirementSettings),
]


def _columns(model) -> list[str]:
    return [c.name for c in model.__table__.columns]


def _rows_to_csv(rows, columns: list[str]) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(columns)
    for row in rows:
        writer.writerow([getattr(row, col) for col in columns])
    return buf.getvalue()


@router.get("")
def export_all_data():
    db = SessionLocal()
    try:
        zip_buffer = io.BytesIO()
        with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
            for filename, model in _EXPORT_MODELS:
                columns = _columns(model)
                rows = db.query(model).all()
                zf.writestr(f"{filename}.csv", _rows_to_csv(rows, columns))
            linked_cards = db.query(CapitalOneCard).all()
            zf.writestr("capital_one_balances.csv", _rows_to_csv(linked_cards, ["name", "balance"]))
    finally:
        db.close()

    zip_buffer.seek(0)
    timestamp = datetime.now().strftime("%Y-%m-%d")
    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={
            "Content-Disposition": f'attachment; filename="moneymap-backup-{timestamp}.zip"'
        },
    )
