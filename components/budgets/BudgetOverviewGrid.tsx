"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Plus, Target } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { BudgetCard } from "@/components/budgets/BudgetCard";
import { BudgetForm } from "@/components/budgets/BudgetForm";
import type { BudgetWithSpending } from "@/lib/budgetQueries";

export function BudgetOverviewGrid({
  budgets,
  month,
  year,
  previousBudgets = [],
}: {
  budgets: BudgetWithSpending[];
  month: number;
  year: number;
  previousBudgets?: { category: string; amount: number }[];
}) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);

  async function handleCopyPrevious() {
    if (previousBudgets.length === 0) return;
    setCopying(true);
    try {
      await Promise.all(
        previousBudgets.map((b) =>
          fetch("/api/budgets", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              category: b.category,
              amount: String(b.amount),
              month: String(month),
              year: String(year),
            }),
          })
        )
      );
      router.refresh();
    } finally {
      setCopying(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this budget?")) return;

    setDeletingId(id);
    try {
      const res = await fetch(`/api/budgets/${id}`, { method: "DELETE" });
      if (res.ok) router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  if (budgets.length === 0) {
    return (
      <>
        <Card className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
            <Target className="size-6 text-text-muted" />
          </div>
          <p className="text-sm font-medium text-text-secondary">No budgets set for this month</p>
          <p className="max-w-xs text-sm text-text-muted">
            Set a monthly limit per category to start tracking your spending.
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="size-4" />
              Add Budget
            </Button>
            {previousBudgets.length > 0 && (
              <Button variant="outline" onClick={handleCopyPrevious} loading={copying}>
                <Copy className="size-4" />
                Copy last month ({previousBudgets.length})
              </Button>
            )}
          </div>
        </Card>
        <BudgetForm key={formOpen ? "open" : "closed"} open={formOpen} onClose={() => setFormOpen(false)} month={month} year={year} />
      </>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">
        {previousBudgets.length > 0 && (
          <Button variant="outline" onClick={handleCopyPrevious} loading={copying}>
            <Copy className="size-4" />
            Copy last month ({previousBudgets.length})
          </Button>
        )}
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="size-4" />
          Add Budget
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {budgets.map((b) => (
          <BudgetCard
            key={b.id}
            budget={b}
            onDelete={() => handleDelete(b.id)}
            deleting={deletingId === b.id}
          />
        ))}
      </div>

      <BudgetForm key={formOpen ? "open" : "closed"} open={formOpen} onClose={() => setFormOpen(false)} month={month} year={year} />
    </div>
  );
}
