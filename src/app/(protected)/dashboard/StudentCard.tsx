import { useState } from "react";
import { CoalitionConfig } from "./types";
import { VibeFlag } from "@prisma/client";

export function StudentCard({ student: s, coalitionConfig }: {
  student:         any; 
  coalitionConfig: CoalitionConfig;
}) {
  const [vibe, setVibe] = useState<VibeFlag>(s.vibe || "OK");
  const [isUpdating, setIsUpdating] = useState(false);

  const handleVibeChange = async (newVibe: VibeFlag) => {
    setVibe(newVibe);
    setIsUpdating(true);
    try {
      const res = await fetch(`/api/students/${s.login}/vibe`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vibe: newVibe }),
      });
      if (!res.ok) throw new Error("Failed to update vibe");
    } catch (err) {
      console.error(err);
      setVibe(s.vibe || "OK"); // revert
    } finally {
      setIsUpdating(false);
    }
  };

  const vibeColors: Record<VibeFlag, string> = {
    OK: "#52525b",
    CONCERNING: "#eab308",
    STRESSED: "#f97316",
    DROPPED: "#ef4444"
  };
  const isOnline     = s.is_online;
  const displayLevel = s.level;
  const rank         = s.display_rank;

  const badgeStyle: React.CSSProperties = {
    fontSize: 9, padding: "2px 6px", borderRadius: "2px",
    textTransform: "lowercase", whiteSpace: "nowrap",
    border: "1px solid #27272a", color: "#52525b",
  };

  const onlineBadgeStyle: React.CSSProperties = {
    ...badgeStyle,
    background: "#1e3a1e30", border: "1px solid #1e3a1e", color: "#4ade80",
  };

  const rankBadgeStyle: React.CSSProperties = {
    ...badgeStyle, borderColor: "#3f3f46", color: "#a1a1aa", fontWeight: 600,
  };

  return (
    <div style={{ 
      background: "#0c0c0e", border: `1px solid ${isOnline ? "#18181b" : "#141416"}`,
      padding: "10px 12px", borderRadius: "6px", display: "flex",
      flexDirection: "column", gap: 8, opacity: isOnline ? 1 : 0.6
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div style={{ 
            width: 36, height: 36, borderRadius: "8px", 
            background: "#18181b", overflow: "hidden" 
          }}>
             {s.image_url && (
               <img src={s.image_url} alt={s.login} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
             )}
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: isOnline ? "#fff" : "#a1a1aa" }}>{s.login}</div>
            <div style={{ fontSize: 10, color: "#52525b" }}>{s.display_name}</div>
          </div>
        </div>
        <div style={{ fontSize: 11, fontWeight: 700, color: isOnline ? "#fff" : "#52525b" }}>
          {displayLevel.toFixed(2)}
        </div>
      </div>

      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
        <span style={isOnline ? onlineBadgeStyle : badgeStyle}>
          {isOnline ? (s.location || "online") : "offline"}
        </span>
        {rank && <span style={rankBadgeStyle}>{rank}</span>}
        {s.is_alumni && <span style={badgeStyle}>alumni</span>}
        
        <select 
          value={vibe}
          onChange={(e) => handleVibeChange(e.target.value as VibeFlag)}
          disabled={isUpdating}
          style={{
            ...badgeStyle,
            background: "transparent",
            color: vibeColors[vibe],
            borderColor: vibe === "OK" ? "#27272a" : vibeColors[vibe],
            cursor: "pointer",
            marginLeft: "auto",
            outline: "none",
            opacity: isUpdating ? 0.5 : 1,
          }}
        >
          <option value="OK" style={{background: "#0c0c0e", color: vibeColors.OK}}>OK</option>
          <option value="CONCERNING" style={{background: "#0c0c0e", color: vibeColors.CONCERNING}}>Concerning</option>
          <option value="STRESSED" style={{background: "#0c0c0e", color: vibeColors.STRESSED}}>Stressed</option>
          <option value="DROPPED" style={{background: "#0c0c0e", color: vibeColors.DROPPED}}>Dropped</option>
        </select>
      </div>
    </div>
  );
}