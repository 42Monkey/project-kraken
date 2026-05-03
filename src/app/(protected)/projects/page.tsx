// src/app/(protected)/projects/page.tsx

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Coalition } from "@prisma/client";
import ProjectsClient from "./Client";
import { ProjectView, BatchMode } from "./types";
import {
  PISCINE_SHELL, PISCINE_C, PISCINE_RUSH, PISCINE_BSQ, PISCINE_EXAMS, PISCINE_COL_GROUPS,
  ALL_CORE_SLUGS, CORE_COL_GROUPS,
  SLUG_LABEL, GRADE_THRESHOLDS, EXAM_WEIGHTS,
} from "./constants";

const COALITION_CONFIG = {
  NARWHALS: { label: "Network Narwhals", color: "#3b82f6" },
  DRAGONFLIES: { label: "Daemon Dragonflies", color: "#ef4444" },
  CROCODILES: { label: "Compile Crocodiles", color: "#22c55e" },
  ELEPHANTS: { label: "Encryption Elephants", color: "#9ca3af" },
  SCORPIONS: { label: "Segmentation Scorpions", color: "#f59e0b" },
  OCTOPUSES: { label: "Overflow Octopuses", color: "#8b5cf6" },
} as const;

const PISCINE_ALL_SLUGS = [
  ...PISCINE_SHELL, ...PISCINE_C, ...PISCINE_RUSH, ...PISCINE_BSQ, ...PISCINE_EXAMS,
];

const PROJECT_SELECT = {
  slug: true,
  final_mark: true,
  occurrence: true,
  status: true,
  validated: true,
  is_perfect: true,
} as const;

function getGrade(total: number): string {
  return GRADE_THRESHOLDS.find((t) => total >= t.min)?.grade ?? "—";
}

function score(mark: number | null | undefined): number {
  return mark ?? 0;
}

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; coalition?: string; batch?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");

  const isTutor = (session.user as any).isTutor === true;
  const params = await searchParams;
  const viewMode: ProjectView =
    params.view === "piscine" ? "piscine" : "core";

  // Non-tutors can't see piscine data — redirect to core view
  if (viewMode === "piscine" && !isTutor) redirect("/projects?view=core");

  const coalitionFilter = params.coalition as Coalition | undefined;
  const initialBatch: BatchMode = params.batch === "campus" ? "campus" : "current";

  // ── PISCINE ────────────────────────────────────────────────────────────────
  if (viewMode === "piscine") {
    const students = await prisma.student.findMany({
      orderBy: [{ piscine_level: "desc" }],
      select: {
        id: true, login: true, piscine_level: true,
        coalition_piscine: true, pool_month: true, pool_year: true,
        projects: {
          where: { slug: { in: PISCINE_ALL_SLUGS } },
          select: PROJECT_SELECT,
        },
      },
    });

    const currentYear = new Date().getFullYear();
    const ranked = students
      .filter((s) => s.projects.length > 0 || (s.pool_year && parseInt(s.pool_year, 10) >= currentYear))
      .map((s, i) => {
        const pm = new Map(s.projects.map((p) => [p.slug, p]));
        const g = (slug: string) => score(pm.get(slug)?.final_mark);

        const sumProject = PISCINE_C.reduce((acc, slug) => acc + g(slug), 0);
        const groupScore = [...PISCINE_RUSH, ...PISCINE_BSQ].reduce((acc, slug) => acc + g(slug), 0) * 1.5;
        const examScore = Object.entries(EXAM_WEIGHTS).reduce((acc, [slug, w]) => acc + g(slug) * w, 0);
        const shellScore = PISCINE_SHELL.reduce((acc, slug) => acc + g(slug), 0);
        const total = Math.round(sumProject + groupScore + examScore + shellScore);

        return {
          id: s.id,
          login: s.login,
          level: s.piscine_level,
          total,
          grade: getGrade(total),
          coalition: s.coalition_piscine,
          projects: s.projects,
          pool_month: s.pool_month,
          pool_year: s.pool_year,
          rank: i + 1,
        };
      });

    const filtered = coalitionFilter
      ? ranked.filter((s) => s.coalition === coalitionFilter)
      : ranked;

    return (
      <ProjectsClient
        students={filtered}
        slugs={PISCINE_ALL_SLUGS}
        slugLabels={SLUG_LABEL}
        colGroups={PISCINE_COL_GROUPS}
        coalitionConfig={COALITION_CONFIG}
        initialViewMode="piscine"
        initialBatch={initialBatch}
        isTutor={isTutor}
      />
    );
  }

  // ── CORE ───────────────────────────────────────────────────────────────────
  if (viewMode === "core") {
    const students = await prisma.student.findMany({
      where: { is_cadet: true },
      orderBy: [{ cadet_level: "desc" }],
      select: {
        id: true, login: true, cadet_level: true,
        coalition_cadet: true, pool_month: true, pool_year: true,
        projects: {
          where: { slug: { in: ALL_CORE_SLUGS } },
          select: PROJECT_SELECT,
        },
      },
    });

    const currentYear = new Date().getFullYear();
    const ranked = students
      .filter((s) => s.projects.length > 0 || (s.pool_year && parseInt(s.pool_year, 10) >= currentYear))
      .map((s, i) => ({
        id: s.id,
        login: s.login,
        level: s.cadet_level,
        coalition: s.coalition_cadet,
        projects: s.projects,
        pool_month: s.pool_month,
        pool_year: s.pool_year,
        rank: i + 1,
      }));

    const filtered = coalitionFilter
      ? ranked.filter((s) => s.coalition === coalitionFilter)
      : ranked;

    return (
      <ProjectsClient
        students={filtered}
        slugs={ALL_CORE_SLUGS}
        slugLabels={SLUG_LABEL}
        colGroups={CORE_COL_GROUPS}
        coalitionConfig={COALITION_CONFIG}
        initialViewMode="core"
        initialBatch="campus"
        isTutor={isTutor}
      />
    );
  }

  // ── OUTER — placeholder ───────────────────────────────────────────────────
  // return (
  //   <ProjectsClient
  //     students={[]}
  //     slugs={[]}
  //     slugLabels={SLUG_LABEL}
  //     colGroups={[]}
  //     coalitionConfig={COALITION_CONFIG}
  //     initialViewMode="outer"
  //     initialBatch="campus"
  //   />
  // );
}