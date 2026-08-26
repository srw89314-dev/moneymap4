import Link from "next/link";
import { CreditCard, ArrowUpRight } from "lucide-react";
import { Liability } from "@/lib/api";

interface LiabilitiesListProps {
  liabilities: Liability[];
  total: number;
}

export default function LiabilitiesList({ liabilities, total }: LiabilitiesListProps) {
  return (
    <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-mm-surface2 flex items-center justify-center text-negative">
            <CreditCard size={14} strokeWidth={1.75} />
          </div>
          <p className="font-display font-semibold text-sm text-mm-text">
            Liabilities
          </p>
        </div>
        <span className="font-mono text-sm font-medium text-negative">
          ${total.toLocaleString()}
        </span>
      </div>
      <p className="text-[11px] text-mm-faint mb-3">
        Synced automatically from Debt Center
      </p>

      <div className="space-y-1.5">
        {liabilities.map((l) => (
          <div
            key={l.id}
            className="flex items-center justify-between py-1.5 px-2 rounded-lg"
          >
            <span className="text-sm text-mm-muted">{l.name}</span>
            <span className="font-mono text-sm text-mm-text">
              ${l.balance.toLocaleString()}
            </span>
          </div>
        ))}
        {liabilities.length === 0 && (
          <p className="text-xs text-mm-faint px-2 py-1">
            No debts on file — nice.
          </p>
        )}
      </div>

      <Link
        href="/debt"
        className="flex items-center gap-1 text-xs text-mm-muted hover:text-brass-soft transition-colors mt-3"
      >
        Manage in Debt Center <ArrowUpRight size={12} />
      </Link>
    </div>
  );
}
