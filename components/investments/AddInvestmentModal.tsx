"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Investment, InvestmentAccountType, RiskLevel } from "@/lib/api";

interface AddInvestmentModalProps {
  initialInvestment?: Investment;
  onClose: () => void;
  onSave: (
    name: string,
    accountType: InvestmentAccountType,
    currentValue: number,
    costBasis: number,
    riskLevel: RiskLevel
  ) => Promise<void>;
}

const ACCOUNT_TYPES: { value: InvestmentAccountType; label: string }[] = [
  { value: "brokerage", label: "Brokerage" },
  { value: "401k", label: "401(k)" },
  { value: "ira", label: "IRA" },
  { value: "roth_ira", label: "Roth IRA" },
  { value: "crypto", label: "Crypto" },
  { value: "other", label: "Other" },
];

const RISK_LEVELS: { value: RiskLevel; label: string }[] = [
  { value: "conservative", label: "Conservative" },
  { value: "moderate", label: "Moderate" },
  { value: "aggressive", label: "Aggressive" },
];

export default function AddInvestmentModal({ initialInvestment, onClose, onSave }: AddInvestmentModalProps) {
  const [name, setName] = useState(initialInvestment?.name || "");
  const [accountType, setAccountType] = useState<InvestmentAccountType>(initialInvestment?.account_type || "brokerage");
  const [currentValue, setCurrentValue] = useState(initialInvestment ? String(initialInvestment.current_value) : "");
  const [costBasis, setCostBasis] = useState(initialInvestment ? String(initialInvestment.cost_basis) : "");
  const [riskLevel, setRiskLevel] = useState<RiskLevel>(initialInvestment?.risk_level || "moderate");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const valueNum = parseFloat(currentValue);
    const basisNum = costBasis ? parseFloat(costBasis) : 0;
    if (!name.trim() || isNaN(valueNum) || valueNum < 0) {
      setError("Please enter a name and a valid current value.");
      return;
    }
    setSaving(true);
    try {
      await onSave(name.trim(), accountType, valueNum, basisNum, riskLevel);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
      <div className="bg-mm-surface border border-mm-border rounded-card w-full max-w-md p-6 shadow-card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-semibold text-mm-text">
            {initialInvestment ? "Edit Investment" : "Add Investment"}
          </h2>
          <button
            onClick={onClose}
            className="text-mm-faint hover:text-mm-text transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Fidelity Brokerage, Vanguard 401k"
              autoFocus
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
            />
          </div>

          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">Account Type</label>
            <div className="grid grid-cols-3 gap-1.5">
              {ACCOUNT_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setAccountType(t.value)}
                  className={`text-xs py-2 rounded-lg border transition-colors ${
                    accountType === t.value
                      ? "bg-brass text-mm-bg border-brass font-medium"
                      : "bg-mm-surface2 text-mm-muted border-mm-border hover:text-mm-text"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">
                Current Value ($)
              </label>
              <input
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                placeholder="18,500"
                inputMode="decimal"
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
              />
            </div>
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">
                Cost Basis ($, optional)
              </label>
              <input
                value={costBasis}
                onChange={(e) => setCostBasis(e.target.value)}
                placeholder="15,000"
                inputMode="decimal"
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">Risk Level</label>
            <div className="grid grid-cols-3 gap-1.5">
              {RISK_LEVELS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRiskLevel(r.value)}
                  className={`text-xs py-2 rounded-lg border transition-colors ${
                    riskLevel === r.value
                      ? "bg-brass text-mm-bg border-brass font-medium"
                      : "bg-mm-surface2 text-mm-muted border-mm-border hover:text-mm-text"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-negative">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-brass text-mm-bg font-medium text-sm py-2.5 rounded-lg hover:bg-brass-soft transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : initialInvestment ? "Save Changes" : "Add Investment"}
          </button>
        </form>
      </div>
    </div>
  );
}
