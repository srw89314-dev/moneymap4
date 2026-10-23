"use client";

import { Briefcase, Sparkles, Gift, CircleDollarSign, Pencil, Trash2 } from "lucide-react";
import { IncomeSource, IncomeSourceType } from "@/lib/api";

const TYPE_META: Record<IncomeSourceType, { label: string; icon: typeof Briefcase }> = {
  salary: { label: "Salary", icon: Briefcase },
  side_hustle: { label: "Side Hustle", icon: Sparkles },
  bonus: { label: "Bonus", icon: Gift },
  other: { label: "Other", icon: CircleDollarSign },
};

const FREQUENCY_LABELS: Record<string, string> = {
  weekly: "weekly",
  biweekly: "every 2 weeks",
  semimonthly: "twice a month",
  monthly: "monthly",
  annual: "annually",
  one_time: "one-time",
};

interface IncomeRowProps {
  source: IncomeSource;
  onToggleActive: (id: number, isActive: boolean) => void;
  onDelete: (id: number) => void;
  onEdit: (source: IncomeSource) => void;
}

export default function IncomeRow({
  source,
  onToggleActive,
  onDelete,
  onEdit,
}: IncomeRowProps) {
  const meta = TYPE_META[source.source_type];
  const Icon = meta.icon;

  return (
    <div className="flex items-center justify-between py-3 px-1 group">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-mm-surface2 flex items-center justify-center text-brass-soft shrink-0">
          <Icon size={15} strokeWidth={1.75} />
        </div>
        <div>
          <p className="text-sm text-mm-text font-medium">{source.name}</p>
          <p className="text-xs text-mm-muted">
            {meta.label} · ${source.amount.toLocaleString()}{" "}
            {FREQUENCY_LABELS[source.frequency]}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {source.frequency !== "one_time" && (
          <span className="font-mono text-sm text-mm-text">
            ${source.monthly_equivalent.toLocaleString()}/mo
          </span>
        )}
        <button
          onClick={() => onEdit(source)}
          className="text-mm-faint hover:text-brass-soft transition-all"
          title="Edit income"
        >
          <Pencil size={14} />
        </button>
        <button
          onClick={() => onToggleActive(source.id, !source.is_active)}
          className={`text-[11px] font-medium px-2 py-1 rounded-full transition-colors ${
            source.is_active
              ? "bg-positive/15 text-positive"
              : "bg-mm-surface2 text-mm-faint"
          }`}
        >
          {source.is_active ? "Active" : "Paused"}
        </button>
        <button
          onClick={() => onDelete(source.id)}
          className="opacity-0 group-hover:opacity-100 text-mm-faint hover:text-negative transition-all"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
