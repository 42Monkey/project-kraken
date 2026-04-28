// src/app/(protected)/projects/Badge.tsx

import { Project } from "./types";

const badgeStyle: React.CSSProperties = {
  display:       "inline-block",
  fontSize:      9,
  padding:       "2px 4px",
  whiteSpace:    "nowrap",
  letterSpacing: "0.02em",
  lineHeight:    "14px",
  minWidth:      24,
  textAlign:     "center",
  fontWeight:    500,
};

const emptyStyle: React.CSSProperties = {
  display:   "inline-block",
  fontSize:  9,
  padding:   "2px 4px",
  color:     "#3f3f46",
  minWidth:  24,
  textAlign: "center",
};

const PENDING_STATUSES = new Set([
  "registered",
  "searching_a_group",
  "creating_group",
  "in_progress",
  "waiting_for_correction",
  "waiting_to_start",
]);

export function Badge({ project }: { project: Project | undefined }) {
  if (!project) {
    return <span style={emptyStyle}>—</span>;
  }

  const { final_mark, occurrence, status, validated, is_perfect } = project;
  const tries = occurrence > 1 ? ` (${occurrence})` : "";

  if (PENDING_STATUSES.has(status) && !validated) {
    return <span style={{ ...badgeStyle, color: "#87CEFA" }}>?</span>;
  }

  if (final_mark == null) {
    return <span style={emptyStyle}>—</span>;
  }

  if (is_perfect) {
    return <span style={{ ...badgeStyle, color: "#fbbf24" }}>{final_mark}</span>;
  }

  if (validated) {
    return <span style={{ ...badgeStyle, color: "#4ade80" }}>{final_mark}{tries}</span>;
  }

  return <span style={{ ...badgeStyle, color: "#f87171" }}>{final_mark}{tries}</span>;
}