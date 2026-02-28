// import { ftClient } from "./client";
// import { prisma } from "../prisma";
// import { Coalition, ProjectStatus } from "@prisma/client";
// import { FortyTwoUserWithGroups, FortyTwoProjectUser } from "./types";
// import { COALITION_ID_MAP } from "./coalitions";

// const BATCH_SIZE = 10;
// const BATCH_DELAY_MS = 300;

// /**
//  * Bulk Coalition Sync
//  * Fetches the complete roster for each static coalition.
//  * This is the most reliable way to populate the dashboard without rate limits.
//  */
// export async function syncAllCoalitions() {
//   console.log("🛡️ Starting Bulk Coalition Sync...");
  
//   const coalitionIds = Object.keys(COALITION_ID_MAP).map(Number);

//   for (const id of coalitionIds) {
//     const internalEnum = COALITION_ID_MAP[id];
//     console.log(`  -> Fetching members for ${internalEnum} (ID: ${id})...`);

//     // Fetch up to 1000 members per coalition (10 pages of 100)
//     for (let page = 1; page <= 3; page++) {
//       const data = await (ftClient as any).request(
//         `/coalitions/${id}/users?page[size]=100&page[number]=${page}`
//       );
      
//       if (!data || data.length === 0) break;

//       const userIds = data.map((entry: any) => entry.id);
      
//       // Update all students in this coalition at once
//       await prisma.student.updateMany({
//         where: { id: { in: userIds } },
//         data: { coalition: internalEnum },
//       });
//     }
//     // Small delay between coalitions to respect API stability
//     await new Promise((r) => setTimeout(r, 1000));
//   }
//   console.log("✅ Coalition Sync Complete.");
// }

// /**
//  * Main Pulse Sync
//  * Updates levels, logtime, and online status. 
//  * Protects coalition data from being overwritten with null.
//  */
// export async function syncPiscineUsers() {
//   console.log("🚀 Starting Kraken Pulse Sync...");
//   try {
//     const users: FortyTwoUserWithGroups[] = await ftClient.getUsersToSync();
    
//     if (!users || users.length === 0) {
//       await updateSyncTimestamp();
//       return;
//     }

//     const allResults: PromiseSettledResult<any>[] = [];

//     for (let i = 0; i < users.length; i += BATCH_SIZE) {
//       const batch = users.slice(i, i + BATCH_SIZE);
//       const batchResults = await Promise.allSettled(
//         batch.map(async (u) => {
//           const isOnline = !!u.location;
          
//           // Priority: Cadet Cursus (21) > Piscine Cursus (9) > Default 0
//           const cadetCursus = u.cursus_users?.find((c: any) => c.cursus_id === 21);
//           const piscineCursus = u.cursus_users?.find((c: any) => c.cursus_id === 9);
//           const actualLevel = cadetCursus?.level ?? piscineCursus?.level ?? u.level ?? 0;
//           // Only map coalition if it appears in the groups array.
//           // We use 'undefined' so Prisma skips updating this field if not found.
//           const foundGroup = u.groups?.find((g) => COALITION_ID_MAP[g.id as any]);
//           const coalitionEnum = foundGroup ? COALITION_ID_MAP[foundGroup.id as any] : undefined;

//           const existing = await prisma.student.findUnique({
//             where: { id: u.id },
//             select: { lastLogSync: true, logTime: true },
//           });

//           const needsLogUpdate =
//             !existing ||
//             isOnline ||
//             Date.now() - existing.lastLogSync.getTime() > 30 * 60 * 1000;

//           const currentLogTime = needsLogUpdate
//             ? await ftClient.getStudentLogtime(u.id)
//             : (existing?.logTime ?? 0);

//           return prisma.student.upsert({
//             where: { id: u.id },
//             update: {
//               login: u.login,
//               display_name: u.display_name,
//               image_url: u.image?.versions?.medium ?? u.image?.link,
//               level: actualLevel,
//               correction_pts: u.correction_point ?? 0,
//               location: u.location,
//               is_online: isOnline,
//               logTime: currentLogTime,
//               ...(coalitionEnum !== undefined && { coalition: coalitionEnum }),
//               ...(needsLogUpdate && { lastLogSync: new Date() }),
//               ...(isOnline && { last_seen: new Date() }),
//             },
//             create: {
//               id: u.id,
//               login: u.login,
//               display_name: u.display_name,
//               image_url: u.image?.versions?.medium ?? u.image?.link,
//               level: actualLevel,
//               correction_pts: u.correction_point ?? 0,
//               location: u.location,
//               is_online: isOnline,
//               logTime: currentLogTime,
//               coalition: coalitionEnum ?? null,
//               last_seen: isOnline ? new Date() : new Date(0),
//             },
//           });
//         })
//       );

//       allResults.push(...batchResults);
//       if (i + BATCH_SIZE < users.length) await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
//     }

//     logPageResults(allResults);
//     await updateSyncTimestamp();
//     console.log("🏁 Pulse Sync Complete.");
//   } catch (error) {
//     console.error("❌ Critical Sync Failure:", error);
//   }
// }

// /**
//  * Deep Sync
//  * Fetches every student's project list.
//  */
// export async function syncStudentProjects() {
//   console.log("📚 Starting Project Deep Sync...");
//   const students = await prisma.student.findMany({ select: { id: true, login: true } });

//   for (let i = 0; i < students.length; i += BATCH_SIZE) {
//     const batch = students.slice(i, i + BATCH_SIZE);
//     await Promise.allSettled(
//       batch.map(async (student) => {
//         const projects: FortyTwoProjectUser[] = await ftClient.getStudentProjects(student.id);
//         if (!projects || projects.length === 0) return;

//         await Promise.allSettled(
//           projects.map(async (p) => {
//             const validated = p["validated?"] ?? false;
//             const isPerfect = validated && p.final_mark === 100;

//             return prisma.studentProject.upsert({
//               where: { student_id_slug: { student_id: student.id, slug: p.project.slug } },
//               update: {
//                 final_mark: p.final_mark,
//                 occurrence: p.occurrence,
//                 status: p.status as ProjectStatus,
//                 validated,
//                 is_perfect: isPerfect,
//                 updated_at: new Date(),
//               },
//               create: {
//                 student_id: student.id,
//                 slug: p.project.slug,
//                 final_mark: p.final_mark,
//                 occurrence: p.occurrence,
//                 status: p.status as ProjectStatus,
//                 validated,
//                 is_perfect: isPerfect,
//               },
//             });
//           })
//         );
//       })
//     );
//     await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
//   }
//   console.log(`📚 Project Sync Complete.`);
// }

// async function updateSyncTimestamp() {
//   await prisma.systemMeta.upsert({
//     where: { key: "last_pulse_sync" },
//     update: { value: new Date().toISOString() },
//     create: { key: "last_pulse_sync", value: new Date().toISOString() },
//   });
// }

// function logPageResults(results: PromiseSettledResult<any>[]) {
//   const successful = results.filter((r) => r.status === "fulfilled").length;
//   const failed = results.filter((r) => r.status === "rejected").length;
//   console.log(`✅ Sync complete: ${successful} synced, ${failed} failed.`);
// }

import { ftClient } from "./client";
import { prisma } from "../prisma";
import { Coalition, ProjectStatus } from "@prisma/client";
import { FortyTwoUserWithGroups, FortyTwoProjectUser } from "./types";
import { COALITION_ID_MAP } from "./coalitions";

// ─── Constants ────────────────────────────────────────────────────────────────

const BATCH_SIZE     = 10;
const BATCH_DELAY_MS = 300;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Runs an async task over an array in fixed-size batches with a delay between each. */
async function runBatched<T>(
  items: T[],
  task: (item: T) => Promise<any>,
  batchSize = BATCH_SIZE,
  delayMs   = BATCH_DELAY_MS,
): Promise<PromiseSettledResult<any>[]> {
  const allResults: PromiseSettledResult<any>[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const results = await Promise.allSettled(items.slice(i, i + batchSize).map(task));
    allResults.push(...results);
    if (i + batchSize < items.length) await delay(delayMs);
  }
  return allResults;
}

/** Upserts the last sync time for a given key into SystemMeta. */
async function upsertMeta(key: string) {
  const value = new Date().toISOString();
  await prisma.systemMeta.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}

function logResults(results: PromiseSettledResult<any>[]) {
  const ok   = results.filter((r) => r.status === "fulfilled").length;
  const fail = results.filter((r) => r.status === "rejected").length;
  console.log(`✅ ${ok} synced${fail ? `, ${fail} failed` : ""}.`);
  if (fail) results
    .filter((r): r is PromiseRejectedResult => r.status === "rejected")
    .forEach((r) => console.error(`   -> ${r.reason}`));
}

// ─── Sync Functions ───────────────────────────────────────────────────────────

/**
 * Coalition Sync
 * Fetches full member roster for each Bangkok coalition and updates the DB.
 * Run once a day — no need to do this on every pulse.
 */
export async function syncAllCoalitions() {
  console.log("🛡️ Starting Coalition Sync...");
  for (const [idStr, coalition] of Object.entries(COALITION_ID_MAP)) {
    const id = Number(idStr);
    console.log(`  -> ${coalition} (ID: ${id})`);
    for (let page = 1; page <= 3; page++) {
      const data = await ftClient.get(`/coalitions/${id}/users?page[size]=100&page[number]=${page}`);
      if (!data?.length) break;
      await prisma.student.updateMany({
        where: { id: { in: data.map((e: any) => e.id) } },
        data: { coalition },
      });
    }
    await delay(1000);
  }
  console.log("✅ Coalition Sync Complete.");
}

/**
 * Pulse Sync
 * Updates online status, level, and logtime for all active students.
 * Coalition is only written if found — never overwritten with null.
 */
export async function syncPiscineUsers() {
  console.log("🚀 Starting Pulse Sync...");
  try {
    const users: FortyTwoUserWithGroups[] = await ftClient.getUsersToSync();
    if (!users?.length) { await upsertMeta("last_pulse_sync"); return; }

    console.log(`📡 Fetched ${users.length} users.`);

    const results = await runBatched(users, async (u) => {
      const isOnline = !!u.location;

      // Level: prefer cadet cursus (21) → piscine cursus (9) → top-level field
      const cadetCursus   = u.cursus_users?.find((c: any) => c.cursus_id === 21);
      const piscineCursus = u.cursus_users?.find((c: any) => c.cursus_id === 9);
      const level         = cadetCursus?.level ?? piscineCursus?.level ?? u.level ?? 0;

      // Coalition: only set if found in groups — undefined = Prisma skips the field
      const foundGroup = u.groups?.find((g) => COALITION_ID_MAP[g.id as any]);
      const coalition  = foundGroup ? COALITION_ID_MAP[foundGroup.id as any] : undefined;

      // Logtime: refresh if online or cache is >30 min old
      const existing = await prisma.student.findUnique({
        where: { id: u.id },
        select: { lastLogSync: true, logTime: true },
      });
      const staleLog     = !existing || Date.now() - existing.lastLogSync.getTime() > 30 * 60 * 1000;
      const needsLog     = isOnline || staleLog;
      const logTime      = needsLog ? await ftClient.getStudentLogtime(u.id) : (existing?.logTime ?? 0);

      const base = {
        login:          u.login,
        display_name:   u.display_name,
        image_url:      u.image?.versions?.medium ?? u.image?.link,
        level,
        correction_pts: u.correction_point ?? 0,
        location:       u.location,
        is_online:      isOnline,
        logTime,
        ...(coalition  !== undefined && { coalition }),
        ...(needsLog   && { lastLogSync: new Date() }),
        ...(isOnline   && { last_seen:   new Date() }),
      };

      return prisma.student.upsert({
        where:  { id: u.id },
        update: base,
        create: { id: u.id, ...base, coalition: coalition ?? null, last_seen: isOnline ? new Date() : new Date(0) },
      });
    });

    logResults(results);
    await upsertMeta("last_pulse_sync");
    console.log("🏁 Pulse Sync Complete.");
  } catch (e) {
    console.error("❌ Critical Sync Failure:", e);
  }
}

/**
 * Deep Sync
 * Fetches and upserts all project records for every student.
 * Run every 4 hours.
 */
export async function syncStudentProjects() {
  console.log("📚 Starting Project Deep Sync...");
  const students = await prisma.student.findMany({ select: { id: true, login: true } });

  await runBatched(students, async (student) => {
    const projects: FortyTwoProjectUser[] = await ftClient.getStudentProjects(student.id);
    if (!projects?.length) return;

    await Promise.allSettled(projects.map((p) => {
      const validated = p["validated?"] ?? false;
      return prisma.studentProject.upsert({
        where:  { student_id_slug: { student_id: student.id, slug: p.project.slug } },
        update: { final_mark: p.final_mark, occurrence: p.occurrence, status: p.status as ProjectStatus, validated, is_perfect: validated && p.final_mark === 100, updated_at: new Date() },
        create: { student_id: student.id, slug: p.project.slug, final_mark: p.final_mark, occurrence: p.occurrence, status: p.status as ProjectStatus, validated, is_perfect: validated && p.final_mark === 100 },
      });
    }));
  });

  await upsertMeta("last_deep_sync");
  console.log(`📚 Project Sync Complete. ${students.length} students processed.`);
}