"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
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
    return <main className="h-screen w-screen overflow-hidden p-0 m-0">{children}</main>;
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
