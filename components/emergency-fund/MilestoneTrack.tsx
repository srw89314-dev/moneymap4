import { Check } from "lucide-react";
import { EFMilestone } from "@/lib/api";

interface MilestoneTrackProps {
  milestones: EFMilestone[];
  percentFunded: number;
}

export default function MilestoneTrack({
  milestones,
  percentFunded,
}: MilestoneTrackProps) {
  return (
    <div className="relative pt-2 pb-6">
      <div className="h-1.5 bg-mm-surface2 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-brass to-brass-soft rounded-full transition-all duration-700"
          style={{ width: `${Math.min(percentFunded, 100)}%` }}
        />
      </div>
      <div className="flex justify-between mt-3">
        {milestones.map((m) => (
          <div key={m.percent} className="flex flex-col items-center gap-1.5">
            <div
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                m.reached
                  ? "bg-brass text-mm-bg"
                  : "bg-mm-surface2 text-mm-faint border border-mm-border"
              }`}
            >
              {m.reached ? <Check size={11} strokeWidth={3} /> : m.percent}
            </div>
            <span className="text-[11px] text-mm-muted">
              ${m.amount.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
