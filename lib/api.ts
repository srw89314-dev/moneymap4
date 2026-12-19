import { BRIEFING_KEY, SCENARIOS_KEY } from "@/lib/wealth-tools";

// In production, set NEXT_PUBLIC_API_BASE to your deployed backend's URL
// (e.g. https://moneymap-api.onrender.com/api). Falls back to local dev.
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000/api";

const TOKEN_KEY = "mm_token";

export const authToken = {
  get: (): string | null =>
    typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null,
  set: (token: string): void => {
    if (typeof window !== "undefined") localStorage.setItem(TOKEN_KEY, token);
  },
  clear: (): void => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(BRIEFING_KEY);
      localStorage.removeItem(SCENARIOS_KEY);
    }
  },
};

// Every API call goes through this instead of calling fetch() directly, so
// the login token is automatically attached - and a 401 (bad/expired token)
// clears the stored token and bounces to the login screen in one place
// instead of needing that logic repeated at every call site.
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Render's free tier spins the backend down after 15 minutes of no traffic
// and can take 50+ seconds to wake back up. A request that hits it while
// asleep can fail outright (especially on mobile, where the browser may
// abandon a slow fetch if the tab gets backgrounded) rather than just being
// slow. Retrying a couple of times with a growing delay gives it a chance
// to finish waking up instead of surfacing a dead-end error to the user.
const WAKE_RETRY_DELAYS_MS = [4000, 10000];

async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = authToken.get();
  const doFetch = () =>
    fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

  let res: Response;
  let attempt = 0;

  while (true) {
    try {
      res = await doFetch();
      break;
    } catch (err) {
      // fetch() only throws for a network-level failure (DNS, connection
      // refused/dropped, CORS block) - never for a normal HTTP error status.
      if (attempt >= WAKE_RETRY_DELAYS_MS.length) {
        throw err;
      }
      await sleep(WAKE_RETRY_DELAYS_MS[attempt]);
      attempt += 1;
    }
  }

  if (res.status === 401 && typeof window !== "undefined") {
    authToken.clear();
    if (window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
  }
  return res;
}

export interface Debt {
  id: number;
  name: string;
  balance: number;
  interest_rate: number;
  minimum_payment: number;
  debt_type: "credit_card" | "student_loan" | "auto" | "personal" | "other";
}

export type DebtInput = Omit<Debt, "id">;

export interface PayoffMonth {
  month: number;
  total_balance: number;
}

export interface PayoffPlan {
  strategy: "snowball" | "avalanche";
  months_to_payoff: number;
  payoff_date: string;
  total_interest_paid: number;
  interest_saved_vs_minimum: number;
  timeline: PayoffMonth[];
  payoff_order: string[];
}

export interface DebtSummary {
  total_balance: number;
  total_minimum_payment: number;
  average_interest_rate: number;
  debt_freedom_score: number;
  snowball: PayoffPlan;
  avalanche: PayoffPlan;
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(body.detail || `Request failed (${res.status})`, res.status);
  }
  return res.json();
}

export interface EFTransaction {
  id: number;
  amount: number;
  note: string | null;
  transaction_date: string;
}

export interface EFMilestone {
  percent: number;
  reached: boolean;
  amount: number;
}

export interface EFSummary {
  current_balance: number;
  monthly_essential_expenses: number;
  target_months: number;
  target_amount: number;
  months_covered: number;
  percent_funded: number;
  milestones: EFMilestone[];
  recommendation: string;
  transactions: EFTransaction[];
}

export type BudgetCategoryType = "fixed" | "variable" | "subscription" | "savings";

export interface BudgetLineItem {
  id: number;
  name: string;
  category_type: BudgetCategoryType;
  planned_amount: number;
  recurring: boolean;
  recurrence_type: "fixed" | "variable" | null;
  frequency: "monthly" | null;
  due_day: number | null;
  budget_month: string;
  due_date: string | null;
  is_paid: boolean;
  actual_amount: number | null;
  paid_date: string | null;
}

export interface BudgetItemInput {
  name: string;
  category_type: BudgetCategoryType;
  planned_amount: number;
  recurring: boolean;
  recurrence_type: "fixed" | "variable";
  frequency: "monthly";
  due_day?: number;
  budget_month: string;
}

export interface BudgetItemUpdate {
  name?: string;
  planned_amount?: number;
  recurrence_type?: "fixed" | "variable";
  due_day?: number;
  is_paid?: boolean;
  actual_amount?: number;
  paid_date?: string;
}

export interface BudgetCategoryTotal {
  category_type: BudgetCategoryType;
  total: number;
  items: BudgetLineItem[];
}

export interface BudgetSummary {
  month: string;
  monthly_income: number;
  total_allocated: number;
  leftover: number;
  savings_rate: number;
  budget_score: number;
  categories: BudgetCategoryTotal[];
}

export type SavingsGoalCategory = "vacation" | "holiday" | "car" | "house" | "custom";

export interface SavingsGoalTransaction {
  id: number;
  goal_id: number;
  amount: number;
  note: string | null;
  transaction_date: string;
}

export interface SavingsGoal {
  id: number;
  name: string;
  category: SavingsGoalCategory;
  target_amount: number;
  target_date: string | null;
  current_amount: number;
  percent_complete: number;
  remaining_amount: number;
  monthly_needed: number | null;
  transactions: SavingsGoalTransaction[];
}

export type IncomeSourceType = "salary" | "side_hustle" | "bonus" | "other";
export type IncomeFrequency =
  | "weekly"
  | "biweekly"
  | "semimonthly"
  | "monthly"
  | "annual"
  | "one_time";

export interface IncomeSource {
  id: number;
  name: string;
  source_type: IncomeSourceType;
  amount: number;
  frequency: IncomeFrequency;
  is_active: boolean;
  monthly_equivalent: number;
}

export interface IncomeSummary {
  total_monthly_income: number;
  one_time_total: number;
  active_source_count: number;
  sources: IncomeSource[];
}

export type AssetCategory = "cash" | "investment" | "real_estate" | "vehicle" | "other";

export interface Asset {
  id: number;
  name: string;
  category: AssetCategory;
  value: number;
}

export interface Liability {
  id: number;
  name: string;
  balance: number;
}

export interface NetWorthSnapshot {
  id: number;
  snapshot_date: string;
  total_assets: number;
  total_liabilities: number;
  net_worth: number;
}

export interface NetWorthSummary {
  total_assets: number;
  total_liabilities: number;
  net_worth: number;
  assets: Asset[];
  liabilities: Liability[];
  snapshots: NetWorthSnapshot[];
}

export type ExpenseCategory =
  | "housing"
  | "transportation"
  | "food"
  | "entertainment"
  | "shopping"
  | "health"
  | "utilities"
  | "subscriptions"
  | "other";

export interface Expense {
  id: number;
  description: string;
  amount: number;
  category: ExpenseCategory;
  expense_date: string;
  recurring: boolean;
  recurrence_type: "fixed" | "variable" | null;
  frequency: "monthly" | null;
  due_day: number | null;
}

export interface ExpenseInput {
  description: string;
  amount: number;
  category: ExpenseCategory;
  expense_date?: string;
  recurring: boolean;
  recurrence_type: "fixed" | "variable";
  frequency: "monthly";
  due_day?: number;
}

export interface CategoryBreakdown {
  category: string;
  total: number;
}

export interface ExpenseSummary {
  month: string;
  total_spent: number;
  transaction_count: number;
  biggest_category: string | null;
  category_breakdown: CategoryBreakdown[];
  expenses: Expense[];
}

export type CalendarEventType = "bill" | "payday" | "subscription" | "renewal" | "other";
export type CalendarRecurrence = "none" | "monthly" | "annual";

export interface CalendarEvent {
  id: number;
  name: string;
  event_type: CalendarEventType;
  amount: number | null;
  due_date: string;
  recurrence: CalendarRecurrence;
  source: "calendar" | "budget";
  budget_item_id: number | null;
  is_paid: boolean;
}

export interface CalendarSummary {
  month: string;
  total_bills_due: number;
  upcoming_count: number;
  events: CalendarEvent[];
}

export type InvestmentAccountType =
  | "brokerage"
  | "401k"
  | "ira"
  | "roth_ira"
  | "crypto"
  | "other";
export type RiskLevel = "conservative" | "moderate" | "aggressive";

export interface Investment {
  id: number;
  name: string;
  account_type: InvestmentAccountType;
  current_value: number;
  cost_basis: number;
  risk_level: RiskLevel;
  gain_loss: number;
  gain_loss_percent: number;
}

export interface InvestmentAllocationSlice {
  account_type: string;
  total: number;
}

export interface GrowthPoint {
  year: number;
  value: number;
}

export interface InvestmentSummary {
  total_value: number;
  total_cost_basis: number;
  total_gain_loss: number;
  total_gain_loss_percent: number;
  risk_score: number;
  allocation: InvestmentAllocationSlice[];
  projected_growth: GrowthPoint[];
  accounts: Investment[];
}

export interface RetirementGrowthPoint {
  age: number;
  balance: number;
}

export interface RetirementSummary {
  current_age: number;
  retirement_age: number;
  years_to_retirement: number;
  current_savings: number;
  monthly_contribution: number;
  expected_annual_return: number;
  desired_annual_income: number;
  projected_balance: number;
  sustainable_annual_income: number;
  income_gap: number;
  on_track: boolean;
  readiness_score: number;
  growth_timeline: RetirementGrowthPoint[];
}

export interface FidelityStatus {
  available: boolean;
  connected: boolean;
  last_sync: string | null;
  skipped_accounts: number;
  needs_attention: boolean;
}

export const api = {
  getCapitalOneStatus: (): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/capital-one/status`).then((r) => handle(r)),
  createCapitalOneLink: (): Promise<{ link_token: string; update_mode: boolean }> =>
    apiFetch(`${API_BASE}/capital-one/link-token`, { method: "POST" }).then((r) => handle(r)),
  connectCapitalOne: (publicToken: string): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/capital-one/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ public_token: publicToken }),
    }).then((r) => handle(r)),
  syncCapitalOne: (): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/capital-one/sync`, { method: "POST" }).then((r) => handle(r)),
  listCapitalOneCards: (): Promise<{ name: string; balance: number; debt_id: number | null }[]> =>
    apiFetch(`${API_BASE}/capital-one/cards`).then((r) => handle(r)),

  getFifthThirdStatus: (): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/fifth-third/status`).then((r) => handle(r)),
  createFifthThirdLink: (): Promise<{ link_token: string; update_mode: boolean }> =>
    apiFetch(`${API_BASE}/fifth-third/link-token`, { method: "POST" }).then((r) => handle(r)),
  connectFifthThird: (publicToken: string): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/fifth-third/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ public_token: publicToken }),
    }).then((r) => handle(r)),
  syncFifthThird: (): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/fifth-third/sync`, { method: "POST" }).then((r) => handle(r)),

  getClimateFirstStatus: (): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/climate-first/status`).then((r) => handle(r)),
  createClimateFirstLink: (): Promise<{ link_token: string; update_mode: boolean }> =>
    apiFetch(`${API_BASE}/climate-first/link-token`, { method: "POST" }).then((r) => handle(r)),
  connectClimateFirst: (publicToken: string): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/climate-first/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ public_token: publicToken }),
    }).then((r) => handle(r)),
  syncClimateFirst: (): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/climate-first/sync`, { method: "POST" }).then((r) => handle(r)),

  getChaseStatus: (): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/chase/status`).then((r) => handle(r)),
  createChaseLink: (): Promise<{ link_token: string; update_mode: boolean }> =>
    apiFetch(`${API_BASE}/chase/link-token`, { method: "POST" }).then((r) => handle(r)),
  connectChase: (publicToken: string): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/chase/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ public_token: publicToken }),
    }).then((r) => handle(r)),
  syncChase: (): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/chase/sync`, { method: "POST" }).then((r) => handle(r)),

  getFidelityStatus: (): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/fidelity/status`).then((r) => handle(r)),
  createFidelityLink: (): Promise<{ link_token: string; update_mode: boolean }> =>
    apiFetch(`${API_BASE}/fidelity/link-token`, { method: "POST" }).then((r) => handle(r)),
  connectFidelity: (publicToken: string): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/fidelity/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ public_token: publicToken }),
    }).then((r) => handle(r)),
  syncFidelity: (): Promise<FidelityStatus> =>
    apiFetch(`${API_BASE}/fidelity/sync`, { method: "POST" }).then((r) => handle(r)),

  login: (password: string): Promise<{ token: string }> =>
    fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    }).then((r) => handle(r)),

  listDebts: (): Promise<Debt[]> =>
    apiFetch(`${API_BASE}/debts`).then((r) => handle(r)),

  createDebt: (debt: DebtInput): Promise<Debt> =>
    apiFetch(`${API_BASE}/debts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(debt),
    }).then((r) => handle(r)),

  updateDebt: (id: number, debt: Partial<DebtInput>): Promise<Debt> =>
    apiFetch(`${API_BASE}/debts/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(debt),
    }).then((r) => handle(r)),

  deleteDebt: (id: number): Promise<void> =>
    apiFetch(`${API_BASE}/debts/${id}`, { method: "DELETE" }).then((r) => {
      if (!r.ok) throw new Error("Failed to delete debt");
    }),

  getSummary: (extraPayment: number = 0): Promise<DebtSummary> =>
    apiFetch(`${API_BASE}/debts/summary?extra_payment=${extraPayment}`).then((r) =>
      handle(r)
    ),

  getEmergencyFundSummary: (): Promise<EFSummary> =>
    apiFetch(`${API_BASE}/emergency-fund/summary`).then((r) => handle(r)),

  updateEmergencyFundSettings: (
    monthlyExpenses: number,
    targetMonths: number
  ): Promise<void> =>
    apiFetch(`${API_BASE}/emergency-fund/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        monthly_essential_expenses: monthlyExpenses,
        target_months: targetMonths,
      }),
    }).then((r) => handle(r)),

  addEmergencyFundTransaction: (
    amount: number,
    note?: string
  ): Promise<EFTransaction> =>
    apiFetch(`${API_BASE}/emergency-fund/transactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount, note }),
    }).then((r) => handle(r)),

  updateEmergencyFundTransaction: (
    id: number,
    updates: Partial<Pick<EFTransaction, "amount" | "note" | "transaction_date">>
  ): Promise<EFTransaction> =>
    apiFetch(`${API_BASE}/emergency-fund/transactions/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).then((r) => handle(r)),

  deleteEmergencyFundTransaction: (id: number): Promise<void> =>
    apiFetch(`${API_BASE}/emergency-fund/transactions/${id}`, {
      method: "DELETE",
    }).then((r) => {
      if (!r.ok) throw new Error("Failed to delete transaction");
    }),

  getBudgetSummary: (month?: string): Promise<BudgetSummary> =>
    apiFetch(`${API_BASE}/budget/summary${month ? `?month=${month}` : ""}`).then((r) => handle(r)),

  updateBudgetSettings: (monthlyIncome: number): Promise<void> =>
    apiFetch(`${API_BASE}/budget/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monthly_income: monthlyIncome }),
    }).then((r) => handle(r)),

  addBudgetItem: (item: BudgetItemInput): Promise<BudgetLineItem> =>
    apiFetch(`${API_BASE}/budget/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    }).then((r) => handle(r)),

  updateBudgetItem: (
    id: number,
    updates: BudgetItemUpdate,
    scope: "this_month" | "future" = "this_month"
  ): Promise<BudgetLineItem> =>
    apiFetch(`${API_BASE}/budget/items/${id}?scope=${scope}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).then((r) => handle(r)),

  deleteBudgetItem: (
    id: number,
    scope: "this_month" | "future" = "this_month"
  ): Promise<void> =>
    apiFetch(`${API_BASE}/budget/items/${id}?scope=${scope}`, { method: "DELETE" }).then((r) => {
      if (!r.ok) throw new Error("Failed to delete item");
    }),

  listSavingsGoals: (): Promise<SavingsGoal[]> =>
    apiFetch(`${API_BASE}/savings-goals`).then((r) => handle(r)),

  createSavingsGoal: (
    name: string,
    category: SavingsGoalCategory,
    targetAmount: number,
    targetDate?: string
  ): Promise<SavingsGoal> =>
    apiFetch(`${API_BASE}/savings-goals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        category,
        target_amount: targetAmount,
        target_date: targetDate || null,
      }),
    }).then((r) => handle(r)),

  updateSavingsGoal: (
    id: number,
    updates: Partial<Pick<SavingsGoal, "name" | "category" | "target_amount" | "target_date">>
  ): Promise<SavingsGoal> =>
    apiFetch(`${API_BASE}/savings-goals/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).then((r) => handle(r)),

  deleteSavingsGoal: (id: number): Promise<void> =>
    apiFetch(`${API_BASE}/savings-goals/${id}`, { method: "DELETE" }).then((r) => {
      if (!r.ok) throw new Error("Failed to delete goal");
    }),

  addSavingsGoalTransaction: (
    goalId: number,
    amount: number,
    note?: string
  ): Promise<SavingsGoal> =>
    apiFetch(`${API_BASE}/savings-goals/${goalId}/transactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount, note }),
    }).then((r) => handle(r)),

  updateSavingsGoalTransaction: (
    id: number,
    updates: Partial<Pick<SavingsGoalTransaction, "amount" | "note" | "transaction_date">>
  ): Promise<SavingsGoalTransaction> =>
    apiFetch(`${API_BASE}/savings-goals/transactions/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).then((r) => handle(r)),

  deleteSavingsGoalTransaction: (id: number): Promise<void> =>
    apiFetch(`${API_BASE}/savings-goals/transactions/${id}`, { method: "DELETE" }).then((r) => {
      if (!r.ok) throw new Error("Failed to delete contribution");
    }),

  getIncomeSummary: (): Promise<IncomeSummary> =>
    apiFetch(`${API_BASE}/income/summary`).then((r) => handle(r)),

  createIncomeSource: (
    name: string,
    sourceType: IncomeSourceType,
    amount: number,
    frequency: IncomeFrequency
  ): Promise<IncomeSource> =>
    apiFetch(`${API_BASE}/income`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        source_type: sourceType,
        amount,
        frequency,
      }),
    }).then((r) => handle(r)),

  updateIncomeSource: (
    id: number,
    updates: Partial<Pick<IncomeSource, "name" | "source_type" | "amount" | "frequency" | "is_active">>
  ): Promise<IncomeSource> =>
    apiFetch(`${API_BASE}/income/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).then((r) => handle(r)),

  deleteIncomeSource: (id: number): Promise<void> =>
    apiFetch(`${API_BASE}/income/${id}`, { method: "DELETE" }).then((r) => {
      if (!r.ok) throw new Error("Failed to delete income source");
    }),

  getNetWorthSummary: (): Promise<NetWorthSummary> =>
    apiFetch(`${API_BASE}/net-worth/summary`).then((r) => handle(r)),

  createAsset: (
    name: string,
    category: AssetCategory,
    value: number
  ): Promise<Asset> =>
    apiFetch(`${API_BASE}/net-worth/assets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, category, value }),
    }).then((r) => handle(r)),

  updateAsset: (
    id: number,
    updates: Partial<Pick<Asset, "name" | "category" | "value">>
  ): Promise<Asset> =>
    apiFetch(`${API_BASE}/net-worth/assets/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).then((r) => handle(r)),

  deleteAsset: (id: number): Promise<void> =>
    apiFetch(`${API_BASE}/net-worth/assets/${id}`, { method: "DELETE" }).then((r) => {
      if (!r.ok) throw new Error("Failed to delete asset");
    }),

  logNetWorthSnapshot: (): Promise<NetWorthSnapshot> =>
    apiFetch(`${API_BASE}/net-worth/snapshot`, { method: "POST" }).then((r) =>
      handle(r)
    ),

  getExpenseSummary: (month?: string): Promise<ExpenseSummary> =>
    apiFetch(
      `${API_BASE}/expenses/summary${month ? `?month=${month}` : ""}`
    ).then((r) => handle(r)),

  createExpense: (expense: ExpenseInput): Promise<Expense> =>
    apiFetch(`${API_BASE}/expenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(expense),
    }).then((r) => handle(r)),

  updateExpense: (
    id: number,
    updates: Partial<ExpenseInput>
  ): Promise<Expense> =>
    apiFetch(`${API_BASE}/expenses/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).then((r) => handle(r)),

  deleteExpense: (id: number): Promise<void> =>
    apiFetch(`${API_BASE}/expenses/${id}`, { method: "DELETE" }).then((r) => {
      if (!r.ok) throw new Error("Failed to delete expense");
    }),

  getCalendarSummary: (month?: string): Promise<CalendarSummary> =>
    apiFetch(
      `${API_BASE}/calendar/summary${month ? `?month=${month}` : ""}`
    ).then((r) => handle(r)),

  createCalendarEvent: (
    name: string,
    eventType: CalendarEventType,
    dueDate: string,
    recurrence: CalendarRecurrence,
    amount?: number
  ): Promise<CalendarEvent> =>
    apiFetch(`${API_BASE}/calendar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        event_type: eventType,
        due_date: dueDate,
        recurrence,
        amount: amount ?? null,
      }),
    }).then((r) => handle(r)),

  updateCalendarEvent: (
    id: number,
    updates: Partial<Pick<CalendarEvent, "name" | "event_type" | "amount" | "due_date" | "recurrence">>
  ): Promise<CalendarEvent> =>
    apiFetch(`${API_BASE}/calendar/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).then((r) => handle(r)),

  deleteCalendarEvent: (id: number): Promise<void> =>
    apiFetch(`${API_BASE}/calendar/${id}`, { method: "DELETE" }).then((r) => {
      if (!r.ok) throw new Error("Failed to delete event");
    }),

  getInvestmentSummary: (
    annualReturnRate: number = 7,
    years: number = 20
  ): Promise<InvestmentSummary> =>
    apiFetch(
      `${API_BASE}/investments/summary?annual_return_rate=${annualReturnRate}&years=${years}`
    ).then((r) => handle(r)),

  createInvestment: (
    name: string,
    accountType: InvestmentAccountType,
    currentValue: number,
    costBasis: number,
    riskLevel: RiskLevel
  ): Promise<Investment> =>
    apiFetch(`${API_BASE}/investments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        account_type: accountType,
        current_value: currentValue,
        cost_basis: costBasis,
        risk_level: riskLevel,
      }),
    }).then((r) => handle(r)),

  updateInvestment: (
    id: number,
    updates: Partial<Pick<Investment, "name" | "account_type" | "current_value" | "cost_basis" | "risk_level">>
  ): Promise<Investment> =>
    apiFetch(`${API_BASE}/investments/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).then((r) => handle(r)),

  deleteInvestment: (id: number): Promise<void> =>
    apiFetch(`${API_BASE}/investments/${id}`, { method: "DELETE" }).then((r) => {
      if (!r.ok) throw new Error("Failed to delete investment");
    }),

  getRetirementSummary: (): Promise<RetirementSummary> =>
    apiFetch(`${API_BASE}/retirement/summary`).then((r) => handle(r)),

  updateRetirementSettings: (settings: {
    current_age: number;
    retirement_age: number;
    current_savings: number;
    monthly_contribution: number;
    expected_annual_return: number;
    desired_annual_income: number;
  }): Promise<void> =>
    apiFetch(`${API_BASE}/retirement/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    }).then((r) => handle(r)),

  // Downloads a full backup (every table, one CSV each, zipped) and saves
  // it through the browser like any other file download. Not JSON, so this
  // doesn't go through handle() - the response body is the zip itself.
  downloadBackup: async (): Promise<void> => {
    const res = await apiFetch(`${API_BASE}/export`);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail || `Export failed (${res.status})`);
    }
    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/);
    const filename = match ? match[1] : "moneymap-backup.zip";

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
