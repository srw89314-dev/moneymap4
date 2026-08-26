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
import { GrowthPoint } from "@/lib/api";

interface GrowthProjectionChartProps {
  data: GrowthPoint[];
}

export default function GrowthProjectionChart({ data }: GrowthProjectionChartProps) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="growthGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#35D0BA" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#35D0BA" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#1E2536" vertical={false} />
        <XAxis
          dataKey="year"
          tickFormatter={(y) => `Yr ${y}`}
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
          width={44}
        />
        <Tooltip
          contentStyle={{
            background: "#131826",
            border: "1px solid #1E2536",
            borderRadius: 10,
            fontSize: 12,
          }}
          labelFormatter={(y) => `Year ${y}`}
          formatter={(v: number) => [`$${v.toLocaleString()}`, "Projected Value"]}
        />
        <Area
          type="monotone"
          dataKey="value"
          stroke="#35D0BA"
          strokeWidth={2}
          fill="url(#growthGradient)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
