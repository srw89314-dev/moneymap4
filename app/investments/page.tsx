"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, LineChart, TrendingUp, Gauge } from "lucide-react";
import { api, Investment, InvestmentAccountType, RiskLevel } from "@/lib/api";
import KpiCard from "@/components/dashboard/KpiCard";
import AddInvestmentModal from "@/components/investments/AddInvestmentModal";
import HoldingsList from "@/components/investments/HoldingsList";
import InvestmentAllocationChart from "@/components/investments/InvestmentAllocationChart";
import GrowthProjectionChart from "@/components/investments/GrowthProjectionChart";

export default function InvestmentsPage() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [returnRate, setReturnRate] = useState(7);
  const [editingInvestment, setEditingInvestment] = useState<Investment | null>(null);

  const { data: summary, error } = useQuery({
    queryKey: ["investments", "summary", returnRate],
    queryFn: () => api.getInvestmentSummary(returnRate, 20),
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["investments", "summary"] });

  const addMutation = useMutation({
    mutationFn: ({
      name,
      accountType,
      currentValue,
      costBasis,
      riskLevel,
    }: {
      name: string;
      accountType: InvestmentAccountType;
      currentValue: number;
      costBasis: number;
      riskLevel: RiskLevel;
    }) => api.createInvestment(name, accountType, currentValue, costBasis, riskLevel),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteInvestment(id),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name, accountType, currentValue, costBasis, riskLevel }: { id: number; name: string; accountType: InvestmentAccountType; currentValue: number; costBasis: number; riskLevel: RiskLevel }) =>
      api.updateInvestment(id, { name, account_type: accountType, current_value: currentValue, cost_basis: costBasis, risk_level: riskLevel }),
    onSuccess: invalidate,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-mm-text">
            Investments
          </h1>
          <p className="text-mm-muted text-sm mt-1">
            Your portfolio, at a glance.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors"
        >
          <Plus size={16} strokeWidth={2.5} />
          Add Investment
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
              label="Total Portfolio Value"
              value={`$${summary.total_value.toLocaleString()}`}
              icon={LineChart}
            />
            <KpiCard
              label="Total Gain / Loss"
              value={`${summary.total_gain_loss >= 0 ? "+" : ""}$${summary.total_gain_loss.toLocaleString()}`}
              changeLabel={`${summary.total_gain_loss_percent}%`}
              trend={summary.total_gain_loss >= 0 ? "up" : "down"}
              icon={TrendingUp}
            />
            <KpiCard
              label="Portfolio Risk Score"
              value={`${summary.risk_score}/100`}
              changeLabel={
                summary.risk_score >= 70
                  ? "Aggressive"
                  : summary.risk_score >= 40
                  ? "Moderate"
                  : "Conservative"
              }
              trend="neutral"
              icon={Gauge}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card lg:col-span-1 flex flex-col justify-center">
              <p className="font-display font-semibold text-sm text-mm-text mb-1">
                Allocation
              </p>
              <p className="text-xs text-mm-muted mb-2">By account type</p>
              <InvestmentAllocationChart allocation={summary.allocation} />
            </div>

            <div className="lg:col-span-2 bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
              <div className="flex items-center justify-between mb-1">
                <p className="font-display font-semibold text-sm text-mm-text">
                  20-Year Projection
                </p>
              </div>
              <p className="text-xs text-mm-muted mb-3">
                Assuming a{" "}
                <span className="text-brass-soft font-medium">{returnRate}%</span>{" "}
                average annual return, no additional contributions
              </p>
              <input
                type="range"
                min={1}
                max={15}
                step={0.5}
                value={returnRate}
                onChange={(e) => setReturnRate(Number(e.target.value))}
                className="w-full accent-brass mb-3"
              />
              <GrowthProjectionChart data={summary.projected_growth} />
            </div>
          </div>

          <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
            <p className="font-display font-semibold text-sm text-mm-text mb-2">
              Holdings
            </p>
            <HoldingsList
              holdings={summary.accounts}
              onEdit={(investment) => setEditingInvestment(investment)}
              onDelete={(id) => deleteMutation.mutate(id)}
            />
          </div>
        </>
      )}

      {showModal && (
        <AddInvestmentModal
          onClose={() => setShowModal(false)}
          onSave={async (name, accountType, currentValue, costBasis, riskLevel) => {
            await addMutation.mutateAsync({
              name,
              accountType,
              currentValue,
              costBasis,
              riskLevel,
            });
          }}
        />
      )}

      {editingInvestment && (
        <AddInvestmentModal
          initialInvestment={editingInvestment}
          onClose={() => setEditingInvestment(null)}
          onSave={async (name, accountType, currentValue, costBasis, riskLevel) => {
            await updateMutation.mutateAsync({ id: editingInvestment.id, name, accountType, currentValue, costBasis, riskLevel });
          }}
        />
      )}
    </div>
  );
}
