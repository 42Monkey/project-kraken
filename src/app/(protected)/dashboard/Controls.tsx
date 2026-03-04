// src/app/(protected)/dashboard/Controls.tsx

import React from "react";
import { Coalition } from "@prisma/client";
import { 
  CoalitionConfig, 
  ViewMode,
  PresenceFilter,
  CoalitionFilter,
  SortKey,
  getCoalitionsOptionsForView
} from "./types";
import { useRouter, usePathname } from "next/navigation";

interface DashboardControlsProps {
  students:           { coalition_cadet: Coalition | null; coalition_piscine: Coalition | null; is_online: boolean }[];
  coalitionConfig:    CoalitionConfig;
  viewMode:           ViewMode;
  setViewMode:        (v: ViewMode) => void;
  coalitionFilter:    CoalitionFilter;
  setCoalitionFilter: (v: CoalitionFilter) => void;
  presenceFilter:     PresenceFilter;
  setPresenceFilter:  (v: PresenceFilter) => void;
  sort:               SortKey;
  setSort:            (v: SortKey) => void;
  onlineCount:        number;
  totalCount:         number;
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
  outline: "none", 
  display: "flex", 
  alignItems: "center", 
  textTransform: "uppercase",
  letterSpacing: "0.05em", 
  transition: "all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)",
};

export function DashboardControls({
  students,
  coalitionConfig,
  viewMode, setViewMode,
  coalitionFilter, setCoalitionFilter,
  presenceFilter, setPresenceFilter,
  sort, setSort,
  onlineCount, totalCount,
}: DashboardControlsProps) {
  const router = useRouter();
  const pathname = usePathname();

  // Update URL when filters change
  const updateUrl = (updates: Record<string, string>) => {
    const params = new URLSearchParams();
    if (viewMode !== 'piscine') params.set('view', viewMode);
    if (coalitionFilter !== 'all') params.set('coalition', coalitionFilter);
    if (presenceFilter !== 'online') params.set('presence', presenceFilter);
    if (sort !== 'level_desc') params.set('sort', sort);
    
    Object.entries(updates).forEach(([key, value]) => {
      if (value && value !== 'piscine' && value !== 'level_desc') {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    
    const queryString = params.toString();
    router.push(`${pathname}${queryString ? `?${queryString}` : ''}`);
  };

  // View mode toggle - PISCINE/CADET only (no 'all')
  const toggleViewMode = () => {
    const newMode = viewMode === 'piscine' ? 'cadet' : 'piscine';
    setViewMode(newMode);
    setCoalitionFilter('all');
    updateUrl({ view: newMode, coalition: '' });
  };

  // Presence toggle - ON/OFF only
  const togglePresence = () => {
    const newFilter = presenceFilter === 'online' ? 'offline' : 'online';
    setPresenceFilter(newFilter);
    updateUrl({ presence: newFilter === 'online' ? '' : newFilter });
  };

  // Coalition cycle - shows only coalitions for current view
    const cycleCoalition = () => {
    // Get the coalition options for the current view
    const availableCoalitions = getCoalitionsOptionsForView(viewMode);
    const sequence: CoalitionFilter[] = ['all', ...availableCoalitions];
    const nextIdx = (sequence.indexOf(coalitionFilter) + 1) % sequence.length;
    const newFilter = sequence[nextIdx];
    setCoalitionFilter(newFilter);
    updateUrl({ coalition: newFilter === 'all' ? '' : newFilter });
  };

  // Sort cycle
  const cycleSort = () => {
    const sequence: SortKey[] = ['level_desc', 'level_asc', 'login_asc'];
    const nextIdx = (sequence.indexOf(sort) + 1) % sequence.length;
    const newSort = sequence[nextIdx];
    setSort(newSort);
    updateUrl({ sort: newSort === 'level_desc' ? '' : newSort });
  };

  // Get sort label
  const getSortLabel = (sort: SortKey): string => {
    const labels: Record<SortKey, string> = {
      level_desc: 'LVL ↓',
      level_asc: 'LVL ↑',
      login_asc: 'A-Z',
      rank_desc: 'RANK ↓',
      rank_asc: 'RANK ↑',
      projects_desc: 'PROJ ↓',
      projects_asc: 'PROJ ↑',
    };
    return labels[sort];
  };

  // Get view mode label and color
  const getViewModeConfig = (mode: ViewMode) => {
    return mode === 'piscine'
      ? { label: 'PISCINE', color: '#FFC5D3' }
      : { label: 'CADET', color: '#7aa2f7' };
  };

  // Get coalition button color
  const activeCoalitionColor = coalitionFilter !== 'all' 
    ? coalitionConfig[coalitionFilter as Coalition]?.color || "#27272a"
    : "#27272a";

  const viewConfig = getViewModeConfig(viewMode);

  return (
    <div style={{
      padding: "12px 24px", 
      display: "flex", 
      alignItems: "center",
      justifyContent: "space-between",
      borderBottom: "1px solid #18181b", 
      background: "#09090b",
    }}>
      
      {/* Left side: Sort button */}
      <div>
        <button onClick={cycleSort} style={{ 
          ...btnBase, 
          minWidth: "75px", 
          justifyContent: "center" 
        }}>
          {getSortLabel(sort)}
        </button>
      </div>

      {/* Right side: Filter buttons */}
      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
        
        {/* Presence Toggle - ON/OFF only */}
        <button onClick={togglePresence} style={{
          ...btnBase,
          borderColor: presenceFilter === 'online' ? "#1a3a1a" : "#3a1a1a",
          color: presenceFilter === 'online' ? "#4ade80" : "#ef4444",
          background: presenceFilter === 'online' ? "#0d1a0d" : "#1a0d0d",
          minWidth: "65px", 
          justifyContent: "center"
        }}>
          {presenceFilter === 'online' ? '● ON' : '○ OFF'}
        </button>

        {/* View Toggle - PISCINE/CADET only */}
        <button onClick={toggleViewMode} style={{
          ...btnBase,
          borderColor: `${viewConfig.color}80`,
          color: viewConfig.color,
          background: `${viewConfig.color}10`,
          minWidth: "95px", 
          justifyContent: "center"
        }}>
          {viewConfig.label}
        </button>

        {/* Coalition Cycle */}
        <button onClick={cycleCoalition} style={{
          ...btnBase,
          borderColor: coalitionFilter !== 'all' ? `${activeCoalitionColor}80` : "#27272a",
          color: coalitionFilter !== 'all' ? activeCoalitionColor : "#a1a1aa",
          background: coalitionFilter !== 'all' ? `${activeCoalitionColor}10` : "#0c0c0e",
          minWidth: "110px", 
          justifyContent: "center"
        }}>
          {coalitionFilter === 'all' 
            ? 'COALITIONS' 
            : coalitionConfig[coalitionFilter as Coalition]?.label.split(' ').pop() || 'COALITION'}
        </button>

      </div>
    </div>
  );
}