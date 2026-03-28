// src/lib/forty-two/lanes/logtime.ts

import { ftClient }                     from "../client";
import { prisma }                       from "../../prisma";
import { BLACKLIST, runBatched, delay } from "../constants";

/**
 * Calculates how many days have passed since the start of a Piscine month.
 * Limits the range to 26 days (standard Piscine length).
 */
function calculatePiscineDays(month?: string | null, year?: string | null): number {
  if (!month || !year) return 7;
  
  const monthMap: Record<string, number> = {
    january: 0, february: 1, march: 2,     april: 3,
    may: 4,     june: 5,     july: 6,      august: 7,
    september: 8, october: 9, november: 10, december: 11,
  };

  const start     = new Date(parseInt(year), monthMap[month.toLowerCase()] ?? 0, 1);
  const daysSince = Math.ceil((Date.now() - start.getTime()) / 86_400_000);
  
  return Math.min(26, Math.max(1, daysSince));
}

/**
 * Lane C — Logtime Sync (Every 30 min)
 * Resource-Saving Strategy: Only syncs students currently online.
 * Cadet: Rolling 7-day window.
 * Piscine: Days since start of their specific pool.
 */
export async function syncLogtime() {
  console.log("[Logtime] ⏱️ Syncing logtime for online students...");

  // 1. Target only active users to save API credits
  const online = await prisma.student.findMany({
    where:  { is_online: true, NOT: { login: { in: BLACKLIST } } },
    select: { id: true, is_cadet: true, pool_month: true, pool_year: true },
  });

  if (!online.length) {
    console.log("[Logtime] ℹ️ Nobody online. Skipping sync.");
    return { synced: 0 };
  }

  

  // 2. Execute batched API calls (Respecting 2 req/s limit)
  await runBatched(online, async (s) => {
    try {
      const days    = s.is_cadet ? 7 : calculatePiscineDays(s.pool_month, s.pool_year);
      const logTime = await ftClient.getStudentLogtime(s.id, days);

      await prisma.student.update({
        where: { id: s.id },
        data:  { 
          weekly_logtime: logTime, 
          lastLogSync:    new Date() 
        },
      });
    } catch (error) {
      console.error(`[Logtime] ❌ Failed to sync ID ${s.id}:`, error);
    }
  });

  console.log(`[Logtime] ✅ ${online.length} students updated.`);
  return { synced: online.length };
}