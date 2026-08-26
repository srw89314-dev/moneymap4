"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { NetWorthSnapshot } from "@/lib/api";

interface NetWorthTrendChartProps {
  snapshots: NetWorthSnapshot[];
}

export default function NetWorthTrendChart({ snapshots }: NetWorthTrendChartProps) {
  if (snapshots.length < 2) {
    return (
      <div className="flex items-center justify-center h-[200px] text-sm text-mm-faint text-center px-8">
        Log at least two snapshots (on different days) to see your net worth
        trend over time.
      </div>
    );
  }

  const data = snapshots.map((s) => ({
    date: new Date(s.snapshot_date).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    }),
    net_worth: s.net_worth,
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid stroke="#1E2536" vertical={false} />
        <XAxis
          dataKey="date"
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
          formatter={(v: number) => [`$${v.toLocaleString()}`, "Net Worth"]}
        />
        <Line
          type="monotone"
          dataKey="net_worth"
          stroke="#C9A227"
          strokeWidth={2.5}
          dot={{ fill: "#C9A227", r: 3 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
