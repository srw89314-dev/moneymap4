"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Receipt, Clock, CalendarDays } from "lucide-react";
import { api, CalendarEvent, CalendarEventType, CalendarRecurrence } from "@/lib/api";
import KpiCard from "@/components/dashboard/KpiCard";
import MonthSelector from "@/components/expenses/MonthSelector";
import AddEventModal from "@/components/calendar/AddEventModal";
import EventList from "@/components/calendar/EventList";

function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function CalendarPage() {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(currentMonth());
  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  const { data: summary, error } = useQuery({
    queryKey: ["calendar", "summary", month],
    queryFn: () => api.getCalendarSummary(month),
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["calendar", "summary"] });

  const addMutation = useMutation({
    mutationFn: ({
      name,
      eventType,
      dueDate,
      recurrence,
      amount,
    }: {
      name: string;
      eventType: CalendarEventType;
      dueDate: string;
      recurrence: CalendarRecurrence;
      amount?: number;
    }) => api.createCalendarEvent(name, eventType, dueDate, recurrence, amount),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteCalendarEvent(id),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, name, eventType, dueDate, recurrence, amount }: { id: number; name: string; eventType: CalendarEventType; dueDate: string; recurrence: CalendarRecurrence; amount?: number }) =>
      api.updateCalendarEvent(id, { name, event_type: eventType, due_date: dueDate, recurrence, amount: amount ?? null }),
    onSuccess: invalidate,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-mm-text">
            Financial Calendar
          </h1>
          <p className="text-mm-muted text-sm mt-1">
            Every bill, payday, and renewal in one place.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <MonthSelector month={month} onChange={setMonth} />
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors"
          >
            <Plus size={16} strokeWidth={2.5} />
            Add Event
          </button>
        </div>
      </div>

      {error instanceof Error && (
        <div className="bg-negative/10 border border-negative/30 text-negative text-sm rounded-lg px-4 py-3">
          {error.message}
        </div>
      )}

      {summary && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <KpiCard
              label="Bills Due This Month"
              value={`$${summary.total_bills_due.toLocaleString()}`}
              icon={Receipt}
            />
            <KpiCard
              label="Due in Next 7 Days"
              value={String(summary.upcoming_count)}
              icon={Clock}
            />
            <KpiCard
              label="Total Events This Month"
              value={String(summary.events.length)}
              icon={CalendarDays}
            />
          </div>

          <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
            <EventList
              events={summary.events}
              onEdit={(event) => setEditingEvent(event)}
              onDelete={(id) => deleteMutation.mutate(id)}
            />
          </div>
        </>
      )}

      {showModal && (
        <AddEventModal
          onClose={() => setShowModal(false)}
          onSave={async (name, eventType, dueDate, recurrence, amount) => {
            await addMutation.mutateAsync({ name, eventType, dueDate, recurrence, amount });
          }}
        />
      )}

      {editingEvent && (
        <AddEventModal
          initialEvent={editingEvent}
          onClose={() => setEditingEvent(null)}
          onSave={async (name, eventType, dueDate, recurrence, amount) => {
            await updateMutation.mutateAsync({ id: editingEvent.id, name, eventType, dueDate, recurrence, amount });
          }}
        />
      )}
    </div>
  );
}
