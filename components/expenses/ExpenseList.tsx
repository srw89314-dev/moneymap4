import { Pencil, Repeat2, Trash2 } from "lucide-react";
import { Expense } from "@/lib/api";

const LABELS: Record<string, string> = {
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

interface ExpenseListProps {
  expenses: Expense[];
  onDelete: (id: number) => void;
  onEdit: (expense: Expense) => void;
}

export default function ExpenseList({ expenses, onDelete, onEdit }: ExpenseListProps) {
  if (expenses.length === 0) {
    return (
      <p className="text-sm text-mm-muted text-center py-8">
        No expenses logged this month yet.
      </p>
    );
  }

  return (
    <div className="divide-y divide-mm-border">
      {expenses.map((e) => (
        <div key={e.id} className="flex items-center justify-between py-2.5 group">
          <div>
            <p className="text-sm text-mm-text">{e.description}</p>
            <p className="text-xs text-mm-faint">
              {LABELS[e.category] || e.category} ·{" "}
              {new Date(e.expense_date).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
              {e.recurring && (
                <span className="inline-flex items-center gap-1 ml-1.5 text-brass-soft">
                  <Repeat2 size={11} /> Monthly · day {e.due_day}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm text-mm-text">
              ${e.amount.toLocaleString()}
            </span>
            <button
              onClick={() => onEdit(e)}
              className="text-mm-faint hover:text-brass-soft transition-all"
              title="Edit expense"
            >
              <Pencil size={14} />
            </button>
            <button
              onClick={() => onDelete(e.id)}
              className="opacity-0 group-hover:opacity-100 text-mm-faint hover:text-negative transition-all"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
