import { Trash2 } from "lucide-react";
import { EFTransaction } from "@/lib/api";

interface TransactionListProps {
  transactions: EFTransaction[];
  onDelete: (id: number) => void;
}

export default function TransactionList({
  transactions,
  onDelete,
}: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <p className="text-sm text-mm-muted text-center py-6">
        No contributions logged yet.
      </p>
    );
  }

  return (
    <div className="divide-y divide-mm-border">
      {transactions.map((t) => (
        <div
          key={t.id}
          className="flex items-center justify-between py-2.5 group"
        >
          <div>
            <p className="text-sm text-mm-text">
              {t.note || (t.amount >= 0 ? "Deposit" : "Withdrawal")}
            </p>
            <p className="text-xs text-mm-faint">
              {new Date(t.transaction_date).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`font-mono text-sm font-medium ${
                t.amount >= 0 ? "text-positive" : "text-negative"
              }`}
            >
              {t.amount >= 0 ? "+" : ""}
              {t.amount.toLocaleString(undefined, {
                style: "currency",
                currency: "USD",
              })}
            </span>
            <button
              onClick={() => onDelete(t.id)}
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
