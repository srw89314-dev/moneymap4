import unittest

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker

from database import Base
import models
import schemas
from migrations import run_schema_migrations
from routers import budget, calendar


class RecurringBudgetTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.session = sessionmaker(bind=self.engine)()

    def tearDown(self):
        self.session.close()
        self.engine.dispose()

    def create_netflix(self, due_day: int = 15):
        return budget.create_item(
            schemas.BudgetLineItemCreate(
                name="Netflix",
                category_type="subscription",
                planned_amount=17.99,
                recurring=True,
                recurrence_type="fixed",
                frequency="monthly",
                due_day=due_day,
                budget_month="2026-01",
            ),
            self.session,
        )

    def test_monthly_generation_is_idempotent_and_calendar_is_linked(self):
        self.create_netflix()
        february = budget.get_summary("2026-02", self.session)
        budget.get_summary("2026-02", self.session)
        subscriptions = february["categories"][2]["items"]

        self.assertEqual(len(subscriptions), 1)
        self.assertEqual(subscriptions[0]["planned_amount"], 17.99)
        self.assertEqual(subscriptions[0]["due_date"].isoformat(), "2026-02-15")
        self.assertEqual(
            self.session.query(models.BudgetLineItem)
            .filter(models.BudgetLineItem.budget_month == "2026-02")
            .count(),
            1,
        )

        calendar_summary = calendar.get_summary("2026-02", self.session)
        netflix_events = [event for event in calendar_summary["events"] if event.name == "Netflix"]
        self.assertEqual(len(netflix_events), 1)
        self.assertEqual(netflix_events[0].source, "budget")

    def test_due_day_clamps_to_last_day_of_month(self):
        self.create_netflix(due_day=31)
        february = budget.get_summary("2026-02", self.session)
        item = february["categories"][2]["items"][0]
        self.assertEqual(item["due_date"].isoformat(), "2026-02-28")

    def test_month_only_and_future_edits_have_separate_scope(self):
        self.create_netflix()
        february = budget.get_summary("2026-02", self.session)["categories"][2]["items"][0]
        budget.update_item(
            february["id"],
            schemas.BudgetLineItemUpdate(planned_amount=19.99),
            "this_month",
            self.session,
        )
        march = budget.get_summary("2026-03", self.session)["categories"][2]["items"][0]
        self.assertEqual(march["planned_amount"], 17.99)

        budget.update_item(
            february["id"],
            schemas.BudgetLineItemUpdate(planned_amount=20.99),
            "future",
            self.session,
        )
        april = budget.get_summary("2026-04", self.session)["categories"][2]["items"][0]
        self.assertEqual(april["planned_amount"], 20.99)


class RecurringBudgetMigrationTests(unittest.TestCase):
    def test_legacy_budget_rows_are_preserved_as_recurring(self):
        engine = create_engine("sqlite:///:memory:")
        with engine.begin() as connection:
            connection.execute(
                text(
                    "CREATE TABLE budget_line_items ("
                    "id INTEGER PRIMARY KEY, name VARCHAR NOT NULL, "
                    "category_type VARCHAR NOT NULL, planned_amount FLOAT NOT NULL)"
                )
            )
            connection.execute(
                text(
                    "INSERT INTO budget_line_items (name, category_type, planned_amount) "
                    "VALUES ('Netflix', 'subscription', 17.99)"
                )
            )

        Base.metadata.create_all(engine)
        run_schema_migrations(engine)

        columns = {column["name"] for column in inspect(engine).get_columns("budget_line_items")}
        self.assertIn("series_id", columns)
        with engine.connect() as connection:
            migrated = connection.execute(
                text("SELECT series_id, budget_month, recurrence_type FROM budget_line_items")
            ).mappings().one()
            self.assertIsNotNone(migrated["series_id"])
            self.assertRegex(migrated["budget_month"], r"^\d{4}-\d{2}$")
            self.assertEqual(migrated["recurrence_type"], "fixed")
        engine.dispose()


if __name__ == "__main__":
    unittest.main()
