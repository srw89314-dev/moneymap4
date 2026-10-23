"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { SavingsGoal, SavingsGoalCategory } from "@/lib/api";

interface AddGoalModalProps {
  initialGoal?: SavingsGoal;
  onClose: () => void;
  onSave: (
    name: string,
    category: SavingsGoalCategory,
    targetAmount: number,
    targetDate?: string
  ) => Promise<void>;
}

const CATEGORIES: { value: SavingsGoalCategory; label: string }[] = [
  { value: "vacation", label: "Vacation" },
  { value: "holiday", label: "Holiday" },
  { value: "car", label: "Car" },
  { value: "house", label: "House" },
  { value: "custom", label: "Custom" },
];

export default function AddGoalModal({ initialGoal, onClose, onSave }: AddGoalModalProps) {
  const [name, setName] = useState(initialGoal?.name || "");
  const [category, setCategory] = useState<SavingsGoalCategory>(initialGoal?.category || "custom");
  const [targetAmount, setTargetAmount] = useState(initialGoal ? String(initialGoal.target_amount) : "");
  const [targetDate, setTargetDate] = useState(initialGoal?.target_date || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const amountNum = parseFloat(targetAmount);
    if (!name.trim() || isNaN(amountNum) || amountNum <= 0) {
      setError("Please enter a name and a valid target amount.");
      return;
    }
    setSaving(true);
    try {
      await onSave(name.trim(), category, amountNum, targetDate || undefined);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
      <div className="bg-mm-surface border border-mm-border rounded-card w-full max-w-md p-6 shadow-card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-semibold text-mm-text">
            {initialGoal ? "Edit Savings Goal" : "New Savings Goal"}
          </h2>
          <button
            onClick={onClose}
            className="text-mm-faint hover:text-mm-text transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Hawaii Trip"
              autoFocus
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
            />
          </div>

          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">Category</label>
            <div className="grid grid-cols-5 gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  className={`text-xs py-2 rounded-lg border transition-colors ${
                    category === c.value
                      ? "bg-brass text-mm-bg border-brass font-medium"
                      : "bg-mm-surface2 text-mm-muted border-mm-border hover:text-mm-text"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">
                Target Amount ($)
              </label>
              <input
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="3,000"
                inputMode="decimal"
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
              />
            </div>
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">
                Target Date (optional)
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text focus:outline-none focus:border-brass/50"
              />
            </div>
          </div>

          {error && <p className="text-xs text-negative">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-brass text-mm-bg font-medium text-sm py-2.5 rounded-lg hover:bg-brass-soft transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : initialGoal ? "Save Changes" : "Create Goal"}
          </button>
        </form>
      </div>
    </div>
  );
}
