// src/app/(protected)/audit/Client.tsx
"use client";
import { useState, useMemo, useEffect } from "react";
import { usePersistedState } from "@/hooks/usePersistedState";
import { useRouter, usePathname } from "next/navigation";
import { AuditFlag, VibeFlag } from "@prisma/client";
import { Evaluation, FlagFilter, DateRange, SOSStudent, TutorNoteType } from "./types";
import { AuditControls } from "./Controls";
import { EvaluationRow } from "./EvaluationRow";
import EvaluationGraph from "./EvaluationGraph";

export default function AuditClient({ 
  evaluations, 
  sosStudents = [],
  recentNotes = [],
  allStudents = [],
  view,
  batchMode,
}: { 
  evaluations: Evaluation[], 
  sosStudents?: SOSStudent[],
  recentNotes?: TutorNoteType[],
  allStudents?: string[],
  view: "cadet" | "piscine",
  batchMode: "current" | "campus"
}) {
  const router   = useRouter();
  const pathname = usePathname();

  // Persist view/batch preference to localStorage & restore on mount
  useEffect(() => {
    try { localStorage.setItem("audit:view", view); } catch {}
  }, [view]);
  useEffect(() => {
    try { localStorage.setItem("audit:batch", batchMode); } catch {}
  }, [batchMode]);
  useEffect(() => {
    try {
      const savedView  = localStorage.getItem("audit:view")  as "cadet" | "piscine" | null;
      const savedBatch = localStorage.getItem("audit:batch") as "current" | "campus" | null;
      if ((savedView && savedView !== view) || (savedBatch && savedBatch !== batchMode)) {
        const v = savedView  ?? view;
        const b = savedBatch ?? batchMode;
        router.replace(`${pathname}?view=${v}&batch=${b}`);
      }
    } catch {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once on mount

  const setView  = (v: string) => {
    try { localStorage.setItem("audit:view", v); } catch {}
    router.push(`${pathname}?view=${v}&batch=${batchMode}`);
  };
  const setBatch = (b: string) => {
    try { localStorage.setItem("audit:batch", b); } catch {}
    router.push(`${pathname}?view=${view}&batch=${b}`);
  };

  const viewColor  = view === "piscine" ? "#ffb6c1" : "#ADD8E6";
  const batchColor = "#c0c0c0";

  const btnBase: React.CSSProperties = {
    fontSize: "10px", fontWeight: 600, padding: "0 12px", height: "28px",
    cursor: "pointer", borderRadius: "4px", outline: "none",
    textTransform: "uppercase", letterSpacing: "0.05em", minWidth: "95px",
    transition: "all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)",
    display: "flex", alignItems: "center", justifyContent: "center",
  };
  const [activeTab, setActiveTab] = usePersistedState<"reviews" | "sos" | "notes" | "graph">("audit:tab", "reviews");
  const [search,          setSearch]          = useState("");
  const [flagFilter,      setFlagFilter]      = usePersistedState<FlagFilter>("audit:flag", "all");
  const [dateRange,       setDateRange]       = usePersistedState<DateRange>("audit:dateRange", "7d");
  const [groupByProject,  setGroupByProject]  = usePersistedState("audit:groupByProject", false);

  // Note form state
  const [noteLogin, setNoteLogin] = useState("");
  const [noteVibe, setNoteVibe] = useState<VibeFlag>("OK");
  const [noteText, setNoteText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteLogin.trim()) { setSubmitError("Student login is required"); return; }
    setIsSubmitting(true);
    setSubmitError("");
    setSubmitSuccess(false);

    try {
      const res = await fetch(`/api/students/${noteLogin.trim()}/vibe`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vibe: noteVibe, note: noteText }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save note");
      }
      setSubmitSuccess(true);
      setNoteLogin("");
      setNoteText("");
      setNoteVibe("OK");
      setTimeout(() => window.location.reload(), 1000);
    } catch (err: any) {
      setSubmitError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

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

      <div style={{ display: "flex", borderBottom: "1px solid #141418", background: "#090909", justifyContent: "space-between" }}>
        <div style={{ display: "flex" }}>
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
          <button 
            onClick={() => setActiveTab("notes")}
            style={{
              padding: "12px 24px", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em",
              background: activeTab === "notes" ? "#141418" : "transparent",
              color: activeTab === "notes" ? "#e4e4e7" : "#52525b",
              border: "none", borderTop: `2px solid ${activeTab === "notes" ? "#a855f7" : "transparent"}`,
              cursor: "pointer", fontFamily: "monospace",
              display: "flex", gap: 8, alignItems: "center"
            }}
          >
            TUTOR NOTES
          </button>
          <button 
            onClick={() => setActiveTab("graph")}
            style={{
              padding: "12px 24px", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em",
              background: activeTab === "graph" ? "#141418" : "transparent",
              color: activeTab === "graph" ? "#e4e4e7" : "#52525b",
              border: "none", borderTop: `2px solid ${activeTab === "graph" ? "#10b981" : "transparent"}`,
              cursor: "pointer", fontFamily: "monospace",
              display: "flex", gap: 8, alignItems: "center"
            }}
          >
            EVAL GRAPH
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", paddingRight: 24, gap: 12 }}>
          <button
            onClick={() => setView(view === "piscine" ? "cadet" : "piscine")}
            style={{ ...btnBase, background: `${viewColor}10`, border: `1px solid ${viewColor}80`, color: viewColor }}
          >
            {view.toUpperCase()}
          </button>

          {view === "piscine" && (
            <button
              onClick={() => setBatch(batchMode === "current" ? "campus" : "current")}
              style={{ ...btnBase, background: `${batchColor}10`, border: `1px solid ${batchColor}80`, color: batchColor }}
            >
              {batchMode === "current" ? "CURRENT" : "CAMPUS"}
            </button>
          )}
        </div>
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
                  {s.image_url && <img src={`/api/image?url=${encodeURIComponent(s.image_url)}`} alt={s.login} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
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

      {activeTab === "notes" && (
        <div style={{ padding: "24px" }}>
          {/* Note Form */}
          <div style={{ background: "#0c0c0e", padding: "20px", borderRadius: "8px", border: "1px solid #141418", marginBottom: "32px", maxWidth: "600px" }}>
            <h3 style={{ margin: "0 0 16px 0", fontSize: 12, letterSpacing: "0.1em", color: "#e4e4e7" }}>ADD TUTOR NOTE</h3>
            <form onSubmit={handleNoteSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: "block", fontSize: 9, color: "#52525b", marginBottom: 6, letterSpacing: "0.05em" }}>STUDENT LOGIN</label>
                  <input
                    type="text"
                    value={noteLogin}
                    onChange={(e) => setNoteLogin(e.target.value)}
                    placeholder="login"
                    list="student-logins"
                    style={{ width: "100%", padding: "8px 12px", background: "#09090b", border: "1px solid #27272a", color: "#e4e4e7", outline: "none", fontFamily: "monospace", fontSize: 11, borderRadius: 4, height: "34px", boxSizing: "border-box" }}
                  />
                  <datalist id="student-logins">
                    {allStudents.map((login) => (
                      <option key={login} value={login} />
                    ))}
                  </datalist>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: "block", fontSize: 9, color: "#52525b", marginBottom: 6, letterSpacing: "0.05em" }}>ASSIGN VIBE</label>
                  <select
                    value={noteVibe}
                    onChange={(e) => setNoteVibe(e.target.value as VibeFlag)}
                    style={{ width: "100%", padding: "8px 12px", background: "#09090b", border: "1px solid #27272a", color: noteVibe === "OK" ? "#52525b" : noteVibe === "CONCERNING" ? "#eab308" : noteVibe === "STRESSED" ? "#f97316" : "#ef4444", outline: "none", fontFamily: "monospace", fontSize: 11, borderRadius: 4, height: "34px", boxSizing: "border-box" }}
                  >
                    <option value="OK">OK</option>
                    <option value="CONCERNING">Concerning</option>
                    <option value="STRESSED">Stressed</option>
                    <option value="DROPPED">Dropped</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label style={{ display: "block", fontSize: 9, color: "#52525b", marginBottom: 6, letterSpacing: "0.05em" }}>COMMENT (OPTIONAL)</label>
                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add a private note about this student..."
                  style={{ width: "100%", padding: "12px", background: "#09090b", border: "1px solid #27272a", color: "#e4e4e7", outline: "none", fontFamily: "monospace", fontSize: 11, borderRadius: 4, minHeight: "80px", resize: "vertical" }}
                />
              </div>

              {submitError && <div style={{ color: "#ef4444", fontSize: 10 }}>{submitError}</div>}
              {submitSuccess && <div style={{ color: "#4ade80", fontSize: 10 }}>Note saved successfully!</div>}

              <button
                type="submit"
                disabled={isSubmitting}
                style={{ alignSelf: "flex-start", padding: "8px 24px", background: "#e4e4e7", color: "#000", border: "none", borderRadius: 4, fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", cursor: isSubmitting ? "not-allowed" : "pointer", opacity: isSubmitting ? 0.5 : 1 }}
              >
                {isSubmitting ? "SAVING..." : "SAVE NOTE"}
              </button>
            </form>
          </div>

          {/* Recent Notes Feed */}
          <div>
            <h3 style={{ margin: "0 0 16px 0", fontSize: 12, letterSpacing: "0.1em", color: "#71717a" }}>RECENT NOTES</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {recentNotes?.map(note => (
                <div key={note.id} style={{ background: "#0c0c0e", border: "1px solid #141418", borderRadius: 6, padding: "16px", display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                      <div style={{ width: 24, height: 24, borderRadius: 4, background: "#18181b", overflow: "hidden" }}>
                        {note.student.image_url && <img src={`/api/image?url=${encodeURIComponent(note.student.image_url)}`} alt={note.student.login} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                      </div>
                      <a href={`https://profile.intra.42.fr/users/${note.student.login}`} target="_blank" rel="noopener noreferrer" style={{ color: "#e4e4e7", textDecoration: "none", fontWeight: 700, fontSize: 11 }}>
                        {note.student.login}
                      </a>
                      <span style={{ fontSize: 9, color: "#52525b" }}>•</span>
                      <span style={{ fontSize: 9, color: note.vibe === "OK" ? "#52525b" : note.vibe === "CONCERNING" ? "#eab308" : note.vibe === "STRESSED" ? "#f97316" : "#ef4444", fontWeight: 700 }}>
                        {note.vibe}
                      </span>
                    </div>
                    <div style={{ fontSize: 9, color: "#52525b" }}>
                      <span suppressHydrationWarning>{new Date(note.created_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span> by {note.author}
                    </div>
                  </div>
                  {note.note && (
                    <div style={{ fontSize: 11, color: "#a1a1aa", marginTop: 4, whiteSpace: "pre-wrap" }}>
                      {note.note}
                    </div>
                  )}
                </div>
              ))}
              
              {(!recentNotes || recentNotes.length === 0) && (
                <div style={{ padding: "32px", textAlign: "center", color: "#27272a", fontSize: 10, letterSpacing: "0.2em" }}>
                  NO RECENT NOTES
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "graph" && (
        <EvaluationGraph view={view} batchMode={batchMode} />
      )}
    </div>
  );
}