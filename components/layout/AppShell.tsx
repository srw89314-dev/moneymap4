"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/layout/Sidebar";
import TopBar from "@/components/layout/TopBar";
import AuthGuard from "@/components/AuthGuard";
import AddExpenseModal from "@/components/expenses/AddExpenseModal";
import { api, ExpenseInput } from "@/lib/api";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/login";
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const queryClient = useQueryClient();
  const quickAddMutation = useMutation({
    mutationFn: (expense: ExpenseInput) => api.createExpense(expense),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses", "summary"] });
      queryClient.invalidateQueries({ queryKey: ["budget", "summary"] });
      queryClient.invalidateQueries({ queryKey: ["calendar", "summary"] });
    },
  });

  if (isLoginPage || pathname === "/ticker") {
    return <AuthGuard>{children}</AuthGuard>;
  }

  return (
    <AuthGuard>
      <div className="flex min-h-screen">
        <Sidebar open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar
            onMenuClick={() => setMobileNavOpen(true)}
            onQuickAdd={() => setQuickAddOpen(true)}
          />
          <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1400px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
      {quickAddOpen && (
        <AddExpenseModal
          onClose={() => setQuickAddOpen(false)}
          onSave={async (expense) => {
            await quickAddMutation.mutateAsync(expense);
          }}
        />
      )}
    </AuthGuard>
  );
}
