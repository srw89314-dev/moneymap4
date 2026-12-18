"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, LineChart, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { NetWorthSummary } from "@/lib/api";
import { balanceFrame, BRIEFING_KEY, money, readBriefing, signedMoney, type BalanceFrame } from "@/lib/wealth-tools";

function AnimatedBalance({ value, from }: { value: number; from: number }) {
  const [frame, setFrame] = useState(null as number | null);
  const shown = useRef(from);
  useEffect(() => {
    const startValue = shown.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(startValue - value) < 0.01) {
      shown.current = value;
      setFrame(value);
      return;
    }
    let request = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 1250);
      shown.current = startValue + (value - startValue) * (1 - (1 - progress) ** 4);
      setFrame(shown.current);
      if (progress < 1) request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [value]);

  return (
    <p className="wealth-briefing-reveal break-words font-display text-[clamp(2.25rem,7vw,5rem)] font-semibold leading-none tracking-[-0.075em] text-[#f6f3e8] tabular-nums">
      <span aria-hidden="true">{money(frame ?? from)}</span>
      <span className="sr-only">{money(value)}</span>
    </p>
  );
}

export default function WealthBriefing({ summary, updatedAt, fetching, failed, refresh }: {
  summary?: NetWorthSummary;
  updatedAt: number;
  fetching: boolean;
  failed: boolean;
  refresh: () => void;
}) {
  const [previous, setPrevious] = useState<BalanceFrame | null | undefined>(undefined);
  const populated = !!summary && (summary.assets.length > 0 || summary.liabilities.length > 0);
  useEffect(() => {
    setPrevious(readBriefing());
  }, []);
  useEffect(() => {
    if (previous === undefined || !summary || !populated || !updatedAt) return;
    try {
      localStorage.setItem(BRIEFING_KEY, JSON.stringify(balanceFrame(summary, updatedAt)));
    } catch {
      // The briefing also works without browser storage.
    }
  }, [previous, summary, populated, updatedAt]);

  const current = summary && populated ? balanceFrame(summary, updatedAt) : null;
  const hasComparison = !!current && !!previous;
  const diff = hasComparison ? Math.round((current.net - previous.net) * 100) / 100 : 0;
  const rows = current && previous ? [
    { name: "Cash", change: current.cash - previous.cash, href: "/net-worth" },
    { name: "Investments", change: current.investments - previous.investments, href: "/net-worth" },
    { name: "Other assets", change: current.other - previous.other, href: "/net-worth" },
    { name: "Debt impact", change: previous.liabilities - current.liabilities, href: "/debt" },
  ].map((row) => ({ ...row, change: Math.round(row.change * 100) / 100 }))
    .filter((row) => row.change !== 0).sort((a, b) => Math.abs(b.change) - Math.abs(a.change)) : [];
  const ChangeIcon = diff < 0 ? ArrowDownRight : ArrowUpRight;

  return (
    <section aria-labelledby="briefing-title" className="relative isolate overflow-hidden rounded-[1.65rem] border border-[#344358] bg-[#0b1522] shadow-[0_24px_80px_-38px_#000]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_88%_8%,#243c45_0%,transparent_57%),radial-gradient(ellipse_at_10%_100%,#241e2c_0%,transparent_54%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-48 -z-10 h-[35rem] w-[35rem] rounded-full border border-brass/10 shadow-[0_0_0_36px_#c9a2270d,0_0_0_72px_#c9a22708,0_0_0_108px_#c9a22705]" />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl border border-brass/30 bg-brass/10 text-brass-soft">
            <LineChart size={17} aria-hidden="true" />
          </div>
          <h1 id="briefing-title" className="font-display text-lg font-semibold text-mm-text sm:text-xl">Wealth briefing</h1>
        </div>
        <button type="button" onClick={refresh} disabled={fetching} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 disabled:opacity-50" aria-label="Refresh net worth">
          <RefreshCw size={14} className={fetching ? "motion-safe:animate-spin" : ""} aria-hidden="true" /> Refresh
        </button>
      </div>
      <div className="grid gap-7 p-5 sm:p-8 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
        <div className="min-w-0 self-center">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-brass-soft">Recorded net worth</p>
          {current && previous !== undefined ? <AnimatedBalance value={current.net} from={previous?.net ?? current.net} /> : (
            <p className="text-lg text-slate-300">{failed ? "Balances are temporarily unavailable." : fetching ? "Loading your balances." : "Add an asset or debt to calculate net worth."}</p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            {hasComparison && diff !== 0 && (
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono font-medium ${diff > 0 ? "bg-positive/10 text-positive" : "bg-negative/10 text-negative"}`}>
                <ChangeIcon size={15} aria-hidden="true" /> {signedMoney(diff)}
              </span>
            )}
            {current && <span className="text-slate-300">{hasComparison ? (diff === 0 ? "Net worth is unchanged since your last visit" : "since your last visit") : "Based on saved MoneyMap balances"}</span>}
          </div>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3">
            <a href="#war-room" className="inline-flex items-center gap-2 rounded-lg bg-brass-soft px-4 py-2.5 text-sm font-semibold text-[#171406] transition-colors hover:bg-[#f1dc99]">
              Open War Room <ArrowRight size={16} aria-hidden="true" />
            </a>
            <Link href="/ticker" target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-sm font-medium text-slate-300 hover:text-white">Open Windows ticker ?</Link>
          </div>
        </div>
        <div className="min-w-0 rounded-2xl border border-white/10 bg-[#080e18]/70 p-4 sm:p-5">
          <h2 className="mb-3 font-display text-base font-semibold text-mm-text">{hasComparison ? "What moved" : "Your balance sheet"}</h2>
          {rows.length ? (
            <ul className="divide-y divide-white/10">
              {rows.map((row) => <li key={row.name}>
                <Link href={row.href} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md py-2.5 text-sm text-slate-200 hover:text-brass-soft">
                  <span>{row.name}</span>
                  <span className={`font-mono tabular-nums ${row.change > 0 ? "text-positive" : "text-negative"}`}>{signedMoney(row.change)}</span>
                </Link>
              </li>)}
            </ul>
          ) : current && summary ? (
            <>
              <div className="space-y-2.5 text-sm">
                <div className="flex flex-wrap justify-between gap-2 text-slate-300"><span>Assets</span><span className="font-mono text-mm-text">{money(summary.total_assets)}</span></div>
                <div className="flex flex-wrap justify-between gap-2 text-slate-300"><span>Liabilities</span><span className="font-mono text-mm-text">{money(summary.total_liabilities)}</span></div>
              </div>
              <p className="mt-4 border-t border-white/10 pt-3 text-xs leading-relaxed text-slate-400">{hasComparison ? "Your saved balance categories haven't moved since your last visit." : "This visit sets the starting point for your next briefing on this browser."}</p>
            </>
          ) : <p className="text-sm text-slate-400">Saved assets and debts will appear here.</p>}
          <Link href="/net-worth" className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-brass-soft hover:underline">View Net Worth <ArrowRight size={13} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}
