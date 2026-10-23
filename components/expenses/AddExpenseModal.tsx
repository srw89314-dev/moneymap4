"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Expense, ExpenseCategory, ExpenseInput } from "@/lib/api";

interface AddExpenseModalProps {
  initialExpense?: Expense;
  onClose: () => void;
  onSave: (expense: ExpenseInput) => Promise<void>;
}

const CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: "housing", label: "Housing" },
  { value: "transportation", label: "Transportation" },
  { value: "food", label: "Food" },
  { value: "entertainment", label: "Entertainment" },
  { value: "shopping", label: "Shopping" },
  { value: "health", label: "Health" },
  { value: "utilities", label: "Utilities" },
  { value: "subscriptions", label: "Subscriptions" },
  { value: "other", label: "Other" },
];

export default function AddExpenseModal({ initialExpense, onClose, onSave }: AddExpenseModalProps) {
  const [description, setDescription] = useState(initialExpense?.description || "");
  const [amount, setAmount] = useState(initialExpense ? String(initialExpense.amount) : "");
  const [category, setCategory] = useState<ExpenseCategory>(initialExpense?.category || "other");
  const [date, setDate] = useState(initialExpense?.expense_date || new Date().toISOString().slice(0, 10));
  const [recurring, setRecurring] = useState(initialExpense?.recurring || false);
  const [recurrenceType, setRecurrenceType] = useState<"fixed" | "variable">(
    initialExpense?.recurrence_type || "fixed"
  );
  const [dueDay, setDueDay] = useState(
    String(initialExpense?.due_day || Number((initialExpense?.expense_date || new Date().toISOString().slice(0, 10)).slice(8, 10)))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const num = parseFloat(amount);
    if (!description.trim() || isNaN(num) || num <= 0) {
      setError("Please enter a description and a valid amount.");
      return;
    }
    setSaving(true);
    try {
      const parsedDueDay = Number(dueDay);
      if (recurring && (!Number.isInteger(parsedDueDay) || parsedDueDay < 1 || parsedDueDay > 31)) {
        setError("Choose a monthly due day from 1 to 31.");
        setSaving(false);
        return;
      }
      await onSave({
        description: description.trim(),
        amount: num,
        category,
        expense_date: date,
        recurring,
        recurrence_type: recurrenceType,
        frequency: "monthly",
        ...(recurring ? { due_day: parsedDueDay } : {}),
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
            {initialExpense ? "Edit Expense" : "Log an Expense"}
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
              Description
            </label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Trader Joe's, Netflix"
              autoFocus
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
            />
          </div>

          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">Category</label>
            <div className="grid grid-cols-3 gap-1.5">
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
                Amount ($)
              </label>
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="42.50"
                inputMode="decimal"
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
              />
            </div>
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text focus:outline-none focus:border-brass/50"
              />
            </div>
          </div>

          <div className="rounded-lg border border-mm-border bg-mm-surface2 p-3 space-y-3">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span>
                <span className="block text-sm text-mm-text">Recurring monthly expense</span>
                <span className="block text-xs text-mm-muted mt-0.5">
                  Add future months to your Budget and Calendar without marking them paid.
                </span>
              </span>
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="accent-[#C9A227] w-4 h-4 shrink-0"
              />
            </label>

            {recurring && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-mm-muted mb-1.5 block">Amount behavior</label>
                  <select
                    value={recurrenceType}
                    onChange={(e) => setRecurrenceType(e.target.value as "fixed" | "variable")}
                    className="w-full bg-mm-surface border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text focus:outline-none focus:border-brass/50"
                  >
                    <option value="fixed">Fixed amount</option>
                    <option value="variable">Variable estimate</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-mm-muted mb-1.5 block">Due day</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    className="w-full bg-mm-surface border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text focus:outline-none focus:border-brass/50"
                  />
                </div>
              </div>
            )}
          </div>

          {error && <p className="text-xs text-negative">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-brass text-mm-bg font-medium text-sm py-2.5 rounded-lg hover:bg-brass-soft transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : initialExpense ? "Save Changes" : "Log Expense"}
          </button>
        </form>
      </div>
    </div>
  );
}
