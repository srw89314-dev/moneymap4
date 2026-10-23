"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Receipt, TrendingUp, Layers } from "lucide-react";
import { api, Expense, ExpenseCategory } from "@/lib/api";
import KpiCard from "@/components/dashboard/KpiCard";
import MonthSelector from "@/components/expenses/MonthSelector";
import AddExpenseModal from "@/components/expenses/AddExpenseModal";
import CategoryBreakdownChart from "@/components/expenses/CategoryBreakdownChart";
import ExpenseList from "@/components/expenses/ExpenseList";

const CATEGORY_LABELS: Record<string, string> = {
  housing: "Housing",
  transportation: "Transportation",
  food: "Food",
  entertainment: "Entertainment",
  shopping: "Shopping",
  health: "Health",
  utilities: "Utilities",
  subscriptions: "Subscriptions",
  other: "Other",
};

function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function ExpensesPage() {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(currentMonth());
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const { data: summary, error } = useQuery({
    queryKey: ["expenses", "summary", month],
    queryFn: () => api.getExpenseSummary(month),
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["expenses", "summary"] });

  const addMutation = useMutation({
    mutationFn: ({
      description,
      amount,
      category,
      date,
    }: {
      description: string;
      amount: number;
      category: ExpenseCategory;
      date?: string;
    }) => api.createExpense(description, amount, category, date),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteExpense(id),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, description, amount, category, date }: { id: number; description: string; amount: number; category: ExpenseCategory; date?: string }) =>
      api.updateExpense(id, { description, amount, category, expense_date: date }),
    onSuccess: invalidate,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-mm-text">
            Expense Tracker
          </h1>
          <p className="text-mm-muted text-sm mt-1">
            See where it actually went.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <MonthSelector month={month} onChange={setMonth} />
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors"
          >
            <Plus size={16} strokeWidth={2.5} />
            Log Expense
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
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <KpiCard
              label="Total Spent"
              value={`$${summary.total_spent.toLocaleString()}`}
              icon={Receipt}
            />
            <KpiCard
              label="Transactions"
              value={String(summary.transaction_count)}
              icon={Layers}
            />
            <KpiCard
              label="Biggest Category"
              value={
                summary.biggest_category
                  ? CATEGORY_LABELS[summary.biggest_category] || summary.biggest_category
                  : "—"
              }
              icon={TrendingUp}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card lg:col-span-1 flex flex-col justify-center">
              <p className="font-display font-semibold text-sm text-mm-text mb-1">
                By Category
              </p>
              <p className="text-xs text-mm-muted mb-2">This month's spending</p>
              <CategoryBreakdownChart breakdown={summary.category_breakdown} />
            </div>

            <div className="lg:col-span-2 bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
              <p className="font-display font-semibold text-sm text-mm-text mb-2">
                Transactions
              </p>
              <ExpenseList
                expenses={summary.expenses}
                onEdit={(expense) => setEditingExpense(expense)}
                onDelete={(id) => deleteMutation.mutate(id)}
              />
            </div>
          </div>
        </>
      )}

      {showModal && (
        <AddExpenseModal
          onClose={() => setShowModal(false)}
          onSave={async (description, amount, category, date) => {
            await addMutation.mutateAsync({ description, amount, category, date });
          }}
        />
      )}

      {editingExpense && (
        <AddExpenseModal
          initialExpense={editingExpense}
          onClose={() => setEditingExpense(null)}
          onSave={async (description, amount, category, date) => {
            await updateMutation.mutateAsync({ id: editingExpense.id, description, amount, category, date });
          }}
        />
      )}
    </div>
  );
}
