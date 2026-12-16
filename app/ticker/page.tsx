"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import NetWorthTicker from "@/components/dashboard/NetWorthTicker";

export default function DesktopTickerPage() {
  const { data, isFetching, refetch, error } = useQuery({
    queryKey: ["net-worth", "summary"],
    queryFn: api.getNetWorthSummary,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
  return (
    <main className="bg-[#050b12] min-h-screen p-3 flex items-start">
      <div className="w-full max-w-xl">
        <NetWorthTicker summary={data} isFetching={isFetching} onRefresh={() => { void refetch(); }} />
        {error && <p role="alert" className="text-negative text-xs mt-2">Unable to update. Check your MoneyMap connection.</p>}
        <p className="mt-2 text-[11px] text-mm-muted px-2">Windows floating view · Keep this small window open. The display rechecks saved MoneyMap data every 60 seconds, not bank feeds. To keep it above other apps, use your preferred Windows always-on-top utility.</p>
      </div>
    </main>
  );
}
