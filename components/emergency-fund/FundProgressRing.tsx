"use client";

import { motion } from "framer-motion";

interface FundProgressRingProps {
  percentFunded: number;
  monthsCovered: number;
  targetMonths: number;
}

const RADIUS = 90;
const STROKE = 12;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function FundProgressRing({
  percentFunded,
  monthsCovered,
  targetMonths,
}: FundProgressRingProps) {
  const progress = Math.max(0, Math.min(100, percentFunded)) / 100;
  const dashOffset = CIRCUMFERENCE * (1 - progress);
  const isFunded = percentFunded >= 100;

  return (
    <div className="relative flex flex-col items-center justify-center py-4">
      <svg width={220} height={220} viewBox="0 0 220 220" className="-rotate-90">
        <circle
          cx={110}
          cy={110}
          r={RADIUS}
          fill="none"
          stroke="#1E2536"
          strokeWidth={STROKE}
        />
        <motion.circle
          cx={110}
          cy={110}
          r={RADIUS}
          fill="none"
          stroke={isFunded ? "#35D0BA" : "#C9A227"}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          initial={{ strokeDashoffset: CIRCUMFERENCE }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          style={{
            filter: `drop-shadow(0 0 6px ${
              isFunded ? "rgba(53,208,186,0.45)" : "rgba(201,162,39,0.45)"
            })`,
          }}
        />
      </svg>

      <div className="absolute flex flex-col items-center">
        <span className="font-display font-bold text-4xl text-mm-text tabular-nums">
          {Math.round(percentFunded)}%
        </span>
        <span className="text-xs text-mm-muted mt-2 max-w-[140px] text-center leading-snug">
          {monthsCovered} of {targetMonths} months covered
        </span>
      </div>
    </div>
  );
}
