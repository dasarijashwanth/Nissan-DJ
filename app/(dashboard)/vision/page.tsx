import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAuthUser } from "@/lib/supabase";

export default async function VisionPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      <Link
        href="/"
        aria-label="Back to DJ Dashboard"
        className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#23275a] shadow-lg backdrop-blur-md transition-all hover:bg-white hover:scale-105 max-[1000px]:bottom-auto max-[1000px]:top-3 max-[1000px]:left-3"
      >
        <ArrowLeft className="size-3.5" />
        Back to DJ
      </Link>
      <iframe
        src="/planner-2027.html"
        title="Planner 2027"
        className="block h-screen w-screen border-0"
      />
    </div>
  );
}
