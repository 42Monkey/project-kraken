// src/app/(protected)/profile/[login]/page.tsx

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ftClient } from "@/lib/forty-two/client";
import { getBatchNumber } from "@/lib/forty-two/init/cadet-batch";
import ProfileClient from "../Client";

const CORE_SLUGS = [
    "42cursus-libft", "42cursus-get_next_line", "42cursus-ft_printf",
    "born2beroot", "42cursus-push_swap", "pipex", "so_long", "42cursus-fract-ol",
    "minitalk", "42cursus-philosophers", "42cursus-minishell", "netpractice", "cub3d",
    "cpp-module-00", "cpp-module-01", "cpp-module-02", "cpp-module-03", "cpp-module-04",
    "cpp-module-05", "cpp-module-06", "cpp-module-07", "cpp-module-08", "cpp-module-09",
    "exam-rank-02", "exam-rank-03", "exam-rank-04", "exam-rank-05", "exam-rank-06",
    "inception", "webserv", "ft_transcendence",
];

export default async function StudentProfilePage({
    params,
}: {
    params: Promise<{ login: string }>;
}) {
    const session = await getServerSession(authOptions);
    if (!session) redirect("/");

    const { login } = await params;

    const student = await prisma.student.findUnique({
        where: { login },
        include: {
            projects: {
                where: { slug: { in: CORE_SLUGS } },
                orderBy: { updated_at: "desc" },
            },
            snapshots: {
                orderBy: { week_start: "asc" },
                take: 52,
            },
            evaluated_by: {
                orderBy: { begin_at: "desc" },
                take: 20,
                select: {
                    id: true, project_slug: true, final_mark: true,
                    flag: true, comment: true, feedback: true, begin_at: true,
                    evaluator: { select: { login: true, image_url: true } },
                },
            },
            evaluations: {
                orderBy: { begin_at: "desc" },
                take: 20,
                select: {
                    id: true, project_slug: true, final_mark: true,
                    flag: true, comment: true, begin_at: true,
                    evaluatee: { select: { login: true, image_url: true } },
                },
            },
        },
    });

    if (!student) notFound();

    // ── Live 42 API — titles + achievements ──────────────────────────────────────
    let titles: any[] = [];
    let achievements: any[] = [];
    try {
        const profile = await ftClient.getUser(student.id);
        titles = profile?.titles ?? [];
        achievements = profile?.achievements ?? [];
    } catch { /* non-fatal */ }

    // ── Derived ──────────────────────────────────────────────────────────────────
    const batchNumber = student.cadet_batch ? getBatchNumber(student.cadet_batch) : null;
    const coalition = student.is_cadet ? student.coalition_cadet : student.coalition_piscine;
    const level = student.is_cadet ? student.cadet_level : student.piscine_level;

    const blackholeDays = student.blackhole_date
        ? Math.ceil((student.blackhole_date.getTime() - Date.now()) / 86_400_000)
        : null;

    const projectStats = {
        validated: student.projects.filter((p) => p.validated).length,
        failed: student.projects.filter((p) => !p.validated && p.final_mark !== null).length,
        inProgress: student.projects.filter((p) => p.final_mark === null && p.status === "in_progress").length,
        perfect: student.projects.filter((p) => p.is_perfect).length,
    };

    return (
        <ProfileClient
            login={login}
            displayName={student.display_name ?? login}
            imageUrl={student.image_url}
            isCadet={student.is_cadet}
            level={level}
            coalition={coalition}
            batchNumber={batchNumber}
            poolMonth={student.pool_month}
            poolYear={student.pool_year}
            correctionPts={student.correction_pts}
            wallet={student.wallet}
            weeklyLogtime={student.weekly_logtime}
            blackholeDays={blackholeDays}
            snapshots={student.snapshots.map((s) => ({
                week: s.week_start,
                level: s.level,
                logtime: s.logtime,
                points: s.points,
            }))}
            projects={student.projects.map((p) => ({
                id: p.id,
                slug: p.slug,
                final_mark: p.final_mark,
                occurrence: p.occurrence,
                status: p.status,
                validated: p.validated,
                is_perfect: p.is_perfect,
                updated_at: p.updated_at,
            }))}
            projectStats={projectStats}
            evaluationsReceived={student.evaluated_by.map((e) => ({
                id: e.id,
                project_slug: e.project_slug,
                final_mark: e.final_mark,
                flag: e.flag,
                comment: e.comment,
                feedback: e.feedback,
                begin_at: e.begin_at,
                evaluator: e.evaluator,
            }))}
            evaluationsGiven={student.evaluations.map((e) => ({
                id: e.id,
                project_slug: e.project_slug,
                final_mark: e.final_mark,
                flag: e.flag,
                comment: e.comment,
                begin_at: e.begin_at,
                evaluatee: e.evaluatee,
            }))}
            titles={titles.map((t: any) => ({ id: t.id, name: t.name }))}
            achievements={achievements
                .filter((a: any) => a.visible !== false)
                .map((a: any) => ({
                    id: a.id,
                    name: a.name,
                    description: a.description,
                    tier: a.tier,
                    kind: a.kind,
                }))}
        />
    );
}
