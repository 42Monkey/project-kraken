// src/lib/forty-two/lanes/coalitions.ts

import { ftClient }  from "../client";
import { prisma }    from "../../prisma";
import { BLACKLIST, delay } from "../constants";
import {
  CADET_COALITION_ID_MAP,
  PISCINE_COALITION_ID_MAP,
} from "../coalitions";

/**
 * Shared helper to sync a specific pool (Cadet or Piscine).
 * Uses the /coalitions/:id/users endpoint to fetch 100 users at a time.
 */
async function syncPool(
  idMap:   Record<number, any>,
  isCadet: boolean,
  field:   "coalition_cadet" | "coalition_piscine",
) {
  const label = isCadet ? "Cadet" : "Piscine";
  console.log(`[Coalitions] 🏢 Processing ${label} pools...`);

  for (const [idStr, coalition] of Object.entries(idMap)) {
    const id = Number(idStr);
    console.log(`  → Mapping ${coalition} (ID: ${id})`);

    try {
      // Typically coalitions don't exceed 500 members per campus, so 5 pages is safe.
      for (let page = 1; page <= 5; page++) {
        const data = await ftClient.get(
          `/coalitions/${id}/users?page[size]=100&page[number]=${page}`
        );

        if (!data?.length) break;

        // Bulk update all students found in this coalition page
        await prisma.student.updateMany({
          where: {
            id:       { in: data.map((e: any) => e.id) },
            is_cadet: isCadet,
          },
          data: { [field]: coalition as any },
        });

        if (data.length < 100) break;
      }
    } catch (e) {
      console.warn(`    ⚠️ Skipping coalition ID ${idStr}:`, e);
    }

    await delay(1000);
  }
}



/**
 * Lane C — Daily Coalition Sync (Daily @ 3am)
 * Maps students to their respective house/coalition.
 * Optimized for bulk updates rather than per-student API calls.
 */
export async function syncCoalitions() {
  console.log("[Coalitions] 🛡️ Starting global coalition sync...");

  // 1. Sync Cadet mappings (Field: coalition_cadet)
  await syncPool(CADET_COALITION_ID_MAP, true, "coalition_cadet");

  // 2. Sync Piscine mappings (Field: coalition_piscine)
  await syncPool(PISCINE_COALITION_ID_MAP, false, "coalition_piscine");

  console.log("[Coalitions] ✅ Sync complete.");
  return { ok: true };
}