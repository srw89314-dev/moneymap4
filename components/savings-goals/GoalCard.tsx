"use client";

import { useState } from "react";
import {
  Palmtree,
  Gift,
  Car,
  Home,
  Target,
  Trash2,
  Plus,
} from "lucide-react";
import { SavingsGoal, SavingsGoalCategory } from "@/lib/api";

const CATEGORY_ICONS: Record<SavingsGoalCategory, typeof Target> = {
  vacation: Palmtree,
  holiday: Gift,
  car: Car,
  house: Home,
  custom: Target,
};

interface GoalCardProps {
  goal: SavingsGoal;
  onDelete: (id: number) => void;
  onContribute: (id: number, amount: number) => Promise<void>;
}

export default function GoalCard({ goal, onDelete, onContribute }: GoalCardProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [amount, setAmount] = useState("");
  const Icon = CATEGORY_ICONS[goal.category];
  const isComplete = goal.percent_complete >= 100;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (isNaN(num) || num <= 0) return;
    await onContribute(goal.id, num);
    setAmount("");
    setShowAdd(false);
  };

  return (
    <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center ${
              isComplete ? "bg-positive/15 text-positive" : "bg-mm-surface2 text-brass-soft"
            }`}
          >
            <Icon size={16} strokeWidth={1.75} />
          </div>
          <div>
            <p className="font-display font-semibold text-sm text-mm-text">
              {goal.name}
            </p>
            {goal.target_date && (
              <p className="text-[11px] text-mm-faint">
                by{" "}
                {new Date(goal.target_date).toLocaleDateString(undefined, {
                  month: "short",
                  year: "numeric",
                })}
              </p>
            )}
          </div>
        </div>
        <button
          onClick={() => onDelete(goal.id)}
          className="text-mm-faint hover:text-negative transition-colors p-1"
        >
          <Trash2 size={14} />
        </button>
      </div>

      <div className="flex items-baseline justify-between mb-1.5">
        <span className="font-mono text-lg font-semibold text-mm-text">
          ${goal.current_amount.toLocaleString()}
        </span>
        <span className="text-xs text-mm-muted">
          of ${goal.target_amount.toLocaleString()}
        </span>
      </div>

      <div className="h-1.5 bg-mm-surface2 rounded-full overflow-hidden mb-1">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            isComplete
              ? "bg-positive"
              : "bg-gradient-to-r from-brass to-brass-soft"
          }`}
          style={{ width: `${Math.min(goal.percent_complete, 100)}%` }}
        />
      </div>
      <p className="text-[11px] text-mm-faint mb-3">
        {isComplete
          ? "Goal reached!"
          : goal.monthly_needed
          ? `~$${goal.monthly_needed.toLocaleString()}/mo to hit your date`
          : `${Math.round(goal.percent_complete)}% complete`}
      </p>

      {showAdd ? (
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="$"
            inputMode="decimal"
            autoFocus
            className="flex-1 bg-mm-surface2 border border-mm-border rounded-lg px-2.5 py-1.5 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
          />
          <button
            type="submit"
            className="bg-brass text-mm-bg text-sm font-medium px-3 rounded-lg hover:bg-brass-soft transition-colors"
          >
            Add
          </button>
        </form>
      ) : (
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-1 text-xs text-mm-muted hover:text-brass-soft transition-colors"
        >
          <Plus size={13} />
          Add contribution
        </button>
      )}
    </div>
  );
}
