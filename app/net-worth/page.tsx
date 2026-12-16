"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Wallet, LineChart, Home, Car, CircleDollarSign, Camera, Check } from "lucide-react";
import { api, AssetCategory } from "@/lib/api";
import KpiCard from "@/components/dashboard/KpiCard";
import AssetCategorySection from "@/components/net-worth/AssetCategorySection";
import LiabilitiesList from "@/components/net-worth/LiabilitiesList";
import NetWorthTrendChart from "@/components/net-worth/NetWorthTrendChart";
import NetWorthImport from "@/components/net-worth/NetWorthImport";

const CATEGORY_ICONS: Record<AssetCategory, typeof Wallet> = {
  cash: Wallet,
  investment: LineChart,
  real_estate: Home,
  vehicle: Car,
  other: CircleDollarSign,
};

const CATEGORY_ORDER: AssetCategory[] = [
  "cash",
  "investment",
  "real_estate",
  "vehicle",
  "other",
];

export default function NetWorthPage() {
  const queryClient = useQueryClient();
  const [snapshotLogged, setSnapshotLogged] = useState(false);

  const { data: summary, error } = useQuery({
    queryKey: ["net-worth", "summary"],
    queryFn: api.getNetWorthSummary,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["net-worth", "summary"] });

  const addAssetMutation = useMutation({
    mutationFn: ({
      category,
      name,
      value,
    }: {
      category: AssetCategory;
      name: string;
      value: number;
    }) => api.createAsset(name, category, value),
    onSuccess: invalidate,
  });

  const deleteAssetMutation = useMutation({
    mutationFn: (id: number) => api.deleteAsset(id),
    onSuccess: invalidate,
  });

  const updateAssetMutation = useMutation({
    mutationFn: ({ id, name, value }: { id: number; name: string; value: number }) =>
      api.updateAsset(id, { name, value }),
    onSuccess: invalidate,
  });

  const snapshotMutation = useMutation({
    mutationFn: api.logNetWorthSnapshot,
    onSuccess: () => {
      invalidate();
      setSnapshotLogged(true);
      setTimeout(() => setSnapshotLogged(false), 2500);
    },
  });

  const assetsByCategory = (category: AssetCategory) =>
    summary?.assets.filter((a) => a.category === category) ?? [];

  const categoryTotal = (category: AssetCategory) =>
    assetsByCategory(category).reduce((sum, a) => sum + a.value, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-mm-text">
            Net Worth
          </h1>
          <p className="text-mm-muted text-sm mt-1">
            Everything you own, minus everything you owe.
          </p>
        </div>
        <button
          onClick={() => snapshotMutation.mutate()}
          className="flex items-center gap-1.5 bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors"
        >
          {snapshotLogged ? (
            <>
              <Check size={16} /> Logged
            </>
          ) : (
            <>
              <Camera size={16} />
              Log Today&apos;s Snapshot
            </>
          )}
        </button>
      </div>

      {error instanceof Error && (
        <div className="bg-negative/10 border border-negative/30 text-negative text-sm rounded-lg px-4 py-3">
          {error.message}
        </div>
      )}

      {summary && (
        <>
          <NetWorthImport summary={summary} onComplete={invalidate} />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <KpiCard
              label="Net Worth"
              value={`$${summary.net_worth.toLocaleString()}`}
              icon={LineChart}
            />
            <KpiCard
              label="Total Assets"
              value={`$${summary.total_assets.toLocaleString()}`}
              icon={Wallet}
            />
            <KpiCard
              label="Total Liabilities"
              value={`$${summary.total_liabilities.toLocaleString()}`}
              icon={CircleDollarSign}
            />
          </div>

          <div className="bg-mm-surface border border-mm-border rounded-card p-6 shadow-card">
            <p className="font-display font-semibold text-sm text-mm-text mb-1">
              Net Worth Over Time
            </p>
            <p className="text-xs text-mm-muted mb-2">
              Click &quot;Log Today&apos;s Snapshot&quot; anytime you want to
              record a data point
            </p>
            <NetWorthTrendChart snapshots={summary.snapshots} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {CATEGORY_ORDER.map((category) => (
              <AssetCategorySection
                key={category}
                categoryType={category}
                icon={CATEGORY_ICONS[category]}
                items={assetsByCategory(category)}
                total={categoryTotal(category)}
                onAdd={async (name, value) => {
                  await addAssetMutation.mutateAsync({ category, name, value });
                }}
                onDelete={(id) => deleteAssetMutation.mutate(id)}
                onUpdate={async (id, name, value) => { await updateAssetMutation.mutateAsync({ id, name, value }); }}
              />
            ))}

            <LiabilitiesList
              liabilities={summary.liabilities}
              total={summary.total_liabilities}
            />
          </div>
        </>
      )}
    </div>
  );
}
