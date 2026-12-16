"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Minus, RefreshCw } from "lucide-react";
import type { NetWorthSummary } from "@/lib/api";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

export default function NetWorthTicker({
  summary,
  isFetching,
  onRefresh,
}: {
  summary?: NetWorthSummary;
  isFetching: boolean;
  onRefresh: () => void;
}) {
  const populated = !!summary && (summary.assets.length > 0 || summary.liabilities.length > 0);
  const history = [...(summary?.snapshots ?? [])].sort(
    (a, b) => a.snapshot_date.localeCompare(b.snapshot_date) || a.id - b.id
  );
  const previous = history.length ? history[history.length - 1] : null;
  const difference = populated && previous ? summary!.net_worth - previous.net_worth : null;
  const change = difference === null ? "unknown" : difference > 0.005 ? "up" : difference < -0.005 ? "down" : "flat";
  const Icon = change === "up" ? ArrowUpRight : change === "down" ? ArrowDownRight : Minus;
  const statusClass = change === "up" ? "text-positive" : change === "down" ? "text-negative" : "text-mm-muted";
  const percentage = previous && previous.net_worth !== 0 && difference !== null
    ? (Math.abs(difference) / Math.abs(previous.net_worth)) * 100
    : null;

  return (
    <section aria-label="Net worth ticker" className="bg-mm-surface border border-mm-border rounded-card shadow-card p-5 sm:p-6">
      <div className="flex justify-between items-center gap-3">
        <p className="text-xs uppercase tracking-widest text-mm-muted">MoneyMap · Personal wealth ticker</p>
        <button type="button" onClick={onRefresh} disabled={isFetching}
          className="text-mm-muted hover:text-mm-text disabled:opacity-50 flex gap-1 items-center text-xs"
          aria-label="Refresh net worth from MoneyMap">
          <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} /> Refresh
        </button>
      </div>
      <div aria-live="polite" className="mt-3 font-mono text-3xl sm:text-4xl font-semibold text-mm-text tracking-tight">
        {populated ? money(summary!.net_worth) : "Not calculated yet"}
      </div>
      <div className={`flex items-center gap-2 mt-2 text-sm ${statusClass}`}>
        <Icon size={18} aria-hidden="true" />
        {difference === null
          ? "No comparison available"
          : `${difference > 0 ? "+" : difference < 0 ? "−" : ""}${money(Math.abs(difference))}${percentage !== null ? ` (${percentage.toFixed(2)}%)` : ""} since last snapshot`}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 mt-4 text-xs text-mm-muted">
        <span>{previous ? `Compared with saved snapshot: ${previous.snapshot_date}` : "Save a snapshot on the Net Worth page to track changes."}</span>
        <Link href="/net-worth" className="text-brass-soft hover:underline">View breakdown →</Link>
      </div>
      <p className="text-xs text-mm-muted mt-3">
        Uses values entered in MoneyMap. Refresh checks the latest saved data, not live bank balances.
      </p>
    </section>
  );
}
