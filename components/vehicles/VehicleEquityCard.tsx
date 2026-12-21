"use client";

import { useEffect, useState } from "react";
import { TrendingUp, Pencil, Check, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AnimatedAmount } from "@/components/ui/AnimatedAmount";
import { cn, formatCurrency } from "@/lib/utils";

interface EquityData {
  resaleValue: number;
  loanBalance: number;
}

export function VehicleEquityCard({
  vehicleId,
  purchasePrice,
}: {
  vehicleId: string;
  purchasePrice?: number | null;
}) {
  const storageKey = `dj-vehicle-equity:${vehicleId}`;
  const [data, setData] = useState<EquityData>({
    resaleValue: purchasePrice && purchasePrice > 0 ? Math.round(purchasePrice * 0.85) : 0,
    loanBalance: 0,
  });
  const [editing, setEditing] = useState(false);
  const [resaleInput, setResaleInput] = useState("");
  const [loanInput, setLoanInput] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<EquityData>;
        const raf = requestAnimationFrame(() =>
          setData({
            resaleValue: Number(parsed.resaleValue) || 0,
            loanBalance: Number(parsed.loanBalance) || 0,
          })
        );
        return () => cancelAnimationFrame(raf);
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  function startEdit() {
    setResaleInput(String(data.resaleValue || ""));
    setLoanInput(String(data.loanBalance || ""));
    setEditing(true);
  }

  function save() {
    const next: EquityData = {
      resaleValue: Math.max(0, Number(resaleInput) || 0),
      loanBalance: Math.max(0, Number(loanInput) || 0),
    };
    setData(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setEditing(false);
  }

  const equity = data.resaleValue - data.loanBalance;
  const equityPct = data.resaleValue > 0 ? Math.max(0, Math.min(100, (equity / data.resaleValue) * 100)) : 0;
  const depreciation = purchasePrice && purchasePrice > 0 && data.resaleValue > 0 ? purchasePrice - data.resaleValue : null;

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="size-4 text-emerald-600 dark:text-emerald-400" />
          <p className="text-sm font-medium text-text-secondary">Resale Value &amp; Equity Tracker</p>
        </div>
        {!editing && (
          <Button variant="outline" size="sm" onClick={startEdit}>
            <Pencil className="size-3.5" />
            Update
          </Button>
        )}
      </div>

      {editing ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            label="Est. Resale Value ($)"
            type="number"
            min="0"
            step="100"
            value={resaleInput}
            onChange={(e) => setResaleInput(e.target.value)}
            placeholder="e.g. 16500"
          />
          <Input
            label="Remaining Loan ($)"
            type="number"
            min="0"
            step="100"
            value={loanInput}
            onChange={(e) => setLoanInput(e.target.value)}
            placeholder="e.g. 4200"
          />
          <div className="flex items-end gap-2">
            <Button size="sm" onClick={save}>
              <Check className="size-3.5" />
              Save
            </Button>
            <Button size="sm" variant="outline" onClick={() => setEditing(false)}>
              <X className="size-3.5" />
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-black/[0.06] p-3">
              <p className="text-xs text-text-muted">Est. Resale Value</p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-text-primary">
                <AnimatedAmount value={data.resaleValue} formatType="usd" />
              </p>
              {depreciation != null && (
                <p className="text-[11px] text-text-muted">
                  {depreciation >= 0 ? `-${formatCurrency(depreciation)}` : `+${formatCurrency(Math.abs(depreciation))}`} vs purchase
                </p>
              )}
            </div>
            <div className="rounded-lg border border-black/[0.06] p-3">
              <p className="text-xs text-text-muted">Remaining Loan</p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-red-600 dark:text-red-400">
                <AnimatedAmount value={data.loanBalance} formatType="usd" />
              </p>
              <p className="text-[11px] text-text-muted">{data.loanBalance === 0 ? "Paid off!" : "Amount owed"}</p>
            </div>
            <div className="rounded-lg border border-black/[0.06] p-3">
              <p className="text-xs text-text-muted">Real Equity</p>
              <p
                className={cn(
                  "mt-1 text-lg font-semibold tabular-nums",
                  equity >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                )}
              >
                <AnimatedAmount value={equity} formatType="usd" />
              </p>
              <p className="text-[11px] text-text-muted">
                {data.resaleValue > 0 ? `${equityPct.toFixed(0)}% owned` : "Tap Update to enter values"}
              </p>
            </div>
          </div>

          {data.resaleValue > 0 && (
            <div className="space-y-1">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/[0.08]">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    equity >= 0 ? "bg-emerald-500" : "bg-red-500"
                  )}
                  style={{ width: `${equityPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
