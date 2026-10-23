"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, LucideIcon } from "lucide-react";
import { Asset, AssetCategory } from "@/lib/api";

const CATEGORY_LABELS: Record<AssetCategory, string> = {
  cash: "Cash & Bank Accounts",
  investment: "Investments",
  real_estate: "Real Estate",
  vehicle: "Vehicles",
  other: "Other Assets",
};

interface AssetCategorySectionProps {
  categoryType: AssetCategory;
  icon: LucideIcon;
  items: Asset[];
  total: number;
  onAdd: (name: string, value: number) => Promise<void>;
  onDelete: (id: number) => void;
  onUpdate: (id: number, name: string, value: number) => Promise<void>;
}

export default function AssetCategorySection({
  categoryType,
  icon: Icon,
  items,
  total,
  onAdd,
  onDelete,
  onUpdate,
}: AssetCategorySectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editValue, setEditValue] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(value);
    if (!name.trim() || isNaN(num) || num <= 0) return;
    await onAdd(name.trim(), num);
    setName("");
    setValue("");
    setShowForm(false);
  };

  return (
    <div className="bg-mm-surface border border-mm-border rounded-card p-5 shadow-card">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-mm-surface2 flex items-center justify-center text-brass-soft">
            <Icon size={14} strokeWidth={1.75} />
          </div>
          <p className="font-display font-semibold text-sm text-mm-text">
            {CATEGORY_LABELS[categoryType]}
          </p>
        </div>
        <span className="font-mono text-sm font-medium text-mm-text">
          ${total.toLocaleString()}
        </span>
      </div>

      <div className="space-y-1.5 mb-2">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-mm-surface2 group"
          >
            {editingId === item.id ? (
              <div className="flex flex-1 gap-2">
                <input value={editName} onChange={(e) => setEditName(e.target.value)} className="min-w-0 flex-1 bg-mm-bg border border-mm-border rounded px-2 py-1 text-sm text-mm-text" />
                <input value={editValue} onChange={(e) => setEditValue(e.target.value)} inputMode="decimal" className="w-24 bg-mm-bg border border-mm-border rounded px-2 py-1 text-sm font-mono text-mm-text" />
                <button onClick={async () => { await onUpdate(item.id, editName.trim(), Number(editValue)); setEditingId(null); }} className="text-xs text-brass-soft">Save</button>
              </div>
            ) : <span className="text-sm text-mm-muted">{item.name}</span>}
            <div className="flex items-center gap-2">
              {editingId !== item.id && <>
              <span className="font-mono text-sm text-mm-text">
                ${item.value.toLocaleString()}
              </span>
              <button onClick={() => { setEditingId(item.id); setEditName(item.name); setEditValue(String(item.value)); }} className="text-mm-faint hover:text-brass-soft"><Pencil size={13} /></button>
              <button
                onClick={() => onDelete(item.id)}
                className="opacity-0 group-hover:opacity-100 text-mm-faint hover:text-negative transition-all"
              >
                <Trash2 size={13} />
              </button>
              </>}
            </div>
          </div>
        ))}
        {items.length === 0 && !showForm && (
          <p className="text-xs text-mm-faint px-2 py-1">Nothing added yet</p>
        )}
      </div>

      {showForm ? (
        <form onSubmit={handleSubmit} className="flex gap-2 mt-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name"
            autoFocus
            className="flex-1 bg-mm-surface2 border border-mm-border rounded-lg px-2.5 py-1.5 text-sm text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
          />
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="$"
            inputMode="decimal"
            className="w-24 bg-mm-surface2 border border-mm-border rounded-lg px-2.5 py-1.5 text-sm font-mono text-mm-text placeholder:text-mm-faint focus:outline-none focus:border-brass/50"
          />
          <button
            type="submit"
            className="bg-brass text-mm-bg text-sm font-medium px-3 rounded-lg hover:bg-brass-soft transition-colors"
          >
            Add
          </button>
        </form>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-1 text-xs text-mm-muted hover:text-brass-soft transition-colors mt-1"
        >
          <Plus size={13} />
          Add asset
        </button>
      )}
    </div>
  );
}
