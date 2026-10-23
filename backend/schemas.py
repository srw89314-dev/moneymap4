from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import date


EXPENSE_CATEGORIES = Literal[
    "housing",
    "transportation",
    "food",
    "entertainment",
    "shopping",
    "health",
    "utilities",
    "subscriptions",
    "other",
]


class RetirementSettingsUpdate(BaseModel):
    current_age: int = Field(ge=16, le=100)
    retirement_age: int = Field(ge=16, le=100)
    current_savings: float = Field(ge=0)
    monthly_contribution: float = Field(ge=0)
    expected_annual_return: float = Field(ge=0, le=30)
    desired_annual_income: float = Field(ge=0)


class RetirementGrowthPoint(BaseModel):
    age: int
    balance: float


class RetirementSummary(BaseModel):
    current_age: int
    retirement_age: int
    years_to_retirement: int
    current_savings: float
    monthly_contribution: float
    expected_annual_return: float
    desired_annual_income: float
    projected_balance: float
    sustainable_annual_income: float
    income_gap: float
    on_track: bool
    readiness_score: int
    growth_timeline: list[RetirementGrowthPoint]


class InvestmentCreate(BaseModel):
    name: str
    account_type: Literal["brokerage", "401k", "ira", "roth_ira", "crypto", "other"] = "brokerage"
    current_value: float = Field(ge=0)
    cost_basis: float = Field(ge=0, default=0)
    risk_level: Literal["conservative", "moderate", "aggressive"] = "moderate"


class InvestmentUpdate(BaseModel):
    name: Optional[str] = None
    account_type: Optional[str] = None
    current_value: Optional[float] = Field(default=None, ge=0)
    cost_basis: Optional[float] = Field(default=None, ge=0)
    risk_level: Optional[str] = None


class InvestmentOut(BaseModel):
    id: int
    name: str
    account_type: str
    current_value: float
    cost_basis: float
    risk_level: str
    gain_loss: float
    gain_loss_percent: float

    class Config:
        from_attributes = True


class AllocationSlice(BaseModel):
    account_type: str
    total: float


class GrowthPoint(BaseModel):
    year: int
    value: float


class InvestmentSummary(BaseModel):
    total_value: float
    total_cost_basis: float
    total_gain_loss: float
    total_gain_loss_percent: float
    risk_score: int
    allocation: list[AllocationSlice]
    projected_growth: list[GrowthPoint]
    accounts: list[InvestmentOut]


class CalendarEventCreate(BaseModel):
    name: str
    event_type: Literal["bill", "payday", "subscription", "renewal", "other"] = "bill"
    amount: Optional[float] = None
    due_date: date
    recurrence: Literal["none", "monthly", "annual"] = "none"


class CalendarEventUpdate(BaseModel):
    name: Optional[str] = None
    event_type: Optional[Literal["bill", "payday", "subscription", "renewal", "other"]] = None
    amount: Optional[float] = None
    due_date: Optional[date] = None
    recurrence: Optional[Literal["none", "monthly", "annual"]] = None


class CalendarEventOut(BaseModel):
    id: int
    name: str
    event_type: str
    amount: Optional[float]
    due_date: date  # the specific occurrence date within the requested month
    recurrence: str
    source: Literal["calendar", "budget"] = "calendar"
    budget_item_id: Optional[int] = None
    is_paid: bool = False

    class Config:
        from_attributes = True


class CalendarSummary(BaseModel):
    month: str
    total_bills_due: float
    upcoming_count: int
    events: list[CalendarEventOut]


class ExpenseCreate(BaseModel):
    description: str
    amount: float = Field(gt=0)
    category: EXPENSE_CATEGORIES = "other"
    expense_date: Optional[date] = None
    recurring: bool = False
    recurrence_type: Literal["fixed", "variable"] = "fixed"
    frequency: Literal["monthly"] = "monthly"
    due_day: Optional[int] = Field(default=None, ge=1, le=31)


class ExpenseUpdate(BaseModel):
    description: Optional[str] = None
    amount: Optional[float] = Field(default=None, gt=0)
    category: Optional[EXPENSE_CATEGORIES] = None
    expense_date: Optional[date] = None
    recurring: Optional[bool] = None
    recurrence_type: Optional[Literal["fixed", "variable"]] = None
    frequency: Optional[Literal["monthly"]] = None
    due_day: Optional[int] = Field(default=None, ge=1, le=31)


class ExpenseOut(BaseModel):
    id: int
    description: str
    amount: float
    category: str
    expense_date: date
    recurring: bool = False
    recurrence_type: Optional[str] = None
    frequency: Optional[str] = None
    due_day: Optional[int] = None

    class Config:
        from_attributes = True


class CategoryBreakdown(BaseModel):
    category: str
    total: float


class ExpenseSummary(BaseModel):
    month: str  # "YYYY-MM"
    total_spent: float
    transaction_count: int
    biggest_category: Optional[str]
    category_breakdown: list[CategoryBreakdown]
    expenses: list[ExpenseOut]


class AssetCreate(BaseModel):
    name: str
    category: Literal["cash", "investment", "real_estate", "vehicle", "other"] = "other"
    value: float = Field(ge=0)


class AssetUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    value: Optional[float] = Field(default=None, ge=0)


class AssetOut(BaseModel):
    id: int
    name: str
    category: str
    value: float

    class Config:
        from_attributes = True


class LiabilityOut(BaseModel):
    id: int
    name: str
    balance: float


class NetWorthSnapshotOut(BaseModel):
    id: int
    snapshot_date: date
    total_assets: float
    total_liabilities: float
    net_worth: float

    class Config:
        from_attributes = True


class NetWorthSummary(BaseModel):
    total_assets: float
    total_liabilities: float
    net_worth: float
    assets: list[AssetOut]
    liabilities: list[LiabilityOut]
    snapshots: list[NetWorthSnapshotOut]


class IncomeSourceCreate(BaseModel):
    name: str
    source_type: Literal["salary", "side_hustle", "bonus", "other"] = "salary"
    amount: float = Field(gt=0)
    frequency: Literal["weekly", "biweekly", "semimonthly", "monthly", "annual", "one_time"] = "monthly"
    is_active: bool = True


class IncomeSourceUpdate(BaseModel):
    name: Optional[str] = None
    source_type: Optional[str] = None
    amount: Optional[float] = Field(default=None, gt=0)
    frequency: Optional[str] = None
    is_active: Optional[bool] = None


class IncomeSourceOut(BaseModel):
    id: int
    name: str
    source_type: str
    amount: float
    frequency: str
    is_active: bool
    monthly_equivalent: float

    class Config:
        from_attributes = True


class IncomeSummary(BaseModel):
    total_monthly_income: float
    one_time_total: float
    active_source_count: int
    sources: list[IncomeSourceOut]


class SavingsGoalCreate(BaseModel):
    name: str
    category: Literal["vacation", "holiday", "car", "house", "custom"] = "custom"
    target_amount: float = Field(gt=0)
    target_date: Optional[date] = None


class SavingsGoalUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    target_amount: Optional[float] = Field(default=None, gt=0)
    target_date: Optional[date] = None


class SavingsGoalTransactionCreate(BaseModel):
    amount: float
    note: Optional[str] = None
    transaction_date: Optional[date] = None


class SavingsGoalTransactionUpdate(BaseModel):
    amount: Optional[float] = None
    note: Optional[str] = None
    transaction_date: Optional[date] = None


class SavingsGoalTransactionOut(BaseModel):
    id: int
    goal_id: int
    amount: float
    note: Optional[str]
    transaction_date: date

    class Config:
        from_attributes = True


class SavingsGoalOut(BaseModel):
    id: int
    name: str
    category: str
    target_amount: float
    target_date: Optional[date]
    current_amount: float
    percent_complete: float
    remaining_amount: float
    monthly_needed: Optional[float]
    transactions: list[SavingsGoalTransactionOut]


class BudgetSettingsUpdate(BaseModel):
    monthly_income: float = Field(ge=0)


class BudgetLineItemCreate(BaseModel):
    name: str
    category_type: Literal["fixed", "variable", "subscription", "savings"]
    planned_amount: float = Field(ge=0)
    recurring: bool = False
    recurrence_type: Literal["fixed", "variable"] = "fixed"
    frequency: Literal["monthly"] = "monthly"
    due_day: Optional[int] = Field(default=None, ge=1, le=31)
    budget_month: Optional[str] = None


class BudgetLineItemUpdate(BaseModel):
    name: Optional[str] = None
    planned_amount: Optional[float] = Field(default=None, ge=0)
    recurrence_type: Optional[Literal["fixed", "variable"]] = None
    due_day: Optional[int] = Field(default=None, ge=1, le=31)
    is_paid: Optional[bool] = None
    actual_amount: Optional[float] = Field(default=None, ge=0)
    paid_date: Optional[date] = None


class BudgetLineItemOut(BaseModel):
    id: int
    name: str
    category_type: str
    planned_amount: float
    recurring: bool
    recurrence_type: Optional[str]
    frequency: Optional[str]
    due_day: Optional[int]
    budget_month: str
    due_date: Optional[date]
    is_paid: bool
    actual_amount: Optional[float]
    paid_date: Optional[date]


class CategoryTotal(BaseModel):
    category_type: str
    total: float
    items: list[BudgetLineItemOut]


class BudgetSummary(BaseModel):
    month: str
    monthly_income: float
    total_allocated: float
    leftover: float
    savings_rate: float
    budget_score: int
    categories: list[CategoryTotal]


class EmergencyFundSettingsUpdate(BaseModel):
    monthly_essential_expenses: float = Field(ge=0)
    target_months: int = Field(ge=1, le=24)


class EmergencyFundTransactionCreate(BaseModel):
    amount: float  # positive = deposit, negative = withdrawal
    note: Optional[str] = None
    transaction_date: Optional[date] = None


class EmergencyFundTransactionUpdate(BaseModel):
    amount: Optional[float] = None
    note: Optional[str] = None
    transaction_date: Optional[date] = None


class EmergencyFundTransactionOut(BaseModel):
    id: int
    amount: float
    note: Optional[str]
    transaction_date: date

    class Config:
        from_attributes = True


class Milestone(BaseModel):
    percent: int
    reached: bool
    amount: float


class EmergencyFundSummary(BaseModel):
    current_balance: float
    monthly_essential_expenses: float
    target_months: int
    target_amount: float
    months_covered: float
    percent_funded: float
    milestones: list[Milestone]
    recommendation: str
    transactions: list[EmergencyFundTransactionOut]


class DebtBase(BaseModel):
    name: str
    balance: float = Field(gt=0)
    interest_rate: float = Field(ge=0)
    minimum_payment: float = Field(gt=0)
    debt_type: Literal["credit_card", "student_loan", "auto", "personal", "other"] = "credit_card"


class DebtCreate(DebtBase):
    pass


class DebtUpdate(BaseModel):
    name: Optional[str] = None
    balance: Optional[float] = None
    interest_rate: Optional[float] = None
    minimum_payment: Optional[float] = None
    debt_type: Optional[str] = None


class DebtOut(DebtBase):
    id: int

    class Config:
        from_attributes = True


class PayoffMonth(BaseModel):
    month: int
    total_balance: float


class PayoffPlan(BaseModel):
    strategy: Literal["snowball", "avalanche"]
    months_to_payoff: int
    payoff_date: str
    total_interest_paid: float
    interest_saved_vs_minimum: float
    timeline: list[PayoffMonth]
    payoff_order: list[str]


class DebtSummary(BaseModel):
    total_balance: float
    total_minimum_payment: float
    average_interest_rate: float
    debt_freedom_score: int
    snowball: PayoffPlan
    avalanche: PayoffPlan
