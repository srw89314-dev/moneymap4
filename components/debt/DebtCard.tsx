"use client";

import { Trash2, Pencil } from "lucide-react";
import { Debt } from "@/lib/api";

const TYPE_LABELS: Record<Debt["debt_type"], string> = {
  credit_card: "Credit Card",
  student_loan: "Student Loan",
  auto: "Auto Loan",
  personal: "Personal Loan",
  other: "Other",
};

interface DebtCardProps {
  debt: Debt;
  isPriority: boolean;
  onDelete: (id: number) => void;
  onEdit: (debt: Debt) => void;
}

export default function DebtCard({ debt, isPriority, onDelete, onEdit }: DebtCardProps) {
  return (
    <div
      className={`relative bg-mm-surface border rounded-card p-5 shadow-card transition-colors group ${
        isPriority ? "border-brass/50" : "border-mm-border"
      }`}
    >
      {isPriority && (
        <span className="absolute -top-2.5 left-4 bg-brass text-mm-bg text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full">
          Focus Now
        </span>
      )}
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-display font-semibold text-mm-text">{debt.name}</p>
          <p className="text-xs text-mm-muted mt-0.5">
            {TYPE_LABELS[debt.debt_type]} · {debt.interest_rate}% APR
          </p>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(debt)}
            className="text-mm-faint hover:text-brass-soft transition-colors p-1"
            aria-label={`Edit ${debt.name}`}
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => onDelete(debt.id)}
            className="text-mm-faint hover:text-negative transition-colors p-1"
            aria-label={`Delete ${debt.name}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <p className="font-mono text-2xl font-semibold text-mm-text tabular-nums">
        ${debt.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
      </p>
      <p className="text-xs text-mm-muted mt-1">
        Min. payment ${debt.minimum_payment.toLocaleString()}/mo
      </p>
    </div>
  );
}
