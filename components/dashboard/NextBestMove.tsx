import { ArrowRight, Sparkles } from "lucide-react";

interface NextBestMoveProps {
  action: string;
  reason: string;
}

export default function NextBestMove({ action, reason }: NextBestMoveProps) {
  return (
    <div className="relative overflow-hidden rounded-card border border-brass-dim/40 bg-gradient-to-br from-mm-surface to-mm-surface2 p-6 shadow-card">
      <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-brass/10 blur-2xl" />
      <div className="relative flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-brass/15 flex items-center justify-center text-brass-soft shrink-0">
          <Sparkles size={17} />
        </div>
        <div className="flex-1">
          <p className="text-xs font-medium uppercase tracking-wider text-brass-soft mb-1">
            Today&apos;s Next Best Move
          </p>
          <p className="font-display text-lg font-semibold text-mm-text mb-1.5">
            {action}
          </p>
          <p className="text-sm text-mm-muted leading-relaxed">{reason}</p>
        </div>
      </div>
      <button className="mt-4 flex items-center gap-1.5 text-sm font-medium text-brass-soft hover:text-brass transition-colors">
        Take action <ArrowRight size={14} />
      </button>
    </div>
  );
}
