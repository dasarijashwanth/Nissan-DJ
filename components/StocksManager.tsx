"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Plus, Trash2, Pencil, Check, X, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AnimatedAmount } from "@/components/ui/AnimatedAmount";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { StocksTrendChart, type StockTrendPoint } from "@/components/StocksTrendChart";
import { cn, formatCurrency, formatINR } from "@/lib/utils";
import type { StockHoldingDTO, StockMarket } from "@/lib/stockQueries";

function formatMarketMoney(amount: number, market: StockMarket) {
  return market === "IN" ? formatINR(amount) : formatCurrency(amount);
}

function ProfitText({ value, pct, market }: { value: number; pct: number; market: StockMarket }) {
  const positive = value >= 0;
  return (
    <span
      className={cn(
        "font-semibold tabular-nums",
        positive ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
      )}
    >
      {positive ? "+" : "-"}
      {formatMarketMoney(Math.abs(value), market)}{" "}
      <span className="text-xs font-medium">
        ({positive ? "+" : ""}
        {pct.toFixed(1)}%)
      </span>
    </span>
  );
}

export function StocksManager({
  holdings,
  previousHoldings = [],
  trends,
  month,
  year,
  usdRate,
}: {
  holdings: StockHoldingDTO[];
  previousHoldings?: { market: StockMarket; name: string; invested: number; currentValue: number; notes: string | null }[];
  trends?: Record<StockMarket, StockTrendPoint[]>;
  month: number;
  year: number;
  usdRate: number;
}) {
  const router = useRouter();
  const [market, setMarket] = useState<StockMarket>("IN");
  const [copying, setCopying] = useState(false);
  const [name, setName] = useState("");
  const [ticker, setTicker] = useState("");
  const [qty, setQty] = useState("");
  const [invested, setInvested] = useState("");
  const [currentValue, setCurrentValue] = useState("");
  const [notes, setNotes] = useState("");
  const [quoting, setQuoting] = useState(false);
  const [quoteMsg, setQuoteMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleFetchQuote() {
    const sym = ticker.trim().toUpperCase();
    if (!sym) {
      setError("Enter a ticker symbol first (e.g. AAPL or TCS).");
      return;
    }
    setError("");
    setQuoteMsg("");
    setQuoting(true);
    try {
      const res = await fetch(`/api/stocks/quote?symbol=${encodeURIComponent(sym)}&market=${market}`);
      const data = (await res.json().catch(() => ({}))) as {
        symbol?: string;
        price?: number;
        changePct?: number | null;
        error?: string;
      };
      if (!res.ok || typeof data.price !== "number") {
        setError(data.error ?? "Could not fetch live quote.");
        return;
      }
      const shareCount = Number(qty) > 0 ? Number(qty) : 1;
      setCurrentValue((data.price * shareCount).toFixed(2));
      if (!name.trim()) setName(data.symbol ?? sym);
      const pctStr =
        typeof data.changePct === "number"
          ? ` (${data.changePct >= 0 ? "+" : ""}${data.changePct.toFixed(2)}% today)`
          : "";
      setQuoteMsg(
        `${data.symbol ?? sym}: ${formatMarketMoney(data.price, market)}${pctStr}${
          shareCount > 1 ? ` × ${shareCount} shares` : ""
        }`
      );
    } finally {
      setQuoting(false);
    }
  }

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editInvested, setEditInvested] = useState("");
  const [editLive, setEditLive] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const visible = holdings.filter((h) => h.market === market);
  const copyable = previousHoldings.filter((h) => h.market === market);

  async function handleCopyPrevious() {
    if (copyable.length === 0) return;
    setCopying(true);
    try {
      await Promise.all(
        copyable.map((h) =>
          fetch("/api/stocks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              market: h.market,
              name: h.name,
              invested: h.invested,
              currentValue: h.currentValue,
              month,
              year,
              notes: h.notes,
            }),
          })
        )
      );
      router.refresh();
    } finally {
      setCopying(false);
    }
  }
  const sum = (rows: StockHoldingDTO[]) => {
    const inv = rows.reduce((s, r) => s + r.invested, 0);
    const live = rows.reduce((s, r) => s + r.currentValue, 0);
    const profit = live - inv;
    const pct = inv > 0 ? (profit / inv) * 100 : 0;
    return { inv, live, profit, pct };
  };

  const inStats = sum(holdings.filter((h) => h.market === "IN"));
  const usStats = sum(holdings.filter((h) => h.market === "US"));
  const activeStats = market === "IN" ? inStats : usStats;

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/stocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          market,
          name: name.trim(),
          invested: Number(invested),
          currentValue: Number(currentValue),
          month,
          year,
          notes: notes.trim() || null,
        }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { errors?: Record<string, string>; error?: string };
        setError(Object.values(j.errors || {})[0] || j.error || "Could not add stock.");
        return;
      }
      setName("");
      setInvested("");
      setCurrentValue("");
      setNotes("");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(h: StockHoldingDTO) {
    setEditingId(h.id);
    setEditName(h.name);
    setEditInvested(String(h.invested));
    setEditLive(String(h.currentValue));
    setEditNotes(h.notes ?? "");
  }

  async function saveEdit(id: string) {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/stocks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          invested: Number(editInvested),
          currentValue: Number(editLive),
          notes: editNotes.trim() || null,
        }),
      });
      if (res.ok) {
        setEditingId(null);
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this stock entry?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/stocks/${id}`, { method: "DELETE" });
      if (res.ok) router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  const currencyLabel = market === "IN" ? "INR ₹" : "USD $";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-black/[0.08] bg-surface-card p-1">
          {(
            [
              { key: "IN", label: "India Stocks (INR)" },
              { key: "US", label: "USA Stocks (USD)" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setMarket(tab.key);
                setEditingId(null);
                setError("");
              }}
              className={cn(
                "rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
                market === tab.key
                  ? "bg-primary text-white shadow-sm"
                  : "text-text-secondary hover:bg-black/[0.04]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {copyable.length > 0 && (
          <Button variant="outline" size="sm" onClick={handleCopyPrevious} loading={copying}>
            <Copy className="size-4" />
            Copy last month ({copyable.length})
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="card-stat p-4">
          <p className="text-xs font-medium text-text-muted">Invested ({market === "IN" ? "IND" : "USA"})</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-text-primary">
            <AnimatedAmount value={activeStats.inv} formatType={market === "IN" ? "inr" : "usd"} />
          </p>
          {market === "IN" && activeStats.inv > 0 && (
            <p className="text-xs tabular-nums text-text-muted">
              ≈ <AnimatedAmount value={activeStats.inv / usdRate} formatType="usd" />
            </p>
          )}
        </Card>
        <Card className="card-stat p-4">
          <p className="text-xs font-medium text-text-muted">Live Value ({market === "IN" ? "IND" : "USA"})</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-text-primary">
            <AnimatedAmount value={activeStats.live} formatType={market === "IN" ? "inr" : "usd"} />
          </p>
          {market === "IN" && activeStats.live > 0 && (
            <p className="text-xs tabular-nums text-text-muted">
              ≈ <AnimatedAmount value={activeStats.live / usdRate} formatType="usd" />
            </p>
          )}
        </Card>
        <Card className="card-stat p-4">
          <p className="text-xs font-medium text-text-muted">Profit / Loss</p>
          <p className="mt-1 text-lg">
            <ProfitText value={activeStats.profit} pct={activeStats.pct} market={market} />
          </p>
          {market === "IN" && activeStats.profit !== 0 && (
            <p className="text-xs tabular-nums text-text-muted">
              ≈ {activeStats.profit >= 0 ? "+" : "-"}
              <AnimatedAmount value={Math.abs(activeStats.profit) / usdRate} formatType="usd" />
            </p>
          )}
        </Card>
      </div>

      <ScrollReveal>
        <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-text-secondary">
            Add {market === "IN" ? "India" : "USA"} Stock Entry
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={ticker}
              onChange={(e) => setTicker(e.target.value.toUpperCase())}
              placeholder={market === "IN" ? "Ticker (TCS)" : "Ticker (AAPL)"}
              className="h-8 w-28 rounded-md border border-black/[0.1] bg-surface-page px-2 text-xs text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none"
            />
            <input
              type="number"
              min="0"
              step="any"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="Shares"
              className="h-8 w-20 rounded-md border border-black/[0.1] bg-surface-page px-2 text-xs text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none"
            />
            <Button type="button" variant="outline" size="sm" onClick={handleFetchQuote} loading={quoting}>
              <RefreshCw className="size-3.5" />
              Live Price
            </Button>
          </div>
        </div>
        {quoteMsg && <p className="mb-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">{quoteMsg}</p>}
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            label="Stock Name"
            placeholder={market === "IN" ? "e.g. TCS, HDFC Bank" : "e.g. AAPL, VOO"}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label={`Invested (${currencyLabel})`}
            type="number"
            step="0.01"
            min="0"
            placeholder="0"
            value={invested}
            onChange={(e) => setInvested(e.target.value)}
            required
          />
          <Input
            label={`Live Value (${currencyLabel})`}
            type="number"
            step="0.01"
            min="0"
            placeholder="0"
            value={currentValue}
            onChange={(e) => setCurrentValue(e.target.value)}
            required
          />
          <Input
            label="Notes (optional)"
            placeholder="e.g. Long term"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="flex items-end">
            <Button type="submit" className="w-full" loading={submitting}>
              <Plus className="size-4" />
              Add Stock
            </Button>
          </div>
        </form>
        {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
      </Card>
      </ScrollReveal>

      <ScrollReveal delay={60}>
        <Card className="overflow-hidden p-0">
        {visible.length === 0 ? (
          <p className="py-12 text-center text-sm text-text-muted">
            No {market === "IN" ? "India" : "USA"} stocks logged for this month yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/[0.08] text-xs font-medium text-text-muted">
                <tr>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Invested</th>
                  <th className="px-4 py-3 text-right">Live Value</th>
                  <th className="px-4 py-3 text-right">Profit / Loss</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {visible.map((h) => {
                  const profit = h.currentValue - h.invested;
                  const pct = h.invested > 0 ? (profit / h.invested) * 100 : 0;
                  const isEditing = editingId === h.id;
                  return (
                    <tr key={h.id} className="hover:bg-black/[0.02]">
                      <td className="px-4 py-3 font-medium text-text-primary">
                        {isEditing ? (
                          <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="min-w-[120px]" />
                        ) : (
                          h.name
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-text-primary">
                        {isEditing ? (
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editInvested}
                            onChange={(e) => setEditInvested(e.target.value)}
                            className="ml-auto w-28 text-right"
                          />
                        ) : (
                          formatMarketMoney(h.invested, market)
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-text-primary">
                        {isEditing ? (
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editLive}
                            onChange={(e) => setEditLive(e.target.value)}
                            className="ml-auto w-28 text-right"
                          />
                        ) : (
                          formatMarketMoney(h.currentValue, market)
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ProfitText value={profit} pct={pct} market={market} />
                      </td>
                      <td className="px-4 py-3 text-text-muted">
                        {isEditing ? (
                          <Input value={editNotes} onChange={(e) => setEditNotes(e.target.value)} className="min-w-[100px]" />
                        ) : (
                          h.notes || "—"
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isEditing ? (
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => saveEdit(h.id)}
                              disabled={submitting}
                              aria-label="Save"
                              className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
                            >
                              <Check className="size-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              aria-label="Cancel"
                              className="rounded-md p-1.5 text-text-muted hover:bg-black/[0.06]"
                            >
                              <X className="size-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(h)}
                              aria-label={`Edit ${h.name}`}
                              className="rounded-md p-1.5 text-text-muted hover:bg-black/[0.06] hover:text-text-primary"
                            >
                              <Pencil className="size-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(h.id)}
                              disabled={deletingId === h.id}
                              aria-label={`Delete ${h.name}`}
                              className="rounded-md p-1.5 text-text-muted hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      </ScrollReveal>

      {trends?.[market] && (
        <ScrollReveal delay={80}>
          <StocksTrendChart data={trends[market]} market={market} />
        </ScrollReveal>
      )}
    </div>
  );
}
