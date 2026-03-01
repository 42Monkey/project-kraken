"use client";

import { useState, useMemo } from "react";
import { Coalition } from "@prisma/client";

type Student = {
  id: number;
  login: string;
  display_name: string | null;
  image_url: string | null;
  level: number;
  is_online: boolean;
  location: string | null;
  coalition: Coalition | null;
  last_seen: Date;
  correction_pts: number;
};

type CoalitionConfig = Record<Coalition, { label: string; color: string }>;
type SortKey = "level_desc" | "level_asc" | "login_asc" | "last_seen";
type FilterCoalition = "ALL" | Coalition;

const GROUPS = [
  { key: "online",   label: "ONLINE",   color: "#4ade80" },
  { key: "1h",       label: "< 1H",     color: "#a3a3a3" },
  { key: "6h",       label: "< 6H",     color: "#a3a3a3" },
  { key: "24h",      label: "< 24H",    color: "#71717a" },
  { key: "3d",       label: "< 3 DAYS", color: "#52525b" },
  { key: "inactive", label: "INACTIVE", color: "#3f3f46" },
] as const;

type GroupKey = typeof GROUPS[number]["key"];

function getGroup(s: Student): GroupKey {
  if (s.is_online) return "online";
  const diff = Date.now() - new Date(s.last_seen).getTime();
  if (diff < 3_600_000)   return "1h";
  if (diff < 21_600_000)  return "6h";
  if (diff < 86_400_000)  return "24h";
  if (diff < 259_200_000) return "3d";
  return "inactive";
}

function getLastSeenText(lastSeen: Date): string {
  const diff  = Date.now() - new Date(lastSeen).getTime();
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(hours / 24);
  if (days  > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  return "< 1h ago";
}

function sortStudents(students: Student[], sort: SortKey): Student[] {
  return [...students].sort((a, b) => {
    if (sort === "level_desc") return b.level - a.level;
    if (sort === "level_asc")  return a.level - b.level;
    if (sort === "login_asc")  return a.login.localeCompare(b.login);
    if (sort === "last_seen")  return new Date(b.last_seen).getTime() - new Date(a.last_seen).getTime();
    return 0;
  });
}

export default function DashboardClient({
  students,
  onlineCount,
  totalCount,
  minutesAgo,
  coalitionConfig,
}: {
  students: Student[];
  onlineCount: number;
  totalCount: number;
  minutesAgo: number | null;
  coalitionConfig: CoalitionConfig;
}) {
  const [filter, setFilter] = useState<FilterCoalition>("ALL");
  const [sort, setSort]     = useState<SortKey>("level_desc");

  const filtered = useMemo(() =>
    filter === "ALL" ? students : students.filter((x) => x.coalition === filter),
    [students, filter]
  );

  const grouped = useMemo(() => {
    const map: Record<GroupKey, Student[]> = {
      online: [], "1h": [], "6h": [], "24h": [], "3d": [], inactive: [],
    };
    for (const s of filtered) map[getGroup(s)].push(s);
    for (const key of Object.keys(map) as GroupKey[]) {
      map[key] = sortStudents(map[key], sort);
    }
    return map;
  }, [filtered, sort]);

  const coalitionCounts = useMemo(() => {
    const counts: Partial<Record<Coalition, number>> = {};
    for (const s of students) {
      if (s.coalition) counts[s.coalition] = (counts[s.coalition] ?? 0) + 1;
    }
    return counts;
  }, [students]);

  return (
    <div className="min-h-screen font-mono" style={{ background: "#090909", color: "#e4e4e7" }}>

      {/* ── Header ── */}
      <div style={{
        padding: "20px 32px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        flexWrap: "wrap", gap: 12,
      }}>
        <div>
          <div style={{ fontSize: 11, color: "#3f3f46", marginTop: 4 }}>
            <span style={{ color: "#4ade80" }}>{onlineCount}</span> online
            <span style={{ margin: "0 6px", color: "#27272a" }}>·</span>
            {totalCount} total
            {minutesAgo !== null && (
              <>
                <span style={{ margin: "0 6px", color: "#27272a" }}>·</span>
                synced {minutesAgo}m ago
              </>
            )}
          </div>
        </div>

        <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          {/* Coalition filter */}
          <div style={{ display: "flex", gap: 6 }}>
            <button
              onClick={() => setFilter("ALL")}
              style={{
                fontSize: 10, letterSpacing: "0.1em", padding: "4px 10px",
                border: `1px solid ${filter === "ALL" ? "#71717a" : "#27272a"}`,
                background: filter === "ALL" ? "rgba(113,113,122,0.1)" : "transparent",
                color: filter === "ALL" ? "#a1a1aa" : "#52525b",
                cursor: "pointer",
              }}
            >
              ALL {students.length}
            </button>
            {(Object.keys(coalitionConfig) as Coalition[]).map((c) => {
              const { label, color } = coalitionConfig[c];
              const active = filter === c;
              return (
                <button
                  key={c}
                  onClick={() => setFilter(c)}
                  style={{
                    fontSize: 10, letterSpacing: "0.1em", padding: "4px 10px",
                    border: `1px solid ${active ? color : "#27272a"}`,
                    background: active ? `${color}18` : "transparent",
                    color: active ? color : "#52525b",
                    cursor: "pointer", transition: "all 0.15s",
                  }}
                >
                  {label.toUpperCase()} {coalitionCounts[c] ?? 0}
                </button>
              );
            })}
          </div>

          {/* Sort */}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            style={{
              fontSize: 10, letterSpacing: "0.08em", padding: "4px 8px",
              border: "1px solid #27272a", background: "#111",
              color: "#71717a", cursor: "pointer", outline: "none",
            }}
          >
            <option value="level_desc">LEVEL ↓</option>
            <option value="level_asc">LEVEL ↑</option>
            <option value="login_asc">LOGIN A–Z</option>
            <option value="last_seen">LAST SEEN</option>
          </select>
        </div>
      </div>

      {/* ── Grouped sections ── */}
      <div style={{ padding: "24px 32px", display: "flex", flexDirection: "column", gap: 32 }}>
        {GROUPS.map(({ key, label, color }) => {
          const group = grouped[key];
          if (group.length === 0) return null;
          return (
            <section key={key}>
              {/* Section header */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.15em", color }}>
                  {label}
                </span>
                <span style={{ fontSize: 10, color: "#3f3f46" }}>{group.length}</span>
                <div style={{ flex: 1, height: 1, background: "#18181b" }} />
              </div>

              {/* Cards grid */}
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                gap: 8,
              }}>
                {group.map((s) => (
                  <StudentCard key={s.id} student={s} coalitionConfig={coalitionConfig} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function StudentCard({
  student: s,
  coalitionConfig,
}: {
  student: Student;
  coalitionConfig: CoalitionConfig;
}) {
  const isOnline = s.is_online;

  return (
    <div style={{
      background:  isOnline ? "#0d1a0d" : "#0c0c0e",
      border:      `1px solid ${isOnline ? "#1a3a1a" : "#18181b"}`,
      borderLeft:  `2px solid ${isOnline ? "#4ade80" : "#27272a"}`,
      padding:     "12px",
      display:     "flex",
      flexDirection: "column",
      gap:         10,
      opacity:     isOnline ? 1 : 0.55,
      transition:  "opacity 0.2s",
    }}>
      {/* Avatar + name */}
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <div style={{ position: "relative", flexShrink: 0 }}>
          {s.image_url ? (
            <img
              src={s.image_url}
              alt={s.login}
              style={{
                width: 44, height: 44, borderRadius: 4,
                objectFit: "cover",
                filter: isOnline ? "none" : "grayscale(80%)",
                display: "block",
              }}
            />
          ) : (
            <div style={{
              width: 44, height: 44, borderRadius: 4,
              background: "#1c1c1e",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 16, color: "#52525b", fontWeight: 700,
            }}>
              {s.login[0].toUpperCase()}
            </div>
          )}
          {isOnline && (
            <div style={{
              position: "absolute", bottom: -2, right: -2,
              width: 8, height: 8, borderRadius: "50%",
              background: "#4ade80", border: "1.5px solid #0d1a0d",
            }} />
          )}
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <a
            href={`https://profile.intra.42.fr/users/${s.login}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 12, fontWeight: 700,
              color: isOnline ? "#e4e4e7" : "#71717a",
              textDecoration: "none", display: "block",
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.textDecoration = "underline")}
            onMouseLeave={(e) => (e.currentTarget.style.textDecoration = "none")}
          >
            {s.login}
          </a>
          {s.display_name && (
            <span style={{
              fontSize: 10, color: "#3f3f46", display: "block",
              overflow: "hidden", textOverflow: "ellipsis",
              whiteSpace: "nowrap", marginTop: 1,
            }}>
              {s.display_name}
            </span>
          )}
        </div>
      </div>

      {/* Location + level */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: "22px" }}>
        {isOnline ? (
          <span style={{
            fontSize: 10, padding: "2px 6px",
            border: "1px solid #1e3a1e",
            color: "#4ade80",
            letterSpacing: "0.05em",
            maxWidth: 110, overflow: "hidden",
            textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {s.location ?? "—"}
          </span>
        ) : (
    <div /> // Keeps the level pushed to the right when offline
  )}
  <span style={{ fontSize: 10, color: "#52525b", letterSpacing: "0.05em" }}>
    {s.level.toFixed(2)}
  </span>
</div>
    </div>
  );
}