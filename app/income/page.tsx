"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Wallet, TrendingUp, Repeat, Check } from "lucide-react";
import { api, IncomeSource, IncomeSourceType, IncomeFrequency } from "@/lib/api";
import KpiCard from "@/components/dashboard/KpiCard";
import AddIncomeModal from "@/components/income/AddIncomeModal";
import IncomeRow from "@/components/income/IncomeRow";

export default function IncomePage() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [synced, setSynced] = useState(false);
  const [editingSource, setEditingSource] = useState<IncomeSource | null>(null);

  const { data: summary, error } = useQuery({
    queryKey: ["income", "summary"],
    queryFn: api.getIncomeSummary,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["income", "summary"] });

  const createMutation = useMutation({
    mutationFn: ({
      name,
      sourceType,
      amount,
      frequency,
    }: {
      name: string;
      sourceType: IncomeSourceType;
      amount: number;
      frequency: IncomeFrequency;
    }) => api.createIncomeSource(name, sourceType, amount, frequency),
    onSuccess: invalidate,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      api.updateIncomeSource(id, { is_active: isActive }),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name, sourceType, amount, frequency }: { id: number; name: string; sourceType: IncomeSourceType; amount: number; frequency: IncomeFrequency }) =>
      api.updateIncomeSource(id, { name, source_type: sourceType, amount, frequency }),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteIncomeSource(id),
    onSuccess: invalidate,
  });

  const syncMutation = useMutation({
    mutationFn: (income: number) => api.updateBudgetSettings(income),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budget", "summary"] });
      setSynced(true);
      setTimeout(() => setSynced(false), 2500);
    },
  });

  const recurringSources = summary?.sources.filter((s) => s.frequency !== "one_time") ?? [];
  const oneTimeSources = summary?.sources.filter((s) => s.frequency === "one_time") ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-mm-text">
            Income Center
          </h1>
          <p className="text-mm-muted text-sm mt-1">
            Every dollar coming in, in one place.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors"
        >
          <Plus size={16} strokeWidth={2.5} />
          Add Income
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
              label="Total Monthly Income"
              value={`$${summary.total_monthly_income.toLocaleString()}`}
              icon={Wallet}
            />
            <KpiCard
              label="Active Sources"
              value={String(summary.active_source_count)}
              icon={Repeat}
            />
            <KpiCard
              label="One-Time This Year"
              value={`$${summary.one_time_total.toLocaleString()}`}
              icon={TrendingUp}
            />
          </div>

          {summary.total_monthly_income > 0 && (
            <div className="bg-mm-surface border border-brass-dim/40 rounded-card p-4 shadow-card flex items-center justify-between">
              <p className="text-sm text-mm-text">
                Keep your Budget Center in sync with this total income figure.
              </p>
              <button
                onClick={() => syncMutation.mutate(summary.total_monthly_income)}
                className="flex items-center gap-1.5 bg-brass text-mm-bg text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-brass-soft transition-colors shrink-0"
              >
                {synced ? (
                  <>
                    <Check size={14} /> Synced
                  </>
                ) : (
                  "Sync to Budget"
                )}
              </button>
            </div>
          )}

          <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
            <p className="font-display font-semibold text-sm text-mm-text mb-2">
              Recurring Income
            </p>
            {recurringSources.length === 0 ? (
              <p className="text-sm text-mm-muted py-4">
                No recurring income sources yet.
              </p>
            ) : (
              <div className="divide-y divide-mm-border">
                {recurringSources.map((s) => (
                  <IncomeRow
                    key={s.id}
                    source={s}
                    onEdit={(source) => setEditingSource(source)}
                    onToggleActive={(id, isActive) =>
                      toggleMutation.mutate({ id, isActive })
                    }
                    onDelete={(id) => deleteMutation.mutate(id)}
                  />
                ))}
              </div>
            )}
          </div>

          {oneTimeSources.length > 0 && (
            <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
              <p className="font-display font-semibold text-sm text-mm-text mb-2">
                One-Time Additions
              </p>
              <div className="divide-y divide-mm-border">
                {oneTimeSources.map((s) => (
                  <IncomeRow
                    key={s.id}
                    source={s}
                    onEdit={(source) => setEditingSource(source)}
                    onToggleActive={(id, isActive) =>
                      toggleMutation.mutate({ id, isActive })
                    }
                    onDelete={(id) => deleteMutation.mutate(id)}
                  />
                ))}
              </div>
            </div>
          )}

          {summary.sources.length === 0 && (
            <div className="bg-mm-surface border border-mm-border rounded-card p-10 text-center">
              <p className="text-mm-text font-medium mb-1">
                No income sources yet
              </p>
              <p className="text-mm-muted text-sm mb-4">
                Add your paycheck to get started — side hustles and bonuses
                can come later.
              </p>
              <button
                onClick={() => setShowModal(true)}
                className="bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors"
              >
                Add Your First Income Source
              </button>
            </div>
          )}
        </>
      )}

      {showModal && (
        <AddIncomeModal
          onClose={() => setShowModal(false)}
          onSave={async (name, sourceType, amount, frequency) => {
            await createMutation.mutateAsync({ name, sourceType, amount, frequency });
          }}
        />
      )}

      {editingSource && (
        <AddIncomeModal
          initialSource={editingSource}
          onClose={() => setEditingSource(null)}
          onSave={async (name, sourceType, amount, frequency) => {
            await updateMutation.mutateAsync({ id: editingSource.id, name, sourceType, amount, frequency });
          }}
        />
      )}
    </div>
  );
}
