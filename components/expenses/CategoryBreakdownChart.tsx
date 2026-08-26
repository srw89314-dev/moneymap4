"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { CategoryBreakdown } from "@/lib/api";

const COLORS = [
  "#C9A227",
  "#35D0BA",
  "#8B93A7",
  "#5B6478",
  "#E4C866",
  "#2DD4BF",
  "#F1717A",
  "#7C8AAE",
  "#3E4A63",
];

const LABELS: Record<string, string> = {
  housing: "Housing",
  transportation: "Transportation",
  food: "Food",
  entertainment: "Entertainment",
  shopping: "Shopping",
  health: "Health",
  utilities: "Utilities",
  subscriptions: "Subscriptions",
  other: "Other",
};

interface CategoryBreakdownChartProps {
  breakdown: CategoryBreakdown[];
}

export default function CategoryBreakdownChart({
  breakdown,
}: CategoryBreakdownChartProps) {
  if (breakdown.length === 0) {
    return (
      <div className="flex items-center justify-center h-[180px] text-sm text-mm-faint">
        No expenses logged this month
      </div>
    );
  }

  const data = breakdown.map((b) => ({
    name: LABELS[b.category] || b.category,
    value: b.total,
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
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
