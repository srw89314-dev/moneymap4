"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Settings2, PiggyBank, TrendingUp, Target } from "lucide-react";
import { api } from "@/lib/api";
import KpiCard from "@/components/dashboard/KpiCard";
import RetirementSettingsModal from "@/components/retirement/RetirementSettingsModal";
import RetirementGrowthChart from "@/components/retirement/RetirementGrowthChart";

export default function RetirementPage() {
  const queryClient = useQueryClient();
  const [showSettings, setShowSettings] = useState(false);

  const { data: summary, error } = useQuery({
    queryKey: ["retirement", "summary"],
    queryFn: api.getRetirementSummary,
  });

  // First-time setup: nudge the user to set real numbers instead of defaults
  useEffect(() => {
    if (summary && summary.desired_annual_income === 0) {
      setShowSettings(true);
    }
  }, [summary]);

  const settingsMutation = useMutation({
    mutationFn: api.updateRetirementSettings,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["retirement", "summary"] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-mm-text">
            Retirement
          </h1>
          <p className="text-mm-muted text-sm mt-1">
            Are you on track for the life you want later?
          </p>
        </div>
        <button
          onClick={() => setShowSettings(true)}
          className="flex items-center gap-1.5 bg-mm-surface border border-mm-border text-sm text-mm-text px-3 py-2 rounded-lg hover:border-brass/40 transition-colors"
        >
          <Settings2 size={15} />
          Settings
        </button>
      </div>

      {error instanceof Error && (
        <div className="bg-negative/10 border border-negative/30 text-negative text-sm rounded-lg px-4 py-3">
          {error.message}
        </div>
      )}

      {summary && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <KpiCard
              label="Projected Balance at Retirement"
              value={`$${summary.projected_balance.toLocaleString()}`}
              changeLabel={`Age ${summary.retirement_age} · ${summary.years_to_retirement} years away`}
              trend="neutral"
              icon={PiggyBank}
            />
            <KpiCard
              label="Sustainable Annual Income"
              value={`$${summary.sustainable_annual_income.toLocaleString()}`}
              changeLabel="Based on the 4% rule"
              trend="neutral"
              icon={TrendingUp}
            />
            <KpiCard
              label="Retirement Readiness"
              value={`${summary.readiness_score}/100`}
              changeLabel={
                summary.on_track
                  ? "On track for your goal"
                  : `$${Math.abs(summary.income_gap).toLocaleString()}/yr short`
              }
              trend={summary.on_track ? "up" : "down"}
              icon={Target}
            />
          </div>

          <div className="bg-mm-surface border border-mm-border rounded-card p-6 shadow-card">
            <p className="font-display font-semibold text-sm text-mm-text mb-1">
              Growth Timeline
            </p>
            <p className="text-xs text-mm-muted mb-3">
              ${summary.current_savings.toLocaleString()} today, plus $
              {summary.monthly_contribution.toLocaleString()}/mo, at{" "}
              {summary.expected_annual_return}% average annual return
            </p>
            <RetirementGrowthChart
              data={summary.growth_timeline}
              retirementAge={summary.retirement_age}
            />
          </div>

          {!summary.on_track && summary.desired_annual_income > 0 && (
            <div className="bg-mm-surface border border-brass-dim/40 rounded-card p-4 shadow-card">
              <p className="text-sm text-mm-text">
                To close the ${Math.abs(summary.income_gap).toLocaleString()}/yr
                gap, consider increasing your monthly contribution, adjusting
                your target retirement age, or revisiting your desired
                income in Settings.
              </p>
            </div>
          )}
        </>
      )}

      {showSettings && summary && (
        <RetirementSettingsModal
          current={summary}
          onClose={() => setShowSettings(false)}
          onSave={async (settings) => {
            await settingsMutation.mutateAsync(settings);
          }}
        />
      )}
    </div>
  );
}
