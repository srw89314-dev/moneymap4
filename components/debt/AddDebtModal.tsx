"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Debt, DebtInput } from "@/lib/api";

interface AddDebtModalProps {
  onClose: () => void;
  onSave: (debt: DebtInput) => Promise<void>;
  initialDebt?: Debt | null;
}

const DEBT_TYPES: { value: DebtInput["debt_type"]; label: string }[] = [
  { value: "credit_card", label: "Credit Card" },
  { value: "student_loan", label: "Student Loan" },
  { value: "auto", label: "Auto Loan" },
  { value: "personal", label: "Personal Loan" },
  { value: "other", label: "Other" },
];

export default function AddDebtModal({ onClose, onSave, initialDebt }: AddDebtModalProps) {
  const isEditing = Boolean(initialDebt);
  const [name, setName] = useState(initialDebt?.name ?? "");
  const [balance, setBalance] = useState(initialDebt ? String(initialDebt.balance) : "");
  const [rate, setRate] = useState(initialDebt ? String(initialDebt.interest_rate) : "");
  const [minPayment, setMinPayment] = useState(
    initialDebt ? String(initialDebt.minimum_payment) : ""
  );
  const [type, setType] = useState<DebtInput["debt_type"]>(
    initialDebt?.debt_type ?? "credit_card"
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const balanceNum = parseFloat(balance);
    const rateNum = parseFloat(rate);
    const minNum = parseFloat(minPayment);

    if (!name.trim() || isNaN(balanceNum) || isNaN(rateNum) || isNaN(minNum)) {
      setError("Please fill in every field with valid numbers.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        balance: balanceNum,
        interest_rate: rateNum,
        minimum_payment: minNum,
        debt_type: type,
      });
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
            {isEditing ? "Edit Debt" : "Add a Debt"}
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
              placeholder="e.g. Chase Visa"
              autoFocus
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
            />
          </div>

          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as DebtInput["debt_type"])}
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text focus:outline-none focus:border-brass/50"
            >
              {DEBT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">
                Balance ($)
              </label>
              <input
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                placeholder="4,200"
                inputMode="decimal"
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
              />
            </div>
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">
                APR (%)
              </label>
              <input
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                placeholder="22.9"
                inputMode="decimal"
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">
              Minimum Monthly Payment ($)
            </label>
            <input
              value={minPayment}
              onChange={(e) => setMinPayment(e.target.value)}
              placeholder="125"
              inputMode="decimal"
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
            />
          </div>

          {error && <p className="text-xs text-negative">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-brass text-mm-bg font-medium text-sm py-2.5 rounded-lg hover:bg-brass-soft transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : isEditing ? "Save Changes" : "Add Debt"}
          </button>
        </form>
      </div>
    </div>
  );
}
