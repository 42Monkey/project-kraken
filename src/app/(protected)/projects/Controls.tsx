// src/app/(protected)/projects/Controls.tsx

"use client";

import React from "react";
import { Coalition } from "@prisma/client";
import { ProjectView, CoalitionFilter, BatchMode } from "./types";

interface ProjectsControlsProps {
  viewMode:           ProjectView;
  setViewMode:        (v: ProjectView) => void;
  coalitionFilter:    CoalitionFilter;
  setCoalitionFilter: (v: CoalitionFilter) => void;
  coalitionConfig:    Record<Coalition, { label: string; color: string }>;
  batchMode:          BatchMode;
  setBatchMode:       (v: BatchMode) => void;
  isTutor:            boolean;
}

const btnBase: React.CSSProperties = {
  fontSize: "10px", fontWeight: 600, padding: "0 12px", height: "28px",
  background: "#0c0c0e", border: "1px solid #27272a", color: "#a1a1aa",
  cursor: "pointer", borderRadius: "4px", outline: "none",
  display: "flex", alignItems: "center", textTransform: "uppercase",
  letterSpacing: "0.05em", transition: "all 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)",
};

export function ProjectsControls({
  viewMode,        setViewMode,
  coalitionFilter, setCoalitionFilter,
  coalitionConfig,
  batchMode,       setBatchMode,
  isTutor,
}: ProjectsControlsProps) {

  const cycleViewMode = () => {
    // const seq: ProjectView[] = ["piscine", "core", "outer"];
    const seq: ProjectView[] = ["core", "piscine"];
    setViewMode(seq[(seq.indexOf(viewMode) + 1) % seq.length]);
    setCoalitionFilter("all");
    setBatchMode("current");
  };

  const toggleBatch = () => {
    if (viewMode !== "piscine") return;
    setBatchMode(batchMode === "current" ? "campus" : "current");
  };

  const cycleCoalition = () => {
    const available = viewMode === "core"
      ? [Coalition.NARWHALS, Coalition.DRAGONFLIES, Coalition.CROCODILES]
      : [Coalition.SCORPIONS, Coalition.ELEPHANTS,  Coalition.OCTOPUSES];
    const seq: CoalitionFilter[] = ["all", ...available];
    setCoalitionFilter(seq[(seq.indexOf(coalitionFilter) + 1) % seq.length]);
  };

  const viewColor = viewMode === "piscine" ? "#ffb6c1"
                  : viewMode === "core"    ? "#ADD8E6"
                  : "#FFFED0";

  const activeCoalitionColor = coalitionFilter !== "all"
    ? coalitionConfig[coalitionFilter as Coalition]?.color ?? "#27272a"
    : "#27272a";

  // In piscine: toggle CURRENT ↔ CAMPUS
  // In core: always CAMPUS (static)
  const effectiveBatch  = viewMode === "core" ? "campus" : batchMode;
  const batchLabel      = effectiveBatch === "current" ? "CURRENT" : "CAMPUS";
  const batchColor      = effectiveBatch === "current" ? "#c0c0c0" : "#c0c0c0";

  return (
    <div style={{
      padding: "12px 24px", display: "flex", alignItems: "center",
      justifyContent: "space-between", borderBottom: "1px solid #18181b",
      background: "#09090b",
    }}>

      {/* Left — view mode (only tutors can toggle) */}
      {isTutor ? (
        <button onClick={cycleViewMode} style={{
          ...btnBase,
          borderColor:    `${viewColor}80`,
          color:          viewColor,
          background:     `${viewColor}10`,
          minWidth:       "95px",
          justifyContent: "center",
        }}>
          {viewMode.toUpperCase()}
        </button>
      ) : (
        <span style={{
          ...btnBase,
          borderColor:    `${viewColor}80`,
          color:          viewColor,
          background:     `${viewColor}10`,
          minWidth:       "95px",
          justifyContent: "center",
          cursor:         "default",
        }}>
          {viewMode.toUpperCase()}
        </span>
      )}

      {/* Right — batch + coalition */}
      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>

        <button
          onClick={toggleBatch}
          style={{
            ...btnBase,
            minWidth:       "95px",
            justifyContent: "center",
            cursor:         viewMode === "piscine" ? "pointer" : "default",
            color:          batchColor,
            borderColor:    `${batchColor}80`,
            background:     `${batchColor}10`,
          }}
        >
          {batchLabel}
        </button>

        <button onClick={cycleCoalition} style={{
          ...btnBase,
          borderColor:    coalitionFilter !== "all" ? `${activeCoalitionColor}80` : "#27272a",
          color:          coalitionFilter !== "all" ? activeCoalitionColor        : "#a1a1aa",
          background:     coalitionFilter !== "all" ? `${activeCoalitionColor}10` : "#0c0c0e",
          minWidth:       "110px",
          justifyContent: "center",
        }}>
          {coalitionFilter === "all"
            ? "COALITIONS"
            : coalitionConfig[coalitionFilter as Coalition]?.label.split(" ").pop() ?? "COALITION"}
        </button>

      </div>
    </div>
  );
}