"use client";

import { useState } from "react";
import { ArrowDownCircle, ArrowUpCircle } from "lucide-react";

interface AddTransactionFormProps {
  onAdd: (amount: number, note?: string) => Promise<void>;
}

export default function AddTransactionForm({ onAdd }: AddTransactionFormProps) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (direction: "deposit" | "withdraw") => {
    const num = parseFloat(amount);
    if (isNaN(num) || num <= 0) return;
    setSaving(true);
    try {
      await onAdd(direction === "deposit" ? num : -num, note || undefined);
      setAmount("");
      setNote("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <input
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="Amount ($)"
        inputMode="decimal"
        className="flex-1 bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
      />
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note (optional)"
        className="flex-1 bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
      />
      <div className="flex gap-2">
        <button
          onClick={() => submit("deposit")}
          disabled={saving}
          className="flex items-center gap-1.5 bg-positive/15 text-positive text-sm font-medium px-3 py-2 rounded-lg hover:bg-positive/25 transition-colors disabled:opacity-60"
        >
          <ArrowUpCircle size={15} />
          Deposit
        </button>
        <button
          onClick={() => submit("withdraw")}
          disabled={saving}
          className="flex items-center gap-1.5 bg-negative/15 text-negative text-sm font-medium px-3 py-2 rounded-lg hover:bg-negative/25 transition-colors disabled:opacity-60"
        >
          <ArrowDownCircle size={15} />
          Withdraw
        </button>
      </div>
    </div>
  );
}
