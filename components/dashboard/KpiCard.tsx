import { LucideIcon, TrendingDown, TrendingUp } from "lucide-react";
import clsx from "clsx";

interface KpiCardProps {
  label: string;
  value: string;
  changeLabel?: string;
  trend?: "up" | "down" | "neutral";
  icon: LucideIcon;
}

export default function KpiCard({
  label,
  value,
  changeLabel,
  trend = "neutral",
  icon: Icon,
}: KpiCardProps) {
  return (
    <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card hover:border-mm-faint/40 transition-colors">
      <div className="flex items-start justify-between mb-4">
        <span className="text-sm text-mm-muted">{label}</span>
        <div className="w-8 h-8 rounded-lg bg-mm-surface2 flex items-center justify-center text-brass-soft">
          <Icon size={15} strokeWidth={1.75} />
        </div>
      </div>
      <p className="font-mono text-2xl font-semibold text-mm-text tabular-nums">
        {value}
      </p>
      {changeLabel && (
        <div
          className={clsx(
            "flex items-center gap-1 mt-2 text-xs font-medium",
            trend === "up" && "text-positive",
            trend === "down" && "text-negative",
            trend === "neutral" && "text-mm-muted"
          )}
        >
          {trend === "up" && <TrendingUp size={13} />}
          {trend === "down" && <TrendingDown size={13} />}
          {changeLabel}
        </div>
      )}
    </div>
  );
}
