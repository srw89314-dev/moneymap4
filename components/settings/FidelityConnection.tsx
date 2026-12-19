"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type FidelityStatus } from "@/lib/api";

interface PlaidLink {
  create(options: {
    token: string;
    receivedRedirectUri?: string;
    onSuccess: (publicToken: string, metadata: { institution?: { institution_id?: string } }) => void;
    onExit: (error: unknown) => void;
  }): { open: () => void; destroy: () => void };
}

const connections = {
  fidelity: {
    label: "Fidelity", id: "ins_12", description: "Connect read-only Fidelity balances for your net worth and ticker.",
    status: api.getFidelityStatus, start: api.createFidelityLink, connect: api.connectFidelity, sync: api.syncFidelity,
  },
  chase: {
    label: "Chase", id: "ins_56", description: "Connect your checking and savings balances. MoneyMap saves balances only.",
    status: api.getChaseStatus, start: api.createChaseLink, connect: api.connectChase, sync: api.syncChase,
  },
  "climate-first": {
    label: "Climate First", id: "ins_132411", description: "Connect the personal emergency fund balance to Net Worth and the War Room.",
    status: api.getClimateFirstStatus, start: api.createClimateFirstLink, connect: api.connectClimateFirst, sync: api.syncClimateFirst,
  },
  "fifth-third": {
    label: "Fifth Third", id: "ins_26", description: "Connect your Fifth Third checking balance to Net Worth and the ticker.",
    status: api.getFifthThirdStatus, start: api.createFifthThirdLink, connect: api.connectFifthThird, sync: api.syncFifthThird,
  },
  "capital-one": {
    label: "Capital One", id: "ins_128026", description: "Connect your credit card balances, including cards paid in full.",
    status: api.getCapitalOneStatus, start: api.createCapitalOneLink, connect: api.connectCapitalOne, sync: api.syncCapitalOne,
  },
};

function linkSdk() {
  return (window as Window & { Plaid?: PlaidLink }).Plaid;
}

export default function BankConnection({ bank, sdkReady }: { bank: keyof typeof connections; sdkReady: boolean }) {
  const config = connections[bank];
  const tokenKey = `moneymap-${bank}-link`;
  const modeKey = `moneymap-${bank}-link-update`;
  const queryClient = useQueryClient();
  const { data: status, isError } = useQuery({ queryKey: [bank, "status"], queryFn: config.status });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const resumed = useRef(false);

  const acceptStatus = useCallback((value: FidelityStatus) => {
    queryClient.setQueryData([bank, "status"], value);
    void queryClient.invalidateQueries({ queryKey: ["net-worth"] });
    if (bank === "capital-one") {
      void queryClient.invalidateQueries({ queryKey: ["debts"] });
      void queryClient.invalidateQueries({ queryKey: ["capital-one", "cards"] });
    }
  }, [bank, queryClient]);

  const openLink = useCallback((token: string, updateMode: boolean, redirect?: string) => {
    const sdk = linkSdk();
    if (!sdk) {
      setError("Plaid did not load. Reload this page to try again.");
      setBusy(false);
      return;
    }
    function finish() {
      sessionStorage.removeItem(tokenKey);
      sessionStorage.removeItem(modeKey);
      if (redirect) window.history.replaceState(null, "", "/settings");
      handler.destroy();
      setBusy(false);
    }
    const handler = sdk.create({
      token,
      ...(redirect ? { receivedRedirectUri: redirect } : {}),
      onSuccess: async (publicToken, metadata) => {
        try {
          if (!updateMode && metadata?.institution?.institution_id && metadata.institution.institution_id !== config.id) {
            setError(`Select ${config.label} to finish connecting this account.`);
            return;
          }
          acceptStatus(await (updateMode ? config.sync() : config.connect(publicToken)));
        } catch (e) {
          setError(e instanceof Error ? e.message : `${config.label} could not be connected.`);
          void queryClient.invalidateQueries({ queryKey: [bank, "status"] });
        } finally {
          finish();
        }
      },
      onExit: (err) => {
        if (err) setError("Plaid could not complete the sign-in.");
        finish();
      },
    });
    handler.open();
  }, [acceptStatus, bank, config, modeKey, queryClient, tokenKey]);

  useEffect(() => {
    if (!sdkReady || resumed.current || !new URLSearchParams(window.location.search).has("oauth_state_id")) return;
    const token = sessionStorage.getItem(tokenKey);
    if (!token) return;
    resumed.current = true;
    setBusy(true);
    openLink(token, sessionStorage.getItem(modeKey) === "true", window.location.href);
  }, [modeKey, openLink, sdkReady, tokenKey]);

  const needsLink = !status?.connected || status.needs_attention;

  async function handleAction() {
    setError("");
    setBusy(true);
    try {
      if (!needsLink) {
        acceptStatus(await config.sync());
        setBusy(false);
        return;
      }
      const { link_token, update_mode } = await config.start();
      for (const connectedBank of Object.keys(connections)) {
        sessionStorage.removeItem(`moneymap-${connectedBank}-link`);
        sessionStorage.removeItem(`moneymap-${connectedBank}-link-update`);
      }
      sessionStorage.setItem(tokenKey, link_token);
      sessionStorage.setItem(modeKey, String(update_mode));
      openLink(link_token, update_mode);
    } catch (e) {
      setError(e instanceof Error ? e.message : `${config.label} is temporarily unavailable.`);
      setBusy(false);
    }
  }

  return (
    <section className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
      <h2 className="font-display font-semibold text-mm-text">{config.label}</h2>
      <p className="mt-1 text-sm text-mm-muted">{config.description}</p>
      {isError && <p role="alert" className="mt-2 text-sm text-negative">Connection status is unavailable.</p>}
      {status && !status.available && <p className="mt-2 text-sm text-mm-muted">{config.label} setup is unavailable.</p>}
      {status?.connected && (
        <div className="mt-2 text-sm text-mm-muted">
          <p>{status.needs_attention ? `The ${config.label} connection needs attention.` : "Connected"}</p>
          <p>{status.last_sync ? `Last synced ${new Date(status.last_sync).toLocaleString()}` : "Waiting for the first balance update."}</p>
          {status.skipped_accounts > 0 && <p>Some accounts could not be matched and were skipped.</p>}
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-negative">{error}</p>}
      {status?.available && (
        <button
          type="button"
          className="mt-4 rounded-lg bg-brass px-4 py-2 text-sm font-medium text-mm-bg disabled:opacity-60"
          disabled={busy || (needsLink && !sdkReady)}
          onClick={() => void handleAction()}
        >
          {busy ? "Working." : status.needs_attention ? `Reconnect ${config.label}` : status.connected ? "Sync latest available balances" : `Connect ${config.label}`}
        </button>
      )}
    </section>
  );
}
