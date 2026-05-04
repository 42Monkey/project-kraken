import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import DashboardClient from "./Client";
import Link from "next/link";

// 1. Configuration for Coalitions (42 Bangkok / KMITL)
const COALITION_CONFIG = {
  "the-federation": { color: "#4ade80", name: "THE FEDERATION" },
  "the-order":      { color: "#3b82f6", name: "THE ORDER" },
  "the-assembly":   { color: "#f87171", name: "THE ASSEMBLY" },
  "the-alliance":   { color: "#fbbf24", name: "THE ALLIANCE" },
  "NONE":           { color: "#27272a", name: "UNAFFILIATED" }
};

// Database logic moved to /api/dashboard
// 3. Helper Component: Cycling Toggle Button
function CycleButton({ 
  current, 
  cycle, 
  paramName, 
  currentParams, 
  activeColor = "#3b82f6" 
}: { 
  current: string; 
  cycle: string[]; 
  paramName: string; 
  currentParams: any;
  activeColor?: string;
}) {
  const currentIndex = cycle.indexOf(current);
  const nextIndex = (currentIndex + 1) % cycle.length;
  const nextValue = cycle[nextIndex];

  const newParams = new URLSearchParams(currentParams);
  newParams.set(paramName, nextValue);

  const isDefault = current === cycle[0];
  
  // Dynamic color logic: 
  // 1. If 'off', show Red. 
  // 2. If 'all/level/cadet', show Grey. 
  // 3. Otherwise, show the assigned activeColor.
  const getDisplayColor = () => {
    if (current === "off") return "#ef4444"; 
    if (isDefault) return "#52525b";         
    return activeColor;
  };

  return (
    <Link 
      href={`?${newParams.toString()}`}
      style={{
        display: "flex",
        alignItems: "center",
        background: "#09090b",
        border: `1px solid ${current === "off" ? "#450a0a" : "#18181b"}`,
        padding: "8px 16px",
        borderRadius: "6px",
        textDecoration: "none",
        transition: "all 0.15s ease",
        minWidth: "80px",
        justifyContent: "center"
      }}
    >
      <span style={{ 
        fontSize: "11px", 
        fontWeight: 700, 
        color: getDisplayColor(),
        textTransform: "uppercase",
        letterSpacing: "0.5px"
      }}>
        {current}
      </span>
    </Link>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; presence?: string; sort?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");

  const params = await searchParams;
  
  // Define State Cycles
  const presenceCycle = ["status", "on", "off"];
  const sortCycle     = ["level", "alpha"];
  const viewCycle     = ["cadet", "piscine", "campus"];

  // Normalize Current States
  const presenceMode = (params.presence || "status").toLowerCase();
  const sortMode     = (params.sort || "level").toLowerCase();
  const viewMode     = (params.view || "cadet").toLowerCase();

  // Data is now fetched by the client component using the API route

  return (
    <main style={{ background: "#000", minHeight: "100vh", color: "#fff" }}>
      <header style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        padding: "20px 32px", 
        borderBottom: "1px solid #18181b",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "12px"
      }}>
        {/* Left Toggles: Presence & Sort */}
        <div style={{ display: "flex", gap: "10px" }}>
          <CycleButton 
            current={presenceMode} 
            cycle={presenceCycle} 
            paramName="presence"
            currentParams={params}
            activeColor="#22c55e" 
          />
          <CycleButton 
            current={sortMode} 
            cycle={sortCycle} 
            paramName="sort"
            currentParams={params}
          />
        </div>

        {/* Right Toggle: Campus View */}
        <CycleButton 
          current={viewMode} 
          cycle={viewCycle} 
          paramName="view"
          currentParams={params}
          activeColor="#3b82f6"
        />
      </header>

      {/* Main Content: Interactive Client Component */}
      <DashboardClient 
        viewMode={viewMode as any}
        sortMode={sortMode as any}
        presenceMode={presenceMode as any}
        coalitionConfig={COALITION_CONFIG as any} 
      />
    </main>
  );
}