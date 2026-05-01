// src/app/(protected)/audit/types.ts

import { AuditFlag, Coalition, VibeFlag } from "@prisma/client";

export type SOSStudent = {
  id: number;
  login: string;
  image_url: string | null;
  correction_pts: number;
  is_cadet: boolean;
  coalition_cadet: Coalition | null;
  coalition_piscine: Coalition | null;
  vibe: VibeFlag;
};

export type TutorNoteType = {
  id: number;
  vibe: VibeFlag;
  author: string;
  note: string | null;
  created_at: Date;
  student: {
    login: string;
    image_url: string | null;
  };
};

export type Evaluation = {
  id: string; // Composite key
  evaluation_id: number; // First scale team ID
  final_mark: number | null;
  begin_at: Date;
  project_slug: string;
  project_display: string; // Short display name
  evaluatee: {
    id: number;
    login: string;
    image_url: string | null;
    coalition: Coalition | null;
    is_cadet: boolean;
  };
  evaluators: Array<{
    id: number;
    login: string;
    image_url: string | null;
    coalition: Coalition | null;
    is_cadet: boolean;
    flag: AuditFlag;
    comment: string | null;
    feedback: string | null;
  }>;
};

export type FlagFilter = "all" | AuditFlag;
export type DateRange  = "24h" | "7d" | "30d" | "all";

export const FLAG_COLORS: Record<AuditFlag, { bg: string; text: string; border: string; label: string }> = {
  // ── Positive ───────────────────────────────────────────────────────────────
  [AuditFlag.NONE]:                { bg: "#111",    text: "#52525b", border: "#27272a", label: "none"                },
  [AuditFlag.OK]:                  { bg: "#0a2f0a", text: "#4ade80", border: "#166534", label: "ok"                  },
  [AuditFlag.OUTSTANDING]:         { bg: "#0a2f0a", text: "#4ade80", border: "#166534", label: "outstanding"         },

  // ── Negative — academic ────────────────────────────────────────────────────
  [AuditFlag.CHEAT]:               { bg: "#2f0a0a", text: "#f87171", border: "#991b1b", label: "cheat"               },
  [AuditFlag.FORBIDDEN_FUNCTION]:  { bg: "#2f0a0a", text: "#f87171", border: "#7f1d1d", label: "forbidden function"  },
  [AuditFlag.CANT_EXPLAIN]:        { bg: "#2f0a18", text: "#fb7185", border: "#9f1239", label: "can't explain"       },

  // ── Negative — quality ─────────────────────────────────────────────────────
  [AuditFlag.INCOMPLETE]:          { bg: "#2f2f0a", text: "#f87171", border: "#854d0e", label: "incomplete"          },
  [AuditFlag.EMPTY]:               { bg: "#1f1f1f", text: "#f87171", border: "#3f3f46", label: "empty work"          },
  [AuditFlag.UNFINISHED]:          { bg: "#0a2f2f", text: "#f87171", border: "#164e63", label: "unfinished"          },
  [AuditFlag.INVALID_COMPILATION]: { bg: "#2f1a0a", text: "#f87171", border: "#9a3412", label: "invalid compilation" },
  [AuditFlag.CRASH]:               { bg: "#2f1a0a", text: "#f87171", border: "#c2410c", label: "crash"               },
  [AuditFlag.LEAKS]:               { bg: "#1a0a2f", text: "#f87171", border: "#6d28d9", label: "leaks"               },

  // ── Negative — conduct ─────────────────────────────────────────────────────
  [AuditFlag.CONCERNING]:          { bg: "#2f1a00", text: "#f87171", border: "#9a3412", label: "concerning"          },
  [AuditFlag.OFFENSIVE]:           { bg: "#2f0a2f", text: "#f87171", border: "#7e22ce", label: "offensive"           },
  [AuditFlag.NORME]:               { bg: "#2f1a0a", text: "#f87171", border: "#92400e", label: "norme"               },
};