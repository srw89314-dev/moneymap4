"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
  const [displayedValue, setDisplayedValue] = useState<number | null>(null);
  const previousValue = useRef<number | null>(null);
  const populated = !!summary && (summary.assets.length > 0 || summary.liabilities.length > 0);
  const actualValue = populated ? summary!.net_worth : null;

  // Animate only when a genuinely new MoneyMap balance arrives.
  // Never synthesize daily or per-second wealth changes.
  useEffect(() => {
    if (actualValue === null) {
      setDisplayedValue(null);
      previousValue.current = null;
      return;
    }
    const from = previousValue.current;
    previousValue.current = actualValue;
    if (from === null || from === actualValue) {
      setDisplayedValue(actualValue);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const animate = (now: number) => {
      const t = Math.min((now - start) / 900, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayedValue(from + (actualValue - from) * eased);
      if (t < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [actualValue]);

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
    <section aria-label="Net worth ticker" className="relative overflow-hidden bg-[#080e16] border border-[#254053] rounded-card shadow-card p-5 sm:p-6">
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none opacity-20" style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent 0px, transparent 3px, #223c50 4px)" }} />
      <div className="relative flex justify-between items-center gap-3">
        <p className="text-xs uppercase tracking-widest text-mm-muted">MONEYMAP // WEALTH MONITOR</p>
        <button type="button" onClick={onRefresh} disabled={isFetching}
          className="text-mm-muted hover:text-mm-text disabled:opacity-50 flex gap-1 items-center text-xs"
          aria-label="Refresh net worth from MoneyMap">
          <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} /> Refresh
        </button>
      </div>
      <div aria-live="polite" className="relative mt-4 font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-[#e8f5ff] tracking-tight">
        {displayedValue !== null ? money(displayedValue) : "Not calculated yet"}
      </div>
      <div className={`relative flex items-center gap-2 mt-2 text-sm ${statusClass}`}>
        <Icon size={18} aria-hidden="true" />
        {difference === null
          ? "No comparison available"
          : `${difference > 0 ? "+" : difference < 0 ? "−" : ""}${money(Math.abs(difference))}${percentage !== null ? ` (${percentage.toFixed(2)}%)` : ""} since last snapshot`}
      </div>
      <div className="relative flex flex-wrap items-center justify-between gap-2 mt-4 text-xs text-mm-muted">
        <span>{previous ? `Compared with saved snapshot: ${previous.snapshot_date}` : "Save a snapshot on the Net Worth page to track changes."}</span>
        <Link href="/net-worth" className="text-brass-soft hover:underline">View breakdown →</Link>
      </div>
      <p className="relative text-xs text-mm-muted mt-3">
        Uses values entered in MoneyMap. Refresh checks the latest saved data, not live bank balances.
      </p>
    </section>
  );
}
