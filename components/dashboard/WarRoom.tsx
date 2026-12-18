"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowDownToLine, Bookmark, Landmark, RotateCcw, SlidersHorizontal, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { api, type Asset, type EFSummary } from "@/lib/api";
import { duration, money, monthsToGoal, payoff, SCENARIOS_KEY } from "@/lib/wealth-tools";

interface Scenario {
  id: string;
  monthly: number;
  debtShare: number;
  target: number;
  debtId: number | null;
  reserveId: string;
}

const splitOptions = [
  { title: "Debt first", share: 100 },
  { title: "Split evenly", share: 50 },
  { title: "Cash first", share: 0 },
];
const fieldClass = "w-full rounded-lg border border-white/15 bg-[#0b121d] px-3 py-2.5 text-sm text-mm-text focus:border-brass focus:outline-none";

function loadScenarios(): Scenario[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SCENARIOS_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry) => entry && typeof entry.id === "string"
      && Number.isFinite(entry.monthly) && entry.monthly >= 0 && entry.monthly <= 5000
      && Number.isFinite(entry.debtShare) && entry.debtShare >= 0 && entry.debtShare <= 100
      && Number.isFinite(entry.target) && entry.target > 0 && entry.target <= 10000000
      && (entry.debtId === null || Number.isInteger(entry.debtId))
      && typeof entry.reserveId === "string").slice(0, 4);
  } catch {
    return [];
  }
}

export default function WarRoom({ ef, assets }: { ef?: EFSummary; assets: Asset[] }) {
  const { data: debts, isLoading, isError } = useQuery({ queryKey: ["debts"], queryFn: api.listDebts });
  const [monthly, setMonthly] = useState(500);
  const [debtShare, setDebtShare] = useState(50);
  const [goalInput, setGoalInput] = useState("");
  const [chosenDebt, setChosenDebt] = useState<number | null>(null);
  const [chosenReserve, setChosenReserve] = useState("");
  const [saved, setSaved] = useState<Scenario[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => setSaved(loadScenarios()), []);

  const openDebts = (debts ?? []).filter((debt) => debt.balance > 0).sort((a, b) => b.interest_rate - a.interest_rate);
  const debt = openDebts.find((entry) => entry.id === chosenDebt) ?? openDebts[0];
  const cash = assets.filter((asset) => asset.category === "cash");
  const reserveOptions = [
    ...(ef ? [{ id: "tracker", name: "Emergency Fund tracker", balance: ef.current_balance }] : []),
    ...cash.map((asset) => ({ id: String(asset.id), name: asset.name, balance: asset.value })),
  ];
  const reserve = reserveOptions.find((entry) => entry.id === chosenReserve)
    ?? reserveOptions.find((entry) => entry.id !== "tracker" && /emergency fund/i.test(entry.name))
    ?? reserveOptions[0];
  const defaultGoal = ef && ef.target_amount > 0 ? Math.round(ef.target_amount) : 10000;
  const target = goalInput === "" ? defaultGoal : Number(goalInput);
  const validTarget = target > 0 && target <= 10000000;
  const towardDebt = debt ? Math.round(monthly * debtShare) / 100 : 0;
  const towardCash = Math.round((monthly - towardDebt) * 100) / 100;
  const minimumPlan = debt ? payoff(debt, 0) : null;
  const projected = debt ? payoff(debt, towardDebt) : null;
  const monthsAhead = minimumPlan && projected ? minimumPlan.months - projected.months : 0;
  const interestSaved = minimumPlan && projected ? Math.max(0, minimumPlan.interest - projected.interest) : null;
  const reserveMonths = reserve && validTarget ? monthsToGoal(reserve.balance, target, towardCash) : null;
  const reserveProgress = reserve && validTarget ? Math.max(0, Math.min(100, reserve.balance / target * 100)) : 0;

  function store(next: Scenario[], message: string) {
    try {
      localStorage.setItem(SCENARIOS_KEY, JSON.stringify(next));
      setNotice(message);
    } catch {
      setNotice("Browser storage is unavailable. This scenario will last until you close the page.");
    }
    setSaved(next);
  }

  function saveScenario() {
    if (!validTarget) return;
    const scenario = { id: String(Date.now()), monthly, debtShare, target, debtId: debt?.id ?? null, reserveId: reserve?.id ?? "" };
    const duplicate = saved.some((entry) => entry.monthly === monthly && entry.debtShare === debtShare
      && entry.target === target && entry.debtId === scenario.debtId && entry.reserveId === scenario.reserveId);
    if (duplicate) {
      setNotice("This scenario is already saved.");
      return;
    }
    if (saved.length >= 4) {
      setNotice("Remove a saved scenario to make room for another.");
      return;
    }
    store([scenario, ...saved], "Scenario saved on this browser.");
  }

  function loadScenario(scenario: Scenario) {
    setMonthly(scenario.monthly);
    setDebtShare(scenario.debtShare);
    setGoalInput(String(scenario.target));
    setChosenDebt(scenario.debtId);
    setChosenReserve(scenario.reserveId);
    setNotice("Scenario loaded using your latest saved balances.");
  }

  function reset() {
    setMonthly(500);
    setDebtShare(50);
    setGoalInput("");
    setChosenDebt(null);
    setChosenReserve("");
    setNotice("Scenario reset.");
  }

  return (
    <section id="war-room" aria-labelledby="war-room-title" className="scroll-mt-8 rounded-[1.65rem] border border-[#344358] bg-[#121c2a] shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 p-5 sm:px-8">
        <div>
          <h2 id="war-room-title" className="flex items-center gap-2 font-display text-2xl font-semibold text-mm-text"><SlidersHorizontal className="text-brass-soft" size={21} aria-hidden="true" /> War Room</h2>
          <p className="mt-1 text-sm text-slate-300">See what an extra dollar does for debt payoff and your cash reserve.</p>
        </div>
        <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-slate-300 hover:text-white"><RotateCcw size={15} aria-hidden="true" /> Reset</button>
      </div>
      <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="war-monthly" className="text-sm font-medium text-mm-text">Extra per month</label>
              <output htmlFor="war-monthly" className="font-mono text-lg text-brass-soft">{money(monthly)}</output>
            </div>
            <input id="war-monthly" type="range" min="0" max="5000" step="25" value={monthly} onChange={(event) => setMonthly(Number(event.target.value))} className="my-3 w-full accent-brass" />
            <div className="flex flex-wrap gap-2">
              {[100, 250, 500, 1000].map((amount) => <button type="button" key={amount} onClick={() => setMonthly(amount)} aria-pressed={monthly === amount} className={`rounded-lg border px-3 py-1.5 text-xs ${monthly === amount ? "border-brass/60 bg-brass/15 text-brass-soft" : "border-white/15 text-slate-300 hover:border-brass/60"}`}>${amount}</button>)}
            </div>
          </div>
          <div>
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <label htmlFor="war-split" className="font-medium text-mm-text">Split toward debt</label>
              <output htmlFor="war-split" className="font-mono text-slate-300">{debt ? debtShare : 0}%</output>
            </div>
            <input id="war-split" type="range" min="0" max="100" step="5" value={debt ? debtShare : 0} disabled={!debt} onChange={(event) => setDebtShare(Number(event.target.value))} className="my-3 w-full accent-brass disabled:opacity-40" />
            <div className="flex flex-wrap gap-2">
              {splitOptions.map((option) => <button type="button" key={option.share} onClick={() => setDebtShare(option.share)} disabled={!debt} aria-pressed={!!debt && debtShare === option.share} className={`rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40 ${debt && debtShare === option.share ? "border-brass/60 bg-brass/15 text-brass-soft" : "border-white/15 text-slate-300 hover:border-brass/60"}`}>{option.title}</button>)}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs text-slate-300">Debt to model
              <select aria-label="Debt to model" value={debt?.id ?? ""} onChange={(event) => setChosenDebt(Number(event.target.value))} disabled={!debt} className={fieldClass}>
                {!debt && <option value="">{isLoading ? "Loading debts." : isError ? "Debts unavailable" : "No open debts"}</option>}
                {openDebts.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-xs text-slate-300">Cash reserve to model
              <select aria-label="Cash reserve to model" value={reserve?.id ?? ""} onChange={(event) => setChosenReserve(event.target.value)} disabled={!reserve} className={fieldClass}>
                {!reserve && <option value="">No reserve balance</option>}
                {reserveOptions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-[9rem] flex-1 space-y-1.5 text-xs text-slate-300">Cash goal ($)
              <input aria-label="Cash goal" className={fieldClass} type="number" min="1" max="10000000" step="1" value={goalInput === "" ? defaultGoal : goalInput} onChange={(event) => setGoalInput(event.target.value || "0")} aria-invalid={!validTarget} />
            </label>
            <button type="button" onClick={saveScenario} disabled={!validTarget} className="inline-flex items-center gap-2 rounded-lg border border-brass/40 px-3 py-2.5 text-sm font-medium text-brass-soft hover:bg-brass/10 disabled:opacity-40"><Bookmark size={16} aria-hidden="true" /> Save scenario</button>
          </div>
          {!validTarget && <p role="alert" className="text-xs text-negative">Enter a cash goal between $1 and $10,000,000.</p>}
        </div>
        <div className="space-y-3" aria-label="Scenario results">
          <div className="flex h-2 overflow-hidden rounded-full bg-[#293447]" aria-hidden="true">
            <div className="bg-brass transition-[width] duration-300" style={{ width: `${monthly && debt ? debtShare : 0}%` }} />
            <div className="bg-positive transition-[width] duration-300" style={{ width: `${monthly ? (debt ? 100 - debtShare : 100) : 0}%` }} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-brass/20 bg-[#0d1520] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-brass-soft"><ArrowDownToLine size={16} aria-hidden="true" /> Debt payoff</p>
              <p className="mt-3 font-display text-2xl font-semibold text-mm-text">{debt ? duration(projected?.months ?? null) : "-"}</p>
              <p className="mt-1 text-sm text-slate-300">{money(towardDebt)} extra / month</p>
              {debt && <div className="mt-4 space-y-1 border-t border-white/10 pt-3 text-xs leading-relaxed text-slate-400">
                <p>{minimumPlan ? `${duration(minimumPlan.months)} at saved payment` : "Saved payment has no payoff estimate"}</p>
                {monthsAhead > 0 && <p className="text-brass-soft">{duration(monthsAhead)} sooner</p>}
                {interestSaved !== null && <p>{money(interestSaved)} estimated interest saved</p>}
              </div>}
            </div>
            <div className="min-w-0 rounded-xl border border-positive/20 bg-[#0d1520] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-positive"><Landmark size={16} aria-hidden="true" /> Cash goal</p>
              <p className="mt-3 font-display text-2xl font-semibold text-mm-text">{!reserve || !validTarget ? "-" : reserveMonths === null ? "No contributions" : duration(reserveMonths)}</p>
              <p className="mt-1 text-sm text-slate-300">{money(towardCash)} added / month</p>
              {reserve && validTarget && <div className="mt-4 border-t border-white/10 pt-3 text-xs leading-relaxed text-slate-400">
                <p>{money(reserve.balance)} saved of {money(target)}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#293447]" aria-hidden="true"><div className="h-full rounded-full bg-positive" style={{ width: `${reserveProgress}%` }} /></div>
              </div>}
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">Estimates use your saved balances, current loan rate, and monthly payments. Savings interest and new borrowing are excluded. Scenarios don't move money.</p>
          <div role="status" className="text-xs text-brass-soft">{notice}</div>
          {saved.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-[#0d1520] p-3">
              <h3 className="px-1 pb-2 text-sm font-semibold text-mm-text">Saved scenarios</h3>
              <ul className="divide-y divide-white/10">
                {saved.map((scenario) => <li key={scenario.id} className="flex items-center justify-between gap-2">
                  <button type="button" onClick={() => loadScenario(scenario)} className="min-w-0 flex-1 px-1 py-2 text-left text-xs text-slate-300 hover:text-brass-soft">{money(scenario.monthly)}/mo � {scenario.debtShare}% to debt � {money(scenario.target)} cash goal</button>
                  <button type="button" onClick={() => store(saved.filter((entry) => entry.id !== scenario.id), "Scenario removed.")} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Remove saved scenario"><Trash2 size={14} aria-hidden="true" /></button>
                </li>)}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
