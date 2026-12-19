"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import { api, authToken } from "@/lib/api";
import { netWorthSummaryQuery } from "@/lib/net-worth-query";

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { token } = await api.login(password);
      authToken.set(token);
      void queryClient.prefetchQuery(netWorthSummaryQuery);
      router.push("/");
    } catch {
      setError("Incorrect password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mm-bg flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-brass/90 flex items-center justify-center shadow-glow mb-4">
            <span className="font-display font-bold text-mm-bg text-xl">M</span>
          </div>
          <h1 className="font-display font-semibold text-xl text-mm-text">
            MoneyMap
          </h1>
          <p className="text-mm-muted text-sm mt-1">Your financial command center</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-mm-surface border border-mm-border rounded-card p-6 shadow-card"
        >
          <label className="text-xs text-mm-muted mb-1.5 flex items-center gap-1.5">
            <Lock size={12} />
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2.5 text-sm text-mm-text focus:outline-none focus:border-brass/50 mb-4"
          />

          {error && <p className="text-xs text-negative mb-4">{error}</p>}

          <button
            type="submit"
            disabled={loading || !password}
            className="w-full bg-brass text-mm-bg font-medium text-sm py-2.5 rounded-lg hover:bg-brass-soft transition-colors disabled:opacity-60"
          >
            {loading ? "Checking..." : "Enter"}
          </button>
        </form>
      </div>
    </div>
  );
}
