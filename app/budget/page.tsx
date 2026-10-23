"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Wallet, Home, ShoppingBag, Repeat, PiggyBank, Gauge } from "lucide-react";
import { api, BudgetCategoryType, BudgetItemInput, BudgetItemUpdate } from "@/lib/api";
import KpiCard from "@/components/dashboard/KpiCard";
import IncomeModal from "@/components/budget/IncomeModal";
import CategorySection from "@/components/budget/CategorySection";
import AllocationDonut from "@/components/budget/AllocationDonut";
import MonthSelector from "@/components/expenses/MonthSelector";

function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const CATEGORY_ICONS: Record<BudgetCategoryType, typeof Home> = {
  fixed: Home,
  variable: ShoppingBag,
  subscription: Repeat,
  savings: PiggyBank,
};

export default function BudgetPage() {
  const queryClient = useQueryClient();
  const [showIncomeModal, setShowIncomeModal] = useState(false);
  const [month, setMonth] = useState(currentMonth());

  const { data: summary, error } = useQuery({
    queryKey: ["budget", "summary", month],
    queryFn: () => api.getBudgetSummary(month),
  });

  useEffect(() => {
    if (summary && summary.monthly_income === 0) setShowIncomeModal(true);
  }, [summary]);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["budget", "summary"] });

  const incomeMutation = useMutation({
    mutationFn: (income: number) => api.updateBudgetSettings(income),
    onSuccess: invalidate,
  });

  const addItemMutation = useMutation({
    mutationFn: ({
      item,
    }: {
      item: BudgetItemInput;
    }) => api.addBudgetItem(item),
    onSuccess: invalidate,
  });

  const updateItemMutation = useMutation({
    mutationFn: ({
      id,
      updates,
      scope,
    }: {
      id: number;
      updates: BudgetItemUpdate;
      scope: "this_month" | "future";
    }) => api.updateBudgetItem(id, updates, scope),
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ["calendar", "summary"] });
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: ({ id, scope }: { id: number; scope: "this_month" | "future" }) =>
      api.deleteBudgetItem(id, scope),
    onSuccess: invalidate,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-mm-text">
            Budget Center
          </h1>
          <p className="text-mm-muted text-sm mt-1">
            Give every dollar a job.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <MonthSelector month={month} onChange={setMonth} />
          <button
            onClick={() => setShowIncomeModal(true)}
            className="flex items-center gap-1.5 bg-mm-surface border border-mm-border text-sm text-mm-text px-3 py-2 rounded-lg hover:border-brass/40 transition-colors"
          >
            <Wallet size={15} />
            {summary && summary.monthly_income > 0
              ? `$${summary.monthly_income.toLocaleString()}/mo`
              : "Set Income"}
          </button>
        </div>
      </div>

      {error instanceof Error && (
        <div className="bg-negative/10 border border-negative/30 text-negative text-sm rounded-lg px-4 py-3">
          {error.message}
        </div>
      )}

      {summary && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Monthly Income"
              value={`$${summary.monthly_income.toLocaleString()}`}
              icon={Wallet}
            />
            <KpiCard
              label="Total Allocated"
              value={`$${summary.total_allocated.toLocaleString()}`}
              icon={Gauge}
            />
            <KpiCard
              label="Leftover Cash"
              value={`$${summary.leftover.toLocaleString()}`}
              changeLabel={summary.leftover < 0 ? "Over budget" : "Unallocated"}
              trend={summary.leftover < 0 ? "down" : "neutral"}
              icon={PiggyBank}
            />
            <KpiCard
              label="Savings Rate"
              value={`${summary.savings_rate}%`}
              changeLabel={`Budget Score: ${summary.budget_score}/100`}
              trend={summary.savings_rate >= 20 ? "up" : "neutral"}
              icon={Repeat}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card lg:col-span-1 flex flex-col justify-center">
              <p className="font-display font-semibold text-sm text-mm-text mb-1">
                Allocation
              </p>
              <p className="text-xs text-mm-muted mb-2">
                Where your income is going
              </p>
              <AllocationDonut
                categories={summary.categories}
                leftover={summary.leftover}
              />
            </div>

            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {summary.categories.map((cat) => (
                <CategorySection
                  key={cat.category_type}
                  categoryType={cat.category_type}
                  icon={CATEGORY_ICONS[cat.category_type]}
                  items={cat.items}
                  total={cat.total}
                  budgetMonth={month}
                  onAdd={async (item) => {
                    await addItemMutation.mutateAsync({
                      item,
                    });
                  }}
                  onUpdate={async (id, updates, scope) => {
                    await updateItemMutation.mutateAsync({ id, updates, scope });
                  }}
                  onDelete={(id, scope) => deleteItemMutation.mutate({ id, scope })}
                />
              ))}
            </div>
          </div>
        </>
      )}

      {showIncomeModal && summary && (
        <IncomeModal
          currentIncome={summary.monthly_income}
          onClose={() => setShowIncomeModal(false)}
          onSave={async (income) => {
            await incomeMutation.mutateAsync(income);
          }}
        />
      )}
    </div>
  );
}
