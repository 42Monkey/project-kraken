import { ftClient } from "./client";
import { prisma } from "../prisma";
import { Coalition, ProjectStatus } from "@prisma/client";
import { FortyTwoUserWithGroups, FortyTwoProjectUser } from "./types";


// Maps the full coalition names from the 42 API to our Prisma enum values.
const COALITION_MAP: Record<string, Coalition> = {
  "Encryption Elephants": Coalition.ELEPHANTS,
  "Overflow Octopus": Coalition.OCTOPUS,
  "Segmentation Scorpions": Coalition.SCORPIONS,
};

/**
 * Main sync function
 * Fetches all Bangkok Pisciners from the 42 API and upserts them into our database.
 * "Upsert" means: update the record if it exists, create it if it doesn't.
 * We use Promise.allSettled so that one failed student doesn't stop the whole sync.
 */
export async function syncPiscineUsers() {
  console.log("🚀 Starting Kraken Pulse Sync...");
  try {
    const users: FortyTwoUserWithGroups[] = await ftClient.getPisciners();
    if (users && users.length > 0) {
      const results = await Promise.allSettled(
        users.map(async (u) => {
          const isOnline = !!u.location;
          const foundGroup = u.groups?.find((g) => COALITION_MAP[g.name]);
          const coalitionEnum = foundGroup ? COALITION_MAP[foundGroup.name] : null;

          // Smart logtime check: fetching logtime costs one API request per student.
          // We only do it if the student is currently online, or if their last
          // logtime fetch was more than 30 minutes ago. Otherwise we reuse the cached value.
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
              level: u.level ?? 0,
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
              image_url: u.image?.link,
              level: u.level ?? 0,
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

      logPageResults(results);
    }

    await updateSyncTimestamp();
    console.log("🏁 Pulse Sync Complete.");
  } catch (error) {
    console.error("❌ Critical Sync Failure:", error);
  }
}

/**
 * Records the current time as the last successful sync in the SystemMeta table.
 * This is used by the dashboard to show tutors when data was last refreshed.
 */
async function updateSyncTimestamp() {
  await prisma.systemMeta.upsert({
    where: { key: "last_pulse_sync" },
    update: { value: new Date().toISOString() },
    create: { key: "last_pulse_sync", value: new Date().toISOString() },
  });
}

/**
 * Logs a summary of the sync results to the console.
 * If any students failed to sync, it prints the specific error for each one.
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
 * Called less frequently than the pulse sync (every 4 hours).
 * We filter to only Piscine-relevant projects using the cursus_ids check.
 */
export async function syncStudentProjects() {
  console.log("📚 Starting Project Deep Sync...");

  const students = await prisma.student.findMany({ select: { id: true, login: true } });

  const results = await Promise.allSettled(
    students.map(async (student) => {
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

  const failed = results.filter((r) => r.status === "rejected").length;
  console.log(`📚 Project Sync Complete. ${students.length - failed}/${students.length} students synced.`);

  await prisma.systemMeta.upsert({
    where: { key: "last_deep_sync" },
    update: { value: new Date().toISOString() },
    create: { key: "last_deep_sync", value: new Date().toISOString() },
  });
}