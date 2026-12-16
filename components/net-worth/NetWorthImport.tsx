"use client";

import { useState } from "react";
import { api, AssetCategory, NetWorthSummary } from "@/lib/api";

type ImportAsset = { name: string; category: AssetCategory; value: number; as_of?: string };
type ImportDebt = { name: string; balance: number; interest_rate: number; minimum_payment: number; debt_type: "credit_card" | "student_loan" | "auto" | "personal" | "other"; as_of?: string };
type ImportBundle = { assets?: ImportAsset[]; debts?: ImportDebt[]; notes?: string[] };

export default function NetWorthImport({ summary, onComplete }: { summary: NetWorthSummary; onComplete: () => void }) {
  const [bundle, setBundle] = useState<ImportBundle | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  async function load(file?: File) {
    setError("");
    setSuccess("");
    setConfirmed(false);
    setBundle(null);
    if (!file) return;
    try {
      const parsed: ImportBundle = JSON.parse(await file.text());
      if (!Array.isArray(parsed.assets) || !Array.isArray(parsed.debts)) throw new Error("Expected assets and debts arrays.");
      const names = new Set<string>();
      for (const a of parsed.assets) {
        if (!a.name || !["cash", "investment", "real_estate", "vehicle", "other"].includes(a.category) || !Number.isFinite(a.value) || a.value < 0) throw new Error("Invalid asset row.");
        const key = "asset:" + a.name.toLowerCase().trim();
        if (names.has(key)) throw new Error("Duplicate asset name in file.");
        names.add(key);
      }
      for (const d of parsed.debts) {
        if (!d.name || !Number.isFinite(d.balance) || d.balance <= 0 || !Number.isFinite(d.interest_rate) || d.interest_rate < 0 || !Number.isFinite(d.minimum_payment) || d.minimum_payment <= 0 || !["credit_card", "student_loan", "auto", "personal", "other"].includes(d.debt_type)) throw new Error("Invalid debt row.");
        const key = "debt:" + d.name.toLowerCase().trim();
        if (names.has(key)) throw new Error("Duplicate debt name in file.");
        names.add(key);
      }
      setBundle(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to read that JSON file.");
    }
  }

  const match = (name: string, other: string) => name.trim().toLowerCase() === other.trim().toLowerCase();
  const matchingAssets = bundle?.assets?.filter(a => summary.assets.some(b => match(a.name, b.name))).length ?? 0;
  const matchingDebts = bundle?.debts?.filter(d => summary.liabilities.some(b => match(d.name, b.name))).length ?? 0;

  async function importData() {
    if (!bundle || !confirmed || busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    let completed = 0;
    try {
      const currentAssets = (await api.getNetWorthSummary()).assets;
      const debts = await api.listDebts();
      for (const row of bundle.assets ?? []) {
        const existing = currentAssets.find(a => match(a.name, row.name));
        if (existing) await api.updateAsset(existing.id, { value: row.value, category: row.category });
        else await api.createAsset(row.name, row.category, row.value);
        completed += 1;
      }
      for (const row of bundle.debts ?? []) {
        const existing = debts.find(d => match(d.name, row.name));
        if (existing) await api.updateDebt(existing.id, { balance: row.balance, interest_rate: row.interest_rate, minimum_payment: row.minimum_payment, debt_type: row.debt_type });
        else await api.createDebt({ name: row.name, balance: row.balance, interest_rate: row.interest_rate, minimum_payment: row.minimum_payment, debt_type: row.debt_type });
        completed += 1;
      }
      setSuccess(`Imported ${completed} records into your private MoneyMap database.`);
      onComplete();
    } catch (e) {
      setError(`Stopped after ${completed} records. ${e instanceof Error ? e.message : "Import failed."} Please check the records before retrying.`);
      onComplete();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
      <h2 className="font-display font-semibold text-mm-text">Import private account snapshot</h2>
      <p className="text-xs text-mm-muted mt-2">Select a JSON snapshot from your PC. The file is read locally, and approved values are saved through your authenticated MoneyMap connection. Nothing is added to GitHub.</p>
      <input aria-label="Select financial snapshot JSON" type="file" accept=".json,application/json" onChange={e => { void load(e.target.files?.[0]); }} className="block mt-4 text-sm text-mm-text max-w-full" />
      {bundle && <div className="mt-4 text-sm space-y-2">
        <p>{bundle.assets?.length ?? 0} assets and {bundle.debts?.length ?? 0} debts ready for review.</p>
        <p className="text-amber-300 text-xs">Matching names will be updated ({matchingAssets} assets, {matchingDebts} debts); new names will be added. Different names for the same account can cause double-counting. Existing entries not listed in the file are never deleted. Verify your SoFi loan and recently paid-off Capital One cards separately.</p>
        <div className="max-h-48 overflow-auto text-xs font-mono space-y-1">
          {bundle.assets?.map(a => <div key={a.name}>{a.name}: ${a.value.toFixed(2)} {a.as_of ? `(as of ${a.as_of})` : ""}</div>)}
          {bundle.debts?.map(d => <div key={d.name}>{d.name}: −${d.balance.toFixed(2)} {d.as_of ? `(as of ${d.as_of})` : ""}</div>)}
        </div>
        {bundle.notes?.map((note, i) => <p key={i} className="text-xs text-mm-muted">{note}</p>)}
        <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} />I reviewed the amounts and checked for duplicate entries. I understand this is a dated snapshot, not live bank synchronization.</label>
        <button type="button" disabled={!confirmed || busy} onClick={() => { void importData(); }} className="bg-brass text-mm-bg rounded-lg px-4 py-2 disabled:opacity-50">{busy ? "Importing..." : "Import reviewed snapshot"}</button>
      </div>}
      {error && <p role="alert" className="text-negative text-xs mt-3">{error}</p>}
      {success && <p role="status" className="text-positive text-xs mt-3">{success}</p>}
    </section>
  );
}
