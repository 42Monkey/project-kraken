"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import dynamic from "next/dynamic";


const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

type NodeRole = "evaluatee" | "evaluator" | "shared_evaluator";

interface Node {
  id: number;
  login: string;
  display_name: string | null;
  image_url: string | null;
  coalition: string | null;
  role: NodeRole;
}

interface Edge {
  id: number;
  from_id: number;
  from_login: string;
  to_id: number;
  to_login: string;
  project_slug: string;
  final_mark: number | null;
  flag: string;
  begin_at: string;
}

interface GraphData {
  nodes: Node[];
  edges: Edge[];
  meta: {
    total_evals: number;
    shared_evaluator_count: number;
    projects: string[];
  };
}

interface UserRanking {
  id: number;
  login: string;
  role: NodeRole;
  evalsGiven: number;
  evalsReceived: number;
  reciprocity: number;
  clustering: number;
  transitivity: number;
  riskScore: number;
}

type SortKey = "riskScore" | "reciprocity" | "clustering" | "transitivity" | "evalsGiven" | "evalsReceived";

export default function EvaluationGraph() {
  const fgRef = useRef<any>();
  const [hasZoomed, setHasZoomed] = useState(false);
  const [data, setData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"network" | "metrics">("network");
  const [sortKey, setSortKey] = useState<SortKey>("riskScore");
  const [sortAsc, setSortAsc] = useState(false);

  const [projectSlug, setProjectSlug] = useState("all");
  const [flags, setFlags] = useState<string[]>([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loginSearch, setLoginSearch] = useState("");
  const [debouncedLogin, setDebouncedLogin] = useState("");

  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);

  // Debounce login search
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedLogin(loginSearch), 300);
    return () => clearTimeout(handler);
  }, [loginSearch]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (projectSlug && projectSlug !== "all") params.append("project_slug", projectSlug);
    if (debouncedLogin) params.append("login", debouncedLogin);
    if (dateFrom) params.append("date_from", dateFrom);
    if (dateTo) params.append("date_to", dateTo);
    flags.forEach(f => params.append("flag", f));

    try {
      const res = await fetch(`/api/eval-graph?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setHasZoomed(false);
        if (selectedNodeId && !json.nodes.find((n: Node) => n.id === selectedNodeId)) {
          setSelectedNodeId(null);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [projectSlug, flags, dateFrom, dateTo, debouncedLogin]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (tab === "network" && fgRef.current) {
      fgRef.current.d3Force('charge').strength(-1500);
      if (fgRef.current.d3Force('link')) {
        fgRef.current.d3Force('link').distance(200);
      }
    }
  }, [tab, data]);

  useEffect(() => {
    if (tab === "network" && fgRef.current && data && data.nodes.length > 0 && !hasZoomed) {
      const timer = setTimeout(() => {
        if (fgRef.current) {
          fgRef.current.zoomToFit(0, 60);
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [tab, data, hasZoomed]);

  const resetFilters = () => {
    setProjectSlug("all");
    setFlags([]);
    setDateFrom("");
    setDateTo("");
    setLoginSearch("");
  };

  const selectedNode = useMemo(() => {
    if (!selectedNodeId || !data) return null;
    return data.nodes.find(n => n.id === selectedNodeId) || null;
  }, [selectedNodeId, data]);

  const graphData = useMemo(() => {
    if (!data) return { nodes: [], links: [] };
    const links = data.edges.map(e => ({
      source: e.from_id,
      target: e.to_id,
      label: e.final_mark?.toString() || "N/A",
      project_slug: e.project_slug,
      flag: e.flag,
      id: e.id,
      from_login: e.from_login,
      to_login: e.to_login
    }));
    return { nodes: [...data.nodes], links };
  }, [data]);

  const nodeProjectMap = useMemo(() => {
    if (!data) return new Map<number, string>();
    const map = new Map<number, string>();
    data.edges.forEach(e => {
      if (!map.has(e.from_id)) map.set(e.from_id, e.project_slug);
      if (!map.has(e.to_id)) map.set(e.to_id, e.project_slug);
    });
    return map;
  }, [data]);

  const projectColors = useMemo(() => {
    const colors = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];
    const map = new Map<string, string>();
    data?.meta.projects.forEach((p, i) => map.set(p, colors[i % colors.length]));
    return map;
  }, [data?.meta.projects]);

  const highlightedNodes = useMemo(() => {
    const set = new Set<number>();
    if (selectedNodeId && data) {
      set.add(selectedNodeId);
      data.edges.forEach(e => {
        if (e.from_id === selectedNodeId) set.add(e.to_id);
        if (e.to_id === selectedNodeId) set.add(e.from_id);
      });
    }
    return set;
  }, [selectedNodeId, data]);

  // Per-user ranking metrics
  const userRankings = useMemo((): UserRanking[] => {
    if (!data || data.edges.length === 0) return [];

    const edgeSet = new Set(data.edges.map(e => `${e.from_id}->${e.to_id}`));
    const adjMap = new Map<number, Set<number>>();
    data.nodes.forEach(n => adjMap.set(n.id, new Set()));
    data.edges.forEach(e => { adjMap.get(e.from_id)?.add(e.to_id); });

    return data.nodes.map(node => {
      const given = data.edges.filter(e => e.from_id === node.id);
      const received = data.edges.filter(e => e.to_id === node.id);

      // Per-user reciprocity: of this user's outgoing edges, how many are reciprocated?
      const outEdges = given.length;
      const reciprocated = given.filter(e => edgeSet.has(`${e.to_id}->${e.from_id}`)).length;
      const reciprocity = outEdges > 0 ? reciprocated / outEdges : 0;

      // Per-user clustering coefficient
      const outN = adjMap.get(node.id) || new Set();
      const inN = new Set<number>();
      data.edges.forEach(e => { if (e.to_id === node.id) inN.add(e.from_id); });
      const neighbors = new Set([...outN, ...inN]);
      const k = neighbors.size;
      let clustering = 0;
      if (k >= 2) {
        let links = 0;
        const nArr = Array.from(neighbors);
        for (let i = 0; i < nArr.length; i++) {
          for (let j = 0; j < nArr.length; j++) {
            if (i !== j && adjMap.get(nArr[i])?.has(nArr[j])) links++;
          }
        }
        clustering = links / (k * (k - 1));
      }

      // Per-user transitivity: of paths A->B->C through this node, how many A->C exist?
      let closedTriples = 0;
      let totalTriples = 0;
      given.forEach(ab => {
        const bNeighbors = adjMap.get(ab.to_id);
        if (bNeighbors) {
          bNeighbors.forEach(c => {
            if (c !== node.id) {
              totalTriples++;
              if (adjMap.get(node.id)?.has(c)) closedTriples++;
            }
          });
        }
      });
      const transitivity = totalTriples > 0 ? closedTriples / totalTriples : 0;

      // Composite risk score (0-100): weighted combination
      const riskScore = Math.min(100, Math.round(
        (reciprocity * 35) + (clustering * 35) + (transitivity * 30)
      ) * 100 / 100);

      return {
        id: node.id,
        login: node.login,
        role: node.role,
        evalsGiven: given.length,
        evalsReceived: received.length,
        reciprocity,
        clustering,
        transitivity,
        riskScore,
      };
    }).filter(u => u.evalsGiven > 0 || u.evalsReceived > 0);
  }, [data]);

  const sortedRankings = useMemo(() => {
    const sorted = [...userRankings].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortAsc ? diff : -diff;
    });
    return sorted;
  }, [userRankings, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) { setSortAsc(!sortAsc); }
    else { setSortKey(key); setSortAsc(false); }
  };


  return (
    <div>
      {/* Header */}
      <div style={{ padding: "0 24px", marginBottom: 20 }}>
        <h2 style={{ fontSize: 14, fontWeight: 700, letterSpacing: "0.1em", color: "#e4e4e7", margin: "0 0 8px 0" }}>EVALUATION GRAPH</h2>
        <p style={{ fontSize: 10, color: "#71717a", margin: 0, letterSpacing: "0.05em" }}>
          Visualise evaluation relationships and detect circulation patterns between the same group of students.
        </p>
      </div>

      {/* Filter Bar */}
      <div style={{
        padding: "10px 24px", display: "flex", alignItems: "center", gap: 10,
        borderBottom: "1px solid #141418", background: "#09090b", flexWrap: "wrap",
      }}>
        <select
          value={projectSlug}
          onChange={e => setProjectSlug(e.target.value)}
          style={{ fontSize: 9, fontWeight: 700, padding: "5px 10px", background: "#0c0c0e", border: "1px solid #27272a", color: "#71717a", outline: "none", fontFamily: "monospace" }}
        >
          <option value="all">ALL PROJECTS</option>
          {data?.meta.projects.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
        </select>

        <input
          placeholder="search login..."
          value={loginSearch}
          onChange={(e) => setLoginSearch(e.target.value)}
          style={{ fontSize: 10, padding: "5px 10px", border: "1px solid #27272a", background: "#111", color: "#e4e4e7", outline: "none", width: 150, fontFamily: "monospace" }}
        />

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={{ fontSize: 9, padding: "4px 8px", background: "#0c0c0e", border: "1px solid #27272a", color: "#71717a", outline: "none", fontFamily: "monospace", colorScheme: "dark" }} />
          <span style={{ color: "#52525b", fontSize: 9 }}>TO</span>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={{ fontSize: 9, padding: "4px 8px", background: "#0c0c0e", border: "1px solid #27272a", color: "#71717a", outline: "none", fontFamily: "monospace", colorScheme: "dark" }} />
        </div>

        <button onClick={resetFilters} style={{ fontSize: 9, fontWeight: 700, padding: "5px 10px", background: "transparent", border: "1px solid #27272a", color: "#ef4444", cursor: "pointer", letterSpacing: "0.1em", fontFamily: "monospace" }}>
          RESET
        </button>

        {loading && <span style={{ fontSize: 9, color: "#3b82f6", marginLeft: "auto" }}>LOADING...</span>}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid #141418", background: "#090909" }}>
        <button 
          onClick={() => setTab("network")}
          style={{ padding: "12px 24px", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", background: tab === "network" ? "#141418" : "transparent", color: tab === "network" ? "#e4e4e7" : "#52525b", border: "none", borderTop: `2px solid ${tab === "network" ? "#3b82f6" : "transparent"}`, cursor: "pointer", fontFamily: "monospace" }}
        >
          NETWORK GRAPH
        </button>
        <button 
          onClick={() => { setTab("metrics"); setSelectedNodeId(null); }}
          style={{ padding: "12px 24px", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", background: tab === "metrics" ? "#141418" : "transparent", color: tab === "metrics" ? "#e4e4e7" : "#52525b", border: "none", borderTop: `2px solid ${tab === "metrics" ? "#a855f7" : "transparent"}`, cursor: "pointer", fontFamily: "monospace" }}
        >
          GRAPH METRICS
        </button>
      </div>

      {/* Tab Content */}
      <div style={{ position: "relative", height: 750, background: "#000", overflow: "hidden" }}>
        {tab === "network" && (
          <ForceGraph2D
            graphData={graphData}
            dagMode="lr"
            dagLevelDistance={300}
            nodeId="id"
            nodeLabel="login"
            nodeRelSize={1}
            nodeVal={(node: any) => node.role === "shared_evaluator" ? 8 : 5}
            nodeColor={(node: any) => {
              if (selectedNodeId && !highlightedNodes.has(node.id)) return "rgba(100, 100, 100, 0.2)";
              if (node.role === "shared_evaluator") return "#f59e0b";
              if (node.role === "evaluator") return "#818cf8";
              return "#10b981";
            }}
            linkColor={(link: any) => {
              if (selectedNodeId && link.source.id !== selectedNodeId && link.target.id !== selectedNodeId) return "rgba(100, 100, 100, 0.2)";
              return projectColors.get(link.project_slug) || "#52525b";
            }}
            linkWidth={(link: any) => selectedNodeId && (link.source.id === selectedNodeId || link.target.id === selectedNodeId) ? 2 : 1}
            linkLineDash={(link: any) => link.source?.role === "shared_evaluator" ? [5, 5] : null}
            linkDirectionalArrowLength={3.5}
            linkDirectionalArrowRelPos={1}
            onNodeClick={(node) => setSelectedNodeId(node.id as number)}
            onBackgroundClick={() => setSelectedNodeId(null)}
            ref={fgRef}
            onEngineStop={() => {
              if (!hasZoomed && fgRef.current) {
                fgRef.current.zoomToFit(200, 60);
                setHasZoomed(true);
              }
            }}
            cooldownTicks={100}
            nodeCanvasObject={(node: any, ctx, globalScale) => {
              const label = node.login;
              const fontSize = 12 / globalScale;
              ctx.font = `bold ${fontSize}px monospace`;
              const textWidth = ctx.measureText(label).width;
              const padding = 8 / globalScale;
              const radius = Math.max(textWidth / 2 + padding, 16 / globalScale);

              const isDimmed = selectedNodeId && !highlightedNodes.has(node.id);
              const nodeColor = isDimmed
                ? 'rgba(100, 100, 100, 0.2)'
                : node.role === "shared_evaluator" ? "#f59e0b" : node.role === "evaluator" ? "#818cf8" : "#10b981";

              // Draw circle
              ctx.beginPath();
              ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI, false);
              ctx.fillStyle = nodeColor;
              ctx.fill();

              // Draw login label inside circle
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = isDimmed ? 'rgba(255, 255, 255, 0.1)' : '#09090b';
              ctx.fillText(label, node.x, node.y);

              // Draw project label badge below the node
              const project = nodeProjectMap.get(node.id);
              if (project) {
                const badgeFontSize = 10 / globalScale;
                ctx.font = `bold ${badgeFontSize}px monospace`;
                const projLabel = project.length > 10 ? project.slice(0, 8) + '...' : project;
                const projTextWidth = ctx.measureText(projLabel).width;
                const badgePadX = 6 / globalScale;
                const badgePadY = 3 / globalScale;
                const badgeW = projTextWidth + badgePadX * 2;
                const badgeH = badgeFontSize + badgePadY * 2;
                const badgeY = node.y + radius + 6 / globalScale;
                const badgeRadius = 3 / globalScale;

                // Badge background
                const badgeColor = isDimmed
                  ? 'rgba(40, 40, 40, 0.3)'
                  : node.role === "shared_evaluator" ? "rgba(245, 158, 11, 0.15)" : node.role === "evaluator" ? "rgba(129, 140, 248, 0.15)" : "rgba(16, 185, 129, 0.15)";
                ctx.fillStyle = badgeColor;
                ctx.beginPath();
                ctx.roundRect(node.x - badgeW / 2, badgeY, badgeW, badgeH, badgeRadius);
                ctx.fill();

                // Badge text
                ctx.fillStyle = isDimmed ? 'rgba(255, 255, 255, 0.1)' : nodeColor;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(projLabel, node.x, badgeY + badgeH / 2);
              }

              node.__radius = radius;
            }}
            nodePointerAreaPaint={(node: any, color, ctx) => {
              ctx.fillStyle = color;
              ctx.beginPath();
              ctx.arc(node.x, node.y, (node.__radius || 10) + 5, 0, 2 * Math.PI, false);
              ctx.fill();
            }}
          />
        )}

        {/* Network Graph Legend */}
        {tab === "network" && (
          <div style={{
            position: "absolute", bottom: 16, left: 16, zIndex: 10,
            background: "rgba(9, 9, 11, 0.9)", border: "1px solid #27272a",
            borderRadius: 8, padding: "14px 18px", maxWidth: 280,
            backdropFilter: "blur(8px)",
          }}>
            <h4 style={{ margin: "0 0 10px 0", fontSize: 9, fontWeight: 700, letterSpacing: "0.15em", color: "#71717a" }}>HOW TO READ</h4>

            {/* Node types */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#10b981", flexShrink: 0 }} />
                <span style={{ fontSize: 9, color: "#a1a1aa" }}>Evaluatee — student being evaluated</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#818cf8", flexShrink: 0 }} />
                <span style={{ fontSize: 9, color: "#a1a1aa" }}>Evaluator — evaluates only this student</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#f59e0b", flexShrink: 0 }} />
                <span style={{ fontSize: 9, color: "#a1a1aa" }}>Shared Evaluator — evaluates multiple students</span>
              </div>
            </div>

            {/* Edge types */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12, paddingTop: 8, borderTop: "1px solid #1e1e22" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <svg width="24" height="6" style={{ flexShrink: 0 }}><line x1="0" y1="3" x2="24" y2="3" stroke="#818cf8" strokeWidth="1.5" /><polygon points="20,0 24,3 20,6" fill="#818cf8" /></svg>
                <span style={{ fontSize: 9, color: "#a1a1aa" }}>Solid arrow — direct evaluation</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <svg width="24" height="6" style={{ flexShrink: 0 }}><line x1="0" y1="3" x2="24" y2="3" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4 3" /><polygon points="20,0 24,3 20,6" fill="#f59e0b" /></svg>
                <span style={{ fontSize: 9, color: "#a1a1aa" }}>Dashed arrow — shared evaluator link</span>
              </div>
            </div>

            {/* Project colors */}
            {data && data.meta.projects.length > 0 && (
              <div style={{ paddingTop: 8, borderTop: "1px solid #1e1e22" }}>
                <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.1em", color: "#52525b", display: "block", marginBottom: 6 }}>EDGE COLOR = PROJECT</span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {data.meta.projects.map(p => (
                    <div key={p} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ width: 8, height: 8, borderRadius: 2, background: projectColors.get(p) || "#52525b", flexShrink: 0 }} />
                      <span style={{ fontSize: 8, color: "#a1a1aa" }}>{p}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Interaction hint */}
            <div style={{ marginTop: 10, paddingTop: 8, borderTop: "1px solid #1e1e22", fontSize: 8, color: "#52525b", lineHeight: 1.5 }}>
              Click a node to highlight its connections. Click background to deselect. Scroll to zoom, drag to pan.
            </div>
          </div>
        )}

        {tab === "metrics" && data && (() => {
          const riskColor = (v: number) => v > 40 ? "#ef4444" : v > 20 ? "#f59e0b" : "#10b981";
          const pctBar = (v: number, color: string) => (
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 32, fontSize: 10, fontFamily: "monospace", color, textAlign: "right" as const }}>{Math.round(v * 100)}%</span>
              <div style={{ flex: 1, height: 6, background: "#18181b", borderRadius: 3, overflow: "hidden", minWidth: 40 }}>
                <div style={{ height: "100%", width: `${Math.round(v * 100)}%`, background: color, borderRadius: 3 }} />
              </div>
            </div>
          );
          const sortArrow = (key: SortKey) => sortKey === key ? (sortAsc ? " ↑" : " ↓") : "";
          const thStyle = (key: SortKey): React.CSSProperties => ({
            padding: "10px 8px", fontSize: 8, fontWeight: 700, letterSpacing: "0.1em",
            color: sortKey === key ? "#e4e4e7" : "#52525b", textAlign: "left" as const,
            cursor: "pointer", userSelect: "none" as const, borderBottom: "1px solid #1e1e22",
            whiteSpace: "nowrap" as const, background: sortKey === key ? "#141418" : "transparent",
          });
          const tdStyle: React.CSSProperties = {
            padding: "8px 8px", fontSize: 10, color: "#a1a1aa", borderBottom: "1px solid #0e0e10",
            fontFamily: "monospace", whiteSpace: "nowrap" as const,
          };
          return (
          <div style={{ height: "100%", padding: 24, display: "flex", flexDirection: "column", gap: 16, overflowY: "auto" }}>
            <div style={{ background: "rgba(9, 9, 11, 0.85)", border: "1px solid #27272a", borderRadius: 8, padding: "14px 18px" }}>
              <h4 style={{ margin: "0 0 8px 0", fontSize: 9, fontWeight: 700, letterSpacing: "0.15em", color: "#71717a" }}>USER RISK RANKING</h4>
              <p style={{ margin: "0 0 14px 0", fontSize: 9, color: "#52525b", lineHeight: 1.6 }}>
                Each user is scored individually. Click column headers to sort. Higher risk scores may indicate evaluation circulation.
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
                <div style={{ padding: "10px 12px", background: "#0c0c0e", borderRadius: 6, borderLeft: "3px solid #818cf8" }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: "#818cf8", marginBottom: 4, letterSpacing: "0.05em" }}>RECIPROCITY</div>
                  <div style={{ fontSize: 9, color: "#a1a1aa", lineHeight: 1.5 }}>
                    &ldquo;Do they evaluate each other back?&rdquo; — If student A evaluates student B, and B also evaluates A, that{"'"}s a reciprocal pair. A high rate means many of this user{"'"}s evaluations are mutual.
                  </div>
                </div>
                <div style={{ padding: "10px 12px", background: "#0c0c0e", borderRadius: 6, borderLeft: "3px solid #a855f7" }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: "#a855f7", marginBottom: 4, letterSpacing: "0.05em" }}>CLUSTERING</div>
                  <div style={{ fontSize: 9, color: "#a1a1aa", lineHeight: 1.5 }}>
                    &ldquo;Are their peers all connected too?&rdquo; — Measures how many of this user{"'"}s evaluators/evaluatees also evaluate one another. High clustering = a tight clique that only evaluates within itself.
                  </div>
                </div>
                <div style={{ padding: "10px 12px", background: "#0c0c0e", borderRadius: 6, borderLeft: "3px solid #14b8a6" }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: "#14b8a6", marginBottom: 4, letterSpacing: "0.05em" }}>TRANSITIVITY</div>
                  <div style={{ fontSize: 9, color: "#a1a1aa", lineHeight: 1.5 }}>
                    &ldquo;Do they close the loop?&rdquo; — If this user evaluates B, and B evaluates C, does this user also evaluate C? High transitivity suggests evaluations follow a chain pattern.
                  </div>
                </div>
                <div style={{ padding: "10px 12px", background: "#0c0c0e", borderRadius: 6, borderLeft: "3px solid #f59e0b" }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: "#f59e0b", marginBottom: 4, letterSpacing: "0.05em" }}>RISK SCORE</div>
                  <div style={{ fontSize: 9, color: "#a1a1aa", lineHeight: 1.5 }}>
                    A composite of all three metrics (35% reciprocity + 35% clustering + 30% transitivity). Scores above 40 are flagged as high risk for potential eval farming.
                  </div>
                </div>
              </div>
            </div>
            <div style={{ background: "#0c0c0e", border: "1px solid #1e1e22", borderRadius: 10, overflow: "hidden" }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
                  <thead>
                    <tr>
                      <th style={{ ...thStyle("riskScore"), width: 36, textAlign: "center" as const, cursor: "default" }}>#</th>
                      <th style={{ ...thStyle("riskScore"), width: 120, cursor: "default" }}>LOGIN</th>
                      <th style={{ ...thStyle("riskScore"), width: 90, cursor: "default" }}>ROLE</th>
                      <th style={thStyle("evalsGiven")} onClick={() => handleSort("evalsGiven")}>GIVEN{sortArrow("evalsGiven")}</th>
                      <th style={thStyle("evalsReceived")} onClick={() => handleSort("evalsReceived")}>RECV{sortArrow("evalsReceived")}</th>
                      <th style={thStyle("reciprocity")} onClick={() => handleSort("reciprocity")}>RECIPROCITY{sortArrow("reciprocity")}</th>
                      <th style={thStyle("clustering")} onClick={() => handleSort("clustering")}>CLUSTERING{sortArrow("clustering")}</th>
                      <th style={thStyle("transitivity")} onClick={() => handleSort("transitivity")}>TRANSITIVITY{sortArrow("transitivity")}</th>
                      <th style={thStyle("riskScore")} onClick={() => handleSort("riskScore")}>RISK{sortArrow("riskScore")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedRankings.map((u, i) => {
                      const rc = riskColor(u.riskScore);
                      const roleBg = u.role === "shared_evaluator" ? "#f59e0b" : u.role === "evaluator" ? "#818cf8" : "#10b981";
                      return (
                        <tr key={u.id} style={{ background: i % 2 === 0 ? "transparent" : "#0a0a0c" }}>
                          <td style={{ ...tdStyle, textAlign: "center" as const, color: "#52525b", fontSize: 9 }}>{i + 1}</td>
                          <td style={{ ...tdStyle, color: "#e4e4e7", fontWeight: 700 }}>{u.login}</td>
                          <td style={tdStyle}>
                            <span style={{ padding: "2px 6px", borderRadius: 4, fontSize: 8, fontWeight: 700, background: `${roleBg}20`, color: roleBg, letterSpacing: "0.05em" }}>
                              {u.role.replace("_", " ").toUpperCase()}
                            </span>
                          </td>
                          <td style={tdStyle}>{u.evalsGiven}</td>
                          <td style={tdStyle}>{u.evalsReceived}</td>
                          <td style={tdStyle}>{pctBar(u.reciprocity, riskColor(Math.round(u.reciprocity * 100)))}</td>
                          <td style={tdStyle}>{pctBar(u.clustering, riskColor(Math.round(u.clustering * 100)))}</td>
                          <td style={tdStyle}>{pctBar(u.transitivity, riskColor(Math.round(u.transitivity * 100)))}</td>
                          <td style={tdStyle}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span style={{ fontSize: 12, fontWeight: 800, color: rc, minWidth: 24 }}>{u.riskScore}</span>
                              <div style={{ flex: 1, height: 6, background: "#18181b", borderRadius: 3, overflow: "hidden", minWidth: 40 }}>
                                <div style={{ height: "100%", width: `${u.riskScore}%`, background: rc, borderRadius: 3 }} />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {sortedRankings.length === 0 && (
                <div style={{ padding: 40, textAlign: "center", color: "#52525b", fontSize: 10, letterSpacing: "0.2em" }}>NO EVALUATION DATA</div>
              )}
            </div>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", padding: "0 4px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 8, color: "#52525b" }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: "#10b981" }} /> LOW (≤20)
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 8, color: "#52525b" }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: "#f59e0b" }} /> MEDIUM (21-40)
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 8, color: "#52525b" }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: "#ef4444" }} /> HIGH (&gt;40)
              </div>
            </div>
          </div>
          );
        })()}

        {/* Side Panel */}
        {selectedNode && (
          <div style={{
            position: "absolute", top: 0, right: 0, bottom: 0, width: 320,
            background: "#09090b", borderLeft: "1px solid #27272a",
            boxShadow: "-4px 0 16px rgba(0,0,0,0.5)", zIndex: 10,
            display: "flex", flexDirection: "column"
          }}>
            <div style={{ padding: 16, borderBottom: "1px solid #27272a", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ display: "flex", gap: 12 }}>
                <div style={{ width: 48, height: 48, borderRadius: 8, background: "#18181b", overflow: "hidden" }}>
                  {selectedNode.image_url && <img src={selectedNode.image_url} alt={selectedNode.login} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                </div>
                <div>
                  <h3 style={{ margin: 0, color: "#e4e4e7", fontSize: 14, fontWeight: 700 }}>{selectedNode.login}</h3>
                  <p style={{ margin: 0, color: "#a1a1aa", fontSize: 10 }}>{selectedNode.display_name}</p>
                  {selectedNode.coalition && (
                    <span style={{ display: "inline-block", marginTop: 4, padding: "2px 6px", background: "#18181b", borderRadius: 4, fontSize: 9, color: "#d4d4d8", fontWeight: 700 }}>
                      {selectedNode.coalition.toUpperCase()}
                    </span>
                  )}
                  <span style={{ display: "inline-block", marginTop: 4, marginLeft: 4, padding: "2px 6px", background: selectedNode.role === "shared_evaluator" ? "#fef3c7" : selectedNode.role === "evaluator" ? "#e0e7ff" : "#d1fae5", borderRadius: 4, fontSize: 9, color: selectedNode.role === "shared_evaluator" ? "#92400e" : selectedNode.role === "evaluator" ? "#3730a3" : "#065f46", fontWeight: 700 }}>
                    {selectedNode.role.replace("_", " ").toUpperCase()}
                  </span>
                </div>
              </div>
              <button onClick={() => setSelectedNodeId(null)} style={{ background: "transparent", border: "none", color: "#a1a1aa", cursor: "pointer", fontSize: 18, padding: 4 }}>
                ×
              </button>
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
              {data && (
                <>
                  <div style={{ marginBottom: 24 }}>
                    <h4 style={{ margin: "0 0 12px 0", fontSize: 10, letterSpacing: "0.1em", color: "#71717a" }}>EVALUATIONS GIVEN</h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {data.edges.filter(e => e.from_id === selectedNode.id).map(e => (
                        <div key={`given-${e.id}`} style={{ padding: 10, background: "#18181b", borderRadius: 6, fontSize: 10, borderLeft: `2px solid ${projectColors.get(e.project_slug) || "#52525b"}` }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                            <span style={{ color: "#e4e4e7", fontWeight: 700 }}>{e.to_login}</span>
                            <span style={{ color: e.final_mark && e.final_mark >= 100 ? "#10b981" : e.final_mark === 0 ? "#ef4444" : "#e4e4e7" }}>{e.final_mark ?? "-"}</span>
                          </div>
                          <div style={{ color: "#a1a1aa", display: "flex", justifyContent: "space-between" }}>
                            <span>{e.project_slug}</span>
                            <span>{e.flag}</span>
                          </div>
                        </div>
                      ))}
                      {data.edges.filter(e => e.from_id === selectedNode.id).length === 0 && <span style={{ fontSize: 10, color: "#52525b" }}>None</span>}
                    </div>
                  </div>

                  <div>
                    <h4 style={{ margin: "0 0 12px 0", fontSize: 10, letterSpacing: "0.1em", color: "#71717a" }}>EVALUATIONS RECEIVED</h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {data.edges.filter(e => e.to_id === selectedNode.id).map(e => (
                        <div key={`received-${e.id}`} style={{ padding: 10, background: "#18181b", borderRadius: 6, fontSize: 10, borderLeft: `2px solid ${projectColors.get(e.project_slug) || "#52525b"}` }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                            <span style={{ color: "#e4e4e7", fontWeight: 700 }}>{e.from_login}</span>
                            <span style={{ color: e.final_mark && e.final_mark >= 100 ? "#10b981" : e.final_mark === 0 ? "#ef4444" : "#e4e4e7" }}>{e.final_mark ?? "-"}</span>
                          </div>
                          <div style={{ color: "#a1a1aa", display: "flex", justifyContent: "space-between" }}>
                            <span>{e.project_slug}</span>
                            <span>{e.flag}</span>
                          </div>
                        </div>
                      ))}
                      {data.edges.filter(e => e.to_id === selectedNode.id).length === 0 && <span style={{ fontSize: 10, color: "#52525b" }}>None</span>}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
