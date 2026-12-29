import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase";
import { getPrimaryVehicle, getCurrentOdometer } from "@/lib/vehicleQueries";
import { getUnreadCount } from "@/lib/alertQueries";
import { isUserAdmin } from "@/lib/adminQueries";
import { getTrackingMode } from "@/lib/trackingMode";
import { Sidebar } from "@/components/Sidebar";
import { AlertBell } from "@/components/alerts/AlertBell";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { TrackingModeToggle } from "@/components/layout/TrackingModeToggle";
import { OfflineBanner } from "@/components/OfflineBanner";
import { InstallPrompt } from "@/components/InstallPrompt";
import { GlobalShortcuts } from "@/components/GlobalShortcuts";
import { PageBackground } from "@/components/backgrounds/PageBackground";
import { VehicleProvider } from "@/contexts/VehicleContext";
import { ScrollProgressBar } from "@/components/ui/ScrollProgressBar";
import { GlobalSearch } from "@/components/ui/GlobalSearch";
import { PrivacyToggle } from "@/components/ui/PrivacyToggle";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [vehicle, unreadAlertCount, isAdmin, trackingMode] = await Promise.all([
    user ? getPrimaryVehicle(user.id) : Promise.resolve(null),
    user ? getUnreadCount(user.id) : Promise.resolve(0),
    user ? isUserAdmin(user.id) : Promise.resolve(false),
    getTrackingMode(),
  ]);
  const currentOdometer = vehicle ? await getCurrentOdometer(vehicle.id) : 0;

  return (
    <VehicleProvider>
      <div className="min-h-screen">
        <ScrollProgressBar />
        <PageBackground variant="finance" />
        <Sidebar
          userEmail={user?.email ?? ""}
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
          vehicleId={vehicle?.id ?? ""}
          currentOdometer={currentOdometer}
          trackingMode={vehicle ? trackingMode : "life"}
        />
        <InstallPrompt />
      </div>
    </VehicleProvider>
  );
}
