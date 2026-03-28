// src/app/(protected)/audit/Client.tsx
"use client";
import { useState, useMemo } from "react";
import { AuditFlag } from "@prisma/client";
import { Evaluation, FlagFilter, DateRange } from "./types";
import { AuditControls } from "./Controls";
import { EvaluationRow } from "./EvaluationRow";

export default function AuditClient({ evaluations }: { evaluations: Evaluation[] }) {
  const [search,          setSearch]          = useState("");
  const [flagFilter,      setFlagFilter]      = useState<FlagFilter>("all");
  const [dateRange,       setDateRange]       = useState<DateRange>("7d");
  const [groupByProject,  setGroupByProject]  = useState(false);

  const filtered = useMemo(() => {
    const now    = Date.now();
    const cutoff = { "24h": 864e5, "7d": 6048e5, "30d": 2592e6, "all": Infinity };

    return evaluations.filter((e) => {
      if (dateRange !== "all" && now - new Date(e.begin_at).getTime() > cutoff[dateRange]) return false;
      if (flagFilter !== "all" && !e.evaluators.some((ev) => ev.flag === flagFilter)) return false;
      if (search) {
        const s = search.toLowerCase();
        if (
          !e.evaluatee.login.toLowerCase().includes(s) &&
          !e.project_slug.toLowerCase().includes(s) &&
          !e.evaluators.some((ev) =>
            ev.login.toLowerCase().includes(s) ||
            ev.comment?.toLowerCase().includes(s) ||
            ev.feedback?.toLowerCase().includes(s)
          )
        ) return false;
      }
      return true;
    });
  }, [evaluations, search, flagFilter, dateRange]);

  return (
    <div style={{ background: "#090909", minHeight: "100vh", color: "#e4e4e7", fontFamily: "monospace" }}>

      <AuditControls
        flagFilter={flagFilter}       setFlagFilter={setFlagFilter}
        dateRange={dateRange}         setDateRange={setDateRange}
        search={search}               setSearch={setSearch}
        totalCount={evaluations.length} filteredCount={filtered.length}
        groupByProject={groupByProject} setGroupByProject={setGroupByProject}
      />

      {/* Column headers */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "180px 130px 70px 1fr 20px",
        gap: 16,
        padding: "8px 24px",
        borderBottom: "1px solid #141418",
        fontSize: 8,
        color: "#3f3f46",
        letterSpacing: "0.12em",
        background: "#09090b",
        borderLeft: "2px solid transparent",
      }}>
        <span>EVALUATEE</span>
        <span>PROJECT</span>
        <span>MARK</span>
        <span>EVALUATORS</span>
        <span />
      </div>

      {/* Rows */}
      {groupByProject ? (
        Object.entries(
          filtered.reduce((acc, e) => {
            (acc[e.project_slug] ??= []).push(e);
            return acc;
          }, {} as Record<string, Evaluation[]>)
        )
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([project, rows]) => (
            <div key={project}>
              <div style={{
                padding: "6px 24px 6px 26px",
                background: "#0a0a0c",
                borderBottom: "1px solid #141418",
                borderTop: "1px solid #141418",
                fontSize: 8,
                color: "#52525b",
                letterSpacing: "0.12em",
              }}>
                {project.toUpperCase()} <span style={{ color: "#3f3f46" }}>({rows.length})</span>
              </div>
              {rows.map((e) => <EvaluationRow key={e.id} evaluation={e} />)}
            </div>
          ))
      ) : (
        filtered.map((e) => <EvaluationRow key={e.id} evaluation={e} />)
      )}

      {filtered.length === 0 && (
        <div style={{
          padding: "64px 24px",
          textAlign: "center",
          color: "#27272a",
          fontSize: 10,
          letterSpacing: "0.2em",
        }}>
          NO EVALUATIONS FOUND
        </div>
      )}
    </div>
  );
}