// src/lib/forty-two/init/cadet-batch.ts
// One-time init — fetches cursus begin_at for all cadets and assigns batch number.
// Safe to re-run: skips students who already have cadet_batch set.

import { ftClient } from "../client";
import { prisma }   from "../../prisma";

// Bangkok cadet intake dates — chronological order = batch number
// begin_at from cursus_id=21 falls within these windows
const BATCH_WINDOWS = [
  { batch: 1, from: new Date("2021-07-01"), to: new Date("2021-12-31") }, // Aug 2021
  { batch: 2, from: new Date("2022-01-01"), to: new Date("2022-07-31") }, // Feb 2022
  { batch: 3, from: new Date("2022-08-01"), to: new Date("2023-01-31") }, // Aug 2022
  { batch: 4, from: new Date("2023-02-01"), to: new Date("2023-07-31") }, // Feb 2023
  { batch: 5, from: new Date("2023-08-01"), to: new Date("2024-01-31") }, // Aug 2023
  { batch: 6, from: new Date("2024-02-01"), to: new Date("2024-07-31") }, // Feb 2024
  { batch: 7, from: new Date("2024-08-01"), to: new Date("2025-07-31") }, // Aug 2024
  { batch: 8, from: new Date("2025-08-01"), to: new Date("2026-12-31") }, // Aug 2025
];

export function getBatchNumber(beginAt: Date): number | null {
  for (const w of BATCH_WINDOWS) {
    if (beginAt >= w.from && beginAt <= w.to) return w.batch;
  }
  return null;
}

export async function initCadetBatch() {
  console.log("[CadetBatch] 🎓 Backfilling cadet batch numbers...");

  // Only process cadets missing cadet_batch
  const cadets = await prisma.student.findMany({
    where:  { is_cadet: true, cadet_batch: null },
    select: { id: true, login: true },
  });

  if (cadets.length === 0) {
    console.log("[CadetBatch] ✅ All cadets already have batch numbers — skipping.");
    return { skipped: true };
  }

  console.log(`[CadetBatch] 📋 ${cadets.length} cadets to process...`);

  let success = 0;
  let failed  = 0;
  let unknown = 0;

  // Process in batches of 10 to avoid rate limiting
  const BATCH_SIZE = 10;
  for (let i = 0; i < cadets.length; i += BATCH_SIZE) {
    const chunk = cadets.slice(i, i + BATCH_SIZE);

    await Promise.all(chunk.map(async (cadet) => {
      try {
        const cursusUsers = await ftClient.get(`/users/${cadet.login}/cursus_users`);
        const entry = cursusUsers?.find((c: any) => c.cursus_id === 21);

        if (!entry?.begin_at) {
          console.warn(`[CadetBatch] ⚠️  No cursus_id=21 for ${cadet.login}`);
          unknown++;
          return;
        }

        const beginAt = new Date(entry.begin_at);
        const batch   = getBatchNumber(beginAt);

        if (!batch) {
          console.warn(`[CadetBatch] ⚠️  No batch window match for ${cadet.login} (${entry.begin_at})`);
          unknown++;
          return;
        }

        await prisma.student.update({
          where: { id: cadet.id },
          data:  { cadet_batch: beginAt },
        });

        success++;
      } catch (err) {
        console.error(`[CadetBatch] ❌ Failed for ${cadet.login}:`, err);
        failed++;
      }
    }));

    // Small delay between chunks to respect rate limits
    if (i + BATCH_SIZE < cadets.length) {
      await new Promise((r) => setTimeout(r, 500));
    }

    console.log(`[CadetBatch] ... ${Math.min(i + BATCH_SIZE, cadets.length)}/${cadets.length}`);
  }

  console.log(`[CadetBatch] ✅ Done — success: ${success}, unknown: ${unknown}, failed: ${failed}`);
  return { success, unknown, failed };
}

// Derive batch number from a cadet_batch DateTime for display
export function getBatchFromDate(date: Date | null): number | null {
  if (!date) return null;
  return getBatchNumber(date);
}