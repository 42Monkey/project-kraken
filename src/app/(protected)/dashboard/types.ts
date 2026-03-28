import { Coalition } from "@prisma/client";
import { Pace } from "@/lib/schedule";

export type ViewMode = 'campus' | 'piscine' | 'cadet';
export type PresenceFilter = 'online' | 'all';
export type CoalitionFilter = Coalition | 'all';
export type SortKey = 'level' | 'login' | 'logtime';

export type Student = {
  id:                number;
  login:             string;
  display_name:      string | null;
  image_url:         string | null;
  level:             number;
  piscine_level?:    number; // For Card legacy
  cadet_level?:      number; // For Card legacy
  is_cadet:          boolean;
  is_online:         boolean;
  location:          string | null;
  last_seen:         Date;
  correction_pts:    number;
  wallet:            number;
  coalition_cadet:   Coalition | null;
  coalition_piscine: Coalition | null;
  cadet_rank?:       string | null;
  is_alumni:         boolean;
  pace:              Pace | string;
};

export type CoalitionConfig = Record<Coalition, { label: string; color: string }>;

export type TimeGroupKey = 'online' | '1h' | '6h' | '24h' | '3d' | 'inactive';

export const TIME_GROUPS: { key: TimeGroupKey; label: string; color: string }[] = [
  { key: 'online',   label: 'ONLINE',    color: '#4ade80' },
  { key: '1h',       label: '< 1H',      color: '#a1a1aa' },
  { key: '6h',       label: '< 6H',      color: '#71717a' },
  { key: '24h',      label: '< 24H',     color: '#52525b' },
  { key: '3d',       label: '< 3 DAYS',  color: '#3f3f46' },
  { key: 'inactive', label: 'INACTIVE',  color: '#27272a' },
];

export function getStudentCoalitionForView(s: Student, view: ViewMode): Coalition | null {
  if (view === 'cadet') return s.coalition_cadet;
  if (view === 'piscine') return s.coalition_piscine;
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