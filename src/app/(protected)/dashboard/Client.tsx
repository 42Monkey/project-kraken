"use client";

import { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { usePersistedState } from "@/hooks/usePersistedState";
import { useRouter } from "next/navigation";
import { CoalitionConfig } from "./types";
import { DashboardSection } from "./Section"; 
import { StudentCard } from "./StudentCard";

const TIME_BUCKETS = [
  { key: "online", label: "ONLINE",    color: "#22c55e" },
  { key: "1h",     label: "< 1 HOUR",  color: "#52525b" },
  { key: "6h",     label: "< 6 HOURS", color: "#3f3f46" },
  { key: "24h",    label: "< 24 HOURS",color: "#27272a" },
  { key: "3d",     label: "3 DAYS+",   color: "#18181b" },
  { key: "7d",     label: "7 DAYS+",   color: "#09090b" },
];

const VIEW_CYCLE     = ["cadet", "piscine", "campus"] as const;
const SORT_CYCLE     = ["level", "alpha"] as const;
const PRESENCE_CYCLE = ["status", "on", "off"] as const;

// Simple in-memory cache: key → { data, timestamp }
const dataCache = new Map<string, { data: any[]; ts: number }>();
const CACHE_TTL_MS = 60_000; // 60 seconds

function cacheKey(view: string, presence: string, sort: string) {
  return `${view}|${presence}|${sort}`;
}

// ── Toggle button (client-side, no Link navigation) ──────────────────────────
function ToggleButton({ 
  label, 
  onClick, 
  isDefault, 
  isOff, 
  activeColor = "#3b82f6" 
}: {
  label: string;
  onClick: () => void;
  isDefault: boolean;
  isOff: boolean;
  activeColor?: string;
}) {
  const color = isOff ? "#ef4444" : isDefault ? "#52525b" : activeColor;

  return (
    <button
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        background: "#09090b",
        border: `1px solid ${isOff ? "#450a0a" : "#18181b"}`,
        padding: "8px 16px",
        borderRadius: "6px",
        cursor: "pointer",
        transition: "all 0.15s ease",
        minWidth: "80px",
        justifyContent: "center",
        outline: "none",
      }}
    >
      <span style={{ 
        fontSize: "11px", 
        fontWeight: 700, 
        color,
        textTransform: "uppercase",
        letterSpacing: "0.5px"
      }}>
        {label}
      </span>
    </button>
  );
}

// ── Main dashboard client ────────────────────────────────────────────────────
export default function DashboardClient({ 
  initialView,
  initialSort,
  initialPresence,
  coalitionConfig
}: {
  initialView: string;
  initialSort: string;
  initialPresence: string;
  coalitionConfig: CoalitionConfig;
}) {
  const router = useRouter();

  const [viewMode, setViewMode]         = usePersistedState("dashboard:view", initialView);
  const [sortMode, setSortMode]         = usePersistedState("dashboard:sort", initialSort);
  const [presenceMode, setPresenceMode] = usePersistedState("dashboard:presence", initialPresence);

  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);

  // Track the current fetch to cancel stale ones
  const abortRef = useRef<AbortController | null>(null);

  // ── Cycle helpers ──
  const cycleView = useCallback(() => {
    setViewMode(v => {
      const i = VIEW_CYCLE.indexOf(v as any);
      return VIEW_CYCLE[(i + 1) % VIEW_CYCLE.length];
    });
  }, []);

  const cycleSort = useCallback(() => {
    setSortMode(v => {
      const i = SORT_CYCLE.indexOf(v as any);
      return SORT_CYCLE[(i + 1) % SORT_CYCLE.length];
    });
  }, []);

  const cyclePresence = useCallback(() => {
    setPresenceMode(v => {
      const i = PRESENCE_CYCLE.indexOf(v as any);
      return PRESENCE_CYCLE[(i + 1) % PRESENCE_CYCLE.length];
    });
  }, []);

  // ── Sync URL (shallow, no server round-trip) ──
  useEffect(() => {
    const params = new URLSearchParams();
    if (viewMode !== "cadet")    params.set("view", viewMode);
    if (sortMode !== "level")    params.set("sort", sortMode);
    if (presenceMode !== "status") params.set("presence", presenceMode);

    const qs = params.toString();
    router.replace(qs ? `?${qs}` : "/dashboard", { scroll: false });
  }, [viewMode, sortMode, presenceMode, router]);

  // ── Fetch data (with client-side cache) ──
  useEffect(() => {
    const key = cacheKey(viewMode, presenceMode, sortMode);

    // Check cache first
    const cached = dataCache.get(key);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      setStudents(cached.data);
      setLoading(false);
      return;
    }

    // Abort any in-flight request
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setLoading(true);

    fetch(
      `/api/dashboard?view=${viewMode}&presence=${presenceMode}&sort=${sortMode}`,
      { signal: ctrl.signal }
    )
      .then(res => res.json())
      .then(data => {
        const arr = Array.isArray(data) ? data : [];
        dataCache.set(key, { data: arr, ts: Date.now() });
        setStudents(arr);
        setLoading(false);
      })
      .catch(err => {
        if (err.name === "AbortError") return; // expected on rapid toggling
        console.error(err);
        setLoading(false);
      });

    return () => { ctrl.abort(); };
  }, [viewMode, presenceMode, sortMode]);

  // ── Group students by time bucket ──
  const grouped = useMemo(() => {
    const groups: Record<string, any[]> = { 
      online: [], "1h": [], "6h": [], "24h": [], "3d": [], "7d": [] 
    };

    if (!students?.length) return groups;

    const now = Date.now();

    students.forEach(s => {
      if (s.is_online) {
        groups.online.push(s);
        return;
      }

      if (!s.last_seen) {
        groups["7d"].push(s);
        return;
      }

      const lastSeenDate = new Date(s.last_seen).getTime();
      const diffHrs = (now - lastSeenDate) / (1000 * 60 * 60);

      if (diffHrs < 1) groups["1h"].push(s);
      else if (diffHrs < 6) groups["6h"].push(s);
      else if (diffHrs < 24) groups["24h"].push(s);
      else if (diffHrs < 72) groups["3d"].push(s);
      else groups["7d"].push(s);
    });

    return groups;
  }, [students]);

  // ── Render ──
  return (
    <>
      {/* ── Header controls ── */}
      <header style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        padding: "20px 32px", 
        borderBottom: "1px solid #18181b",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "12px"
      }}>
        <div style={{ display: "flex", gap: "10px" }}>
          <ToggleButton 
            label={presenceMode} 
            onClick={cyclePresence}
            isDefault={presenceMode === "status"}
            isOff={presenceMode === "off"}
            activeColor="#22c55e"
          />
          <ToggleButton 
            label={sortMode} 
            onClick={cycleSort}
            isDefault={sortMode === "level"}
            isOff={false}
          />
        </div>
        <ToggleButton 
          label={viewMode} 
          onClick={cycleView}
          isDefault={viewMode === "cadet"}
          isOff={false}
          activeColor="#3b82f6"
        />
      </header>

      {/* ── Content ── */}
      {loading ? (
        <div style={{ padding: "60px 20px", textAlign: "center", color: "#3f3f46" }}>
          <div style={{ fontSize: "24px", marginBottom: "12px" }}>⟳</div>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#fff", letterSpacing: "0.1em" }}>
            LOADING STUDENTS...
          </div>
        </div>
      ) : students.length === 0 ? (
        <div style={{ padding: "60px 20px", textAlign: "center", color: "#3f3f46" }}>
          <div style={{ fontSize: "24px", marginBottom: "12px" }}>∅</div>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#fff", letterSpacing: "0.1em" }}>
            NO STUDENTS FOUND
          </div>
        </div>
      ) : (
        <div style={{ padding: "0 20px 40px 20px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {TIME_BUCKETS.map(bucket => {
              const list = grouped[bucket.key];
              if (!list || list.length === 0) return null;

              return (
                <DashboardSection 
                  key={bucket.key} 
                  title={bucket.label} 
                  count={list.length} 
                  color={bucket.color}
                  isOpenDefault={bucket.key === 'online' || bucket.key === '1h'}
                >
                  {list.map(s => (
                    <StudentCard 
                      key={s.id} 
                      student={s} 
                      coalitionConfig={coalitionConfig} 
                    />
                  ))}
                </DashboardSection>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}