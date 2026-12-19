"use client";

import { useQuery } from "@tanstack/react-query";
import { Wallet, ShieldCheck, CreditCard } from "lucide-react";
import { api, ApiError, DebtSummary, EFSummary, BudgetSummary } from "@/lib/api";
import { netWorthSummaryQuery } from "@/lib/net-worth-query";
import FinancialGradeGauge from "@/components/dashboard/FinancialGradeGauge";
import KpiCard from "@/components/dashboard/KpiCard";
import NextBestMove from "@/components/dashboard/NextBestMove";
import Link from "next/link";
import WealthBriefing from "@/components/dashboard/WealthBriefing";
import WarRoom from "@/components/dashboard/WarRoom";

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
        "You're allocating more than you bring home this month - pull back on Variable Expenses or Subscriptions first.",
    };
  }

  if (debt?.avalanche.payoff_order.length) {
    const plan = debt.avalanche;
    return {
      action: `Put extra toward ${plan.payoff_order[0]}`,
      reason: `That's your highest-priority debt. Staying consistent saves roughly $${plan.interest_saved_vs_minimum.toLocaleString()} in interest.`,
    };
  }

  if (ef && ef.monthly_essential_expenses > 0 && ef.percent_funded < 100) {
    return {
      action: "Add to your Emergency Fund",
      reason: `You're at ${Math.round(ef.percent_funded)}% of your ${ef.target_months}-month cushion - every contribution shortens the gap.`,
    };
  }

  if (budget && budget.monthly_income > 0) {
    return {
      action: "Consider increasing your investments",
      reason:
        "Your debt, emergency fund, and budget are all in good shape - extra cash could go to work in the market.",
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
  const { data: debt, isPending: debtLoading, error: debtError, refetch: refetchDebt } = useQuery({
    queryKey: ["debts", "summary", 200],
    queryFn: () => api.getSummary(200),
  });

  const { data: ef, isPending: efLoading, isError: efError, refetch: refetchEf } = useQuery({
    queryKey: ["emergency-fund", "summary"],
    queryFn: api.getEmergencyFundSummary,
  });

  const { data: budget, isPending: budgetLoading, isError: budgetError, refetch: refetchBudget } = useQuery({
    queryKey: ["budget", "summary"],
    queryFn: () => api.getBudgetSummary(),
  });

  const { data: netWorth, dataUpdatedAt, isFetching: netWorthFetching, isError: netWorthError, refetch: refetchNetWorth } = useQuery({
    ...netWorthSummaryQuery,
    refetchInterval: 60_000,
  });

  const loading = debtLoading || efLoading || budgetLoading;
  const noDebts = debtError instanceof ApiError && debtError.status === 404;
  const failed = (!!debtError && !noDebts) || efError || budgetError;
  const hasData = !!(debt || ef?.monthly_essential_expenses || budget?.monthly_income);
  const retryDetails = () => {
    if (debtError && !noDebts) void refetchDebt();
    if (efError) void refetchEf();
    if (budgetError) void refetchBudget();
  };
  const grade = buildFinancialGrade(debt, ef, budget);
  const nextMove = buildNextMove(debt, ef, budget);

  return (
    <div className="space-y-6">
      <WealthBriefing
        summary={netWorth}
        updatedAt={dataUpdatedAt}
        fetching={netWorthFetching}
        failed={netWorthError}
        warRoomReady={!!netWorth && !!ef}
        refresh={() => { void refetchNetWorth(); }}
      />

      {netWorth && ef && <WarRoom ef={ef} assets={netWorth.assets} />}

      {loading ? (
        netWorth && <p role="status" className="px-2 py-3 text-sm text-mm-muted">Loading your budget, debt and emergency fund.</p>
      ) : failed ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-mm-border bg-mm-surface p-5">
          <p role="status" className="text-sm text-mm-text">Some dashboard details are unavailable.</p>
          <button type="button" onClick={retryDetails} className="text-sm font-semibold text-brass-soft hover:underline">Retry dashboard details</button>
        </div>
      ) : hasData ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-mm-surface border border-mm-border rounded-card shadow-card flex flex-col items-center justify-center lg:col-span-1">
              <FinancialGradeGauge score={grade} label="Overall Financial Health" />
            </div>

            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCard
                label="Monthly Cash Flow"
                value={budget ? `$${budget.leftover.toLocaleString()}` : "-"}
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
                label="Emergency Fund"
                value={
                  ef && ef.monthly_essential_expenses > 0
                    ? `${ef.months_covered} months`
                    : "-"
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
          <NextBestMove action={nextMove.action} reason={nextMove.reason} />
        </>
      ) : (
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
      )}
    </div>
  );
}
