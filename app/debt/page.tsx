"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, TrendingDown, Calendar, PiggyBank } from "lucide-react";
import { api, Debt, DebtInput } from "@/lib/api";
import DebtCard from "@/components/debt/DebtCard";
import AddDebtModal from "@/components/debt/AddDebtModal";
import PayoffChart from "@/components/debt/PayoffChart";
import StrategyToggle from "@/components/debt/StrategyToggle";
import KpiCard from "@/components/dashboard/KpiCard";
import { money } from "@/lib/wealth-tools";

export default function DebtCenterPage() {
  const queryClient = useQueryClient();
  const [strategy, setStrategy] = useState<"snowball" | "avalanche">("avalanche");
  const [extraPayment, setExtraPayment] = useState(200);
  const [showModal, setShowModal] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);

  const { data: debts = [], error: debtsError } = useQuery({
    queryKey: ["debts"],
    queryFn: api.listDebts,
  });
  const { data: syncedCards = [] } = useQuery({
    queryKey: ["capital-one", "cards"],
    queryFn: api.listCapitalOneCards,
  });
  const balanceOnlyCards = syncedCards.filter((card) => card.debt_id === null);

  const { data: summary } = useQuery({
    queryKey: ["debts", "summary", extraPayment],
    queryFn: () => api.getSummary(extraPayment),
    enabled: debts.length > 0 || balanceOnlyCards.some((card) => card.balance > 0),
  });

  const invalidateDebts = () => {
    queryClient.invalidateQueries({ queryKey: ["debts"] });
  };

  const addDebtMutation = useMutation({
    mutationFn: (debt: DebtInput) => api.createDebt(debt),
    onSuccess: invalidateDebts,
  });

  const updateDebtMutation = useMutation({
    mutationFn: ({ id, debt }: { id: number; debt: DebtInput }) =>
      api.updateDebt(id, debt),
    onSuccess: invalidateDebts,
  });

  const deleteDebtMutation = useMutation({
    mutationFn: (id: number) => api.deleteDebt(id),
    onSuccess: invalidateDebts,
  });

  const plan = summary ? summary[strategy] : null;
  const priorityDebtName = plan?.payoff_order[0];

  const error =
    debtsError instanceof Error
      ? debtsError.message
      : addDebtMutation.error instanceof Error
      ? addDebtMutation.error.message
      : updateDebtMutation.error instanceof Error
      ? updateDebtMutation.error.message
      : null;

  const closeModal = () => {
    setShowModal(false);
    setEditingDebt(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-mm-text">
            Debt Center
          </h1>
          <p className="text-mm-muted text-sm mt-1">
            Every debt, one clear path to zero.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors"
        >
          <Plus size={16} strokeWidth={2.5} />
          Add Debt
        </button>
      </div>

      {error && (
        <div className="bg-negative/10 border border-negative/30 text-negative text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {debts.length === 0 && balanceOnlyCards.length === 0 && !error && (
        <div className="bg-mm-surface border border-mm-border rounded-card p-10 text-center">
          <p className="text-mm-text font-medium mb-1">No debts on file yet</p>
          <p className="text-mm-muted text-sm mb-4">
            Add your first one to see your personalized payoff plan.
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors"
          >
            Add Your First Debt
          </button>
        </div>
      )}

      {debts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {debts.map((debt) => (
            <DebtCard
              key={debt.id}
              debt={debt}
              isPriority={debt.name === priorityDebtName}
              onDelete={(id) => deleteDebtMutation.mutate(id)}
              onEdit={(d) => setEditingDebt(d)}
            />
          ))}
        </div>
      )}

      {balanceOnlyCards.length > 0 && (
        <section aria-label="Linked Capital One cards" className="rounded-card border border-mm-border bg-mm-surface p-5 shadow-card">
          <h2 className="font-display font-semibold text-mm-text">Linked Capital One cards</h2>
          <div className="mt-3 divide-y divide-mm-border">
            {balanceOnlyCards.map((card) => (
              <div key={card.name} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="text-mm-text">{card.name}</span>
                <span className="font-mono text-mm-text">{money(card.balance)}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-mm-muted">These balances count toward what you owe. Payoff estimates use debts with a saved rate and monthly payment.</p>
        </section>
      )}

      {summary && plan && debts.some((debt) => debt.balance > 0) && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <KpiCard
              label="Debt Freedom Score"
              value={`${summary.debt_freedom_score}/100`}
              icon={PiggyBank}
            />
            <KpiCard
              label={balanceOnlyCards.some((card) => card.balance > 0) ? "Modeled Payoff Date" : "Debt-Free Date"}
              value={plan.payoff_date}
              changeLabel={`${plan.months_to_payoff} months away`}
              trend="neutral"
              icon={Calendar}
            />
            <KpiCard
              label="Interest Saved"
              value={`$${plan.interest_saved_vs_minimum.toLocaleString()}`}
              changeLabel="vs. paying minimums only"
              trend="up"
              icon={TrendingDown}
            />
          </div>

          <div className="bg-mm-surface border border-mm-border rounded-card p-6 shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
              <div>
                <p className="font-display font-semibold text-mm-text">
                  Payoff Timeline
                </p>
                <p className="text-xs text-mm-muted mt-0.5">
                  Paying an extra{" "}
                  <span className="text-brass-soft font-medium">
                    ${extraPayment}/mo
                  </span>{" "}
                  beyond minimums
                </p>
              </div>
              <StrategyToggle value={strategy} onChange={setStrategy} />
            </div>

            <div className="mb-5">
              <label className="text-xs text-mm-muted mb-2 block">
                Extra monthly payment: ${extraPayment}
              </label>
              <input
                type="range"
                min={0}
                max={1000}
                step={25}
                value={extraPayment}
                onChange={(e) => setExtraPayment(Number(e.target.value))}
                className="w-full accent-brass"
              />
            </div>

            <PayoffChart timeline={plan.timeline} />

            <div className="mt-4 pt-4 border-t border-mm-border">
              <p className="text-xs text-mm-muted mb-2">Payoff order</p>
              <div className="flex flex-wrap gap-2">
                {plan.payoff_order.map((name, i) => (
                  <span
                    key={name}
                    className="flex items-center gap-1.5 bg-mm-surface2 text-xs text-mm-text px-2.5 py-1 rounded-full"
                  >
                    <span className="text-brass-soft font-mono">{i + 1}</span>
                    {name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {(showModal || editingDebt) && (
        <AddDebtModal
          onClose={closeModal}
          initialDebt={editingDebt}
          onSave={async (debt) => {
            if (editingDebt) {
              await updateDebtMutation.mutateAsync({ id: editingDebt.id, debt });
            } else {
              await addDebtMutation.mutateAsync(debt);
            }
          }}
        />
      )}
    </div>
  );
}
