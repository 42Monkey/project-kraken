// src/app/(protected)/audit/page.tsx

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import AuditClient from "./Client";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; batch?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");

  const params = await searchParams;
  const isTutor = (session.user as any).isTutor === true;
  const view = params.view === "piscine" ? "piscine" : "cadet";
  const batchMode = params.batch === "campus" ? "campus" : "current";
  const isCadet = view === "cadet";

  // Non-tutors can only see cadet audit
  if (view === "piscine" && !isTutor) redirect("/audit?view=cadet");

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

  const baseWhere = { is_cadet: isCadet, status: "ACTIVE" as const, ...batchFilter };

  // Fetch last 30 days of scale teams
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const scaleTeams = await prisma.scaleTeam.findMany({
    where: {
      begin_at: { gte: thirtyDaysAgo },
      evaluatee: baseWhere
    },
    include: {
      evaluatee: {
        select: {
          id: true,
          login: true,
          image_url: true,
          coalition_cadet: true,
          coalition_piscine: true,
          is_cadet: true
        }
      },
      evaluator: {
        select: {
          id: true,
          login: true,
          image_url: true,
          coalition_cadet: true,
          coalition_piscine: true,
          is_cadet: true
        }
      }
    },
    orderBy: { begin_at: "desc" }
  });

  // Group by evaluation ID (same evaluatee + project + time)
  // Use a Map with a composite key
  const groupedMap = new Map<string, any>();

  for (const t of scaleTeams) {
    // Create a unique key for this evaluation session
    // Round the timestamp to the nearest minute to group evaluations that happened at the same time
    const date = new Date(t.begin_at);
    const roundedTime = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes()
    ).toISOString();

    const key = `${t.evaluatee.id}-${t.project_slug}-${roundedTime}`;

    if (!groupedMap.has(key)) {
      groupedMap.set(key, {
        id: key, // Use the composite key as ID
        evaluation_id: t.id, // Keep the first scale team ID for reference
        final_mark: t.final_mark,
        begin_at: t.begin_at,
        project_slug: t.project_slug,
        project_display: t.project_slug.split('-').pop() || t.project_slug,
        evaluatee: {
          id: t.evaluatee.id,
          login: t.evaluatee.login,
          image_url: t.evaluatee.image_url,
          coalition: t.evaluatee.is_cadet
            ? t.evaluatee.coalition_cadet
            : t.evaluatee.coalition_piscine,
          is_cadet: t.evaluatee.is_cadet
        },
        evaluators: []
      });
    }

    const evaluation = groupedMap.get(key);
    evaluation.evaluators.push({
      id: t.evaluator.id,
      login: t.evaluator.login,
      image_url: t.evaluator.image_url,
      coalition: t.evaluator.is_cadet
        ? t.evaluator.coalition_cadet
        : t.evaluator.coalition_piscine,
      is_cadet: t.evaluator.is_cadet,
      flag: t.flag,
      comment: t.comment,
      feedback: t.feedback
    });
  }

  const evaluations = Array.from(groupedMap.values());

  const sosStudents = await prisma.student.findMany({
    where: {
      correction_pts: { lte: 3 },
      ...baseWhere
    },
    select: {
      id: true,
      login: true,
      image_url: true,
      correction_pts: true,
      is_cadet: true,
      coalition_cadet: true,
      coalition_piscine: true,
      vibe: true,
    },
    orderBy: { correction_pts: "asc" }
  });

  const recentNotes = await prisma.tutorNote.findMany({
    orderBy: { created_at: "desc" },
    take: 50,
    include: {
      student: {
        select: {
          login: true,
          image_url: true,
        }
      }
    }
  });

  const allStudents = await prisma.student.findMany({
    where: baseWhere,
    select: { login: true },
    orderBy: { login: "asc" }
  });

  return (
    <AuditClient 
      evaluations={evaluations} 
      sosStudents={sosStudents} 
      recentNotes={recentNotes} 
      allStudents={allStudents.map(s => s.login)} 
      view={view}
      batchMode={batchMode}
    />
  );
}