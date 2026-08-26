"use client";

import { useState } from "react";
import { X, Wallet } from "lucide-react";

interface IncomeModalProps {
  currentIncome: number;
  onClose: () => void;
  onSave: (income: number) => Promise<void>;
}

export default function IncomeModal({
  currentIncome,
  onClose,
  onSave,
}: IncomeModalProps) {
  const [income, setIncome] = useState(String(currentIncome || ""));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(income);
    if (isNaN(num) || num < 0) return;
    setSaving(true);
    try {
      await onSave(num);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
      <div className="bg-mm-surface border border-mm-border rounded-card w-full max-w-sm p-6 shadow-card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-semibold text-mm-text flex items-center gap-2">
            <Wallet size={17} className="text-brass-soft" />
            Monthly Income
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
              Take-home pay ($/month)
            </label>
            <input
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              placeholder="e.g. 5,200"
              inputMode="decimal"
              autoFocus
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-brass text-mm-bg font-medium text-sm py-2.5 rounded-lg hover:bg-brass-soft transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </form>
      </div>
    </div>
  );
}
