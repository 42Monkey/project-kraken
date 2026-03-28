// src/lib/forty-two/lanes/projects.ts
// Lane C — Project Sync
// piscine: hourly | cadet: daily 2am | manual full: POST /api/sync?type=projects

import { ftClient }              from "../client";
import { prisma }                from "../../prisma";
import { BLACKLIST, runBatched } from "../constants";
import { FortyTwoProjectUser }   from "../types";
import { ProjectStatus }         from "@prisma/client";

const VALID_STATUSES = new Set<string>([
  "registered",
  "searching_a_group",
  "creating_group",
  "in_progress",
  "waiting_for_correction",
  "waiting_to_start",
  "finished",
]);

export async function syncProjects(isCadet?: boolean) {
  const label = isCadet === true  ? "cadet"
              : isCadet === false ? "piscine"
              : "all";

  console.log(`[Projects] 📁 Starting project sync (${label})...`);

  const students = await prisma.student.findMany({
    where: {
      status: "ACTIVE",
      NOT:    { login: { in: BLACKLIST } },
      ...(isCadet !== undefined && { is_cadet: isCadet }),
    },
    select: { id: true },
  });

  console.log(`[Projects] 📊 ${students.length} ${label} students`);

  await runBatched(students, async (student) => {
    try {
      const projects: FortyTwoProjectUser[] = await ftClient.getStudentProjects(student.id);
      if (!projects?.length) return;

      await Promise.allSettled(
        projects
          .filter((p) => VALID_STATUSES.has(p.status))
          .map((p) => {
            const validated = p["validated?"] ?? false;
            const mark      = p.final_mark   ?? 0;
            const count     = p.occurrence   ?? 0;
            const is_exam   = p.project.slug.includes("exam");
            const isPerfectExam = is_exam && validated && mark >= 100 && count <= 1;

            return prisma.studentProject.upsert({
              where:  { student_id_slug: { student_id: student.id, slug: p.project.slug } },
              update: {
                final_mark: mark,
                occurrence: count,
                status:     p.status as ProjectStatus,
                validated,
                is_perfect: isPerfectExam,
                updated_at: new Date(),
              },
              create: {
                student_id: student.id,
                slug:       p.project.slug,
                final_mark: mark,
                occurrence: count,
                status:     p.status as ProjectStatus,
                validated,
                is_perfect: isPerfectExam,
              },
            });
          })
      );
    } catch (error) {
      console.error(`[Projects] ❌ Failed for student ${student.id}:`, error);
    }
  });

  console.log(`[Projects] ✅ ${students.length} ${label} students synced.`);
  return { synced: students.length, label };
}