"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { CalendarEvent, CalendarEventType, CalendarRecurrence } from "@/lib/api";

interface AddEventModalProps {
  initialEvent?: CalendarEvent;
  onClose: () => void;
  onSave: (
    name: string,
    eventType: CalendarEventType,
    dueDate: string,
    recurrence: CalendarRecurrence,
    amount?: number
  ) => Promise<void>;
}

const EVENT_TYPES: { value: CalendarEventType; label: string }[] = [
  { value: "bill", label: "Bill" },
  { value: "payday", label: "Payday" },
  { value: "subscription", label: "Subscription" },
  { value: "renewal", label: "Renewal" },
  { value: "other", label: "Other" },
];

const RECURRENCES: { value: CalendarRecurrence; label: string }[] = [
  { value: "none", label: "One-time" },
  { value: "monthly", label: "Monthly" },
  { value: "annual", label: "Annually" },
];

export default function AddEventModal({ initialEvent, onClose, onSave }: AddEventModalProps) {
  const [name, setName] = useState(initialEvent?.name || "");
  const [eventType, setEventType] = useState<CalendarEventType>(initialEvent?.event_type || "bill");
  const [dueDate, setDueDate] = useState(initialEvent?.due_date || new Date().toISOString().slice(0, 10));
  const [recurrence, setRecurrence] = useState<CalendarRecurrence>(initialEvent?.recurrence || "monthly");
  const [amount, setAmount] = useState(initialEvent?.amount == null ? "" : String(initialEvent.amount));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !dueDate) {
      setError("Please enter a name and a date.");
      return;
    }
    const amountNum = amount ? parseFloat(amount) : undefined;
    setSaving(true);
    try {
      await onSave(name.trim(), eventType, dueDate, recurrence, amountNum);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
      <div className="bg-mm-surface border border-mm-border rounded-card w-full max-w-md p-6 shadow-card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-semibold text-mm-text">
            {initialEvent ? "Edit Calendar Event" : "Add Calendar Event"}
          </h2>
          <button
            onClick={onClose}
            className="text-mm-faint hover:text-mm-text transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rent, Netflix, Paycheck"
              autoFocus
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
            />
          </div>

          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">Type</label>
            <div className="grid grid-cols-5 gap-1.5">
              {EVENT_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setEventType(t.value)}
                  className={`text-xs py-2 rounded-lg border transition-colors ${
                    eventType === t.value
                      ? "bg-brass text-mm-bg border-brass font-medium"
                      : "bg-mm-surface2 text-mm-muted border-mm-border hover:text-mm-text"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">
                {recurrence === "none" ? "Date" : "First Occurrence"}
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text focus:outline-none focus:border-brass/50"
              />
            </div>
            <div>
              <label className="text-xs text-mm-muted mb-1.5 block">Repeats</label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as CalendarRecurrence)}
                className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm text-mm-text focus:outline-none focus:border-brass/50"
              >
                {RECURRENCES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs text-mm-muted mb-1.5 block">
              Amount ($, optional)
            </label>
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="1,450"
              inputMode="decimal"
              className="w-full bg-mm-surface2 border border-mm-border rounded-lg px-3 py-2 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
            />
          </div>

          {error && <p className="text-xs text-negative">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-brass text-mm-bg font-medium text-sm py-2.5 rounded-lg hover:bg-brass-soft transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : initialEvent ? "Save Changes" : "Add Event"}
          </button>
        </form>
      </div>
    </div>
  );
}
