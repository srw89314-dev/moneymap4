"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { InvestmentAllocationSlice } from "@/lib/api";

const COLORS = ["#C9A227", "#35D0BA", "#8B93A7", "#5B6478", "#E4C866", "#F1717A"];

const LABELS: Record<string, string> = {
  brokerage: "Brokerage",
  "401k": "401(k)",
  ira: "IRA",
  roth_ira: "Roth IRA",
  crypto: "Crypto",
  other: "Other",
};

interface InvestmentAllocationChartProps {
  allocation: InvestmentAllocationSlice[];
}

export default function InvestmentAllocationChart({
  allocation,
}: InvestmentAllocationChartProps) {
  if (allocation.length === 0) {
    return (
      <div className="flex items-center justify-center h-[180px] text-sm text-mm-faint">
        Add a holding to see your allocation
      </div>
    );
  }

  const data = allocation.map((a) => ({
    name: LABELS[a.account_type] || a.account_type,
    value: a.total,
  }));

  return (
    <ResponsiveContainer width="100%" height={180}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={55}
          outerRadius={80}
          paddingAngle={2}
          strokeWidth={0}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            background: "#131826",
            border: "1px solid #1E2536",
            borderRadius: 10,
            fontSize: 12,
          }}
          formatter={(v: number) => `$${v.toLocaleString()}`}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
