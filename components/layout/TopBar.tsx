"use client";

import { useRouter } from "next/navigation";
import { Bell, Plus, LogOut, Menu } from "lucide-react";
import { authToken } from "@/lib/api";

interface TopBarProps {
  /** Called when the mobile hamburger button is tapped. The button itself
   * is hidden at md: and up, where the sidebar is always visible. */
  onMenuClick?: () => void;
  onQuickAdd?: () => void;
}

export default function TopBar({ onMenuClick, onQuickAdd }: TopBarProps) {
  const router = useRouter();

  const handleLogout = () => {
    authToken.clear();
    router.push("/login");
  };

  return (
    <header className="h-16 border-b border-mm-border flex items-center justify-between px-4 sm:px-8 sticky top-0 bg-mm-bg/80 backdrop-blur z-10">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="md:hidden w-10 h-10 -ml-1 shrink-0 rounded-lg flex items-center justify-center text-mm-muted hover:text-mm-text hover:bg-mm-surface transition-colors"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <p className="text-sm text-mm-muted hidden sm:block truncate">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button className="w-10 h-10 rounded-full bg-mm-surface border border-mm-border flex items-center justify-center text-mm-muted hover:text-mm-text transition-colors">
          <Bell size={16} />
        </button>
        <button
          onClick={onQuickAdd}
          className="hidden sm:flex items-center gap-1.5 bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors"
        >
          <Plus size={16} strokeWidth={2.5} />
          Quick Add
        </button>
        <button
          onClick={onQuickAdd}
          className="sm:hidden w-10 h-10 rounded-full bg-brass text-mm-bg flex items-center justify-center hover:bg-brass-soft transition-colors"
          aria-label="Quick Add"
        >
          <Plus size={18} strokeWidth={2.5} />
        </button>
        <button
          onClick={handleLogout}
          className="w-10 h-10 rounded-full bg-mm-surface border border-mm-border flex items-center justify-center text-mm-muted hover:text-negative transition-colors"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut size={15} />
        </button>
      </div>
    </header>
  );
}
