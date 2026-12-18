"use client";

import Script from "next/script";
import { useCallback, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type FidelityStatus } from "@/lib/api";

interface PlaidLink {
  create(options: {
    token: string;
    receivedRedirectUri?: string;
    onSuccess: (publicToken: string) => void;
    onExit: (error: unknown) => void;
  }): { open: () => void; destroy: () => void };
}

const statusKey = ["fidelity", "status"];
const tokenKey = "moneymap-fidelity-link";
const modeKey = "moneymap-fidelity-link-update";

function linkSdk() {
  return (window as Window & { Plaid?: PlaidLink }).Plaid;
}

export default function FidelityConnection() {
  const queryClient = useQueryClient();
  const { data: status, isError } = useQuery({ queryKey: statusKey, queryFn: api.getFidelityStatus });
  const [sdkReady, setSdkReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const resumed = useRef(false);

  const acceptStatus = useCallback((value: FidelityStatus) => {
    queryClient.setQueryData(statusKey, value);
    void queryClient.invalidateQueries({ queryKey: ["net-worth"] });
  }, [queryClient]);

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
      onSuccess: async (publicToken) => {
        try {
          acceptStatus(await (updateMode ? api.syncFidelity() : api.connectFidelity(publicToken)));
        } catch (e) {
          setError(e instanceof Error ? e.message : "Fidelity could not be connected.");
          void queryClient.invalidateQueries({ queryKey: statusKey });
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
  }, [acceptStatus, queryClient]);

  function onSdkReady() {
    setSdkReady(true);
    if (resumed.current || !new URLSearchParams(window.location.search).has("oauth_state_id")) return;
    resumed.current = true;
    const token = sessionStorage.getItem(tokenKey);
    if (!token) {
      window.history.replaceState(null, "", "/settings");
      setError("The sign-in session expired. Start the Fidelity connection again.");
      return;
    }
    setBusy(true);
    openLink(token, sessionStorage.getItem(modeKey) === "true", window.location.href);
  }

  const needsLink = !status?.connected || status.needs_attention;

  async function handleAction() {
    setError("");
    setBusy(true);
    try {
      if (!needsLink) {
        acceptStatus(await api.syncFidelity());
        setBusy(false);
        return;
      }
      const { link_token, update_mode } = await api.createFidelityLink();
      sessionStorage.setItem(tokenKey, link_token);
      sessionStorage.setItem(modeKey, String(update_mode));
      openLink(link_token, update_mode);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Fidelity is temporarily unavailable.");
      setBusy(false);
    }
  }

  return (
    <section className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
      {status?.available && needsLink && (
        <Script
          src="https://cdn.plaid.com/link/v2/stable/link-initialize.js"
          onReady={onSdkReady}
          onError={() => setError("Plaid could not load. Reload this page to try again.")}
        />
      )}
      <h2 className="font-display font-semibold text-mm-text">Fidelity</h2>
      <p className="mt-1 text-sm text-mm-muted">
        Connect read-only Fidelity balances for your net worth and ticker.
      </p>
      {isError && <p role="alert" className="mt-2 text-sm text-negative">Connection status is unavailable.</p>}
      {status && !status.available && <p className="mt-2 text-sm text-mm-muted">Fidelity setup is unavailable.</p>}
      {status?.connected && (
        <div className="mt-2 text-sm text-mm-muted">
          <p>{status.needs_attention ? "The Fidelity connection needs attention." : "Connected"}</p>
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
          {busy ? "Working." : status.needs_attention ? "Reconnect Fidelity" : status.connected ? "Sync latest available balances" : "Connect Fidelity"}
        </button>
      )}
    </section>
  );
}
