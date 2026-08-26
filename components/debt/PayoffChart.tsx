"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { PayoffMonth } from "@/lib/api";

interface PayoffChartProps {
  timeline: PayoffMonth[];
}

export default function PayoffChart({ timeline }: PayoffChartProps) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={timeline} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="balanceGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C9A227" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#C9A227" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#1E2536" vertical={false} />
        <XAxis
          dataKey="month"
          tickFormatter={(m) => `${m}mo`}
          stroke="#5B6478"
          tick={{ fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
          stroke="#5B6478"
          tick={{ fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={40}
        />
        <Tooltip
          contentStyle={{
            background: "#131826",
            border: "1px solid #1E2536",
            borderRadius: 10,
            fontSize: 12,
          }}
          labelFormatter={(m) => `Month ${m}`}
          formatter={(v: number) => [`$${v.toLocaleString()}`, "Balance"]}
        />
        <Area
          type="monotone"
          dataKey="total_balance"
          stroke="#C9A227"
          strokeWidth={2}
          fill="url(#balanceGradient)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
