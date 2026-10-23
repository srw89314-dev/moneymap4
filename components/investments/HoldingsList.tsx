import { Pencil, Trash2 } from "lucide-react";
import { Investment } from "@/lib/api";

const TYPE_LABELS: Record<string, string> = {
  brokerage: "Brokerage",
  "401k": "401(k)",
  ira: "IRA",
  roth_ira: "Roth IRA",
  crypto: "Crypto",
  other: "Other",
};

const RISK_LABELS: Record<string, string> = {
  conservative: "Conservative",
  moderate: "Moderate",
  aggressive: "Aggressive",
};

interface HoldingsListProps {
  holdings: Investment[];
  onDelete: (id: number) => void;
  onEdit: (investment: Investment) => void;
}

export default function HoldingsList({ holdings, onDelete, onEdit }: HoldingsListProps) {
  if (holdings.length === 0) {
    return (
      <p className="text-sm text-mm-muted text-center py-8">
        No holdings added yet.
      </p>
    );
  }

  return (
    <div className="divide-y divide-mm-border">
      {holdings.map((h) => (
        <div key={h.id} className="flex items-center justify-between py-3 group">
          <div>
            <p className="text-sm text-mm-text font-medium">{h.name}</p>
            <p className="text-xs text-mm-muted">
              {TYPE_LABELS[h.account_type]} · {RISK_LABELS[h.risk_level]}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-mono text-sm text-mm-text">
                ${h.current_value.toLocaleString()}
              </p>
              {h.cost_basis > 0 && (
                <p
                  className={`text-xs ${
                    h.gain_loss >= 0 ? "text-positive" : "text-negative"
                  }`}
                >
                  {h.gain_loss >= 0 ? "+" : ""}
                  ${h.gain_loss.toLocaleString()} ({h.gain_loss_percent}%)
                </p>
              )}
            </div>
            <button
              onClick={() => onEdit(h)}
              className="text-mm-faint hover:text-brass-soft transition-all"
              title="Edit investment"
            >
              <Pencil size={14} />
            </button>
            <button
              onClick={() => onDelete(h.id)}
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
