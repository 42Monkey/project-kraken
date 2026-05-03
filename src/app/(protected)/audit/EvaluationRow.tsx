// src/app/(protected)/audit/EvaluationRow.tsx
"use client";
import { useState } from "react";
import { AuditFlag } from "@prisma/client";
import { Evaluation, FLAG_COLORS } from "./types";
import { FlagBadge } from "./FlagBadge";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(d: Date) {
  return new Date(d).toLocaleString("en-GB", {
    day: "2-digit", month: "short",
    hour: "2-digit", minute: "2-digit",
  });
}

function markColor(mark: number | null) {
  if (mark === null)  return "#3f3f46";
  if (mark >= 100)    return "#4ade80";
  if (mark >= 75)     return "#fbbf24";
  return "#f87171";
}

// Worst flag wins — drives row accent color
const FLAG_SEVERITY: AuditFlag[] = [
  AuditFlag.CHEAT, AuditFlag.CANT_EXPLAIN, AuditFlag.FORBIDDEN_FUNCTION,
  AuditFlag.OFFENSIVE, AuditFlag.CONCERNING,
  AuditFlag.CRASH, AuditFlag.LEAKS, AuditFlag.INVALID_COMPILATION,
  AuditFlag.INCOMPLETE, AuditFlag.EMPTY, AuditFlag.UNFINISHED, AuditFlag.NORME,
  AuditFlag.OUTSTANDING, AuditFlag.OK, AuditFlag.NONE,
];

function worstFlag(flags: AuditFlag[]): AuditFlag {
  for (const f of FLAG_SEVERITY) {
    if (flags.includes(f)) return f;
  }
  return AuditFlag.NONE;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function EvaluationRow({ evaluation }: { evaluation: Evaluation }) {
  const [expanded, setExpanded] = useState(false);

  const allFlags  = evaluation.evaluators.map((e) => e.flag);
  const worst     = worstFlag(allFlags);
  const worstColor = worst !== AuditFlag.NONE ? FLAG_COLORS[worst] : null;
  const accentColor = worstColor?.border ?? "#27272a";
  const hasBadFlag = worstColor && !["ok", "outstanding", "none"].includes(worstColor.label);

  return (
    <>
      {/* ── Row ── */}
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          display: "grid",
          gridTemplateColumns: "180px 130px 70px 1fr 20px",
          gap: 16,
          padding: "10px 24px",
          borderBottom: "1px solid #0f0f0f",
          borderLeft: `2px solid ${hasBadFlag ? accentColor : "transparent"}`,
          alignItems: "center",
          cursor: "pointer",
          background: expanded ? "#0c0c0e" : "transparent",
          transition: "background 0.15s",
        }}
        onMouseEnter={(e) => { if (!expanded) e.currentTarget.style.background = "#0d0d0f"; }}
        onMouseLeave={(e) => { if (!expanded) e.currentTarget.style.background = "transparent"; }}
      >
        {/* Evaluatee + project */}
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <a
            href={`https://profile.intra.42.fr/users/${evaluation.evaluatee.login}`}
            target="_blank" rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            style={{ color: "#e4e4e7", textDecoration: "none", fontWeight: 700, fontSize: 11 }}
          >
            {evaluation.evaluatee.login}
          </a>
          <span suppressHydrationWarning style={{ color: "#52525b", fontSize: 9, letterSpacing: "0.05em" }}>
            {fmtDate(evaluation.begin_at)}
          </span>
        </div>

        {/* Project */}
        <span style={{ color: "#71717a", fontSize: 10 }}>
          {evaluation.project_display}
        </span>

        {/* Mark */}
        <span style={{
          fontSize: 13, fontWeight: 700,
          color: markColor(evaluation.final_mark),
          letterSpacing: "0.02em",
        }}>
          {evaluation.final_mark ?? "—"}
        </span>

        {/* Evaluators */}
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {evaluation.evaluators.map((ev) => (
            <div key={ev.id} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ fontSize: 10, color: "#a1a1aa" }}>{ev.login}</span>
              <FlagBadge flag={ev.flag} />
            </div>
          ))}
        </div>

        {/* Chevron */}
        <span style={{ color: "#3f3f46", fontSize: 7, textAlign: "right" }}>
          {expanded ? "▼" : "▶"}
        </span>
      </div>

      {/* ── Expanded ── */}
      {expanded && (
        <div style={{
          borderLeft: `2px solid ${accentColor}`,
          borderBottom: "1px solid #1a1a1f",
          background: "#0a0a0c",
          padding: "0 24px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}>
          {/* Meta row */}
          <div style={{
            padding: "10px 0 10px",
            borderBottom: "1px solid #141418",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}>
            <span style={{ fontSize: 9, color: "#3f3f46", letterSpacing: "0.1em" }}>
              {evaluation.evaluators.length} EVALUATOR{evaluation.evaluators.length > 1 ? "S" : ""}
              {" · "}
              {evaluation.project_slug.toUpperCase()}
            </span>
            <span style={{ fontSize: 9, color: "#3f3f46" }}>
              #{String(evaluation.evaluation_id).slice(-8)}
            </span>
          </div>

          {/* Evaluator cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {evaluation.evaluators.map((ev, i) => {
              const fc = FLAG_COLORS[ev.flag];
              const isBad = !["ok", "outstanding", "none"].includes(fc.label);
              return (
                <div key={ev.id} style={{
                  border: `1px solid ${isBad ? fc.border : "#1f1f23"}`,
                  background: isBad ? `${fc.bg}88` : "#111",
                  padding: "14px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}>
                  {/* Evaluator header */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <a
                        href={`https://profile.intra.42.fr/users/${ev.login}`}
                        target="_blank" rel="noopener noreferrer"
                        style={{ color: "#e4e4e7", textDecoration: "none", fontWeight: 700, fontSize: 11 }}
                      >
                        {ev.login}
                      </a>
                      <FlagBadge flag={ev.flag} size="md" />
                    </div>
                    <span style={{ fontSize: 9, color: "#3f3f46", letterSpacing: "0.05em" }}>
                      #{i + 1}
                    </span>
                  </div>

                  {/* Comment + Feedback side by side */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    {ev.comment && (
                      <div>
                        <div style={{ fontSize: 8, color: "#52525b", letterSpacing: "0.12em", marginBottom: 6 }}>
                          COMMENT
                        </div>
                        <div style={{ fontSize: 10, color: "#a1a1aa", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                          {ev.comment}
                        </div>
                      </div>
                    )}
                    {ev.feedback && (
                      <div>
                        <div style={{ fontSize: 8, color: "#52525b", letterSpacing: "0.12em", marginBottom: 6 }}>
                          FEEDBACK
                        </div>
                        <div style={{ fontSize: 10, color: "#71717a", lineHeight: 1.6, whiteSpace: "pre-wrap", fontStyle: "italic" }}>
                          {ev.feedback}
                        </div>
                      </div>
                    )}
                    {!ev.comment && !ev.feedback && (
                      <span style={{ fontSize: 9, color: "#3f3f46", letterSpacing: "0.1em" }}>NO COMMENT</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}