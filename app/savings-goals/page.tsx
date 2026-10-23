"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { api, SavingsGoal, SavingsGoalCategory, SavingsGoalTransaction } from "@/lib/api";
import GoalCard from "@/components/savings-goals/GoalCard";
import AddGoalModal from "@/components/savings-goals/AddGoalModal";

export default function SavingsGoalsPage() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);

  const { data: goals = [], error } = useQuery({
    queryKey: ["savings-goals"],
    queryFn: api.listSavingsGoals,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["savings-goals"] });

  const createMutation = useMutation({
    mutationFn: ({
      name,
      category,
      targetAmount,
      targetDate,
    }: {
      name: string;
      category: SavingsGoalCategory;
      targetAmount: number;
      targetDate?: string;
    }) => api.createSavingsGoal(name, category, targetAmount, targetDate),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteSavingsGoal(id),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name, category, targetAmount, targetDate }: { id: number; name: string; category: SavingsGoalCategory; targetAmount: number; targetDate?: string }) =>
      api.updateSavingsGoal(id, { name, category, target_amount: targetAmount, target_date: targetDate || null }),
    onSuccess: invalidate,
  });

  const contributeMutation = useMutation({
    mutationFn: ({ id, amount }: { id: number; amount: number }) =>
      api.addSavingsGoalTransaction(id, amount),
    onSuccess: invalidate,
  });

  const updateTransactionMutation = useMutation({
    mutationFn: ({ id, updates }: { id: number; updates: Partial<Pick<SavingsGoalTransaction, "amount" | "note" | "transaction_date">> }) => api.updateSavingsGoalTransaction(id, updates),
    onSuccess: invalidate,
  });

  const deleteTransactionMutation = useMutation({
    mutationFn: (id: number) => api.deleteSavingsGoalTransaction(id),
    onSuccess: invalidate,
  });

  const totalSaved = goals.reduce((sum, g) => sum + g.current_amount, 0);
  const totalTarget = goals.reduce((sum, g) => sum + g.target_amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-mm-text">
            Savings Goals
          </h1>
          <p className="text-mm-muted text-sm mt-1">
            {goals.length > 0
              ? `$${totalSaved.toLocaleString()} saved toward $${totalTarget.toLocaleString()} across ${goals.length} goal${goals.length === 1 ? "" : "s"}`
              : "Give your savings a destination."}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors"
        >
          <Plus size={16} strokeWidth={2.5} />
          New Goal
        </button>
      </div>

      {error instanceof Error && (
        <div className="bg-negative/10 border border-negative/30 text-negative text-sm rounded-lg px-4 py-3">
          {error.message}
        </div>
      )}

      {goals.length === 0 && !error && (
        <div className="bg-mm-surface border border-mm-border rounded-card p-10 text-center">
          <p className="text-mm-text font-medium mb-1">No goals yet</p>
          <p className="text-mm-muted text-sm mb-4">
            Vacation, a car, a house down payment — give it a name and a
            number.
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors"
          >
            Create Your First Goal
          </button>
        </div>
      )}

      {goals.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onEdit={(value) => setEditingGoal(value)}
              onDelete={(id) => deleteMutation.mutate(id)}
              onContribute={async (id, amount) => {
                await contributeMutation.mutateAsync({ id, amount });
              }}
              onUpdateTransaction={async (id, updates) => { await updateTransactionMutation.mutateAsync({ id, updates }); }}
              onDeleteTransaction={(id) => deleteTransactionMutation.mutate(id)}
            />
          ))}
        </div>
      )}

      {showModal && (
        <AddGoalModal
          onClose={() => setShowModal(false)}
          onSave={async (name, category, targetAmount, targetDate) => {
            await createMutation.mutateAsync({
              name,
              category,
              targetAmount,
              targetDate,
            });
          }}
        />
      )}

      {editingGoal && (
        <AddGoalModal
          initialGoal={editingGoal}
          onClose={() => setEditingGoal(null)}
          onSave={async (name, category, targetAmount, targetDate) => {
            await updateMutation.mutateAsync({ id: editingGoal.id, name, category, targetAmount, targetDate });
          }}
        />
      )}
    </div>
  );
}
