"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpDown, Pencil, Trash2, Receipt, Plus, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { TransactionForm } from "@/components/TransactionForm";
import { useToast } from "@/components/ui/Toast";
import { SwipeableRow } from "@/components/ui/SwipeableRow";
import { CATEGORIES, type Transaction } from "@/lib/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

type SortKey = "date" | "amount" | "title";

export function TransactionTable({ transactions }: { transactions: Transaction[] }) {
  const router = useRouter();
  const toast = useToast();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "income" | "expense">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return transactions
      .filter((t) => typeFilter === "all" || t.type === typeFilter)
      .filter((t) => categoryFilter === "all" || t.category === categoryFilter)
      .filter((t) => query === "" || t.title.toLowerCase().includes(query) || (t.notes ?? "").toLowerCase().includes(query))
      .sort((a, b) => {
        let cmp = 0;
        if (sortKey === "date") cmp = new Date(a.date).getTime() - new Date(b.date).getTime();
        else if (sortKey === "amount") cmp = a.amount - b.amount;
        else cmp = a.title.localeCompare(b.title);
        return sortDir === "asc" ? cmp : -cmp;
      });
  }, [transactions, search, typeFilter, categoryFilter, sortKey, sortDir]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of filtered) {
      if (t.type === "income") income += t.amount;
      else expense += t.amount;
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  // #22 Duplicate Transaction Detector: same title + amount + type within 48 hours.
  const duplicates = useMemo(() => {
    const sorted = [...transactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const dupIds = new Set<string>();
    const pairs: Array<{ keep: Transaction; dup: Transaction }> = [];
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i];
        const b = sorted[j];
        const diffMs = new Date(b.date).getTime() - new Date(a.date).getTime();
        if (diffMs > 48 * 3600 * 1000) break;
        if (
          a.type === b.type &&
          Math.abs(a.amount - b.amount) < 0.005 &&
          a.title.trim().toLowerCase() === b.title.trim().toLowerCase() &&
          !dupIds.has(b.id)
        ) {
          dupIds.add(b.id);
          pairs.push({ keep: a, dup: b });
        }
      }
    }
    return { dupIds, pairs };
  }, [transactions]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(t: Transaction) {
    setEditing(t);
    setFormOpen(true);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this transaction? This cannot be undone.")) return;

    setDeletingId(id);
    try {
      const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
      if (res.ok) {
        router.refresh();
        toast.success("Transaction deleted");
      } else {
        toast.error("Could not delete transaction");
      }
    } finally {
      setDeletingId(null);
    }
  }

  if (transactions.length === 0) {
    return (
      <>
        <Card className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-black/[0.06]">
            <Receipt className="size-6 text-text-muted" />
          </div>
          <p className="text-sm font-medium text-text-secondary">No transactions yet</p>
          <p className="max-w-xs text-sm text-text-muted">
            Add your first income or expense to start tracking your finances.
          </p>
          <Button onClick={openAdd} className="mt-2">
            <Plus className="size-4" />
            Add Transaction
          </Button>
        </Card>
        <TransactionForm
          key={formOpen ? (editing?.id ?? "new") : "closed"}
          open={formOpen}
          onClose={() => setFormOpen(false)}
          transaction={editing}
        />
      </>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Input
            type="search"
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-56"
          />
          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
            className="w-auto"
          >
            <option value="all">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </Select>
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-auto"
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
        <Button onClick={openAdd}>
          <Plus className="size-4" />
          Add Transaction
        </Button>
      </div>

      {duplicates.pairs.length > 0 && (
        <Card className="border-amber-500/35 bg-amber-500/10 p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-amber-800 dark:text-amber-300">
            <AlertTriangle className="size-4 shrink-0" />
            {duplicates.pairs.length} possible duplicate transaction{duplicates.pairs.length > 1 ? "s" : ""} detected
          </div>
          <ul className="space-y-1.5">
            {duplicates.pairs.map(({ dup }) => (
              <li
                key={dup.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-500/20 bg-surface-card/70 px-3 py-1.5 text-xs"
              >
                <span className="text-text-secondary">
                  <span className="font-medium text-text-primary">{dup.title}</span> ·{" "}
                  <span className="tabular-nums font-medium">{formatCurrency(dup.amount)}</span> on{" "}
                  {formatDate(dup.date)}
                </span>
                <button
                  type="button"
                  disabled={deletingId === dup.id}
                  onClick={() => handleDelete(dup.id)}
                  className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium text-red-600 hover:bg-red-500/10 dark:text-red-400"
                >
                  <Trash2 className="size-3" />
                  Delete duplicate
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="overflow-hidden p-0">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-text-muted">
            No transactions match these filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-black/[0.08] text-left text-xs font-medium uppercase tracking-wide text-text-muted">
                  <SortableHeader label="Title" sortKey="title" active={sortKey} dir={sortDir} onClick={toggleSort} />
                  <th className="px-4 py-3">Category</th>
                  <SortableHeader label="Date" sortKey="date" active={sortKey} dir={sortDir} onClick={toggleSort} />
                  <SortableHeader label="Amount" sortKey="amount" active={sortKey} dir={sortDir} onClick={toggleSort} align="right" />
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <SwipeableRow
                    key={t.id}
                    onDelete={() => handleDelete(t.id)}
                    className="border-b border-black/[0.08] last:border-0 hover:bg-black/[0.04]"
                  >
                    <td className="px-4 py-3 font-medium text-text-primary">
                      <span className="inline-flex items-center gap-2">
                        {t.title}
                        {duplicates.dupIds.has(t.id) && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                            Duplicate?
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge color="slate">{t.category}</Badge>
                    </td>
                    <td className="px-4 py-3 text-text-muted">{formatDate(t.date)}</td>
                    <td
                      className={cn(
                        "px-4 py-3 text-right font-medium tabular-nums",
                        t.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                      )}
                    >
                      {t.type === "income" ? "+" : "-"}
                      {formatCurrency(t.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => openEdit(t)}
                          aria-label={`Edit ${t.title}`}
                          className="rounded-md p-1.5 text-text-muted hover:bg-black/[0.06] hover:text-text-secondary"
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(t.id)}
                          disabled={deletingId === t.id}
                          aria-label={`Delete ${t.title}`}
                          className="rounded-md p-1.5 text-text-muted hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-50"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </SwipeableRow>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.08] bg-black/[0.02] px-4 py-3 text-sm">
            <p className="text-xs text-text-muted">
              Showing all {filtered.length} transaction{filtered.length === 1 ? "" : "s"}
            </p>
            <div className="flex flex-wrap items-center gap-4 tabular-nums font-medium">
              {typeFilter === "income" && (
                <span className="text-emerald-600 dark:text-emerald-400">
                  Total Income: +{formatCurrency(totals.income)}
                </span>
              )}
              {typeFilter === "expense" && (
                <span className="text-red-600 dark:text-red-400">
                  Total Expense: -{formatCurrency(totals.expense)}
                </span>
              )}
              {typeFilter === "all" && (
                <>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    Income: +{formatCurrency(totals.income)}
                  </span>
                  <span className="text-red-600 dark:text-red-400">
                    Expense: -{formatCurrency(totals.expense)}
                  </span>
                  <span
                    className={cn(
                      "font-semibold",
                      totals.net >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    )}
                  >
                    Net: {totals.net >= 0 ? "+" : "-"}
                    {formatCurrency(Math.abs(totals.net))}
                  </span>
                </>
              )}
            </div>
          </div>
        )}
      </Card>

      <TransactionForm
          key={formOpen ? (editing?.id ?? "new") : "closed"}
          open={formOpen}
          onClose={() => setFormOpen(false)}
          transaction={editing}
        />
    </div>
  );
}

function SortableHeader({
  label,
  sortKey,
  active,
  dir,
  onClick,
  align = "left",
}: {
  label: string;
  sortKey: SortKey;
  active: SortKey;
  dir: "asc" | "desc";
  onClick: (key: SortKey) => void;
  align?: "left" | "right";
}) {
  return (
    <th className={cn("px-4 py-3", align === "right" && "text-right")}>
      <button
        onClick={() => onClick(sortKey)}
        className={cn(
          "inline-flex items-center gap-1 hover:text-text-secondary",
          align === "right" && "flex-row-reverse"
        )}
      >
        {label}
        <ArrowUpDown
          className={cn(
            "size-3",
            active === sortKey ? "text-text-secondary" : "text-text-muted/50",
            active === sortKey && dir === "asc" && "rotate-180"
          )}
        />
      </button>
    </th>
  );
}
