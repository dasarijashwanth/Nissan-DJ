"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Home,
  BarChart3,
  CreditCard,
  Calendar,
  Target,
  Repeat,
  Car,
  Send,
  PiggyBank,
  TrendingUp,
  Bell,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Dashboard", group: "Overview", icon: Home, keywords: "home overview net worth snapshot" },
  { href: "/analytics", label: "Analytics", group: "Overview", icon: BarChart3, keywords: "charts stats savings debt" },
  { href: "/transactions", label: "Transactions", group: "Finance", icon: CreditCard, keywords: "income expense spend log" },
  { href: "/monthly", label: "Monthly", group: "Finance", icon: Calendar, keywords: "calendar month summary" },
  { href: "/budgets", label: "Budgets", group: "Finance", icon: Target, keywords: "limits categories" },
  { href: "/recurring", label: "Recurring", group: "Finance", icon: Repeat, keywords: "bills subscriptions auto" },
  { href: "/vehicles", label: "Vehicles", group: "Car", icon: Car, keywords: "car nissan fuel oil maintenance equity" },
  { href: "/india", label: "Sent to India", group: "Savings", icon: Send, keywords: "inr transfer family remittance" },
  { href: "/cheeti", label: "Cheeti", group: "Savings", icon: PiggyBank, keywords: "chit fund loans savings" },
  { href: "/stocks", label: "Stocks (IND & USA)", group: "Savings", icon: TrendingUp, keywords: "portfolio profit equity shares" },
  { href: "/vision", label: "2027 Vision Board", group: "Life OS", icon: Sparkles, keywords: "goals routine habits calendar achievements wins" },
  { href: "/alerts", label: "Alerts", group: "System", icon: Bell, keywords: "notifications reminders" },
  { href: "/settings", label: "Settings", group: "System", icon: Settings, keywords: "preferences theme push account" },
] as const;

export function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ITEMS;
    return ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    );
  }, [query]);

  const safeIndex = Math.min(activeIndex, Math.max(0, results.length - 1));

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        setQuery("");
        setActiveIndex(0);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      const raf = requestAnimationFrame(() => inputRef.current?.focus());
      return () => cancelAnimationFrame(raf);
    }
  }, [open]);

  function go(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setQuery("");
          setActiveIndex(0);
        }}
        aria-label="Open global search"
        className="mr-auto inline-flex h-8 items-center gap-2 rounded-lg border border-black/[0.08] bg-surface-page/70 px-2.5 text-xs text-text-muted transition-colors hover:bg-black/[0.04] hover:text-text-secondary sm:w-52"
      >
        <Search className="size-3.5 shrink-0" />
        <span className="hidden sm:inline">Search...</span>
        <kbd className="ml-auto hidden rounded border border-black/[0.08] bg-surface-card px-1.5 py-0.5 text-[10px] font-medium text-text-muted sm:inline">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[12vh] backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Quick navigation"
            className="w-full max-w-md overflow-hidden rounded-xl border border-black/[0.08] bg-surface-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-black/[0.08] px-3 py-2.5">
              <Search className="size-4 shrink-0 text-text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActiveIndex((i) => Math.min(results.length - 1, i + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActiveIndex((i) => Math.max(0, i - 1));
                  } else if (e.key === "Enter" && results[safeIndex]) {
                    e.preventDefault();
                    go(results[safeIndex].href);
                  }
                }}
                placeholder="Jump to any page..."
                className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close search"
                className="rounded-md p-1 text-text-muted hover:bg-black/[0.06]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto p-1.5">
              {results.length === 0 ? (
                <p className="py-8 text-center text-sm text-text-muted">No matching pages found.</p>
              ) : (
                results.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === safeIndex;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => go(item.href)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                        active ? "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300" : "text-text-secondary hover:bg-black/[0.04]"
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="flex-1 font-medium">{item.label}</span>
                      <span className="text-[11px] text-text-muted">{item.group}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
