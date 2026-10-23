import unittest
from datetime import date

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from database import Base
import schemas
import models
from routers import calendar, emergency_fund, expenses, income, investments, net_worth, savings_goals


class EditRecordTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.db = sessionmaker(bind=self.engine)()

    def tearDown(self):
        self.db.close()
        self.engine.dispose()

    def test_expense_and_calendar_event_can_be_edited(self):
        expense = expenses.create_expense(
            schemas.ExpenseCreate(description="Groceries", amount=50, category="food"), self.db
        )
        changed_expense = expenses.update_expense(
            expense.id,
            schemas.ExpenseUpdate(description="Weekly groceries", amount=62.5, expense_date=date(2026, 10, 20)),
            self.db,
        )
        self.assertEqual(changed_expense.description, "Weekly groceries")
        self.assertEqual(changed_expense.amount, 62.5)

        event = calendar.create_event(
            schemas.CalendarEventCreate(name="Internet", amount=70, due_date=date(2026, 10, 10), recurrence="monthly"),
            self.db,
        )
        changed_event = calendar.update_event(
            event.id,
            schemas.CalendarEventUpdate(amount=75, due_date=date(2026, 10, 12)),
            self.db,
        )
        self.assertEqual(changed_event.amount, 75)
        self.assertEqual(changed_event.due_date.day, 12)

    def test_expense_can_be_made_recurring_without_counting_future_as_paid(self):
        expense = expenses.create_expense(
            schemas.ExpenseCreate(
                description="Netflix",
                amount=17.99,
                category="subscriptions",
                expense_date=date(2026, 10, 15),
            ),
            self.db,
        )
        changed = expenses.update_expense(
            expense.id,
            schemas.ExpenseUpdate(
                recurring=True,
                recurrence_type="fixed",
                frequency="monthly",
                due_day=15,
            ),
            self.db,
        )

        self.assertTrue(changed.recurring)
        self.assertEqual(changed.due_day, 15)
        october = (
            self.db.query(models.BudgetLineItem)
            .filter(models.BudgetLineItem.budget_month == "2026-10")
            .one()
        )
        self.assertTrue(october.is_paid)
        self.assertEqual(october.actual_amount, 17.99)

        from routers import budget

        november = budget.get_summary("2026-11", self.db)["categories"][2]["items"]
        self.assertEqual(len(november), 1)
        self.assertFalse(november[0]["is_paid"])
        self.assertEqual(november[0]["planned_amount"], 17.99)

    def test_income_investment_and_asset_can_be_edited(self):
        source = income.create_source(
            schemas.IncomeSourceCreate(name="Job", amount=1000, frequency="weekly"), self.db
        )
        changed_source = income.update_source(
            source.id, schemas.IncomeSourceUpdate(name="Main Job", amount=1100), self.db
        )
        self.assertEqual(changed_source.name, "Main Job")
        self.assertEqual(changed_source.amount, 1100)

        holding = investments.create_investment(
            schemas.InvestmentCreate(name="IRA", current_value=10000, cost_basis=8000), self.db
        )
        changed_holding = investments.update_investment(
            holding.id, schemas.InvestmentUpdate(current_value=10500), self.db
        )
        self.assertEqual(changed_holding.current_value, 10500)

        asset = net_worth.create_asset(
            schemas.AssetCreate(name="Checking", category="cash", value=500), self.db
        )
        changed_asset = net_worth.update_asset(
            asset.id, schemas.AssetUpdate(name="Main Checking", value=650), self.db
        )
        self.assertEqual(changed_asset.name, "Main Checking")
        self.assertEqual(changed_asset.value, 650)

    def test_goal_and_transaction_histories_can_be_edited(self):
        goal = savings_goals.create_goal(
            schemas.SavingsGoalCreate(name="Trip", target_amount=2000), self.db
        )
        changed_goal = savings_goals.update_goal(
            goal.id, schemas.SavingsGoalUpdate(name="Family Trip", target_amount=2500), self.db
        )
        self.assertEqual(changed_goal.name, "Family Trip")

        savings_goals.add_transaction(
            goal.id, schemas.SavingsGoalTransactionCreate(amount=100, note="First deposit"), self.db
        )
        txn = self.db.query(models.SavingsGoalTransaction).first()
        changed_txn = savings_goals.update_transaction(
            txn.id,
            schemas.SavingsGoalTransactionUpdate(amount=125, note="Corrected deposit", transaction_date=date(2026, 10, 21)),
            self.db,
        )
        self.assertEqual(changed_txn.amount, 125)

        emergency_txn = emergency_fund.add_transaction(
            schemas.EmergencyFundTransactionCreate(amount=200, note="Transfer"), self.db
        )
        changed_emergency_txn = emergency_fund.update_transaction(
            emergency_txn.id,
            schemas.EmergencyFundTransactionUpdate(amount=225, note="Corrected transfer"),
            self.db,
        )
        self.assertEqual(changed_emergency_txn.amount, 225)
        self.assertEqual(changed_emergency_txn.note, "Corrected transfer")


if __name__ == "__main__":
    unittest.main()
