// // src/app/(protected)/stats/page.tsx

// import { prisma }           from "@/lib/prisma";
// import { getServerSession } from "next-auth";
// import { authOptions }      from "@/lib/auth";
// import { redirect }         from "next/navigation";
// import StatsClient          from "./Client";

// const CURRENT_MONTH = process.env.NEXT_PUBLIC_PISCINE_MONTH ?? "march";
// const CURRENT_YEAR  = process.env.NEXT_PUBLIC_PISCINE_YEAR  ?? "2026";

// export default async function StatsPage({
//   searchParams,
// }: {
//   searchParams: Promise<{ view?: string; batch?: string }>;
// }) {
//   const session = await getServerSession(authOptions);
//   if (!session) redirect("/");
//   if (!(session.user as any).isStaff) redirect("/unauthorized");

//   const params    = await searchParams;
//   const view      = params.view === "cadet" ? "cadet" : "piscine";
//   const batchMode = params.batch === "campus" ? "campus" : "current";
//   const isCadet   = view === "cadet";

//   const batchFilter = (!isCadet && batchMode === "current")
//     ? { pool_month: CURRENT_MONTH, pool_year: CURRENT_YEAR }
//     : {};

//   const baseWhere = { is_cadet: isCadet, status: "ACTIVE" as const, ...batchFilter };

//   // ── Current week queries ──────────────────────────────────────────────────
//   const [logtime, correctionPts, wallet, retries] = await Promise.all([

//     prisma.student.findMany({
//       where:   { ...baseWhere, weekly_logtime: { gt: 0 } },
//       orderBy: { weekly_logtime: "desc" },
//       take:    10,
//       select:  { login: true, weekly_logtime: true },
//     }),

//     prisma.student.findMany({
//       where:   { ...baseWhere, correction_pts: { gt: 0 } },
//       orderBy: { correction_pts: "desc" },
//       take:    10,
//       select:  { login: true, correction_pts: true },
//     }),

//     isCadet ? prisma.student.findMany({
//       where:   { ...baseWhere, wallet: { gt: 0 } },
//       orderBy: { wallet: "desc" },
//       take:    10,
//       select:  { login: true, wallet: true },
//     }) : Promise.resolve([]),

//     prisma.studentProject.groupBy({
//       by:      ["student_id"],
//       where:   { student: baseWhere, occurrence: { gt: 1 } },
//       _sum:    { occurrence: true },
//       orderBy: { _sum: { occurrence: "desc" } },
//       take:    10,
//     }),

//   ]);

//   // ── All-time best from snapshots ──────────────────────────────────────────
//   // MAX logtime per student, then top 10
//   const allTimeLogtime = await prisma.studentSnapshot.groupBy({
//     by:      ["student_id"],
//     where:   { student: baseWhere },
//     _max:    { logtime: true },
//     orderBy: { _max: { logtime: "desc" } },
//     take:    10,
//   });

//   // MAX points per student, then top 10
//   const allTimePoints = await prisma.studentSnapshot.groupBy({
//     by:      ["student_id"],
//     where:   { student: baseWhere },
//     _max:    { points: true },
//     orderBy: { _max: { points: "desc" } },
//     take:    10,
//   });

//   // Hydrate all-time snapshot entries with login
//   const allTimeIds = [
//     ...allTimeLogtime.map((r) => r.student_id),
//     ...allTimePoints.map((r) => r.student_id),
//   ];
//   const allTimeStudents = await prisma.student.findMany({
//     where:  { id: { in: [...new Set(allTimeIds)] } },
//     select: { id: true, login: true },
//   });
//   const allTimeMap = new Map(allTimeStudents.map((s) => [s.id, s.login]));

//   // ── Hydrate retries ───────────────────────────────────────────────────────
//   const retryStudents = await prisma.student.findMany({
//     where:  { id: { in: retries.map((r) => r.student_id) } },
//     select: { id: true, login: true },
//   });
//   const retryMap = new Map(retryStudents.map((s) => [s.id, s.login]));

//   return (
//     <StatsClient
//       view={view}
//       batchMode={batchMode}
//       // Current week
//       logtime={logtime.map((s) => ({ login: s.login, value: s.weekly_logtime }))}
//       correctionPts={correctionPts.map((s) => ({ login: s.login, value: s.correction_pts }))}
//       wallet={wallet.map((s) => ({ login: s.login, value: (s as any).wallet }))}
//       retries={retries.map((r) => ({
//         login: retryMap.get(r.student_id) ?? "unknown",
//         value: r._sum.occurrence ?? 0,
//       }))}
//       // All-time best
//       allTimeLogtime={allTimeLogtime.map((r) => ({
//         login: allTimeMap.get(r.student_id) ?? "unknown",
//         value: r._max.logtime ?? 0,
//       }))}
//       allTimePoints={allTimePoints.map((r) => ({
//         login: allTimeMap.get(r.student_id) ?? "unknown",
//         value: r._max.points ?? 0,
//       }))}
//     />
//   );
// }

// src/app/(protected)/stats/page.tsx

import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import StatsClient from "./Client";


export default async function StatsPage({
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

  // Non-tutors can only see cadet stats
  if (view === "piscine" && !isTutor) redirect("/stats?view=cadet");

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

  const now = new Date();

  // ── Current week queries ──────────────────────────────────────────────────
  const [logtime, correctionPts, wallet, retries, dangerZone] = await Promise.all([

    prisma.student.findMany({
      where: { ...baseWhere, weekly_logtime: { gt: 0 } },
      orderBy: { weekly_logtime: "desc" },
      take: 10,
      select: { login: true, weekly_logtime: true },
    }),

    prisma.student.findMany({
      where: { ...baseWhere, correction_pts: { gt: 0 } },
      orderBy: { correction_pts: "desc" },
      take: 10,
      select: { login: true, correction_pts: true },
    }),

    isCadet ? prisma.student.findMany({
      where: { ...baseWhere, wallet: { gt: 0 } },
      orderBy: { wallet: "desc" },
      take: 10,
      select: { login: true, wallet: true },
    }) : Promise.resolve([]),

    prisma.studentProject.groupBy({
      by: ["student_id"],
      where: { student: baseWhere, occurrence: { gt: 1 } },
      _sum: { occurrence: true },
      orderBy: { _sum: { occurrence: "desc" } },
      take: 10,
    }),

    // Danger Zone — cadets with soonest blackhole_date (future only)
    isCadet ? prisma.student.findMany({
      where: {
        ...baseWhere,
        blackhole_date: { gt: now },
      },
      orderBy: { blackhole_date: "asc" },
      take: 10,
      select: { login: true, blackhole_date: true },
    }) : Promise.resolve([]),

  ]);

  // ── All-time best from snapshots ──────────────────────────────────────────
  const [allTimeLogtime, allTimePoints] = await Promise.all([
    prisma.studentSnapshot.groupBy({
      by: ["student_id"],
      where: { student: baseWhere },
      _max: { logtime: true },
      orderBy: { _max: { logtime: "desc" } },
      take: 10,
    }),

    prisma.studentSnapshot.groupBy({
      by: ["student_id"],
      where: { student: baseWhere },
      _max: { points: true },
      orderBy: { _max: { points: "desc" } },
      take: 10,
    }),
  ]);

  // Hydrate all-time snapshot entries with login
  const allTimeIds = [
    ...allTimeLogtime.map((r) => r.student_id),
    ...allTimePoints.map((r) => r.student_id),
  ];
  const allTimeStudents = await prisma.student.findMany({
    where: { id: { in: [...new Set(allTimeIds)] } },
    select: { id: true, login: true },
  });
  const allTimeMap = new Map(allTimeStudents.map((s) => [s.id, s.login]));

  // Hydrate retries
  const retryStudents = await prisma.student.findMany({
    where: { id: { in: retries.map((r) => r.student_id) } },
    select: { id: true, login: true },
  });
  const retryMap = new Map(retryStudents.map((s) => [s.id, s.login]));

  // Danger zone — days remaining
  const dangerZoneEntries = (dangerZone as { login: string; blackhole_date: Date | null }[])
    .filter((s) => s.blackhole_date)
    .map((s) => ({
      login: s.login,
      value: Math.ceil(
        (new Date(s.blackhole_date!).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      ),
    }));

  return (
    <StatsClient
      view={view}
      batchMode={batchMode}
      logtime={logtime.map((s) => ({ login: s.login, value: s.weekly_logtime }))}
      correctionPts={correctionPts.map((s) => ({ login: s.login, value: s.correction_pts }))}
      wallet={wallet.map((s) => ({ login: s.login, value: (s as any).wallet }))}
      retries={retries.map((r) => ({
        login: retryMap.get(r.student_id) ?? "unknown",
        value: r._sum.occurrence ?? 0,
      }))}
      allTimeLogtime={allTimeLogtime.map((r) => ({
        login: allTimeMap.get(r.student_id) ?? "unknown",
        value: r._max.logtime ?? 0,
      }))}
      allTimePoints={allTimePoints.map((r) => ({
        login: allTimeMap.get(r.student_id) ?? "unknown",
        value: r._max.points ?? 0,
      }))}
      dangerZone={dangerZoneEntries}
    />
  );
}