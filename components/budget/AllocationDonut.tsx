"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { BudgetCategoryTotal } from "@/lib/api";

const COLORS: Record<string, string> = {
  fixed: "#8B93A7",
  variable: "#5B6478",
  subscription: "#C9A227",
  savings: "#35D0BA",
};

const LABELS: Record<string, string> = {
  fixed: "Fixed",
  variable: "Variable",
  subscription: "Subscriptions",
  savings: "Savings",
};

interface AllocationDonutProps {
  categories: BudgetCategoryTotal[];
  leftover: number;
}

export default function AllocationDonut({
  categories,
  leftover,
}: AllocationDonutProps) {
  const data: { name: string; value: number; key: string }[] = categories
    .filter((c) => c.total > 0)
    .map((c) => ({ name: LABELS[c.category_type], value: c.total, key: c.category_type }));

  if (leftover > 0) {
    data.push({ name: "Unallocated", value: leftover, key: "unallocated" });
  }

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[180px] text-sm text-mm-faint">
        Add budget items to see your allocation
      </div>
    );
  }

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
          {data.map((entry) => (
            <Cell
              key={entry.key}
              fill={COLORS[entry.key] || "#2A3348"}
              opacity={entry.key === "unallocated" ? 0.25 : 1}
            />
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
