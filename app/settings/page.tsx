"use client";

import { useState } from "react";
import Script from "next/script";
import { Download, Check, DatabaseBackup, ShieldAlert } from "lucide-react";
import { api } from "@/lib/api";
import BankConnection from "@/components/settings/FidelityConnection";

export default function SettingsPage() {
  const [status, setStatus] = useState<"idle" | "downloading" | "done" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkFailed, setSdkFailed] = useState(false);

  const handleDownload = async () => {
    setStatus("downloading");
    setErrorMessage("");
    try {
      await api.downloadBackup();
      setStatus("done");
      setTimeout(() => setStatus("idle"), 3000);
    } catch (err) {
      setStatus("error");
      setErrorMessage(err instanceof Error ? err.message : "Something went wrong.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-mm-text">
          Settings
        </h1>
        <p className="text-mm-muted text-sm mt-1">
          Manage your MoneyMap data.
        </p>
      </div>

      <Script src="https://cdn.plaid.com/link/v2/stable/link-initialize.js" onReady={() => setSdkReady(true)} onError={() => setSdkFailed(true)} />
      {sdkFailed && <p role="alert" className="text-sm text-negative">Plaid could not load. Reload Settings to try again.</p>}
      <BankConnection bank="fidelity" sdkReady={sdkReady} />
      <BankConnection bank="chase" sdkReady={sdkReady} />
      <BankConnection bank="climate-first" sdkReady={sdkReady} />
      <BankConnection bank="fifth-third" sdkReady={sdkReady} />
      <BankConnection bank="capital-one" sdkReady={sdkReady} />

      <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-brass/10 flex items-center justify-center shrink-0">
            <DatabaseBackup size={19} className="text-brass" strokeWidth={1.75} />
          </div>
          <div>
            <p className="font-display font-semibold text-sm text-mm-text">
              Download a Backup
            </p>
            <p className="text-mm-muted text-sm mt-0.5">
              Every debt, goal, transaction, and setting in MoneyMap, exported
              as a zip of CSV files - one per module. Opens in Excel, Google
              Sheets, or Numbers. This never changes anything in the app; it's
              a read-only snapshot.
            </p>
          </div>
        </div>

        {status === "error" && (
          <div className="bg-negative/10 border border-negative/30 text-negative text-sm rounded-lg px-4 py-3 mb-4 flex items-start gap-2">
            <ShieldAlert size={16} className="shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <button
          onClick={handleDownload}
          disabled={status === "downloading"}
          className="flex items-center gap-1.5 bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {status === "downloading" ? (
            "Preparing download."
          ) : status === "done" ? (
            <>
              <Check size={16} /> Downloaded
            </>
          ) : (
            <>
              <Download size={16} strokeWidth={2.5} /> Download Backup
            </>
          )}
        </button>

        <p className="text-mm-faint text-xs mt-3">
          Worth doing every so often, and definitely before any big change -
          there's no automatic backup of your data yet.
        </p>
      </div>
    </div>
  );
}
