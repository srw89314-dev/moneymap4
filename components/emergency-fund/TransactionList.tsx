"use client";

import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { EFTransaction } from "@/lib/api";

interface TransactionListProps {
  transactions: EFTransaction[];
  onDelete: (id: number) => void;
  onUpdate: (id: number, updates: Partial<Pick<EFTransaction, "amount" | "note" | "transaction_date">>) => Promise<void>;
}

export default function TransactionList({
  transactions,
  onDelete,
  onUpdate,
}: TransactionListProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  if (transactions.length === 0) {
    return (
      <p className="text-sm text-mm-muted text-center py-6">
        No contributions logged yet.
      </p>
    );
  }

  return (
    <div className="divide-y divide-mm-border">
      {transactions.map((t) => (
        <div
          key={t.id}
          className="flex items-center justify-between py-2.5 group"
        >
          {editingId === t.id ? (
            <div className="flex-1 space-y-1.5">
              <div className="grid grid-cols-2 gap-2"><input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className="bg-mm-surface2 border border-mm-border rounded px-2 py-1 text-sm font-mono text-mm-text" /><input value={date} onChange={(e) => setDate(e.target.value)} type="date" className="bg-mm-surface2 border border-mm-border rounded px-2 py-1 text-sm text-mm-text" /></div>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note" className="w-full bg-mm-surface2 border border-mm-border rounded px-2 py-1 text-sm text-mm-text" />
              <div className="flex gap-2"><button onClick={() => setEditingId(null)} className="text-xs text-mm-muted">Cancel</button><button onClick={async () => { await onUpdate(t.id, { amount: Number(amount), note: note || null, transaction_date: date }); setEditingId(null); }} className="text-xs text-brass-soft">Save</button></div>
            </div>
          ) : <><div>
            <p className="text-sm text-mm-text">
              {t.note || (t.amount >= 0 ? "Deposit" : "Withdrawal")}
            </p>
            <p className="text-xs text-mm-faint">
              {new Date(t.transaction_date).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`font-mono text-sm font-medium ${
                t.amount >= 0 ? "text-positive" : "text-negative"
              }`}
            >
              {t.amount >= 0 ? "+" : ""}
              {t.amount.toLocaleString(undefined, {
                style: "currency",
                currency: "USD",
              })}
            </span>
            <button onClick={() => { setEditingId(t.id); setAmount(String(t.amount)); setNote(t.note || ""); setDate(t.transaction_date); }} className="text-mm-faint hover:text-brass-soft"><Pencil size={14} /></button>
            <button
              onClick={() => onDelete(t.id)}
              className="opacity-0 group-hover:opacity-100 text-mm-faint hover:text-negative transition-all"
            >
              <Trash2 size={14} />
            </button>
          </div></>}
        </div>
      ))}
    </div>
  );
}
