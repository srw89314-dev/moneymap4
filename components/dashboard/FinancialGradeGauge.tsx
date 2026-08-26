"use client";

import { motion } from "framer-motion";

interface FinancialGradeGaugeProps {
  score: number; // 0-100
  label?: string;
}

const RADIUS = 90;
const STROKE = 10;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function gradeLetter(score: number) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

export default function FinancialGradeGauge({
  score,
  label = "Financial Health",
}: FinancialGradeGaugeProps) {
  const progress = Math.max(0, Math.min(100, score)) / 100;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <div className="relative flex flex-col items-center justify-center py-4">
      <svg width={220} height={220} viewBox="0 0 220 220" className="-rotate-90">
        {/* Track */}
        <circle
          cx={110}
          cy={110}
          r={RADIUS}
          fill="none"
          stroke="#1E2536"
          strokeWidth={STROKE}
        />
        {/* Progress arc, drawn like an instrument needle sweep */}
        <motion.circle
          cx={110}
          cy={110}
          r={RADIUS}
          fill="none"
          stroke="#C9A227"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          initial={{ strokeDashoffset: CIRCUMFERENCE }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          style={{ filter: "drop-shadow(0 0 6px rgba(201,162,39,0.45))" }}
        />
        {/* Fine tick marks for the instrument-panel feel */}
        {Array.from({ length: 40 }).map((_, i) => {
          const angle = (i / 40) * 360;
          const isMajor = i % 5 === 0;
          return (
            <line
              key={i}
              x1={110}
              y1={110 - RADIUS - STROKE / 2 - 2}
              x2={110}
              y2={110 - RADIUS - STROKE / 2 - (isMajor ? 8 : 4)}
              stroke="#2A3348"
              strokeWidth={isMajor ? 1.5 : 1}
              transform={`rotate(${angle} 110 110)`}
            />
          );
        })}
      </svg>

      <div className="absolute flex flex-col items-center">
        <span className="font-display font-bold text-5xl text-mm-text tabular-nums">
          {Math.round(score)}
        </span>
        <span className="font-mono text-xs text-brass-soft mt-1 tracking-wide">
          GRADE {gradeLetter(score)}
        </span>
        <span className="text-xs text-mm-muted mt-2 max-w-[140px] text-center leading-snug">
          {label}
        </span>
      </div>
    </div>
  );
}
