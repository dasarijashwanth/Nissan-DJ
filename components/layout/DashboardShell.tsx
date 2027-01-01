"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { AlertBell } from "@/components/alerts/AlertBell";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { TrackingModeToggle } from "@/components/layout/TrackingModeToggle";
import { OfflineBanner } from "@/components/OfflineBanner";
import { InstallPrompt } from "@/components/InstallPrompt";
import { GlobalShortcuts } from "@/components/GlobalShortcuts";
import { PageBackground } from "@/components/backgrounds/PageBackground";
import { ScrollProgressBar } from "@/components/ui/ScrollProgressBar";
import { GlobalSearch } from "@/components/ui/GlobalSearch";
import { PrivacyToggle } from "@/components/ui/PrivacyToggle";
import type { TrackingMode } from "@/lib/trackingMode";

export function DashboardShell({
  children,
  userEmail,
  unreadAlertCount,
  isAdmin,
  trackingMode,
  vehicleId,
  currentOdometer,
}: {
  children: ReactNode;
  userEmail: string;
  unreadAlertCount: number;
  isAdmin: boolean;
  trackingMode: TrackingMode;
  vehicleId: string;
  currentOdometer: number;
}) {
  const pathname = usePathname();
  const isVision = pathname.startsWith("/vision");

  if (isVision) {
    return (
      <div className="relative min-h-screen overflow-x-clip bg-[#070511] text-slate-100">
        {/* Full-screen ambient aurora backdrop */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="vision-orb absolute -top-32 left-1/4 size-[520px] rounded-full bg-indigo-600/20 blur-[120px]" />
          <div className="vision-orb-delay absolute right-1/4 -bottom-32 size-[480px] rounded-full bg-fuchsia-600/16 blur-[120px]" />
          <div className="absolute top-1/2 left-1/2 size-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/[0.06] blur-[100px]" />
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />
        </div>

        <ScrollProgressBar />
        <OfflineBanner />

        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070511]/75 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 shadow-[0_0_24px_rgba(139,92,246,0.5)]">
                <Sparkles className="size-4.5 text-white" />
              </div>
              <div>
                <p className="font-display text-sm font-bold tracking-wide text-white">2027 Vision OS</p>
                <p className="hidden text-[10px] tracking-widest text-violet-300/80 uppercase sm:block">
                  Personal Sanctuary
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <TrackingModeToggle mode={trackingMode} />
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <ScrollProgressBar />
      <PageBackground variant="finance" />
      <Sidebar
        userEmail={userEmail}
        unreadAlertCount={unreadAlertCount}
        isAdmin={isAdmin}
        trackingMode={trackingMode}
      />
      <main className="pb-20 lg:pb-0 lg:pl-[248px]">
        <OfflineBanner />
        <div className="sticky top-0 z-20 flex h-14 items-center justify-end gap-2 border-b border-black/[0.06] bg-surface-card/85 px-4 backdrop-blur-md transition-colors sm:px-6 lg:px-8">
          <GlobalSearch />
          <TrackingModeToggle mode={trackingMode} />
          <PrivacyToggle />
          <ThemeToggle />
          <AlertBell />
        </div>
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
      </main>
      <GlobalShortcuts
        vehicleId={vehicleId}
        currentOdometer={currentOdometer}
        trackingMode={vehicleId ? trackingMode : "life"}
      />
      <InstallPrompt />
    </div>
  );
}
