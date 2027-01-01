import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase";
import { getPrimaryVehicle, getCurrentOdometer } from "@/lib/vehicleQueries";
import { getUnreadCount } from "@/lib/alertQueries";
import { isUserAdmin } from "@/lib/adminQueries";
import { getTrackingMode } from "@/lib/trackingMode";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { VehicleProvider } from "@/contexts/VehicleContext";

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
      <DashboardShell
        userEmail={user?.email ?? ""}
        unreadAlertCount={unreadAlertCount}
        isAdmin={isAdmin}
        trackingMode={trackingMode}
        vehicleId={vehicle?.id ?? ""}
        currentOdometer={currentOdometer}
      >
        {children}
      </DashboardShell>
    </VehicleProvider>
  );
}
