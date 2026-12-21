"use client";

import { useEffect, useState } from "react";
import { PartyPopper, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatCurrency } from "@/lib/utils";

const COLORS = ["#10b981", "#f59e0b", "#6366f1", "#ec4899", "#06b6d4", "#eab308"];
const PIECES = Array.from({ length: 36 }, (_, i) => ({
  id: i,
  left: `${(i * 2.9 + (i % 5) * 4) % 100}%`,
  delay: `${(i % 12) * 0.08}s`,
  duration: `${2.2 + (i % 5) * 0.35}s`,
  color: COLORS[i % COLORS.length],
  rotate: `${(i % 2 === 0 ? 1 : -1) * (180 + (i % 4) * 90)}deg`,
  size: i % 3 === 0 ? 10 : 7,
}));

export function DebtClearedCelebration({ amount }: { amount: number }) {
  const [burstKey, setBurstKey] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = requestAnimationFrame(() => setShowConfetti(true));
    const timer = setTimeout(() => setShowConfetti(false), 3600);
    return () => {
      cancelAnimationFrame(start);
      clearTimeout(timer);
    };
  }, [burstKey]);

  return (
    <>
      {showConfetti && (
        <div
          key={burstKey}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        >
          {PIECES.map((p) => (
            <span
              key={p.id}
              className="confetti-piece absolute -top-4 rounded-sm"
              style={
                {
                  left: p.left,
                  width: p.size,
                  height: p.size * 0.65,
                  backgroundColor: p.color,
                  animationDelay: p.delay,
                  animationDuration: p.duration,
                  "--confetti-rot": p.rotate,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      <Card className="relative overflow-hidden border-emerald-500/40 bg-gradient-to-r from-emerald-500/15 via-amber-400/10 to-indigo-500/15 p-5 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
              <PartyPopper className="size-6" />
            </div>
            <div>
              <p className="text-base font-semibold text-emerald-700 dark:text-emerald-300">
                Car Debt Cleared!
              </p>
              <p className="text-sm text-text-secondary">
                All-time Net Savings is{" "}
                <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {formatCurrency(amount)}
                </span>{" "}
                — you&apos;re officially break-even or in the positive!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBurstKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-surface-card px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-500/10 dark:text-emerald-300"
          >
            <Sparkles className="size-3.5" />
            Celebrate again
          </button>
        </div>
      </Card>
    </>
  );
}
