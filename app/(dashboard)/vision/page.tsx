import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/supabase";
import { getVisionBundle } from "@/lib/visionQueries";
import { VisionBoardClient } from "@/components/vision/VisionBoardClient";

export default async function VisionPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const bundle = await getVisionBundle(user.id);

  return (
    <VisionBoardClient
      dbReady={bundle.dbReady}
      goals={bundle.goals}
      habits={bundle.habits}
      logs={bundle.logs}
      achievements={bundle.achievements}
    />
  );
}
