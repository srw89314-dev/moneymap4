"use client";

interface StrategyToggleProps {
  value: "snowball" | "avalanche";
  onChange: (value: "snowball" | "avalanche") => void;
}

export default function StrategyToggle({ value, onChange }: StrategyToggleProps) {
  return (
    <div className="inline-flex bg-mm-surface2 border border-mm-border rounded-lg p-1">
      {(["snowball", "avalanche"] as const).map((strategy) => (
        <button
          key={strategy}
          onClick={() => onChange(strategy)}
          className={`px-4 py-1.5 rounded-md text-sm font-medium capitalize transition-colors ${
            value === strategy
              ? "bg-brass text-mm-bg"
              : "text-mm-muted hover:text-mm-text"
          }`}
        >
          {strategy}
        </button>
      ))}
    </div>
  );
}
