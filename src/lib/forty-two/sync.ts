import { ftClient } from "./client";
import { prisma } from "../prisma";
import { Coalition, ProjectStatus } from "@prisma/client";
import { FortyTwoUserWithGroups, FortyTwoProjectUser } from "./types";

const BATCH_SIZE = 10;
const BATCH_DELAY_MS = 300;

// Maps the full coalition names from the 42 API to our Prisma enum values.
const COALITION_MAP: Record<string, Coalition> = {
  "Encryption Elephants": Coalition.ELEPHANTS,
  "Overflow Octopus": Coalition.OCTOPUS,
  "Segmentation Scorpions": Coalition.SCORPIONS,
};

/**
 * Main sync function.
 * Fetches users from the 42 API based on SYNC_MODE (piscine | cadets),
 * then upserts them into the DB in batches to avoid rate limiting.
 */
export async function syncPiscineUsers() {
  console.log("🚀 Starting Kraken Pulse Sync...");
  try {
    const users: FortyTwoUserWithGroups[] = await ftClient.getUsersToSync();
    console.log(`📡 Fetched ${users?.length ?? 0} users from 42 API.`);

    if (!users || users.length === 0) {
      await updateSyncTimestamp();
      console.log("🏁 Pulse Sync Complete. (no users)");
      return;
    }

    const allResults: PromiseSettledResult<any>[] = [];

    for (let i = 0; i < users.length; i += BATCH_SIZE) {
      const batch = users.slice(i, i + BATCH_SIZE);
      const batchResults = await Promise.allSettled(
        batch.map(async (u) => {
          const isOnline = !!u.location;
          const cadetCursus = u.cursus_users?.find((c: any) => c.cursus_id === 21);
          const piscineCursus = u.cursus_users?.find((c: any) => c.cursus_id === 9);
          const actualLevel = cadetCursus?.level ?? piscineCursus?.level ?? u.level ?? 0;
          const foundGroup = u.groups?.find((g) => COALITION_MAP[g.name]);
          const coalitionEnum = foundGroup ? COALITION_MAP[foundGroup.name] : null;

          const existing = await prisma.student.findUnique({
            where: { id: u.id },
            select: { lastLogSync: true, logTime: true },
          });

          const needsLogUpdate =
            !existing ||
            isOnline ||
            Date.now() - existing.lastLogSync.getTime() > 30 * 60 * 1000;

          const currentLogTime = needsLogUpdate
            ? await ftClient.getStudentLogtime(u.id)
            : (existing?.logTime ?? 0);

          return prisma.student.upsert({
            where: { id: u.id },
            update: {
              login: u.login,
              display_name: u.display_name,
              image_url: u.image?.versions?.medium ?? u.image?.link,
              level: actualLevel,
              correction_pts: u.correction_point ?? 0,
              location: u.location,
              is_online: isOnline,
              coalition: coalitionEnum,
              logTime: currentLogTime,
              ...(needsLogUpdate && { lastLogSync: new Date() }),
              ...(isOnline && { last_seen: new Date() }),
            },
            create: {
              id: u.id,
              login: u.login,
              display_name: u.display_name,
              image_url: u.image?.versions?.medium ?? u.image?.link,
              level: actualLevel,
              correction_pts: u.correction_point ?? 0,
              location: u.location,
              is_online: isOnline,
              coalition: coalitionEnum,
              logTime: currentLogTime,
              last_seen: isOnline ? new Date() : new Date(0),
            },
          });
        })
      );

      allResults.push(...batchResults);

      if (i + BATCH_SIZE < users.length) {
        await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
      }
    }

    logPageResults(allResults);
    await updateSyncTimestamp();
    console.log("🏁 Pulse Sync Complete.");
  } catch (error) {
    console.error("❌ Critical Sync Failure:", error);
  }
}

/**
 * Records the current time as the last successful sync in the SystemMeta table.
 */
async function updateSyncTimestamp() {
  await prisma.systemMeta.upsert({
    where: { key: "last_pulse_sync" },
    update: { value: new Date().toISOString() },
    create: { key: "last_pulse_sync", value: new Date().toISOString() },
  });
}

/**
 * Logs a summary of sync results. Prints errors for any failed students.
 */
function logPageResults(results: PromiseSettledResult<any>[]) {
  const successful = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.filter((r) => r.status === "rejected").length;
  console.log(`✅ Sync complete: ${successful} synced, ${failed} failed.`);
  if (failed > 0) {
    results
      .filter((r): r is PromiseRejectedResult => r.status === "rejected")
      .forEach((r) => console.error(`   -> ${r.reason}`));
  }
}

/**
 * Deep sync — fetches every student's project list and upserts into StudentProject.
 * Called every 4 hours. Batched to avoid rate limiting.
 */
export async function syncStudentProjects() {
  console.log("📚 Starting Project Deep Sync...");

  const students = await prisma.student.findMany({ select: { id: true, login: true } });

  for (let i = 0; i < students.length; i += BATCH_SIZE) {
    const batch = students.slice(i, i + BATCH_SIZE);
    await Promise.allSettled(
      batch.map(async (student) => {
        const projects: FortyTwoProjectUser[] = await ftClient.getStudentProjects(student.id);
        if (!projects || projects.length === 0) return;

        await Promise.allSettled(
          projects.map(async (p) => {
            const validated = p["validated?"] ?? false;
            const isPerfect = validated && p.final_mark === 100;

            return prisma.studentProject.upsert({
              where: { student_id_slug: { student_id: student.id, slug: p.project.slug } },
              update: {
                final_mark: p.final_mark,
                occurrence: p.occurrence,
                status: p.status as ProjectStatus,
                validated,
                is_perfect: isPerfect,
                updated_at: new Date(),
              },
              create: {
                student_id: student.id,
                slug: p.project.slug,
                final_mark: p.final_mark,
                occurrence: p.occurrence,
                status: p.status as ProjectStatus,
                validated,
                is_perfect: isPerfect,
              },
            });
          })
        );
        console.log(`  ✓ ${student.login}: ${projects.length} projects synced`);
      })
    );
    await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
  }

  console.log(`📚 Project Sync Complete. ${students.length} students processed.`);

  await prisma.systemMeta.upsert({
    where: { key: "last_deep_sync" },
    update: { value: new Date().toISOString() },
    create: { key: "last_deep_sync", value: new Date().toISOString() },
  });
}