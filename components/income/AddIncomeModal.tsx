"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { IncomeSource, IncomeSourceType, IncomeFrequency } from "@/lib/api";

interface AddIncomeModalProps {
  initialSource?: IncomeSource;
  onClose: () => void;
  onSave: (
    name: string,
    sourceType: IncomeSourceType,
    amount: number,
    frequency: IncomeFrequency
  ) => Promise<void>;
}

const SOURCE_TYPES: { value: IncomeSourceType; label: string }[] = [
  { value: "salary", label: "Salary" },
  { value: "side_hustle", label: "Side Hustle" },
  { value: "bonus", label: "Bonus" },
  { value: "other", label: "Other" },
];

const FREQUENCIES: { value: IncomeFrequency; label: string }[] = [
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Every 2 weeks" },
  { value: "semimonthly", label: "Twice a month" },
  { value: "monthly", label: "Monthly" },
  { value: "annual", label: "Annually" },
  { value: "one_time", label: "One-time" },
];

export default function AddIncomeModal({ initialSource, onClose, onSave }: AddIncomeModalProps) {
  const [name, setName] = useState(initialSource?.name || "");
  const [sourceType, setSourceType] = useState<IncomeSourceType>(initialSource?.source_type || "salary");
  const [amount, setAmount] = useState(initialSource ? String(initialSource.amount) : "");
  const [frequency, setFrequency] = useState<IncomeFrequency>(initialSource?.frequency || "biweekly");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const num = parseFloat(amount);
    if (!name.trim() || isNaN(num) || num <= 0) {
      setError("Please enter a name and a valid amount.");
      return;
    }
    setSaving(true);
    try {
      await onSave(name.trim(), sourceType, num, frequency);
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
            {initialSource ? "Edit Income Source" : "Add Income Source"}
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
              placeholder="e.g. Main Job, Freelance Design"
              autoFocus
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
            />
          </div>

          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">Type</label>
            <div className="grid grid-cols-4 gap-1.5">
              {SOURCE_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setSourceType(t.value)}
                  className={`text-xs py-2 rounded-lg border transition-colors ${
                    sourceType === t.value
                      ? "bg-brass text-mm-bg border-brass font-medium"
                      : "bg-mm-surface2 text-mm-muted border-mm-border hover:text-mm-text"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">
                Amount ($)
              </label>
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="2,400"
                inputMode="decimal"
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
              />
            </div>
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">
                Frequency
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as IncomeFrequency)}
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text focus:outline-none focus:border-brass/50"
              >
                {FREQUENCIES.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && <p className="text-xs text-negative">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-brass text-mm-bg font-medium text-sm py-2.5 rounded-lg hover:bg-brass-soft transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : initialSource ? "Save Changes" : "Add Income Source"}
          </button>
        </form>
      </div>
    </div>
  );
}
