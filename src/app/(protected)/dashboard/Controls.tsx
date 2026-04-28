import React from "react";
import { ViewMode, PresenceFilter, CoalitionFilter, CoalitionConfig } from "./types";

interface DashboardControlsProps {
  onlineCount:        number;
  totalCount:         number;
  viewMode:           ViewMode;
  setViewMode:        (v: ViewMode) => void;
  isTutor:            boolean;
  presenceFilter:     PresenceFilter;
  setPresenceFilter:  (v: PresenceFilter) => void;
  coalitionFilter:    CoalitionFilter;
  setCoalitionFilter: (v: CoalitionFilter) => void;
  coalitionConfig:    CoalitionConfig;
}

const btnBase: React.CSSProperties = {
  fontSize: "10px", 
  fontWeight: 600, 
  padding: "0 12px", 
  height: "28px",
  background: "#0c0c0e", 
  border: "1px solid #27272a", 
  color: "#a1a1aa",
  cursor: "pointer", 
  borderRadius: "4px", 
  display: "flex",
  alignItems: "center"
};

export function DashboardControls({ isTutor, viewMode, setViewMode, ...props }: DashboardControlsProps) {
  const viewLabels = { campus: "CAMPUS", piscine: "PISCINE", cadet: "CADET" };
  const viewColors = { campus: "#ffffff", piscine: "#00babc", cadet: "#ff69b4" };

  const cycleViewMode = () => {
    const order: ViewMode[] = ['campus', 'piscine', 'cadet'];
    const idx = order.indexOf(viewMode);
    setViewMode(order[(idx + 1) % order.length]);
  };

  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 32px", background: "#09090b", borderBottom: "1px solid #18181b", alignItems: "center" }}>
      <div style={{ fontSize: "10px", color: "#52525b", fontWeight: 700 }}>
        {props.onlineCount} / {props.totalCount} ONLINE
      </div>

      <div style={{ display: "flex", gap: "8px" }}>
        {isTutor && (
          <button 
            onClick={cycleViewMode}
            style={{ ...btnBase, border: `1px solid ${viewColors[viewMode]}`, color: viewColors[viewMode] }}
          >
            {viewLabels[viewMode]}
          </button>
        )}

        <button 
          onClick={() => props.setPresenceFilter(props.presenceFilter === 'online' ? 'all' : 'online')}
          style={{ ...btnBase, color: props.presenceFilter === 'online' ? "#4ade80" : "#ef4444" }}
        >
          {props.presenceFilter === 'online' ? '● ON' : '○ OFF'}
        </button>
      </div>
    </div>
  );
}