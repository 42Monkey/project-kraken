// src/app/(protected)/dashboard/page.tsx

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import DashboardClient from "./Client";
import { calcPace } from "@/lib/schedule";
import { Coalition } from "@prisma/client";
import { getCoalition } from "./types";

const COALITION_CONFIG = {
  NARWHALS:    { label: "Network Narwhals",       color: "#3b82f6" },
  DRAGONFLIES: { label: "Daemon Dragonflies",     color: "#ef4444" },
  CROCODILES:  { label: "Compile Crocodiles",     color: "#22c55e" },
  ELEPHANTS:   { label: "Encryption Elephants",   color: "#9ca3af" },
  SCORPIONS:   { label: "Segmentation Scorpions", color: "#f59e0b" },
  OCTOPUSES:   { label: "Overflow Octopuses",     color: "#8b5cf6" },
} as const;

const PACE_SLUGS = [
  "c-piscine-shell-00",
  "c-piscine-c-00", "c-piscine-c-01", "c-piscine-c-02",
  "c-piscine-c-03", "c-piscine-c-04", "c-piscine-c-05",
  "c-piscine-c-06", "c-piscine-c-07", "c-piscine-c-08", "c-piscine-c-09",
];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; coalition?: string; presence?: string; sort?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");
  if (!(session.user as any).isStaff) redirect("/unauthorized");

  const now    = new Date();
  const params = await searchParams;

  const viewMode = params.view === "cadet"   ? "cadet"
                 : params.view === "piscine" ? "piscine"
                 : "all";

  const whereClause = viewMode === "piscine" ? { is_cadet: false }
                    : viewMode === "cadet"   ? { is_cadet: true }
                    : {};

  const [rawStudents, lastSync] = await Promise.all([
    prisma.student.findMany({
      where:   whereClause,
      orderBy: [{ is_online: "desc" }, { last_seen: "desc" }], 
      include: {
        projects: {
          where: { status: "in_progress" },
          take:  3,
        },
        evaluations: {
          where: {
            begin_at: {
              gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
            },
          },
          select: { begin_at: true },
        },
      },
    }),
    prisma.systemMeta.findUnique({ where: { key: "last_pulse_sync" } }),
  ]);

  const students = rawStudents.map((s) => {
    const level          = s.is_cadet ? s.cadet_level : s.piscine_level;
    const validatedSlugs = s.projects
      .filter((p) => p.validated && PACE_SLUGS.includes(p.slug))
      .map((p) => p.slug);

    const totalOccurrences = s.projects.reduce((sum, p) => sum + p.occurrence, 0);

    const currentProjects = s.projects
      .filter((p) => p.status === "in_progress")
      .map((p) => ({
        slug:   p.slug,
        name:   p.slug.replace("c-piscine-", "").toUpperCase(),
        status: p.status,
      }));

    return {
      id:                s.id,
      login:             s.login,
      display_name:      s.display_name,
      image_url:         s.image_url,
      piscine_level:     s.piscine_level,
      cadet_level:       s.cadet_level,
      is_cadet:          s.is_cadet,
      is_online:         s.is_online,
      location:          s.location,
      coalition_cadet:   s.coalition_cadet,
      coalition_piscine: s.coalition_piscine,
      last_seen:         s.last_seen,
      correction_pts:    s.correction_pts,
      wallet:            s.wallet,
      is_alumni:         s.alumni,
      weekly_logtime:    s.weekly_logtime,
      level,
      current_projects:  currentProjects,
      pace:              s.is_cadet ? "ON PACE" : calcPace(validatedSlugs, now),
      total_occurrences: totalOccurrences,
    };
  });

  // ── Title holders ──────────────────────────────────────────────────────────
  const resident = [...students]
    .sort((a, b) => b.weekly_logtime - a.weekly_logtime)[0]?.login ?? null;

  const tenacious = [...students]
    .filter((s) => (s.total_occurrences ?? 0) > 0)
    .sort((a, b) => (b.total_occurrences ?? 0) - (a.total_occurrences ?? 0))[0]?.login ?? null;

  const bountyHunter = [...students]
    .sort((a, b) => b.correction_pts - a.correction_pts)[0]?.login ?? null;

  // ── Coalition leaders ─────────────────────────────────────────────────────
  const coalitionLeaders: Record<string, string> = {};
  for (const coalition of Object.keys(COALITION_CONFIG) as Coalition[]) {
    // For each coalition, find the leader based on the current view
    const leader = [...students].filter((s) => {
      // Match coalition based on view mode
      if (viewMode === 'piscine') {
        return s.coalition_piscine === coalition;
    }
    if (viewMode === 'cadet') {
      return s.coalition_cadet === coalition;
    }
    // In 'all' view, match either coalition
    return s.coalition_piscine === coalition || s.coalition_cadet === coalition;
  }).sort((a, b) => b.correction_pts - a.correction_pts)[0];
  
  if (leader) coalitionLeaders[coalition] = leader.login;
}

  // ── Sync time ──────────────────────────────────────────────────────────────
  const minutesAgo = lastSync
    ? Math.floor((now.getTime() - new Date(lastSync.value).getTime()) / 60_000)
    : null;

  return (
    <DashboardClient
      students={students}
      onlineCount={students.filter((s) => s.is_online).length}
      totalCount={students.length}
      minutesAgo={minutesAgo}
      coalitionConfig={COALITION_CONFIG}
      titles={{ resident, tenacious, bountyHunter }}
      coalitionLeaders={coalitionLeaders}
      initialViewMode={viewMode}
    />
  );
}