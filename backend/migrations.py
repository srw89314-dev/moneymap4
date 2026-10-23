"""Small, additive schema upgrades for existing MoneyMap databases.

MoneyMap predates a migration framework. These statements only add columns
and backfill old budget rows; they never drop tables or data.
"""
from datetime import date

from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine


def _month_key(value: date) -> str:
    return f"{value.year:04d}-{value.month:02d}"


def run_schema_migrations(engine: Engine) -> None:
    inspector = inspect(engine)
    if "budget_line_items" not in inspector.get_table_names():
        return

    columns = {column["name"] for column in inspector.get_columns("budget_line_items")}
    dialect = engine.dialect.name
    boolean_type = "BOOLEAN" if dialect == "postgresql" else "INTEGER"
    false_value = "FALSE" if dialect == "postgresql" else "0"
    additions = {
        "series_id": "INTEGER",
        "budget_month": "VARCHAR",
        "due_date": "DATE",
        "recurrence_type": "VARCHAR",
        "is_paid": f"{boolean_type} NOT NULL DEFAULT {false_value}",
        "actual_amount": "FLOAT",
        "paid_date": "DATE",
        "is_skipped": f"{boolean_type} NOT NULL DEFAULT {false_value}",
    }

    with engine.begin() as connection:
        for name, sql_type in additions.items():
            if name not in columns:
                connection.execute(
                    text(f"ALTER TABLE budget_line_items ADD COLUMN {name} {sql_type}")
                )
        connection.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS uq_budget_series_month_idx "
                "ON budget_line_items (series_id, budget_month)"
            )
        )

        # Old budget rows behaved like monthly items. Convert them to explicit
        # recurring series so the upgrade preserves what the user sees today.
        legacy_rows = connection.execute(
            text(
                "SELECT id, name, category_type, planned_amount "
                "FROM budget_line_items WHERE series_id IS NULL AND budget_month IS NULL"
            )
        ).mappings().all()
        current_month = _month_key(date.today())
        for row in legacy_rows:
            recurrence_type = "variable" if row["category_type"] == "variable" else "fixed"
            result = connection.execute(
                text(
                    "INSERT INTO budget_recurring_series "
                    "(name, category_type, planned_amount, recurrence_type, frequency, start_month) "
                    "VALUES (:name, :category_type, :planned_amount, :recurrence_type, 'monthly', :start_month) "
                    "RETURNING id"
                ),
                {**row, "recurrence_type": recurrence_type, "start_month": current_month},
            )
            series_id = result.scalar_one()
            connection.execute(
                text(
                    "UPDATE budget_line_items SET series_id=:series_id, budget_month=:budget_month, "
                    "recurrence_type=:recurrence_type WHERE id=:id"
                ),
                {
                    "series_id": series_id,
                    "budget_month": current_month,
                    "recurrence_type": recurrence_type,
                    "id": row["id"],
                },
            )

    # Expenses can optionally point at the recurring budget series that they
    # paid. This is additive and leaves every existing expense untouched.
    inspector = inspect(engine)
    if "expenses" in inspector.get_table_names():
        expense_columns = {
            column["name"] for column in inspector.get_columns("expenses")
        }
        if "budget_series_id" not in expense_columns:
            with engine.begin() as connection:
                connection.execute(
                    text("ALTER TABLE expenses ADD COLUMN budget_series_id INTEGER")
                )
                connection.execute(
                    text(
                        "CREATE INDEX IF NOT EXISTS ix_expenses_budget_series_id "
                        "ON expenses (budget_series_id)"
                    )
                )
