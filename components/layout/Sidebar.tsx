"use client";

import {
  LayoutGrid,
  ShieldCheck,
  PiggyBank,
  Wallet,
  Receipt,
  Banknote,
  Target,
  LineChart,
  Landmark,
  CreditCard,
  Umbrella,
  ScrollText,
  Calendar,
  GraduationCap,
  Settings,
  X,
} from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";

const NAV_SECTIONS = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/", icon: LayoutGrid }],
  },
  {
    label: "Money",
    items: [
      { label: "Budget", href: "/budget", icon: Wallet },
      { label: "Expenses", href: "/expenses", icon: Receipt },
      { label: "Income", href: "/income", icon: Banknote },
    ],
  },
  {
    label: "Build",
    items: [
      { label: "Debt Center", href: "/debt", icon: CreditCard },
      { label: "Emergency Fund", href: "/emergency-fund", icon: ShieldCheck },
      { label: "Savings Goals", href: "/savings-goals", icon: Target },
    ],
  },
  {
    label: "Grow",
    items: [
      { label: "Investments", href: "/investments", icon: LineChart },
      { label: "Retirement", href: "/retirement", icon: PiggyBank },
      { label: "Net Worth", href: "/net-worth", icon: Landmark },
    ],
  },
  {
    label: "Protect",
    items: [
      { label: "Insurance", href: "/insurance", icon: Umbrella },
      { label: "Credit", href: "/credit", icon: ScrollText },
    ],
  },
  {
    label: "Plan",
    items: [
      { label: "Calendar", href: "/calendar", icon: Calendar },
      { label: "Education", href: "/education", icon: GraduationCap },
    ],
  },
  {
    label: "Account",
    items: [{ label: "Settings", href: "/settings", icon: Settings }],
  },
];

interface SidebarProps {
  /** Whether the mobile drawer is open. Ignored at md: and up, where the
   * sidebar is always a static column. */
  open?: boolean;
  /** Called when the drawer should close (backdrop tap, nav link tap, X
   * button). Only relevant on mobile. */
  onClose?: () => void;
}

export default function Sidebar({ open = false, onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Backdrop — mobile only, shown while the drawer is open */}
      {open && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed md:sticky top-0 left-0 z-50 md:z-auto w-64 shrink-0 border-r border-mm-border bg-mm-bg h-screen overflow-y-auto shadow-2xl md:shadow-none transition-transform duration-200 ease-in-out ${
          open ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        <div className="px-6 py-7 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brass/90 flex items-center justify-center shadow-glow">
              <span className="font-display font-bold text-mm-bg text-sm">M</span>
            </div>
            <span className="font-display font-semibold text-lg tracking-tight">
              MoneyMap
            </span>
          </div>
          <button
            onClick={onClose}
            className="md:hidden w-9 h-9 -mr-1 rounded-lg flex items-center justify-center text-mm-muted hover:text-mm-text hover:bg-mm-surface transition-colors"
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <nav className="px-3 pb-8">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className="mb-6">
              <p className="px-3 mb-2 text-[11px] font-medium uppercase tracking-wider text-mm-faint">
                {section.label}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                        isActive
                          ? "bg-mm-surface2 text-brass-soft font-medium"
                          : "text-mm-muted hover:text-mm-text hover:bg-mm-surface/60"
                      }`}
                    >
                      <Icon size={17} strokeWidth={1.75} />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
