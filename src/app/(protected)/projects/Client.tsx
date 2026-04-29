"use client";

import { useState, useMemo, useEffect } from "react";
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
  const [sort, setSort] = useState<SortConfig>({ key: "level", direction: "desc" });

  useEffect(() => {
    const params = new URLSearchParams();
    if (viewMode !== "core")    params.set("view",      viewMode);
    if (coalitionFilter !== "all") params.set("coalition", coalitionFilter);
    if (viewMode === "piscine" && batchMode !== "current") params.set("batch", batchMode);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [viewMode, coalitionFilter, batchMode, pathname, router]);

  const groupStartSlugs = new Set(colGroups.map((g) => g.slugs[0]));

  const effectiveBatch: BatchMode = viewMode === "core" ? "campus" : batchMode;

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      // Batch filter
      if (effectiveBatch === "current") {
        if (
          s.pool_month?.toLowerCase() !== CURRENT_PISCINE_MONTH.toLowerCase() ||
          s.pool_year !== CURRENT_PISCINE_YEAR
        ) return false;
      }

      if (coalitionFilter !== "all" && s.coalition !== coalitionFilter) return false;
      if (search && !s.login.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [students, effectiveBatch, coalitionFilter, search]);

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