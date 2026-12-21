"use client";

import { useState, type ReactNode } from "react";
import { RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Smooth GPU-accelerated 3D flip card. Tap, click, or press Enter/Space to reveal
 * the back side. Honors prefers-reduced-motion via CSS in globals.css.
 */
export function FlipStatCard({
  front,
  back,
  className,
}: {
  front: ReactNode;
  back: ReactNode;
  className?: string;
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) return;
        setFlipped((f) => !f);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      }}
      className={cn("flip-card min-h-[104px] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-lg", className)}
    >
      <div className={cn("flip-card-inner", flipped && "is-flipped")}>
        <div className="flip-card-face flip-card-front rounded-lg border border-black/[0.06] bg-surface-card p-3 transition-shadow duration-200 hover:shadow-md">
          {front}
          <RotateCw
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 right-2.5 size-3 text-text-muted opacity-50"
          />
        </div>
        <div className="flip-card-face flip-card-back rounded-lg border border-indigo-500/25 bg-indigo-500/[0.06] p-3">
          {back}
        </div>
      </div>
    </div>
  );
}
