import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuditFlag } from "@prisma/client";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  
  const project_slug = searchParams.get("project_slug");
  const flags = searchParams.getAll("flag");
  const date_from = searchParams.get("date_from");
  const date_to = searchParams.get("date_to");
  const login = searchParams.get("login");
  const view = searchParams.get("view") || "cadet";
  const batchMode = searchParams.get("batch") || "current";

  const isCadet = view === "cadet";
  let currentMonthFilter = process.env.NEXT_PUBLIC_PISCINE_MONTH ?? "march";
  let currentYearFilter = process.env.NEXT_PUBLIC_PISCINE_YEAR ?? "2026";

  if (!isCadet && batchMode === "current") {
    const distinctPools = await prisma.student.findMany({
      where: { pool_month: { not: null }, pool_year: { not: null } },
      select: { pool_month: true, pool_year: true },
      distinct: ['pool_month', 'pool_year'],
    });

    if (distinctPools.length > 0) {
      const sortedPools = distinctPools.sort((a, b) => {
        if (a.pool_year !== b.pool_year) return Number(a.pool_year) - Number(b.pool_year);
        const months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
        return months.indexOf(a.pool_month!.toLowerCase()) - months.indexOf(b.pool_month!.toLowerCase());
      });
      const latest = sortedPools[sortedPools.length - 1];
      currentMonthFilter = latest.pool_month!;
      currentYearFilter = latest.pool_year!;
    }
  }

  const batchFilter = (!isCadet && batchMode === "current")
    ? { pool_month: currentMonthFilter, pool_year: currentYearFilter }
    : {};

  const baseWhere = { is_cadet: isCadet, status: "ACTIVE", ...batchFilter };

  let begin_at: any = {};
  if (date_from) {
    begin_at.gte = new Date(date_from);
  } else {
    // Default 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    begin_at.gte = thirtyDaysAgo;
  }
  if (date_to) {
    begin_at.lte = new Date(date_to);
  }

  let where: any = { begin_at, evaluatee: baseWhere };
  
  if (project_slug && project_slug !== "all") {
    where.project_slug = project_slug;
  }
  
  if (flags && flags.length > 0 && !flags.includes("all")) {
    where.flag = { in: flags as AuditFlag[] };
  }
  
  if (login) {
    where.OR = [
      { evaluator: { login: { contains: login, mode: 'insensitive' } } },
      { evaluatee: { login: { contains: login, mode: 'insensitive' } } }
    ];
  }

  const scaleTeams = await prisma.scaleTeam.findMany({
    where,
    select: {
      id: true,
      project_slug: true,
      final_mark: true,
      flag: true,
      begin_at: true,
      evaluator: {
        select: {
          id: true,
          login: true,
          display_name: true,
          image_url: true,
          coalition_cadet: true,
          coalition_piscine: true,
          is_cadet: true
        }
      },
      evaluatee: {
        select: {
          id: true,
          login: true,
          display_name: true,
          image_url: true,
          coalition_cadet: true,
          coalition_piscine: true,
          is_cadet: true
        }
      }
    },
    orderBy: { begin_at: 'desc' }
  });

  const nodesMap = new Map<number, any>();
  const edges: any[] = [];
  const projectSet = new Set<string>();

  const addNode = (student: any, isEvaluator: boolean) => {
    if (!nodesMap.has(student.id)) {
      nodesMap.set(student.id, {
        id: student.id,
        login: student.login,
        display_name: student.display_name,
        image_url: student.image_url,
        coalition: student.is_cadet ? student.coalition_cadet : student.coalition_piscine,
        evaluated: new Set<number>(), // distinct evaluatees for this evaluator
        role: "evaluatee" // default, will be upgraded
      });
    }
    const node = nodesMap.get(student.id);
    if (isEvaluator) {
      if (node.role === "evaluatee") node.role = "evaluator";
    }
    return node;
  };

  for (const st of scaleTeams) {
    const evaluatorNode = addNode(st.evaluator, true);
    addNode(st.evaluatee, false);

    evaluatorNode.evaluated.add(st.evaluatee.id);
    projectSet.add(st.project_slug);

    edges.push({
      id: st.id,
      from_id: st.evaluator.id,
      from_login: st.evaluator.login,
      to_id: st.evaluatee.id,
      to_login: st.evaluatee.login,
      project_slug: st.project_slug,
      final_mark: st.final_mark,
      flag: st.flag,
      begin_at: st.begin_at.toISOString()
    });
  }

  let sharedEvaluatorCount = 0;
  const nodes = Array.from(nodesMap.values()).map(node => {
    if (node.evaluated.size >= 2) {
      node.role = "shared_evaluator";
      sharedEvaluatorCount++;
    }
    const { evaluated, ...rest } = node;
    return rest;
  });

  const edgeSet = new Set(edges.map(e => `${e.from_id}->${e.to_id}`));
  const adjMap = new Map<number, Set<number>>();
  nodes.forEach(n => adjMap.set(n.id, new Set()));
  edges.forEach(e => { adjMap.get(e.from_id)?.add(e.to_id); });

  const userRankings = nodes.map(node => {
    const given = edges.filter(e => e.from_id === node.id);
    const received = edges.filter(e => e.to_id === node.id);

    const outEdges = given.length;
    const reciprocated = given.filter(e => edgeSet.has(`${e.to_id}->${e.from_id}`)).length;
    const reciprocity = outEdges > 0 ? reciprocated / outEdges : 0;

    const outN = adjMap.get(node.id) || new Set();
    const inN = new Set<number>();
    edges.forEach(e => { if (e.to_id === node.id) inN.add(e.from_id); });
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

  return NextResponse.json({
    nodes,
    edges,
    userRankings,
    meta: {
      total_evals: edges.length,
      shared_evaluator_count: sharedEvaluatorCount,
      projects: Array.from(projectSet).sort()
    }
  });
}
