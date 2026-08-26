"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { RetirementGrowthPoint } from "@/lib/api";

interface RetirementGrowthChartProps {
  data: RetirementGrowthPoint[];
  retirementAge: number;
}

export default function RetirementGrowthChart({
  data,
  retirementAge,
}: RetirementGrowthChartProps) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="retirementGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C9A227" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#C9A227" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#1E2536" vertical={false} />
        <XAxis
          dataKey="age"
          tickFormatter={(a) => `${a}`}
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
          labelFormatter={(a) => `Age ${a}`}
          formatter={(v: number) => [`$${v.toLocaleString()}`, "Balance"]}
        />
        <ReferenceLine
          x={retirementAge}
          stroke="#8A7220"
          strokeDasharray="4 4"
          label={{ value: "Retirement", fill: "#8A7220", fontSize: 11, position: "top" }}
        />
        <Area
          type="monotone"
          dataKey="balance"
          stroke="#C9A227"
          strokeWidth={2}
          fill="url(#retirementGradient)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
