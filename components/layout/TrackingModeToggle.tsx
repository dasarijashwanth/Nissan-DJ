"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Wallet, Car, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { setTrackingMode } from "@/lib/trackingModeActions";
import type { TrackingMode } from "@/lib/trackingMode";

export function TrackingModeToggle({ mode }: { mode: TrackingMode }) {
  const [pending, startTransition] = useTransition();
  const pathname = usePathname();
  const router = useRouter();
  const isVision = pathname.startsWith("/vision");

  function select(next: TrackingMode) {
    if (next === mode && !isVision) return;
    if (pending) return;
    startTransition(async () => {
      await setTrackingMode(next);
      if (isVision) router.push("/");
    });
  }

  return (
    <div
      className="flex items-center gap-0.5 rounded-lg bg-black/[0.06] p-0.5"
      role="radiogroup"
      aria-label="Tracking mode"
    >
      <button
        type="button"
        role="radio"
        aria-checked={mode === "life"}
        aria-label="Daily Life"
        title="Daily Life"
        onClick={() => select("life")}
        disabled={pending}
        className={cn(
          "flex size-8 items-center justify-center rounded-md transition-colors disabled:opacity-60",
          mode === "life" ? "bg-surface-card text-text-primary shadow-sm" : "text-text-muted hover:text-text-secondary"
        )}
      >
        <Wallet className="size-4" />
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={mode === "vehicle"}
        aria-label="Vehicle"
        title="Vehicle"
        onClick={() => select("vehicle")}
        disabled={pending}
        className={cn(
          "flex size-8 items-center justify-center rounded-md transition-colors disabled:opacity-60",
          mode === "vehicle"
            ? "bg-surface-card text-text-primary shadow-sm"
            : "text-text-muted hover:text-text-secondary"
        )}
      >
        <Car className="size-4" />
      </button>
      <Link
        href="/vision"
        aria-label="2027 Vision Board"
        title="2027 Vision Board"
        className={cn(
          "flex size-8 items-center justify-center rounded-md transition-colors",
          isVision
            ? "bg-surface-card text-indigo-600 shadow-sm dark:text-indigo-400"
            : "text-text-muted hover:text-text-secondary"
        )}
      >
        <Sparkles className="size-4" />
      </Link>
    </div>
  );
}
