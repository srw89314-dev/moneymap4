"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface MonthSelectorProps {
  month: string; // "YYYY-MM"
  onChange: (month: string) => void;
}

function formatMonthLabel(month: string): string {
  const [year, mon] = month.split("-").map(Number);
  return new Date(year, mon - 1, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split("-").map(Number);
  const d = new Date(year, mon - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function MonthSelector({ month, onChange }: MonthSelectorProps) {
  return (
    <div className="flex items-center gap-2 bg-mm-surface2 border border-mm-border rounded-lg px-2 py-1.5">
      <button
        onClick={() => onChange(shiftMonth(month, -1))}
        className="text-mm-muted hover:text-mm-text transition-colors p-1"
      >
        <ChevronLeft size={16} />
      </button>
      <span className="text-sm text-mm-text font-medium min-w-[110px] text-center">
        {formatMonthLabel(month)}
      </span>
      <button
        onClick={() => onChange(shiftMonth(month, 1))}
        className="text-mm-muted hover:text-mm-text transition-colors p-1"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
