// src/app/(protected)/audit/Controls.tsx
"use client";
import React from "react";
import { AuditFlag } from "@prisma/client";
import { FlagFilter, DateRange, FLAG_COLORS } from "./types";

interface AuditControlsProps {
  flagFilter:       FlagFilter;
  setFlagFilter:    (f: FlagFilter) => void;
  dateRange:        DateRange;
  setDateRange:     (d: DateRange) => void;
  search:           string;
  setSearch:        (s: string) => void;
  totalCount:       number;
  filteredCount:    number;
  groupByProject:   boolean;
  setGroupByProject:(v: boolean) => void;
}

const ALL_FLAGS: FlagFilter[] = [
  "all",
  AuditFlag.OUTSTANDING, AuditFlag.OK,
  AuditFlag.CHEAT, AuditFlag.CANT_EXPLAIN, AuditFlag.FORBIDDEN_FUNCTION,
  AuditFlag.LEAKS, AuditFlag.CRASH, AuditFlag.INVALID_COMPILATION,
  AuditFlag.INCOMPLETE, AuditFlag.EMPTY, AuditFlag.UNFINISHED,
  AuditFlag.CONCERNING, AuditFlag.OFFENSIVE, AuditFlag.NORME,
];

const DATE_LABELS: Record<DateRange, string> = {
  "24h": "24H", "7d": "7D", "30d": "30D", "all": "ALL",
};

export function AuditControls({
  flagFilter, setFlagFilter,
  dateRange, setDateRange,
  search, setSearch,
  totalCount, filteredCount,
  groupByProject, setGroupByProject,
}: AuditControlsProps) {

  const cycleFlagFilter = () => {
    const idx = ALL_FLAGS.indexOf(flagFilter);
    setFlagFilter(ALL_FLAGS[(idx + 1) % ALL_FLAGS.length]);
  };

  const cycleDateRange = () => {
    const ranges: DateRange[] = ["24h", "7d", "30d", "all"];
    setDateRange(ranges[(ranges.indexOf(dateRange) + 1) % ranges.length]);
  };

  const flagColor = flagFilter !== "all" ? FLAG_COLORS[flagFilter as AuditFlag] : null;

  return (
    <div style={{
      padding: "10px 24px",
      display: "flex",
      alignItems: "center",
      gap: 10,
      borderBottom: "1px solid #18181b",
      background: "#09090b",
      flexWrap: "wrap",
    }}>
      {/* Search */}
      <input
        placeholder="search..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{
          fontSize: 10, padding: "5px 10px",
          border: "1px solid #27272a", background: "#111",
          color: "#e4e4e7", outline: "none", width: 220,
          fontFamily: "monospace",
        }}
      />

      <div style={{ flex: 1 }} />

      {/* Group toggle */}
      <button onClick={() => setGroupByProject(!groupByProject)} style={{
        fontSize: 9, fontWeight: 700, padding: "5px 10px",
        background: groupByProject ? "#3b82f610" : "#0c0c0e",
        border: `1px solid ${groupByProject ? "#3b82f650" : "#27272a"}`,
        color: groupByProject ? "#3b82f6" : "#52525b",
        cursor: "pointer", letterSpacing: "0.1em", fontFamily: "monospace",
      }}>
        {groupByProject ? "GROUPED" : "FLAT"}
      </button>

      {/* Flag filter */}
      <button onClick={cycleFlagFilter} style={{
        fontSize: 9, fontWeight: 700, padding: "5px 10px",
        background: flagColor ? flagColor.bg : "#0c0c0e",
        border: `1px solid ${flagColor ? flagColor.border : "#27272a"}`,
        color: flagColor ? flagColor.text : "#71717a",
        cursor: "pointer", letterSpacing: "0.1em", fontFamily: "monospace",
        minWidth: 90, textAlign: "center",
      }}>
        {flagFilter === "all" ? "ALL FLAGS" : FLAG_COLORS[flagFilter as AuditFlag].label.toUpperCase()}
      </button>

      {/* Date range */}
      <button onClick={cycleDateRange} style={{
        fontSize: 9, fontWeight: 700, padding: "5px 10px",
        background: "#0c0c0e", border: "1px solid #27272a",
        color: "#71717a", cursor: "pointer",
        letterSpacing: "0.1em", fontFamily: "monospace",
      }}>
        {DATE_LABELS[dateRange]}
      </button>

      {/* Count */}
      <span style={{ fontSize: 9, color: "#3f3f46", letterSpacing: "0.05em" }}>
        <span style={{ color: "#71717a" }}>{filteredCount}</span>
        {filteredCount !== totalCount && <span style={{ color: "#3f3f46" }}> / {totalCount}</span>}
      </span>
    </div>
  );
}