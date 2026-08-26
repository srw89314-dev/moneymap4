"use client";

import { useState } from "react";
import { X, Settings2 } from "lucide-react";
import { RetirementSummary } from "@/lib/api";

interface RetirementSettingsModalProps {
  current: RetirementSummary;
  onClose: () => void;
  onSave: (settings: {
    current_age: number;
    retirement_age: number;
    current_savings: number;
    monthly_contribution: number;
    expected_annual_return: number;
    desired_annual_income: number;
  }) => Promise<void>;
}

export default function RetirementSettingsModal({
  current,
  onClose,
  onSave,
}: RetirementSettingsModalProps) {
  const [currentAge, setCurrentAge] = useState(String(current.current_age));
  const [retirementAge, setRetirementAge] = useState(String(current.retirement_age));
  const [currentSavings, setCurrentSavings] = useState(String(current.current_savings));
  const [monthlyContribution, setMonthlyContribution] = useState(
    String(current.monthly_contribution)
  );
  const [expectedReturn, setExpectedReturn] = useState(String(current.expected_annual_return));
  const [desiredIncome, setDesiredIncome] = useState(String(current.desired_annual_income));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const values = {
      current_age: parseInt(currentAge),
      retirement_age: parseInt(retirementAge),
      current_savings: parseFloat(currentSavings),
      monthly_contribution: parseFloat(monthlyContribution),
      expected_annual_return: parseFloat(expectedReturn),
      desired_annual_income: parseFloat(desiredIncome),
    };
    if (Object.values(values).some((v) => isNaN(v))) {
      setError("Please fill in every field with a valid number.");
      return;
    }
    if (values.retirement_age <= values.current_age) {
      setError("Retirement age must be after your current age.");
      return;
    }
    setSaving(true);
    try {
      await onSave(values);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
      <div className="bg-mm-surface border border-mm-border rounded-card w-full max-w-md p-6 shadow-card max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-semibold text-mm-text flex items-center gap-2">
            <Settings2 size={17} className="text-brass-soft" />
            Retirement Settings
          </h2>
          <button
            onClick={onClose}
            className="text-mm-faint hover:text-mm-text transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">Current Age</label>
              <input
                value={currentAge}
                onChange={(e) => setCurrentAge(e.target.value)}
                inputMode="numeric"
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text focus:outline-none focus:border-brass/50"
              />
            </div>
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">
                Retirement Age
              </label>
              <input
                value={retirementAge}
                onChange={(e) => setRetirementAge(e.target.value)}
                inputMode="numeric"
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text focus:outline-none focus:border-brass/50"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">
              Current Retirement Savings ($)
            </label>
            <input
              value={currentSavings}
              onChange={(e) => setCurrentSavings(e.target.value)}
              inputMode="decimal"
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text focus:outline-none focus:border-brass/50"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">
                Monthly Contribution ($)
              </label>
              <input
                value={monthlyContribution}
                onChange={(e) => setMonthlyContribution(e.target.value)}
                inputMode="decimal"
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text focus:outline-none focus:border-brass/50"
              />
            </div>
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">
                Expected Return (%)
              </label>
              <input
                value={expectedReturn}
                onChange={(e) => setExpectedReturn(e.target.value)}
                inputMode="decimal"
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text focus:outline-none focus:border-brass/50"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">
              Desired Annual Retirement Income ($)
            </label>
            <input
              value={desiredIncome}
              onChange={(e) => setDesiredIncome(e.target.value)}
              inputMode="decimal"
              placeholder="e.g. 60,000"
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
            />
          </div>

          {error && <p className="text-xs text-negative">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-brass text-mm-bg font-medium text-sm py-2.5 rounded-lg hover:bg-brass-soft transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </form>
      </div>
    </div>
  );
}
