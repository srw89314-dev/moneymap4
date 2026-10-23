from sqlalchemy import Column, Integer, String, Float, Date, Boolean, UniqueConstraint
from datetime import date
from database import Base


class EmergencyFundSettings(Base):
    """Single-row settings table: what 'fully funded' means for this user."""
    __tablename__ = "emergency_fund_settings"

    id = Column(Integer, primary_key=True, index=True)
    monthly_essential_expenses = Column(Float, nullable=False, default=0)
    target_months = Column(Integer, nullable=False, default=6)


class EmergencyFundTransaction(Base):
    __tablename__ = "emergency_fund_transactions"

    id = Column(Integer, primary_key=True, index=True)
    amount = Column(Float, nullable=False)  # positive = deposit, negative = withdrawal
    note = Column(String, nullable=True)
    transaction_date = Column(Date, nullable=False, default=date.today)


class BudgetSettings(Base):
    """Single-row settings table: monthly take-home income."""
    __tablename__ = "budget_settings"

    id = Column(Integer, primary_key=True, index=True)
    monthly_income = Column(Float, nullable=False, default=0)


class BudgetLineItem(Base):
    __tablename__ = "budget_line_items"
    __table_args__ = (
        UniqueConstraint("series_id", "budget_month", name="uq_budget_series_month"),
    )

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    category_type = Column(String, nullable=False)  # fixed, variable, subscription, savings
    planned_amount = Column(Float, nullable=False)
    series_id = Column(Integer, nullable=True, index=True)
    budget_month = Column(String, nullable=True, index=True)  # YYYY-MM
    due_date = Column(Date, nullable=True)
    recurrence_type = Column(String, nullable=True)  # fixed, variable
    is_paid = Column(Boolean, nullable=False, default=False)
    actual_amount = Column(Float, nullable=True)
    paid_date = Column(Date, nullable=True)
    is_skipped = Column(Boolean, nullable=False, default=False)


class BudgetRecurringSeries(Base):
    __tablename__ = "budget_recurring_series"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    category_type = Column(String, nullable=False)
    planned_amount = Column(Float, nullable=False)
    recurrence_type = Column(String, nullable=False, default="fixed")
    frequency = Column(String, nullable=False, default="monthly")
    due_day = Column(Integer, nullable=True)
    start_month = Column(String, nullable=False)  # YYYY-MM
    end_month = Column(String, nullable=True)  # YYYY-MM, inclusive


class SavingsGoal(Base):
    __tablename__ = "savings_goals"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False, default="custom")  # vacation, holiday, car, house, custom
    target_amount = Column(Float, nullable=False)
    target_date = Column(Date, nullable=True)


class SavingsGoalTransaction(Base):
    __tablename__ = "savings_goal_transactions"

    id = Column(Integer, primary_key=True, index=True)
    goal_id = Column(Integer, nullable=False, index=True)
    amount = Column(Float, nullable=False)  # positive = deposit, negative = withdrawal
    note = Column(String, nullable=True)
    transaction_date = Column(Date, nullable=False, default=date.today)


class IncomeSource(Base):
    __tablename__ = "income_sources"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    source_type = Column(String, nullable=False, default="salary")  # salary, side_hustle, bonus, other
    amount = Column(Float, nullable=False)
    frequency = Column(String, nullable=False, default="monthly")  # weekly, biweekly, semimonthly, monthly, annual, one_time
    is_active = Column(Boolean, nullable=False, default=True)


class RetirementSettings(Base):
    """Single-row settings table for the retirement calculator."""
    __tablename__ = "retirement_settings"

    id = Column(Integer, primary_key=True, index=True)
    current_age = Column(Integer, nullable=False, default=30)
    retirement_age = Column(Integer, nullable=False, default=65)
    current_savings = Column(Float, nullable=False, default=0)
    monthly_contribution = Column(Float, nullable=False, default=0)
    expected_annual_return = Column(Float, nullable=False, default=7.0)  # percent
    desired_annual_income = Column(Float, nullable=False, default=0)


class Investment(Base):
    __tablename__ = "investments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    account_type = Column(String, nullable=False, default="brokerage")  # brokerage, 401k, ira, roth_ira, crypto, other
    current_value = Column(Float, nullable=False)
    cost_basis = Column(Float, nullable=False, default=0)
    risk_level = Column(String, nullable=False, default="moderate")  # conservative, moderate, aggressive


class CalendarEvent(Base):
    __tablename__ = "calendar_events"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    event_type = Column(String, nullable=False, default="bill")  # bill, payday, subscription, renewal, other
    amount = Column(Float, nullable=True)
    due_date = Column(Date, nullable=False)
    recurrence = Column(String, nullable=False, default="none")  # none, monthly, annual


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    description = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    category = Column(String, nullable=False, default="other")
    expense_date = Column(Date, nullable=False, default=date.today)
    # When present, this actual transaction is the paid occurrence of a
    # recurring budget series. Future occurrences remain planned, not spent.
    budget_series_id = Column(Integer, nullable=True, index=True)


class Asset(Base):
    __tablename__ = "assets"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False, default="other")  # cash, investment, real_estate, vehicle, other
    value = Column(Float, nullable=False)


class NetWorthSnapshot(Base):
    __tablename__ = "net_worth_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    snapshot_date = Column(Date, nullable=False, default=date.today)
    total_assets = Column(Float, nullable=False)
    total_liabilities = Column(Float, nullable=False)
    net_worth = Column(Float, nullable=False)


class Debt(Base):
    __tablename__ = "debts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    balance = Column(Float, nullable=False)
    interest_rate = Column(Float, nullable=False)  # APR as a percentage, e.g. 22.9
    minimum_payment = Column(Float, nullable=False)
    debt_type = Column(String, default="credit_card")  # credit_card, student_loan, auto, personal, other
