import { Receipt, Banknote, Repeat, RefreshCw, CalendarDays, Pencil, Trash2 } from "lucide-react";
import { CalendarEvent, CalendarEventType } from "@/lib/api";

const TYPE_META: Record<
  CalendarEventType,
  { label: string; icon: typeof Receipt; color: string }
> = {
  bill: { label: "Bill", icon: Receipt, color: "text-negative" },
  payday: { label: "Payday", icon: Banknote, color: "text-positive" },
  subscription: { label: "Subscription", icon: Repeat, color: "text-brass-soft" },
  renewal: { label: "Renewal", icon: RefreshCw, color: "text-mm-muted" },
  other: { label: "Other", icon: CalendarDays, color: "text-mm-muted" },
};

interface EventListProps {
  events: CalendarEvent[];
  onDelete: (id: number) => void;
  onEdit: (event: CalendarEvent) => void;
}

export default function EventList({ events, onDelete, onEdit }: EventListProps) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-mm-muted text-center py-10">
        Nothing on the calendar this month.
      </p>
    );
  }

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="divide-y divide-mm-border">
      {events.map((e) => {
        const meta = TYPE_META[e.event_type];
        const Icon = meta.icon;
        const isPast = e.due_date < today;
        return (
          <div
            key={`${e.source}-${e.id}-${e.due_date}`}
            className={`flex items-center justify-between py-3 group ${isPast ? "opacity-50" : ""}`}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-mm-surface2 flex items-center justify-center shrink-0">
                <Icon size={15} strokeWidth={1.75} className={meta.color} />
              </div>
              <div>
                <p className="text-sm text-mm-text font-medium">{e.name}</p>
                <p className="text-xs text-mm-muted">
                  {meta.label} ·{" "}
                  {new Date(e.due_date).toLocaleDateString(undefined, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                  {e.recurrence !== "none" && ` · ${e.recurrence}`}
                  {e.source === "budget" && ` · ${e.is_paid ? "paid" : "planned"}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {e.amount !== null && (
                <span className="font-mono text-sm text-mm-text">
                  ${e.amount.toLocaleString()}
                </span>
              )}
              {e.source === "calendar" && (
                <>
                  <button onClick={() => onEdit(e)} className="text-mm-faint hover:text-brass-soft" title="Edit event"><Pencil size={14} /></button>
                  <button onClick={() => onDelete(e.id)} className="text-mm-faint hover:text-negative transition-all"><Trash2 size={14} /></button>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
