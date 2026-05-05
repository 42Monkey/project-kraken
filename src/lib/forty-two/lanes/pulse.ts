import { ftClient } from "../client";
import { prisma }    from "../../prisma";
import { BLACKLIST, CURSUS_CADET, CURSUS_PISCINE } from "../constants";
import { FortyTwoCampusUser } from "../types";

const MONTH_ORDER: Record<string, number> = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12
};

async function getLatestBatch() {
  const batches = await prisma.student.findMany({
    select: { pool_month: true, pool_year: true },
    distinct: ['pool_month', 'pool_year'],
    where: {
      pool_month: { not: null },
      pool_year: { not: null },
    }
  });

  if (batches.length === 0) return null;

  const sorted = [...batches].sort((a, b) => {
    const yearA = parseInt(a.pool_year!);
    const yearB = parseInt(b.pool_year!);
    if (yearA !== yearB) return yearB - yearA;

    const monthA = MONTH_ORDER[a.pool_month!.toLowerCase()] ?? 0;
    const monthB = MONTH_ORDER[b.pool_month!.toLowerCase()] ?? 0;
    return monthB - monthA;
  });

  return sorted[0];
}

// Helper to isolate levels from the 42 API's cursus_users array.
function extractLevels(u: FortyTwoCampusUser) {
  const cadet = u.cursus_users?.find(
    (c) => (c.cursus_id ?? c.cursus?.id) === CURSUS_CADET
  );
  const piscine = u.cursus_users?.find(
    (c) => (c.cursus_id ?? c.cursus?.id) === CURSUS_PISCINE
  );
  return { cadet, piscine, isCadet: !!cadet };
}

// src/lib/forty-two/lanes/pulse.ts
export async function syncPulse() {
  console.log("[Pulse] 💓 Starting pulse sync for latest batch...");

  const latestBatch = await getLatestBatch();
  if (!latestBatch) {
    console.log("[Pulse] ⚠️ No batches found in database.");
    return { updated: 0, total: 0 };
  }

  const { pool_month, pool_year } = latestBatch;
  console.log(`[Pulse] 🎯 Target batch: ${pool_month} ${pool_year}`);

  const students = await prisma.student.findMany({
    where: {
      pool_month,
      pool_year,
      status: "ACTIVE",
    },
    select: { id: true, login: true }
  });

  console.log(`[Pulse] 📊 Found ${students.length} students in latest batch.`);

  let updated = 0;

  for (const s of students) {
    try {
      if (BLACKLIST.includes(s.login)) continue;

      const u: FortyTwoCampusUser = await ftClient.getUser(s.id);

      if (u["active?"] !== true) continue;

      const hasRelevantCursus = u.cursus_users?.some(
        (c) => {
          const cid = c.cursus_id ?? c.cursus?.id;
          return cid === CURSUS_CADET || cid === CURSUS_PISCINE;
        }
      );

      if (!hasRelevantCursus) continue;

      const { cadet, piscine, isCadet } = extractLevels(u);

      const blackholeDate = cadet?.blackholed_at
        ? new Date(cadet.blackholed_at)
        : null;

      const baseData = {
        display_name:   u.displayname,
        image_url:      u.image?.versions?.medium ?? u.image?.link ?? null,
        correction_pts: u.correction_point ?? 0,
        wallet:         u.wallet           ?? 0,
        status:         "ACTIVE"           as const,
        blackhole_date: blackholeDate,
        is_cadet:       isCadet,
      };

      const cadetLevel   = cadet?.level;
      const piscineLevel = piscine?.level;

      await prisma.student.update({
        where: { id: s.id },
        data: {
          ...baseData,
          ...(cadetLevel   != null && { cadet_level:   cadetLevel   }),
          ...(piscineLevel != null && { piscine_level: piscineLevel }),
        },
      });

      updated++;
    } catch (error) {
      console.error(`[Pulse] ❌ Error syncing ${s.login}:`, error);
    }
  }

  console.log(`[Pulse] ✅ ${updated} students processed.`);
  return { updated, total: students.length };
}