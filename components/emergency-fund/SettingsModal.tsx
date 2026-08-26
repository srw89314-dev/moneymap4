"use client";

import { useState } from "react";
import { Settings2, X } from "lucide-react";

interface SettingsModalProps {
  currentExpenses: number;
  currentTargetMonths: number;
  onClose: () => void;
  onSave: (expenses: number, targetMonths: number) => Promise<void>;
}

export default function SettingsModal({
  currentExpenses,
  currentTargetMonths,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [expenses, setExpenses] = useState(String(currentExpenses || ""));
  const [targetMonths, setTargetMonths] = useState(currentTargetMonths);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(expenses);
    if (isNaN(num) || num < 0) return;
    setSaving(true);
    try {
      await onSave(num, targetMonths);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
      <div className="bg-mm-surface border border-mm-border rounded-card w-full max-w-md p-6 shadow-card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-semibold text-mm-text flex items-center gap-2">
            <Settings2 size={17} className="text-brass-soft" />
            Fund Settings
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
            <label className="text-xs text-mm-muted mb-1.5 block">
              Monthly Essential Expenses ($)
            </label>
            <input
              value={expenses}
              onChange={(e) => setExpenses(e.target.value)}
              placeholder="e.g. 3,200"
              inputMode="decimal"
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
            />
            <p className="text-[11px] text-mm-faint mt-1.5">
              Rent/mortgage, utilities, groceries, insurance, minimum debt
              payments — what you truly need to cover each month.
            </p>
          </div>

          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">
              Target: {targetMonths} months of coverage
            </label>
            <input
              type="range"
              min={3}
              max={12}
              step={1}
              value={targetMonths}
              onChange={(e) => setTargetMonths(Number(e.target.value))}
              className="w-full accent-brass"
            />
            <div className="flex justify-between text-[11px] text-mm-faint mt-1">
              <span>3mo (lean)</span>
              <span>12mo (very safe)</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-brass text-mm-bg font-medium text-sm py-2.5 rounded-lg hover:bg-brass-soft transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </form>
      </div>
    </div>
  );
}
