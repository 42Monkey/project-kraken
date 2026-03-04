// src/app/(protected)/dashboard/StudentCard.tsx

import { Student, Titles, CoalitionConfig, getCadetStatus } from "./types";

export function StudentCard({ student: s, coalitionConfig, titles, coalitionLeaders }: {
  student:          Student;
  coalitionConfig:  CoalitionConfig;
  titles:           Titles;
  coalitionLeaders: Record<string, string>;
}) {
  const isOnline       = s.is_online;
  const coalition = s.is_cadet ? s.coalition_cadet : s.coalition_piscine;
const coalitionColor = coalition ? coalitionConfig[coalition]?.color : "#27272a";
  const displayLevel = s.is_cadet ? s.cadet_level : s.piscine_level;
  const cadetStatus = s.is_cadet ? getCadetStatus(s) : null;
  const hasAlumniBadge = s.is_cadet && s.is_alumni;

  return (
    <a 
      href={`https://profile.intra.42.fr/users/${s.login}`}
      target="_blank"
      rel="noopener noreferrer"
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px) scale(1.02)";
        e.currentTarget.style.boxShadow = `0 10px 20px -10px ${coalitionColor}40`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0) scale(1)";
        e.currentTarget.style.boxShadow = "none";
      }}
      style={{
        background: isOnline ? "#0d1a0d" : "#0c0c0e",
        border: `1px solid ${isOnline ? "#1a3a1a" : "#18181b"}`,
        borderLeft: `3px solid ${coalitionColor}35`,
        padding:       "12px",
        display:       "flex",
        flexDirection: "column",
        gap:           10,
        opacity:       isOnline ? 1 : 0.6,
        cursor:        "pointer",
        borderRadius:  "4px",
        transition:    "all 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
        textDecoration: "none",
      }}
    >
      {/* Avatar + name + location dot */}
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <div style={{ position: "relative", flexShrink: 0 }}>
          {s.image_url ? (
            <img
              src={s.image_url} alt={s.login}
              style={{
                width: 44, height: 44, borderRadius: 3,
                objectFit: "cover",
                filter: isOnline ? "none" : "grayscale(100%) contrast(0.8)",
                display: "block",
                transition: "filter 0.4s ease",
              }}
            />
          ) : (
            <div style={{
              width: 44, height: 44, borderRadius: 3, background: "#1c1c1e",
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
              background: "#4ade80", border: "2px solid #0d1a0d",
              boxShadow: "0 0 8px #4ade8060",
            }} />
          )}
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <span style={{
            fontSize: 12, fontWeight: 700,
            color: isOnline ? "#e4e4e7" : "#a1a1aa",
            display: "block",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {s.login}
          </span>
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

      {/* Location + Level */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 22 }}>
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          {isOnline ? (
            <span style={{
              fontSize: 9, padding: "2px 6px",
              background: "#1e3a1e30",
              border: "1px solid #1e3a1e", color: "#4ade80",
              letterSpacing: "0.05em", maxWidth: 110,
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              borderRadius: "2px",
            }}>
              {s.location ?? "—"}
            </span>
          ) : (
            <span style={{ fontSize: 9, color: "#27272a" }}>OFFLINE</span>
          )}
        </div>
        
        <span style={{ 
          fontSize: 11, 
          fontWeight: 600, 
          color: isOnline ? "#71717a" : "#3f3f46", 
          letterSpacing: "0.02em" 
        }}>
          {displayLevel.toFixed(2)}
        </span>
      </div>

      {/* Alumni Badge - only badge remaining */}
      {hasAlumniBadge && (
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 2 }}>
          <span style={{
            fontSize: 7, fontWeight: 800, letterSpacing: "0.05em", padding: "1px 5px",
            border: `1px solid #71717a50`,
            color: "#71717a",
            background: "#71717a10",
            borderRadius: "2px",
          }}>
            ALUMNI
          </span>
        </div>
      )}
    </a>
  );
}