"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Settings2, Sparkles, PiggyBank, Target } from "lucide-react";
import { api } from "@/lib/api";
import FundProgressRing from "@/components/emergency-fund/FundProgressRing";
import MilestoneTrack from "@/components/emergency-fund/MilestoneTrack";
import SettingsModal from "@/components/emergency-fund/SettingsModal";
import AddTransactionForm from "@/components/emergency-fund/AddTransactionForm";
import TransactionList from "@/components/emergency-fund/TransactionList";
import KpiCard from "@/components/dashboard/KpiCard";

export default function EmergencyFundPage() {
  const queryClient = useQueryClient();
  const [showSettings, setShowSettings] = useState(false);

  const { data: summary, error } = useQuery({
    queryKey: ["emergency-fund", "summary"],
    queryFn: api.getEmergencyFundSummary,
  });

  // First-time setup: auto-open settings once we know expenses haven't been set
  useEffect(() => {
    if (summary && summary.monthly_essential_expenses === 0) {
      setShowSettings(true);
    }
  }, [summary]);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["emergency-fund", "summary"] });

  const settingsMutation = useMutation({
    mutationFn: ({ expenses, targetMonths }: { expenses: number; targetMonths: number }) =>
      api.updateEmergencyFundSettings(expenses, targetMonths),
    onSuccess: invalidate,
  });

  const addTxnMutation = useMutation({
    mutationFn: ({ amount, note }: { amount: number; note?: string }) =>
      api.addEmergencyFundTransaction(amount, note),
    onSuccess: invalidate,
  });

  const deleteTxnMutation = useMutation({
    mutationFn: (id: number) => api.deleteEmergencyFundTransaction(id),
    onSuccess: invalidate,
  });

  const updateTxnMutation = useMutation({
    mutationFn: ({ id, updates }: { id: number; updates: Parameters<typeof api.updateEmergencyFundTransaction>[1] }) =>
      api.updateEmergencyFundTransaction(id, updates),
    onSuccess: invalidate,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-mm-text">
            Emergency Fund
          </h1>
          <p className="text-mm-muted text-sm mt-1">
            Your cushion for the unexpected.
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
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-mm-surface border border-mm-border rounded-card shadow-card flex flex-col items-center justify-center lg:col-span-1">
              <FundProgressRing
                percentFunded={summary.percent_funded}
                monthsCovered={summary.months_covered}
                targetMonths={summary.target_months}
              />
            </div>

            <div className="lg:col-span-2 grid grid-cols-2 gap-4">
              <KpiCard
                label="Current Balance"
                value={`$${summary.current_balance.toLocaleString()}`}
                icon={PiggyBank}
              />
              <KpiCard
                label="Target Amount"
                value={`$${summary.target_amount.toLocaleString()}`}
                changeLabel={`${summary.target_months} months of expenses`}
                trend="neutral"
                icon={Target}
              />
              <div className="col-span-2 bg-mm-surface border border-brass-dim/40 rounded-card p-4 shadow-card">
                <div className="flex items-start gap-2.5">
                  <Sparkles size={16} className="text-brass-soft mt-0.5 shrink-0" />
                  <p className="text-sm text-mm-text leading-relaxed">
                    {summary.recommendation}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-mm-surface border border-mm-border rounded-card p-6 shadow-card">
            <p className="font-display font-semibold text-mm-text mb-1">
              Milestones
            </p>
            <p className="text-xs text-mm-muted mb-4">
              Based on a ${summary.target_amount.toLocaleString()} target
            </p>
            <MilestoneTrack
              milestones={summary.milestones}
              percentFunded={summary.percent_funded}
            />
          </div>

          <div className="bg-mm-surface border border-mm-border rounded-card p-6 shadow-card">
            <p className="font-display font-semibold text-mm-text mb-4">
              Add a Contribution or Withdrawal
            </p>
            <AddTransactionForm
              onAdd={async (amount, note) => {
                await addTxnMutation.mutateAsync({ amount, note });
              }}
            />

            <div className="mt-5 pt-4 border-t border-mm-border">
              <p className="text-xs text-mm-muted mb-1">History</p>
              <TransactionList
                transactions={summary.transactions}
                onUpdate={async (id, updates) => { await updateTxnMutation.mutateAsync({ id, updates }); }}
                onDelete={(id) => deleteTxnMutation.mutate(id)}
              />
            </div>
          </div>
        </>
      )}

      {showSettings && summary && (
        <SettingsModal
          currentExpenses={summary.monthly_essential_expenses}
          currentTargetMonths={summary.target_months}
          onClose={() => setShowSettings(false)}
          onSave={async (expenses, targetMonths) => {
            await settingsMutation.mutateAsync({ expenses, targetMonths });
          }}
        />
      )}
    </div>
  );
}
