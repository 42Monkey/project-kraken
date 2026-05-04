// src/app/(protected)/profile/Client.tsx
"use client";

import { useState }  from "react";
import { Coalition, AuditFlag } from "@prisma/client";
import { FLAG_COLORS } from "@/app/(protected)/audit/types";

// ─── Types ────────────────────────────────────────────────────────────────────

type Snapshot = { week: Date; level: number; logtime: number; points: number };

type Project = {
  id: number; slug: string; final_mark: number | null;
  occurrence: number; status: string; validated: boolean;
  is_perfect: boolean; updated_at: Date;
};

type EvalReceived = {
  id: number; project_slug: string; final_mark: number | null;
  flag: AuditFlag; comment: string | null; feedback: string | null;
  begin_at: Date; evaluator: { login: string; image_url: string | null };
};

type EvalGiven = {
  id: number; project_slug: string; final_mark: number | null;
  flag: AuditFlag; comment: string | null;
  begin_at: Date; evaluatee: { login: string; image_url: string | null };
};

type Props = {
  login:               string;
  displayName:         string;
  imageUrl:            string | null;
  isCadet:             boolean;
  level:               number;
  coalition:           Coalition | null;
  batchNumber:         number | null;
  poolMonth:           string | null;
  poolYear:            string | null;
  correctionPts:       number;
  wallet:              number;
  weeklyLogtime:       number;
  blackholeDays:       number | null;
  snapshots:           Snapshot[];
  projects:            Project[];
  projectStats:        { validated: number; failed: number; inProgress: number; perfect: number };
  evaluationsReceived: EvalReceived[];
  evaluationsGiven:    EvalGiven[];
  titles:              { id: number; name: string }[];
  achievements:        { id: number; name: string; description: string; tier: string; kind: string }[];
};

// ─── Constants ────────────────────────────────────────────────────────────────

const COALITION_COLOR: Record<string, string> = {
  NARWHALS: "#3b82f6", DRAGONFLIES: "#ef4444", CROCODILES: "#22c55e",
  ELEPHANTS: "#9ca3af", SCORPIONS: "#f59e0b", OCTOPUSES: "#8b5cf6",
};

const TIER_COLOR: Record<string, string> = {
  easy: "#52525b", medium: "#3b82f6", hard: "#8b5cf6", challenge: "#f59e0b",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtLogtime(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}h${m > 0 ? `${m}m` : ""}`;
}

function bhColor(d: number) {
  if (d <= 7)  return "#ef4444";
  if (d <= 14) return "#f97316";
  if (d <= 30) return "#fbbf24";
  return "#4ade80";
}

function markColor(m: number | null) {
  if (m === null) return "#3f3f46";
  if (m >= 100)   return "#4ade80";
  if (m >= 75)    return "#fbbf24";
  return "#f87171";
}

function fmtDate(d: Date) {
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatBox({ label, value, color = "#a1a1aa" }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ border: "1px solid #18181b", background: "#0c0c0e", padding: "10px 14px" }}>
      <div style={{ fontSize: 8, color: "#3f3f46", letterSpacing: "0.12em", marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 700, color, letterSpacing: "0.02em" }}>{value}</div>
    </div>
  );
}

function LevelBar({ level }: { level: number }) {
  const whole = Math.floor(level);
  const frac  = level - whole;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontSize: 8, color: "#3f3f46", letterSpacing: "0.12em" }}>LEVEL</span>
        <span style={{ fontSize: 18, fontWeight: 700, color: "#e4e4e7" }}>{level.toFixed(2)}</span>
      </div>
      <div style={{ height: 2, background: "#1f1f23" }}>
        <div style={{ height: "100%", width: `${frac * 100}%`, background: "#4ade80", transition: "width 0.6s ease" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ fontSize: 7, color: "#27272a" }}>{whole}</span>
        <span style={{ fontSize: 7, color: "#27272a" }}>{whole + 1}</span>
      </div>
    </div>
  );
}

function LevelChart({ snapshots }: { snapshots: Snapshot[] }) {
  if (snapshots.length < 2) return (
    <div style={{ height: 64, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ fontSize: 8, color: "#27272a", letterSpacing: "0.12em" }}>NOT ENOUGH DATA YET</span>
    </div>
  );
  const W = 400, H = 64, P = 6;
  const levels = snapshots.map((s) => s.level);
  const min = Math.min(...levels), max = Math.max(...levels);
  const range = max - min || 1;
  const pts = snapshots.map((s, i) => {
    const x = P + (i / (snapshots.length - 1)) * (W - P * 2);
    const y = H - P - ((s.level - min) / range) * (H - P * 2);
    return `${x},${y}`;
  });
  const last = pts[pts.length - 1].split(",");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: 64 }} preserveAspectRatio="none">
      <polygon points={`${P},${H} ${pts.join(" ")} ${W - P},${H}`} fill="#4ade8008" />
      <polyline points={pts.join(" ")} fill="none" stroke="#4ade80" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="2.5" fill="#4ade80" />
    </svg>
  );
}

function TabBtn({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{
      fontSize: 8, fontWeight: 700, letterSpacing: "0.1em",
      padding: "4px 10px", border: "none", background: "none",
      color: active ? "#e4e4e7" : "#3f3f46",
      borderBottom: active ? "1px solid #4ade80" : "1px solid transparent",
      cursor: "pointer", outline: "none", fontFamily: "monospace",
    }}>
      {label}
    </button>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function ProfileClient({
  login, displayName, imageUrl, isCadet, level, coalition,
  batchNumber, poolMonth, poolYear,
  correctionPts, wallet, weeklyLogtime, blackholeDays,
  snapshots, projects, projectStats,
  evaluationsReceived, evaluationsGiven,
  titles, achievements,
}: Props) {

  const [projectTab, setProjectTab] = useState<"all" | "validated" | "failed">("all");
  const [honourTab,  setHonourTab]  = useState<"titles" | "achievements">("titles");
  const [evalTab,    setEvalTab]    = useState<"received" | "given">("received");

  const coalColor = coalition ? (COALITION_COLOR[coalition] ?? "#52525b") : "#52525b";

  const filteredProjects = projects.filter((p) => {
    if (projectTab === "validated") return p.validated;
    if (projectTab === "failed")    return !p.validated && p.final_mark !== null;
    return true;
  });

  return (
    <div style={{ background: "#090909", minHeight: "100vh", color: "#e4e4e7", fontFamily: "monospace" }}>

      {/* ── Header ── */}
      <div style={{
        borderBottom: "1px solid #18181b", background: "#09090b",
        padding: "20px 28px", display: "flex", gap: 20, alignItems: "flex-start",
      }}>
        {/* Avatar */}
        <div style={{
          width: 56, height: 56, flexShrink: 0, overflow: "hidden",
          border: `2px solid ${coalColor}30`, background: "#111",
        }}>
          {imageUrl
            ? <img src={`/api/image?url=${encodeURIComponent(imageUrl)}`} alt={login} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#27272a", fontSize: 18 }}>?</div>
          }
        </div>

        {/* Identity */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: "0.04em" }}>{login}</span>
            <span style={{ fontSize: 9, color: "#52525b" }}>{displayName}</span>
          </div>

          {/* Tags */}
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
            <span style={{ fontSize: 7, padding: "2px 6px", border: `1px solid ${isCadet ? "#ADD8E640" : "#ffb6c140"}`, color: isCadet ? "#ADD8E6" : "#ffb6c1", background: isCadet ? "#ADD8E610" : "#ffb6c110" }}>
              {isCadet ? "CADET" : "PISCINER"}
            </span>
            {coalition && (
              <span style={{ fontSize: 7, padding: "2px 6px", border: `1px solid ${coalColor}40`, color: coalColor, background: `${coalColor}10` }}>
                {coalition}
              </span>
            )}
            {batchNumber && (
              <span style={{ fontSize: 7, padding: "2px 6px", border: "1px solid #27272a", color: "#52525b" }}>
                BATCH #{batchNumber}
              </span>
            )}
            {poolMonth && poolYear && (
              <span style={{ fontSize: 7, padding: "2px 6px", border: "1px solid #1f1f23", color: "#3f3f46" }}>
                {poolMonth.toUpperCase()} {poolYear}
              </span>
            )}
          </div>

          {/* Level bar */}
          <div style={{ maxWidth: 260 }}>
            <LevelBar level={level} />
          </div>
        </div>

        {/* Blackhole */}
        {blackholeDays !== null && blackholeDays > 0 && (
          <div style={{
            border: `1px solid ${bhColor(blackholeDays)}30`,
            background: `${bhColor(blackholeDays)}08`,
            padding: "10px 14px", textAlign: "center", flexShrink: 0,
          }}>
            <div style={{ fontSize: 8, color: "#3f3f46", letterSpacing: "0.12em", marginBottom: 3 }}>BLACKHOLE</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: bhColor(blackholeDays) }}>{blackholeDays}d</div>
            <div style={{ fontSize: 7, color: "#27272a" }}>remaining</div>
          </div>
        )}
      </div>

      {/* ── Body ── */}
      <div style={{ padding: "20px 28px", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 6 }}>
          <StatBox label="CORRECTION PTS"  value={`${correctionPts}`} />
          <StatBox label="WALLET"          value={`${wallet}`} />
          <StatBox label="LOGTIME / WEEK"  value={fmtLogtime(weeklyLogtime)} />
          <StatBox label="VALIDATED"       value={String(projectStats.validated)}  color="#4ade80" />
          <StatBox label="FAILED"          value={String(projectStats.failed)}     color="#f87171" />
          <StatBox label="PERFECT SCORE"   value={String(projectStats.perfect)}    color="#fbbf24" />
        </div>

        {/* Level chart */}
        {snapshots.length > 1 && (
          <div style={{ border: "1px solid #18181b", background: "#0c0c0e", padding: "12px 16px" }}>
            <div style={{ fontSize: 8, color: "#3f3f46", letterSpacing: "0.12em", marginBottom: 8 }}>LEVEL PROGRESSION</div>
            <LevelChart snapshots={snapshots} />
          </div>
        )}

        {/* Three columns: projects | honours | evaluations */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>

          {/* ── Projects (common core only) ── */}
          <div style={{ border: "1px solid #18181b", background: "#0c0c0e" }}>
            <div style={{ borderBottom: "1px solid #18181b", padding: "8px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 8, color: "#52525b", letterSpacing: "0.12em" }}>COMMON CORE</span>
              <span style={{ fontSize: 8, color: "#3f3f46" }}>
                {projects.filter(p => p.validated).length} / {projects.length}
              </span>
            </div>
            <div style={{ maxHeight: 320, overflowY: "auto" }}>
              {projects.map((p) => {
                const PENDING = new Set(["registered","searching_a_group","creating_group","in_progress","waiting_for_correction","waiting_to_start"]);
                const isPending = PENDING.has(p.status) && !p.validated;
                const markColor = isPending ? "#87CEFA" : p.is_perfect ? "#fbbf24" : p.validated ? "#4ade80" : p.final_mark !== null ? "#f87171" : "#52525b";
                const borderColor = isPending ? "#87CEFA40" : p.is_perfect ? "#fbbf2440" : p.validated ? "#4ade8040" : p.final_mark !== null ? "#f8717140" : "#27272a";
                const bg = isPending ? "#87CEFA08" : p.is_perfect ? "#fbbf240a" : p.validated ? "#4ade800a" : p.final_mark !== null ? "#f871710a" : "transparent";
                const label = p.slug.replace(/^(42cursus-|cpp-)/, "").replace(/-module-/, " m");
                return (
                  <div key={p.id} style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "5px 14px", borderBottom: "1px solid #0f0f0f",
                  }}>
                    <span style={{
                      fontSize: 9, minWidth: 28, textAlign: "center", padding: "1px 4px",
                      color: markColor, border: `1px solid ${borderColor}`, background: bg,
                      fontWeight: 700,
                    }}>
                      {isPending ? "?" : p.final_mark !== null ? p.final_mark : "—"}
                    </span>
                    <span style={{ fontSize: 9, color: "#a1a1aa", flex: 1 }}>{label}</span>
                    {p.occurrence > 1 && <span style={{ fontSize: 7, color: "#3f3f46" }}>×{p.occurrence}</span>}
                    
                  </div>
                );
              })}
              {projects.length === 0 && (
                <div style={{ padding: 24, textAlign: "center", fontSize: 8, color: "#27272a", letterSpacing: "0.12em" }}>NO CORE PROJECTS YET</div>
              )}
            </div>
          </div>

          {/* ── Honours ── */}
          <div style={{ border: "1px solid #18181b", background: "#0c0c0e" }}>
            <div style={{ borderBottom: "1px solid #18181b", padding: "8px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 8, color: "#52525b", letterSpacing: "0.12em" }}>HONOURS</span>
              <div style={{ display: "flex" }}>
                {(["titles", "achievements"] as const).map((t) => (
                  <TabBtn key={t} label={t.toUpperCase()} active={honourTab === t} onClick={() => setHonourTab(t)} />
                ))}
              </div>
            </div>
            <div style={{ maxHeight: 320, overflowY: "auto" }}>
              {honourTab === "titles" && (
                titles.length === 0
                  ? <div style={{ padding: 24, textAlign: "center", fontSize: 8, color: "#27272a", letterSpacing: "0.12em" }}>NONE</div>
                  : titles.map((t) => (
                    <div key={t.id} style={{ padding: "8px 14px", borderBottom: "1px solid #0f0f0f", fontSize: 9, color: "#a1a1aa" }}>
                      {t.name.replace("%login", login)}
                    </div>
                  ))
              )}
              {honourTab === "achievements" && (
                achievements.length === 0
                  ? <div style={{ padding: 24, textAlign: "center", fontSize: 8, color: "#27272a", letterSpacing: "0.12em" }}>NONE</div>
                  : achievements.map((a) => (
                    <div key={a.id} style={{ padding: "8px 14px", borderBottom: "1px solid #0f0f0f", display: "flex", flexDirection: "column", gap: 2 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 9, color: "#e4e4e7", fontWeight: 600 }}>{a.name}</span>
                        <span style={{ fontSize: 7, padding: "1px 5px", border: `1px solid ${TIER_COLOR[a.tier] ?? "#27272a"}40`, color: TIER_COLOR[a.tier] ?? "#52525b" }}>
                          {a.tier}
                        </span>
                      </div>
                      <span style={{ fontSize: 8, color: "#52525b" }}>{a.description}</span>
                    </div>
                  ))
              )}
            </div>
          </div>

          {/* ── Evaluations ── */}
          <div style={{ border: "1px solid #18181b", background: "#0c0c0e" }}>
            <div style={{ borderBottom: "1px solid #18181b", padding: "8px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 8, color: "#52525b", letterSpacing: "0.12em" }}>EVALUATIONS</span>
              <div style={{ display: "flex" }}>
                {(["received", "given"] as const).map((t) => (
                  <TabBtn key={t} label={t.toUpperCase()} active={evalTab === t} onClick={() => setEvalTab(t)} />
                ))}
              </div>
            </div>
            <div style={{ maxHeight: 320, overflowY: "auto" }}>

              {evalTab === "received" && (
                evaluationsReceived.length === 0
                  ? <div style={{ padding: 24, textAlign: "center", fontSize: 8, color: "#27272a", letterSpacing: "0.12em" }}>NONE</div>
                  : evaluationsReceived.map((e) => {
                    const fc = FLAG_COLORS[e.flag];
                    return (
                      <div key={e.id} style={{
                        padding: "7px 14px", borderBottom: "1px solid #0f0f0f",
                        borderLeft: e.flag !== AuditFlag.NONE && e.flag !== AuditFlag.OK
                          ? `2px solid ${fc.border}` : "2px solid transparent",
                        display: "flex", flexDirection: "column", gap: 3,
                      }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span style={{ fontSize: 9, color: "#a1a1aa" }}>{e.evaluator.login}</span>
                            {e.flag !== AuditFlag.NONE && e.flag !== AuditFlag.OK && (
                              <span style={{ fontSize: 7, padding: "1px 5px", background: fc.bg, color: fc.text, border: `1px solid ${fc.border}` }}>
                                {fc.label}
                              </span>
                            )}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span style={{ fontSize: 8, color: "#52525b" }}>{e.project_slug.split("-").pop()}</span>
                            <span style={{ fontSize: 9, fontWeight: 700, color: markColor(e.final_mark) }}>
                              {e.final_mark ?? "—"}
                            </span>
                          </div>
                        </div>
                        {e.comment && (
                          <div style={{ fontSize: 8, color: "#52525b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {e.comment}
                          </div>
                        )}
                        <div style={{ fontSize: 7, color: "#27272a" }}>{fmtDate(e.begin_at)}</div>
                      </div>
                    );
                  })
              )}

              {evalTab === "given" && (
                evaluationsGiven.length === 0
                  ? <div style={{ padding: 24, textAlign: "center", fontSize: 8, color: "#27272a", letterSpacing: "0.12em" }}>NONE</div>
                  : evaluationsGiven.map((e) => (
                    <div key={e.id} style={{
                      padding: "7px 14px", borderBottom: "1px solid #0f0f0f",
                      display: "flex", flexDirection: "column", gap: 3,
                    }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ fontSize: 9, color: "#a1a1aa" }}>{e.evaluatee.login}</span>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: 8, color: "#52525b" }}>{e.project_slug.split("-").pop()}</span>
                          <span style={{ fontSize: 9, fontWeight: 700, color: markColor(e.final_mark) }}>
                            {e.final_mark ?? "—"}
                          </span>
                        </div>
                      </div>
                      {e.comment && (
                        <div style={{ fontSize: 8, color: "#52525b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {e.comment}
                        </div>
                      )}
                      <div style={{ fontSize: 7, color: "#27272a" }}>{fmtDate(e.begin_at)}</div>
                    </div>
                  ))
              )}

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}