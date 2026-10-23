"use client";

import { useState } from "react";
import { Check, Pencil, Plus, Repeat2, Trash2, LucideIcon } from "lucide-react";
import {
  BudgetLineItem,
  BudgetCategoryType,
  BudgetItemInput,
  BudgetItemUpdate,
} from "@/lib/api";

const CATEGORY_META: Record<
  BudgetCategoryType,
  { label: string; accent: string }
> = {
  fixed: { label: "Fixed Expenses", accent: "text-mm-text" },
  variable: { label: "Variable Expenses", accent: "text-mm-text" },
  subscription: { label: "Subscriptions", accent: "text-mm-text" },
  savings: { label: "Savings", accent: "text-positive" },
};

interface CategorySectionProps {
  categoryType: BudgetCategoryType;
  icon: LucideIcon;
  items: BudgetLineItem[];
  total: number;
  budgetMonth: string;
  onAdd: (item: BudgetItemInput) => Promise<void>;
  onUpdate: (
    id: number,
    updates: BudgetItemUpdate,
    scope: "this_month" | "future"
  ) => Promise<void>;
  onDelete: (id: number, scope: "this_month" | "future") => void;
}

export default function CategorySection({
  categoryType,
  icon: Icon,
  items,
  total,
  budgetMonth,
  onAdd,
  onUpdate,
  onDelete,
}: CategorySectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [recurring, setRecurring] = useState(categoryType !== "savings");
  const [recurrenceType, setRecurrenceType] = useState<"fixed" | "variable">(
    categoryType === "variable" ? "variable" : "fixed"
  );
  const [dueDay, setDueDay] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editDueDay, setEditDueDay] = useState("");
  const [editRecurrenceType, setEditRecurrenceType] = useState<"fixed" | "variable">("fixed");
  const [editScope, setEditScope] = useState<"this_month" | "future">("this_month");
  const meta = CATEGORY_META[categoryType];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    const parsedDueDay = dueDay ? Number(dueDay) : undefined;
    if (!name.trim() || isNaN(num) || num <= 0) return;
    await onAdd({
      name: name.trim(),
      category_type: categoryType,
      planned_amount: num,
      recurring,
      recurrence_type: recurrenceType,
      frequency: "monthly",
      due_day: parsedDueDay,
      budget_month: budgetMonth,
    });
    setName("");
    setAmount("");
    setDueDay("");
    setShowForm(false);
  };

  const beginEdit = (item: BudgetLineItem) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditAmount(String(item.planned_amount));
    setEditDueDay(item.due_day ? String(item.due_day) : "");
    setEditRecurrenceType(item.recurrence_type || "fixed");
    setEditScope("this_month");
  };

  const saveEdit = async (item: BudgetLineItem) => {
    const parsedAmount = Number(editAmount);
    if (!editName.trim() || !Number.isFinite(parsedAmount) || parsedAmount < 0) return;
    await onUpdate(
      item.id,
      {
        name: editName.trim(),
        planned_amount: parsedAmount,
        ...(item.recurring ? { recurrence_type: editRecurrenceType } : {}),
        ...(editDueDay ? { due_day: Number(editDueDay) } : {}),
      },
      item.recurring ? editScope : "this_month"
    );
    setEditingId(null);
  };

  const togglePaid = async (item: BudgetLineItem) => {
    if (item.is_paid) {
      await onUpdate(item.id, { is_paid: false }, "this_month");
      return;
    }
    const response = window.prompt(
      `How much did you actually pay for ${item.name}?`,
      String(item.planned_amount)
    );
    if (response === null) return;
    const actualAmount = Number(response);
    if (!Number.isFinite(actualAmount) || actualAmount < 0) return;
    await onUpdate(
      item.id,
      {
        is_paid: true,
        actual_amount: actualAmount,
        paid_date: new Date().toISOString().slice(0, 10),
      },
      "this_month"
    );
  };

  const removeItem = (item: BudgetLineItem) => {
    if (!item.recurring) {
      if (window.confirm(`Remove ${item.name} from this month?`)) {
        onDelete(item.id, "this_month");
      }
      return;
    }
    const future = window.confirm(
      `Stop ${item.name} for this month and all future months?\n\nChoose Cancel to remove only this month.`
    );
    onDelete(item.id, future ? "future" : "this_month");
  };

  return (
    <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-mm-surface2 flex items-center justify-center text-brass-soft">
            <Icon size={14} strokeWidth={1.75} />
          </div>
          <p className="font-display font-semibold text-sm text-mm-text">{meta.label}</p>
        </div>
        <span className={`font-mono text-sm font-medium ${meta.accent}`}>
          ${total.toLocaleString()}
        </span>
      </div>

      <div className="space-y-2 mb-2">
        {items.map((item) => (
          <div key={item.id} className="rounded-lg bg-mm-surface2/40 px-2 py-2">
            {editingId === item.id ? (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} className="min-w-0 flex-1 bg-mm-bg border border-mm-border rounded-lg px-2 py-1 text-sm text-mm-text" />
                  <input value={editAmount} onChange={(e) => setEditAmount(e.target.value)} inputMode="decimal" className="w-20 bg-mm-bg border border-mm-border rounded-lg px-2 py-1 text-sm font-mono text-mm-text" />
                  {item.recurring && (
                    <input value={editDueDay} onChange={(e) => setEditDueDay(e.target.value)} min={1} max={31} type="number" title="Due day" className="w-16 bg-mm-bg border border-mm-border rounded-lg px-2 py-1 text-sm text-mm-text" />
                  )}
                </div>
                {item.recurring && (
                  <div className="grid grid-cols-2 gap-2">
                    <select value={editRecurrenceType} onChange={(e) => setEditRecurrenceType(e.target.value as "fixed" | "variable")} className="bg-mm-bg border border-mm-border rounded-lg px-2 py-1.5 text-xs text-mm-text">
                      <option value="fixed">Fixed amount</option>
                      <option value="variable">Variable estimate</option>
                    </select>
                    <select value={editScope} onChange={(e) => setEditScope(e.target.value as "this_month" | "future")} className="bg-mm-bg border border-mm-border rounded-lg px-2 py-1.5 text-xs text-mm-text">
                      <option value="this_month">Change this month only</option>
                      <option value="future">Change this and future months</option>
                    </select>
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setEditingId(null)} className="text-xs text-mm-muted">Cancel</button>
                  <button type="button" onClick={() => saveEdit(item)} className="text-xs text-brass-soft">Save</button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 group">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm text-mm-text truncate">{item.name}</span>
                    {item.recurring && <Repeat2 size={12} className="text-brass-soft shrink-0" />}
                    {item.is_paid && <Check size={12} className="text-positive shrink-0" />}
                  </div>
                  <p className="text-[11px] text-mm-faint">
                    {item.recurring ? `${item.recurrence_type} monthly` : "this month only"}
                    {item.due_day ? ` · due ${item.due_day}` : ""}
                    {item.is_paid ? " · paid" : " · planned"}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-sm text-mm-text">${item.planned_amount.toLocaleString()}</span>
                  {item.is_paid && item.actual_amount !== null && item.actual_amount !== item.planned_amount && (
                    <span className="font-mono text-[11px] text-positive">${item.actual_amount.toLocaleString()} paid</span>
                  )}
                  <button onClick={() => togglePaid(item)} title={item.is_paid ? "Mark planned" : "Mark paid"} className={item.is_paid ? "text-positive" : "text-mm-faint hover:text-positive"}><Check size={13} /></button>
                  <button onClick={() => beginEdit(item)} title="Edit" className="text-mm-faint hover:text-brass-soft"><Pencil size={13} /></button>
                  <button onClick={() => removeItem(item)} title="Remove" className="text-mm-faint hover:text-negative"><Trash2 size={13} /></button>
                </div>
              </div>
            )}
          </div>
        ))}
        {items.length === 0 && !showForm && <p className="text-xs text-mm-faint px-2 py-1">Nothing added yet</p>}
      </div>

      {showForm ? (
        <form onSubmit={handleSubmit} className="space-y-2 mt-3 border-t border-mm-border pt-3">
          <div className="flex gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" autoFocus className="min-w-0 flex-1 bg-mm-surface2 border border-mm-border rounded-lg px-2.5 py-1.5 text-sm text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50" />
            <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="$" inputMode="decimal" className="w-24 bg-mm-surface2 border border-mm-border rounded-lg px-2.5 py-1.5 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50" />
          </div>
          <label className="flex items-center gap-2 text-xs text-mm-muted">
            <input type="checkbox" checked={recurring} onChange={(e) => setRecurring(e.target.checked)} className="accent-[#C9A227]" />
            Repeat every month
          </label>
          {recurring && (
            <div className="grid grid-cols-2 gap-2">
              <select value={recurrenceType} onChange={(e) => setRecurrenceType(e.target.value as "fixed" | "variable")} className="bg-mm-surface2 border border-mm-border rounded-lg px-2 py-1.5 text-xs text-mm-text">
                <option value="fixed">Fixed amount</option>
                <option value="variable">Variable estimate</option>
              </select>
              <input value={dueDay} onChange={(e) => setDueDay(e.target.value)} type="number" min={1} max={31} required placeholder="Due day (1–31)" className="bg-mm-surface2 border border-mm-border rounded-lg px-2 py-1.5 text-xs text-mm-text placeholder:text-mm-faint" />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="text-xs text-mm-muted px-2 py-1.5">Cancel</button>
            <button type="submit" className="bg-brass text-mm-bg text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-brass-soft">Add</button>
          </div>
        </form>
      ) : (
        <button onClick={() => setShowForm(true)} className="flex items-center gap-1 text-xs text-mm-muted hover:text-brass-soft transition-colors mt-2">
          <Plus size={13} /> Add item
        </button>
      )}
    </div>
  );
}
