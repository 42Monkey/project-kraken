import { Coalition } from "@prisma/client";

/**
 * UI display configuration for each coalition.
 */
export const COALITION_CONFIG: Record<Coalition, { label: string; color: string }> = {
  [Coalition.NARWHALS]:    { label: "Network Narwhals",       color: "#3b82f6" },
  [Coalition.DRAGONFLIES]: { label: "Daemon Dragonflies",     color: "#ef4444" },
  [Coalition.CROCODILES]:  { label: "Compile Crocodiles",     color: "#22c55e" },
  [Coalition.SCORPIONS]:   { label: "Segmentation Scorpions", color: "#f59e0b" },
  [Coalition.ELEPHANTS]:   { label: "Encryption Elephants",   color: "#9ca3af" },
  [Coalition.OCTOPUSES]:   { label: "Overflow Octopuses",     color: "#8b5cf6" },
};

/**
 * Bangkok Campus 33 — Cadet Cursus (21) coalition IDs.
 */
export const CADET_COALITION_ID_MAP: Record<number, Coalition> = {
  210: Coalition.NARWHALS,
  209: Coalition.DRAGONFLIES,
  208: Coalition.CROCODILES,
};

/**
 * Bangkok Campus 33 — Piscine coalition IDs.
 */
export const PISCINE_COALITION_ID_MAP: Record<number, Coalition> = {
  214: Coalition.SCORPIONS,
  213: Coalition.ELEPHANTS,
  212: Coalition.OCTOPUSES,
};

/**
 * Combined map — for display or generic lookup use only.
 */
export const COALITION_ID_MAP: Record<number, Coalition> = {
  ...CADET_COALITION_ID_MAP,
  ...PISCINE_COALITION_ID_MAP,
};

/**
 * Maps 42 API full names to the Prisma Coalition enum.
 */
export const COALITION_NAME_MAP: Record<string, Coalition> = {
  "Network Narwhals":       Coalition.NARWHALS,
  "Daemon Dragonflies":     Coalition.DRAGONFLIES,
  "Compile Crocodiles":     Coalition.CROCODILES,
  "Segmentation Scorpions": Coalition.SCORPIONS,
  "Encryption Elephants":   Coalition.ELEPHANTS,
  "Overflow Octopuses":     Coalition.OCTOPUSES,
};

/**
 * Converts a 42 API slug or display name to a Prisma Coalition enum.
 */
export function mapCoalition(slugOrName: string): Coalition | null {
  // 1. Direct match by exact display name
  if (COALITION_NAME_MAP[slugOrName]) {
    return COALITION_NAME_MAP[slugOrName];
  }

  // 2. Normalized match by slug
  const slugMap: Record<string, Coalition> = {
    narwhals:    Coalition.NARWHALS,
    dragonflies: Coalition.DRAGONFLIES,
    crocodiles:  Coalition.CROCODILES,
    scorpions:   Coalition.SCORPIONS,
    elephants:   Coalition.ELEPHANTS,
    octopuses:   Coalition.OCTOPUSES,
  };

  return slugMap[slugOrName.toLowerCase()] ?? null;
}