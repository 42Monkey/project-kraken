// src/app/(protected)/audit/FlagBadge.tsx
import { AuditFlag } from "@prisma/client";
import { FLAG_COLORS } from "./types";

export function FlagBadge({ flag, size = "sm" }: { flag: AuditFlag; size?: "sm" | "md" }) {
  const c = FLAG_COLORS[flag] ?? FLAG_COLORS[AuditFlag.NONE];
  const isNone = flag === AuditFlag.NONE;
  if (isNone) return null;

  return (
    <span style={{
      fontSize:      size === "md" ? 9  : 8,
      padding:       size === "md" ? "3px 8px" : "2px 6px",
      background:    c.bg,
      color:         c.text,
      border:        `1px solid ${c.border}`,
      letterSpacing: "0.08em",
      whiteSpace:    "nowrap",
      fontWeight:    600,
      fontFamily:    "monospace",
      textTransform: "uppercase",
    }}>
      {c.label}
    </span>
  );
}