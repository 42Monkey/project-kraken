"use client";

import { useState, useMemo, useEffect } from "react";
import { usePersistedState } from "@/hooks/usePersistedState";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Coalition } from "@prisma/client";
import {
  Student, ProjectView, CoalitionFilter, SortConfig, ColGroup, SortKey, BatchMode
} from "./types";
import { StudentRow }        from "./StudentRow";
import { ProjectsControls }  from "./Controls";
import { CURRENT_PISCINE_MONTH, CURRENT_PISCINE_YEAR } from "./constants";

type Props = {
  students:        Student[];
  slugs:           string[];
  slugLabels:      Record<string, string>;
  colGroups:       ColGroup[];
  coalitionConfig: Record<Coalition, { label: string; color: string }>;
  initialViewMode: ProjectView;
  initialBatch:    BatchMode;
  isTutor:         boolean;
};

export default function ProjectsClient({
  students, slugs, slugLabels, colGroups,
  coalitionConfig, initialViewMode, initialBatch, isTutor,
}: Props) {
  const router       = useRouter();
  const pathname     = usePathname();
  const searchParams = useSearchParams();

  const [search,          setSearch]          = useState("");
  const [viewMode,        setViewMode]        = useState<ProjectView>(initialViewMode);
  const [batchMode,       setBatchMode]       = useState<BatchMode>(initialBatch);
  const [coalitionFilter, setCoalitionFilter] = useState<CoalitionFilter>(
    (searchParams.get("coalition") as CoalitionFilter) || "all"
  );
  const [poolRoundFilter, setPoolRoundFilter] = useState<string>(
    searchParams.get("pool") || "all"
  );
  const [sort, setSort] = usePersistedState<SortConfig>("projects:sort", { key: "level", direction: "desc" });

  // Persist view/batch preference to localStorage & restore on mount
  useEffect(() => {
    try { localStorage.setItem("projects:view", viewMode); } catch {}
  }, [viewMode]);
  useEffect(() => {
    try { localStorage.setItem("projects:batch", batchMode); } catch {}
  }, [batchMode]);
  useEffect(() => {
    try {
      const savedView  = localStorage.getItem("projects:view")  as ProjectView | null;
      const savedBatch = localStorage.getItem("projects:batch") as BatchMode | null;
      if ((savedView && savedView !== initialViewMode) || (savedBatch && savedBatch !== initialBatch)) {
        const v = savedView  ?? initialViewMode;
        const b = savedBatch ?? initialBatch;
        const params = new URLSearchParams();
        if (v !== "core") params.set("view", v);
        if (v === "piscine" && b !== "current") params.set("batch", b);
        const qs = params.toString();
        router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
      }
    } catch {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once on mount

  useEffect(() => {
    const params = new URLSearchParams();
    if (viewMode !== "core")    params.set("view",      viewMode);
    if (coalitionFilter !== "all") params.set("coalition", coalitionFilter);
    if (viewMode === "piscine" && batchMode !== "current") params.set("batch", batchMode);
    if (poolRoundFilter !== "all") params.set("pool", poolRoundFilter);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [viewMode, coalitionFilter, batchMode, poolRoundFilter, pathname, router]);

  const groupStartSlugs = new Set(colGroups.map((g) => g.slugs[0]));

  const effectiveBatch: BatchMode = viewMode === "core" ? "campus" : batchMode;

  const availablePoolRounds = useMemo(() => {
    const rounds = new Set<string>();
    for (const s of students) {
      if (s.pool_month && s.pool_year) {
        const m = s.pool_month.charAt(0).toUpperCase() + s.pool_month.slice(1).toLowerCase();
        rounds.add(`${m} ${s.pool_year}`);
      }
    }
    return Array.from(rounds).sort((a, b) => {
      const [mA, yA] = a.split(" ");
      const [mB, yB] = b.split(" ");
      if (yA !== yB) return Number(yA) - Number(yB);
      const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      return months.indexOf(mA) - months.indexOf(mB);
    });
  }, [students]);

  const filteredStudents = useMemo(() => {
    const latestPoolRound = availablePoolRounds.length > 0 
      ? availablePoolRounds[availablePoolRounds.length - 1] 
      : null;

    return students.filter((s) => {
      // Batch filter
      if (poolRoundFilter === "all" && effectiveBatch === "current") {
        if (latestPoolRound) {
          const round = s.pool_month && s.pool_year 
            ? `${s.pool_month.charAt(0).toUpperCase() + s.pool_month.slice(1).toLowerCase()} ${s.pool_year}`
            : "";
          if (round !== latestPoolRound) return false;
        } else if (
          s.pool_month?.toLowerCase() !== CURRENT_PISCINE_MONTH.toLowerCase() ||
          s.pool_year !== CURRENT_PISCINE_YEAR
        ) {
          return false;
        }
      }

      if (coalitionFilter !== "all" && s.coalition !== coalitionFilter) return false;
      
      if (poolRoundFilter !== "all") {
        const round = s.pool_month && s.pool_year 
          ? `${s.pool_month.charAt(0).toUpperCase() + s.pool_month.slice(1).toLowerCase()} ${s.pool_year}`
          : "";
        if (round !== poolRoundFilter) return false;
      }

      if (search && !s.login.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [students, effectiveBatch, coalitionFilter, poolRoundFilter, search, availablePoolRounds]);

  const sortedStudents = useMemo(() => {
    const sorted = [...filteredStudents].sort((a, b) => {
      const mod = sort.direction === "asc" ? 1 : -1;
      switch (sort.key) {
        case "rank":  return (a.rank - b.rank) * mod;
        case "login": return a.login.localeCompare(b.login) * mod;
        case "level": return (a.level - b.level) * mod;
        case "total": return ((a.total ?? 0) - (b.total ?? 0)) * mod;
        default:      return 0;
      }
    });
    return sorted.map((s, i) => ({ ...s, rank: i + 1 }));
  }, [filteredStudents, sort]);

  const handleSort = (key: SortKey) => {
    setSort((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "desc" ? "asc" : "desc",
    }));
  };

  const ind = (key: SortKey) =>
    sort.key !== key ? "" : sort.direction === "asc" ? " ↑" : " ↓";

  return (
    <div style={{ background: "#090909", color: "#e4e4e7", minHeight: "100vh", fontFamily: "monospace" }}>

      <ProjectsControls
        viewMode={viewMode}               setViewMode={setViewMode}
        coalitionFilter={coalitionFilter} setCoalitionFilter={setCoalitionFilter}
        coalitionConfig={coalitionConfig}
        batchMode={batchMode}             setBatchMode={setBatchMode}
        isTutor={isTutor}
      />

      <div style={{ padding: "12px 24px", borderBottom: "1px solid #1f1f23", display: "flex", gap: 12, alignItems: "center" }}>
        <input
          placeholder="intraname"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            fontSize: 10, padding: "4px 8px",
            border: "1px solid #27272a", background: "#111",
            color: "#e4e4e7", outline: "none", width: 160,
          }}
        />
        
        <select
          value={poolRoundFilter}
          onChange={(e) => setPoolRoundFilter(e.target.value)}
          style={{
            fontSize: 10, padding: "4px 8px",
            border: "1px solid #27272a", background: "#111",
            color: "#e4e4e7", outline: "none", width: 160,
            cursor: "pointer", appearance: "none", WebkitAppearance: "none", borderRadius: 0,
            backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2371717a\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3cpolyline points=\'6 9 12 15 18 9\'%3e%3c/polyline%3e%3c/svg%3e")',
            backgroundRepeat: "no-repeat", backgroundPosition: "right 4px center", backgroundSize: "12px",
          }}
        >
          <option value="all">all pools</option>
          {availablePoolRounds.map(r => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>

        <div style={{ display: "flex", gap: 16, marginLeft: "auto", fontSize: 9, letterSpacing: "0.05em" }}>
          <span style={{ color: "#4ade80" }}>pass</span>
          <span style={{ color: "#f87171" }}>fail</span>
          <span style={{ color: "#fbbf24" }}>perfect</span>
          <span style={{ color: "#52525b", marginLeft: 8 }}>{sortedStudents.length} students</span>
        </div>
      </div>

      <div style={{ overflowX: "auto", overflowY: "auto", maxHeight: "calc(100vh - 170px)" }}>
        <table style={{ borderCollapse: "collapse", fontSize: 10, tableLayout: "fixed", minWidth: "100%" }}>
          <thead style={{ position: "sticky", top: 0, background: "#090909", zIndex: 10 }}>
            <tr style={{ borderBottom: "1px solid #1f1f23" }}>
              <th onClick={() => handleSort("rank")}  style={{ ...th, width: 45, cursor: "pointer" }}>#{ind("rank")}</th>
              <th onClick={() => handleSort("login")} style={{ ...th, width: 110, textAlign: "left", paddingLeft: 12, cursor: "pointer" }}>LOGIN{ind("login")}</th>
              <th onClick={() => handleSort("level")} style={{ ...th, width: 45, cursor: "pointer" }}>LVL{ind("level")}</th>
              {colGroups.map((g) => (
                <th key={g.label} colSpan={g.slugs.length}
                    style={{ ...th, borderLeft: "1px solid #27272a", color: "#52525b" }}>
                  {g.label}
                </th>
              ))}
              {viewMode === "piscine" && (
                <th onClick={() => handleSort("total")} style={{ ...th, width: 60, borderLeft: "2px solid #27272a", cursor: "pointer" }}>
                  PTS{ind("total")}
                </th>
              )}
              {viewMode === "piscine" && <th style={{ ...th, width: 45 }}>GRD</th>}
            </tr>
            <tr style={{ borderBottom: "2px solid #27272a" }}>
              <th colSpan={3} />
              {slugs.map((slug) => (
                <th key={slug} title={slug}
                    style={{ ...th, width: 36, fontSize: 9, color: "#3f3f46", borderLeft: groupStartSlugs.has(slug) ? "1px solid #27272a" : undefined }}>
                  {slugLabels[slug]}
                </th>
              ))}
              {viewMode === "piscine" && <th colSpan={2} style={{ borderLeft: "2px solid #27272a" }} />}
            </tr>
          </thead>
          <tbody>
            {sortedStudents.map((s) => (
              <StudentRow
                key={s.id}
                student={s}
                slugs={slugs}
                groupStartSlugs={groupStartSlugs}
                viewMode={viewMode}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const th: React.CSSProperties = {
  padding: "6px 3px", textAlign: "center", fontWeight: 600,
  fontSize: 10, letterSpacing: "0.08em", color: "#71717a",
  borderRight: "1px solid #18181b", whiteSpace: "nowrap",
};