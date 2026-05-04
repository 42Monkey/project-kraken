import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import DashboardClient from "./Client";

// Configuration for Coalitions (42 Bangkok / KMITL)
const COALITION_CONFIG = {
  "the-federation": { color: "#4ade80", name: "THE FEDERATION" },
  "the-order":      { color: "#3b82f6", name: "THE ORDER" },
  "the-assembly":   { color: "#f87171", name: "THE ASSEMBLY" },
  "the-alliance":   { color: "#fbbf24", name: "THE ALLIANCE" },
  "NONE":           { color: "#27272a", name: "UNAFFILIATED" }
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; presence?: string; sort?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");

  const params = await searchParams;

  // Read initial values from URL — client owns them from here
  const viewMode     = (params.view || "cadet").toLowerCase();
  const sortMode     = (params.sort || "level").toLowerCase();
  const presenceMode = (params.presence || "status").toLowerCase();

  return (
    <main style={{ background: "#000", minHeight: "100vh", color: "#fff" }}>
      <DashboardClient 
        initialView={viewMode}
        initialSort={sortMode}
        initialPresence={presenceMode}
        coalitionConfig={COALITION_CONFIG as any} 
      />
    </main>
  );
}