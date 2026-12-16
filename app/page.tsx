"use client";

import { useQuery } from "@tanstack/react-query";
import { Wallet, ShieldCheck, CreditCard, LineChart } from "lucide-react";
import { api, DebtSummary, EFSummary, BudgetSummary } from "@/lib/api";
import FinancialGradeGauge from "@/components/dashboard/FinancialGradeGauge";
import KpiCard from "@/components/dashboard/KpiCard";
import NextBestMove from "@/components/dashboard/NextBestMove";
import Link from "next/link";
import NetWorthTicker from "@/components/dashboard/NetWorthTicker";

interface NextMove {
  action: string;
  reason: string;
}

function buildNextMove(
  debt: DebtSummary | undefined,
  ef: EFSummary | undefined,
  budget: BudgetSummary | undefined
): NextMove {
  if (budget && budget.monthly_income > 0 && budget.leftover < 0) {
    return {
      action: `Trim $${Math.abs(budget.leftover).toLocaleString()} from your budget`,
      reason:
        "You're allocating more than you bring home this month — pull back on Variable Expenses or Subscriptions first.",
    };
  }

  if (debt) {
    const plan = debt.avalanche;
    return {
      action: `Put extra toward ${plan.payoff_order[0]}`,
      reason: `That's your highest-priority debt. Staying consistent saves roughly $${plan.interest_saved_vs_minimum.toLocaleString()} in interest.`,
    };
  }

  if (ef && ef.monthly_essential_expenses > 0 && ef.percent_funded < 100) {
    return {
      action: "Add to your Emergency Fund",
      reason: `You're at ${Math.round(ef.percent_funded)}% of your ${ef.target_months}-month cushion — every contribution shortens the gap.`,
    };
  }

  if (budget && budget.monthly_income > 0) {
    return {
      action: "Consider increasing your investments",
      reason:
        "Your debt, emergency fund, and budget are all in good shape — extra cash could go to work in the market.",
    };
  }

  return {
    action: "Set up your Budget",
    reason:
      "Add your income and expenses in the Budget Center to unlock personalized recommendations here.",
  };
}

function buildFinancialGrade(
  debt: DebtSummary | undefined,
  ef: EFSummary | undefined,
  budget: BudgetSummary | undefined
): number {
  const scores: number[] = [];
  if (debt) scores.push(debt.debt_freedom_score);
  if (ef && ef.monthly_essential_expenses > 0) scores.push(ef.percent_funded);
  if (budget && budget.monthly_income > 0) scores.push(budget.budget_score);
  if (scores.length === 0) return 0;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

export default function DashboardPage() {
  const { data: debt, isLoading: debtLoading } = useQuery({
    queryKey: ["debts", "summary", 200],
    queryFn: () => api.getSummary(200),
  });

  const { data: ef, isLoading: efLoading } = useQuery({
    queryKey: ["emergency-fund", "summary"],
    queryFn: api.getEmergencyFundSummary,
  });

  const { data: budget, isLoading: budgetLoading } = useQuery({
    queryKey: ["budget", "summary"],
    queryFn: () => api.getBudgetSummary(),
  });

  const { data: netWorth, isFetching: netWorthFetching, refetch: refetchNetWorth } = useQuery({
    queryKey: ["net-worth", "summary"],
    queryFn: api.getNetWorthSummary,
    refetchInterval: 60_000,
  });

  const loading = debtLoading || efLoading || budgetLoading;
  const grade = buildFinancialGrade(debt, ef, budget);
  const nextMove = buildNextMove(debt, ef, budget);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-mm-text">
          Good morning
        </h1>
        <p className="text-mm-muted text-sm mt-1">
          Here&apos;s where things stand today.
        </p>
      </div>

      <div className="space-y-2">\n        <NetWorthTicker summary={netWorth} isFetching={netWorthFetching} onRefresh={() => { void refetchNetWorth(); }} />\n        <a href="/ticker" target="_blank" rel="noopener noreferrer" className="inline-block text-xs text-brass-soft hover:underline">Open compact desktop ticker ↗</a>\n      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-mm-surface border border-mm-border rounded-card shadow-card flex flex-col items-center justify-center lg:col-span-1">
          <FinancialGradeGauge score={grade} label="Overall Financial Health" />
        </div>

        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <KpiCard
            label="Monthly Cash Flow"
            value={budget ? `$${budget.leftover.toLocaleString()}` : "—"}
            changeLabel={
              !budget || budget.monthly_income === 0
                ? "Set up your Budget"
                : budget.leftover < 0
                ? "Over budget"
                : "Unallocated"
            }
            trend={
              !budget || budget.monthly_income === 0
                ? "neutral"
                : budget.leftover < 0
                ? "down"
                : "up"
            }
            icon={Wallet}
          />
          <KpiCard
            label="Net Worth"
            value={
              netWorth && (netWorth.total_assets > 0 || netWorth.total_liabilities > 0)
                ? `$${netWorth.net_worth.toLocaleString()}`
                : "—"
            }
            changeLabel={
              netWorth && (netWorth.total_assets > 0 || netWorth.total_liabilities > 0)
                ? "Assets minus liabilities"
                : "Set up Net Worth"
            }
            trend={netWorth && netWorth.net_worth >= 0 ? "up" : "neutral"}
            icon={LineChart}
          />
          <KpiCard
            label="Emergency Fund"
            value={
              ef && ef.monthly_essential_expenses > 0
                ? `${ef.months_covered} months`
                : "—"
            }
            changeLabel={
              ef && ef.monthly_essential_expenses > 0
                ? `Target: ${ef.target_months} months`
                : "Not set up yet"
            }
            trend="neutral"
            icon={ShieldCheck}
          />
          <KpiCard
            label="Debt Remaining"
            value={debt ? `$${debt.total_balance.toLocaleString()}` : "$0"}
            changeLabel={debt ? `${debt.average_interest_rate}% avg APR` : "No debts on file"}
            trend={debt ? "down" : "neutral"}
            icon={CreditCard}
          />
        </div>
      </div>

      {!loading && !debt && !ef?.monthly_essential_expenses && !budget?.monthly_income ? (
        <div className="bg-mm-surface border border-mm-border rounded-card p-8 text-center">
          <p className="text-mm-text font-medium mb-1">
            Let&apos;s get your dashboard live
          </p>
          <p className="text-mm-muted text-sm mb-4">
            Add data in Debt Center, Emergency Fund, or Budget and this page
            fills in automatically.
          </p>
          <div className="flex justify-center gap-2">
            <Link
              href="/budget"
              className="bg-brass text-mm-bg text-sm font-medium px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors"
            >
              Start with Budget
            </Link>
          </div>
        </div>
      ) : (
        <NextBestMove action={nextMove.action} reason={nextMove.reason} />
      )}
    </div>
  );
}
