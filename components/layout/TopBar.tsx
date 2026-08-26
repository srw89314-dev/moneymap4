"use client";

import { useRouter } from "next/navigation";
import { Bell, Plus, LogOut } from "lucide-react";
import { authToken } from "@/lib/api";

export default function TopBar() {
  const router = useRouter();

  const handleLogout = () => {
    authToken.clear();
    router.push("/login");
  };

  return (
    <header className="h-16 border-b border-mm-border flex items-center justify-between px-8 sticky top-0 bg-mm-bg/80 backdrop-blur z-10">
      <div>
        <p className="text-sm text-mm-muted">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <button className="w-9 h-9 rounded-full bg-mm-surface border border-mm-border flex items-center justify-center text-mm-muted hover:text-mm-text transition-colors">
          <Bell size={16} />
        </button>
        <button className="flex items-center gap-1.5 bg-brass text-mm-bg font-medium text-sm px-4 py-2 rounded-lg hover:bg-brass-soft transition-colors">
          <Plus size={16} strokeWidth={2.5} />
          Quick Add
        </button>
        <button
          onClick={handleLogout}
          className="w-9 h-9 rounded-full bg-mm-surface border border-mm-border flex items-center justify-center text-mm-muted hover:text-negative transition-colors"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut size={15} />
        </button>
      </div>
    </header>
  );
}
