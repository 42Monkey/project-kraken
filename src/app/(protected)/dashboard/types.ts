// src/app/(protected)/dashboard/types.ts

import { Coalition } from "@prisma/client";
import { Pace } from "@/lib/schedule";

export type ViewMode = 'piscine' | 'cadet' | 'all';

export type Student = {
  id:             number;
  login:          string;
  display_name:   string | null;
  image_url:      string | null;

  // Split levels
  piscine_level:  number;
  cadet_level:    number;
  is_cadet:       boolean;

  // Status
  is_online:      boolean;
  location:       string | null;
  last_seen:      Date;

  // Stats
  correction_pts: number;
  wallet:         number;
  weekly_logtime: number;

  // Coalitions — separate pools for piscine and cadet
  coalition_cadet:   Coalition | null;
  coalition_piscine: Coalition | null;

  // Cadet specific
  rank?:           number;
  blackhole_date?: Date | null;
  is_alumni:      boolean;

  // Projects (for badges)
  current_projects: Array<{
    slug:   string;
    name:   string;
    status: string;
  }>;

  // Computed
  pace:               Pace;
  total_occurrences?: number;
};

export type Titles = {
  resident:     string | null;
  tenacious:    string | null;
  bountyHunter: string | null;
};

export type CoalitionConfig = Record<Coalition, { label: string; color: string }>;

export type ViewFilter      = 'piscine' | 'cadet';
export type PresenceFilter  = 'all' | 'online' | 'offline';
export type CoalitionFilter = 'all' | Coalition;

export type SortKey =
  | 'level_desc' | 'level_asc'
  | 'login_asc'
  // | 'last_seen'
  | 'rank_desc'  | 'rank_asc'
  | 'projects_desc' | 'projects_asc';

export const TIME_GROUPS = [
  { key: "online",   label: "ONLINE",   color: "#4ade80" },
  { key: "1h",       label: "< 1H",     color: "#a3a3a3" },
  { key: "6h",       label: "< 6H",     color: "#a3a3a3" },
  { key: "24h",      label: "< 24H",    color: "#71717a" },
  { key: "3d",       label: "< 3 DAYS", color: "#52525b" },
  { key: "inactive", label: "INACTIVE", color: "#3f3f46" },
] as const;

export type TimeGroupKey = typeof TIME_GROUPS[number]["key"];

export const PACE_STYLE: Record<Pace, { color: string; border: string }> = {
  SPEEDRUN:  { color: "#4ade80", border: "#14532d" },
  "ON PACE": { color: "#52525b", border: "#27272a" },
  BEHIND:    { color: "#f87171", border: "#7f1d1d" },
};

export const TITLE_BADGES: Record<string, { label: string; color: string }> = {
  resident:        { label: "RESIDENT",         color: "#fbbf24" },
  tenacious:       { label: "TENACIOUS",        color: "#f87171" },
  bountyHunter:    { label: "BOUNTY HUNTER",    color: "#60a5fa" },
  coalitionLeader: { label: "COALITION LEADER", color: "#a78bfa" },
};

export const STATUS_BADGES = {
  cadet:     { label: "CADET",     color: "#f59e0b" },
  freeze:    { label: "FREEZE",    color: "#3b82f6" },
  blackhole: { label: "BLACKHOLE", color: "#ef4444" },
  alumni:    { label: "ALUMNI",    color: "#71717a" },
  streak:    { label: "🔥 STREAK", color: "#4ade80" },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns the active coalition for a student based on their type.
 */
export function getCoalition(s: Student): Coalition | null {
  return s.is_cadet ? s.coalition_cadet : s.coalition_piscine;
}

export function getTimeGroup(s: Student): TimeGroupKey {
  if (s.is_online) return "online";
  const diff = Date.now() - new Date(s.last_seen).getTime();
  if (diff < 3_600_000)   return "1h";
  if (diff < 21_600_000)  return "6h";
  if (diff < 86_400_000)  return "24h";
  if (diff < 259_200_000) return "3d";
  return "inactive";
}

export function getCadetStatus(s: Student): 'cadet' | 'freeze' | 'blackhole' | null {
  if (!s.is_cadet) return null;
  if (!s.blackhole_date) return 'cadet';
  const daysToBlackhole = Math.ceil(
    (s.blackhole_date.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  if (daysToBlackhole <= 0) return 'blackhole';
  if (daysToBlackhole <= 7) return 'freeze';
  return 'cadet';
}

export function sortStudents(
  students: Student[],
  sort:     SortKey,
  viewMode: ViewMode,
): Student[] {
  return [...students].sort((a, b) => {
    switch (sort) {
      case 'level_desc': {
        // Get the ACTIVE level for each student based on their type, NOT based on viewMode
        const aLevel = a.is_cadet ? a.cadet_level : a.piscine_level;
        const bLevel = b.is_cadet ? b.cadet_level : b.piscine_level;
        return bLevel - aLevel;
      }
      case 'level_asc': {
        const aLevel = a.is_cadet ? a.cadet_level : a.piscine_level;
        const bLevel = b.is_cadet ? b.cadet_level : b.piscine_level;
        return aLevel - bLevel;
      }
      case 'rank_desc':     return (b.rank || 999) - (a.rank || 999);
      case 'rank_asc':      return (a.rank || 999) - (b.rank || 999);
      case 'projects_desc': return b.current_projects.length - a.current_projects.length;
      case 'projects_asc':  return a.current_projects.length - b.current_projects.length;
      case 'login_asc':     return a.login.localeCompare(b.login);
      default:              return 0;
    }
  });
}

// src/app/(protected)/dashboard/types.ts

/**
 * Returns the coalition filter options for the current view.
 * This is used to populate the coalition cycle button.
 */
export function getCoalitionsOptionsForView(viewMode: ViewMode): Coalition[] {
  if (viewMode === 'piscine') {
    return [Coalition.SCORPIONS, Coalition.ELEPHANTS, Coalition.OCTOPUSES];
  }
  if (viewMode === 'cadet') {
    return [Coalition.CROCODILES, Coalition.NARWHALS, Coalition.DRAGONFLIES];
  }
  // For 'all' view
  return [
    Coalition.SCORPIONS, Coalition.ELEPHANTS, Coalition.OCTOPUSES,
    Coalition.CROCODILES, Coalition.NARWHALS, Coalition.DRAGONFLIES
  ];
}

/**
 * Returns the coalition a student belongs to based on view mode.
 * In PISCINE view → coalition_piscine
 * In CADET view → coalition_cadet
 * In ALL view → the one that matches their type
 */
export function getStudentCoalitionForView(s: Student, viewMode: ViewMode): Coalition | null {
  if (viewMode === 'piscine') {
    return s.coalition_piscine;
  }
  if (viewMode === 'cadet') {
    return s.coalition_cadet;
  }
  // In 'all' view, return the coalition based on their type
  return s.is_cadet ? s.coalition_cadet : s.coalition_piscine;
}