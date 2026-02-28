import { Coalition } from "@prisma/client";

/**
 * COALITION_CONFIG
 * UI display config for each coalition.
 * Used in the dashboard to render labels and colors.
 */
export const COALITION_CONFIG: Record<Coalition, { label: string; color: string }> = {
  [Coalition.NARWHALS]:    { label: "Network Narwhals",   color: "#3b82f6" }, // Blue
  [Coalition.DRAGONFLIES]: { label: "Daemon Dragonflies", color: "#ef4444" }, // Red
  [Coalition.CROCODILES]:  { label: "Compile Crocodiles", color: "#22c55e" }, // Green
};

/**
 * COALITION_ID_MAP
 * Maps 42 API coalition IDs → Prisma Coalition enum.
 * IDs are specific to Bangkok campus (33).
 *
 * To find IDs for another campus:
 *   GET /v2/users/:login/coalitions → look for the cadet bloc coalitions
 */
export const COALITION_ID_MAP: Record<number, Coalition> = {
  210: Coalition.NARWHALS,    // Network Narwhals
  209: Coalition.DRAGONFLIES, // Daemon Dragonflies
  208: Coalition.CROCODILES,  // Compile Crocodiles
};

/**
 * COALITION_NAME_MAP
 * Maps 42 API coalition names → Prisma Coalition enum.
 * Used as a fallback when syncing via groups array.
 */
export const COALITION_NAME_MAP: Record<string, Coalition> = {
  "Network Narwhals":   Coalition.NARWHALS,
  "Daemon Dragonflies": Coalition.DRAGONFLIES,
  "Compile Crocodiles": Coalition.CROCODILES,
};