import type { Debt, NetWorthSummary } from "@/lib/api";

export const BRIEFING_KEY = "mm-wealth-briefing-v1";
export const SCENARIOS_KEY = "mm-war-room-v1";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (value: number) => currency.format(value);
export const signedMoney = (value: number) => `${value >= 0 ? "+" : "-"}${money(Math.abs(value))}`;

export interface BalanceFrame {
  at: number;
  net: number;
  cash: number;
  investments: number;
  other: number;
  liabilities: number;
}

export function readBriefing(): BalanceFrame | null {
  try {
    const frame = JSON.parse(localStorage.getItem(BRIEFING_KEY) ?? "null");
    const fields = ["at", "net", "cash", "investments", "other", "liabilities"];
    return frame && fields.every((field) => Number.isFinite(frame[field])) ? frame : null;
  } catch {
    return null;
  }
}

export function balanceFrame(summary: NetWorthSummary, at: number): BalanceFrame {
  const cash = summary.assets.filter((asset) => asset.category === "cash").reduce((sum, asset) => sum + asset.value, 0);
  const investments = summary.assets.filter((asset) => asset.category === "investment").reduce((sum, asset) => sum + asset.value, 0);
  return {
    at,
    net: summary.net_worth,
    cash,
    investments,
    other: summary.total_assets - cash - investments,
    liabilities: summary.total_liabilities,
  };
}

export function payoff(debt: Debt, extra: number) {
  const rate = Math.max(0, debt.interest_rate) / 1200;
  const payment = Math.max(0, debt.minimum_payment) + Math.max(0, extra);
  let balance = Math.max(0, debt.balance);
  let interest = 0;
  let months = 0;
  while (balance > 0.005 && months < 1200) {
    const charge = Math.round(balance * rate * 100) / 100;
    if (payment <= charge) return null;
    interest += charge;
    balance = Math.max(0, Math.round((balance + charge - payment) * 100) / 100);
    months += 1;
  }
  return balance <= 0.005 ? { months, interest } : null;
}

export function monthsToGoal(balance: number, goal: number, monthly: number) {
  const remaining = Math.max(0, goal - balance);
  if (remaining === 0) return 0;
  return monthly > 0 ? Math.ceil(remaining / monthly) : null;
}

export function duration(months: number | null) {
  if (months === null) return "No payoff estimate";
  if (months === 0) return "Already reached";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const yearLabel = years ? `${years} yr` : "";
  const monthLabel = rest ? `${rest} mo` : "";
  return [yearLabel, monthLabel].filter(Boolean).join(" ");
}
