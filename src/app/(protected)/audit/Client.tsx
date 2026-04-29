// src/app/(protected)/audit/Client.tsx
"use client";
import { useState, useMemo } from "react";
import { AuditFlag } from "@prisma/client";
import { Evaluation, FlagFilter, DateRange, SOSStudent } from "./types";
import { AuditControls } from "./Controls";
import { EvaluationRow } from "./EvaluationRow";

export default function AuditClient({ evaluations, sosStudents = [] }: { evaluations: Evaluation[], sosStudents?: SOSStudent[] }) {
  const [activeTab, setActiveTab] = useState<"reviews" | "sos">("reviews");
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

      <div style={{ display: "flex", borderBottom: "1px solid #141418", background: "#090909" }}>
        <button 
          onClick={() => setActiveTab("reviews")}
          style={{
            padding: "12px 24px", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em",
            background: activeTab === "reviews" ? "#141418" : "transparent",
            color: activeTab === "reviews" ? "#e4e4e7" : "#52525b",
            border: "none", borderTop: `2px solid ${activeTab === "reviews" ? "#3b82f6" : "transparent"}`,
            cursor: "pointer", fontFamily: "monospace"
          }}
        >
          PEER REVIEWS
        </button>
        <button 
          onClick={() => setActiveTab("sos")}
          style={{
            padding: "12px 24px", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em",
            background: activeTab === "sos" ? "#141418" : "transparent",
            color: activeTab === "sos" ? "#ef4444" : "#52525b",
            border: "none", borderTop: `2px solid ${activeTab === "sos" ? "#ef4444" : "transparent"}`,
            cursor: "pointer", fontFamily: "monospace",
            display: "flex", gap: 8, alignItems: "center"
          }}
        >
          SOS <span style={{ background: "#ef444420", color: "#ef4444", padding: "2px 6px", borderRadius: 4, fontSize: 9 }}>{sosStudents.length}</span>
        </button>
      </div>

      {activeTab === "reviews" && (
        <>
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
        </>
      )}

      {activeTab === "sos" && (
        <div>
          <div style={{
            display: "grid",
            gridTemplateColumns: "200px 100px 1fr",
            gap: 16,
            padding: "12px 24px",
            borderBottom: "1px solid #141418",
            fontSize: 8,
            color: "#3f3f46",
            letterSpacing: "0.12em",
            background: "#09090b",
          }}>
            <span>STUDENT</span>
            <span>CORRECTION PTS</span>
            <span>VIBE</span>
          </div>

          {sosStudents.map((s) => (
            <div key={s.id} style={{
              display: "grid",
              gridTemplateColumns: "200px 100px 1fr",
              gap: 16,
              padding: "12px 24px",
              borderBottom: "1px solid #141418",
              alignItems: "center",
              fontSize: 11
            }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <div style={{ width: 32, height: 32, borderRadius: 6, background: "#18181b", overflow: "hidden" }}>
                  {s.image_url && <img src={s.image_url} alt={s.login} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                </div>
                <div>
                  <a href={`https://profile.intra.42.fr/users/${s.login}`} target="_blank" rel="noopener noreferrer" style={{ color: "#e4e4e7", textDecoration: "none", fontWeight: 700 }}>
                    {s.login}
                  </a>
                  <div style={{ fontSize: 9, color: "#52525b", marginTop: 2 }}>
                    {s.is_cadet ? s.coalition_cadet || "CADET" : s.coalition_piscine || "PISCINE"}
                  </div>
                </div>
              </div>
              
              <div style={{ color: "#ef4444", fontWeight: 700 }}>
                {s.correction_pts}
              </div>

              <div style={{ color: s.vibe === "OK" ? "#52525b" : s.vibe === "CONCERNING" ? "#eab308" : s.vibe === "STRESSED" ? "#f97316" : "#ef4444", fontSize: 10, fontWeight: 700 }}>
                {s.vibe}
              </div>
            </div>
          ))}

          {sosStudents.length === 0 && (
            <div style={{ padding: "64px 24px", textAlign: "center", color: "#27272a", fontSize: 10, letterSpacing: "0.2em" }}>
              NO STUDENTS REQUIRE ACTION
            </div>
          )}
        </div>
      )}
    </div>
  );
}