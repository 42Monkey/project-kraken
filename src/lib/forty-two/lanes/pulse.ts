import { ftClient } from "../client";
import { prisma }    from "../../prisma";
import { BLACKLIST, CURSUS_CADET, CURSUS_PISCINE } from "../constants";
import { FortyTwoCampusUser } from "../types";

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
  console.log("[Pulse] 💓 Starting pulse sync...");

  const allUsers = await ftClient.getCampusUsers();

  const users = allUsers.filter((u) => {
    if (u.kind !== "student")
      return false;
    if (u["active?"] !== true)
      return false;
    if (BLACKLIST.includes(u.login))
      return false;
    const hasRelevantCursus = u.cursus_users?.some(
      (c) => {
        const cid = c.cursus_id ?? c.cursus?.id;
        return cid === CURSUS_CADET || cid === CURSUS_PISCINE;
      }
    );
    return hasRelevantCursus;
  });

  console.log(`[Pulse] 📊 ${users.length} active students (filtered from ${allUsers.length} total)`);

  let updated = 0;

  for (const u of users) {
    try {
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

      await prisma.student.upsert({
        where:  { id: u.id },
        update: {
          ...baseData,
          ...(cadetLevel   != null && { cadet_level:   cadetLevel   }),
          ...(piscineLevel != null && { piscine_level: piscineLevel }),
        },
        create: {
          id:            u.id,
          login:         u.login,
          pool_month:    u.pool_month,
          pool_year:     u.pool_year,
          is_cadet:      isCadet,
          cadet_level:   cadetLevel   ?? 0,
          piscine_level: piscineLevel ?? 0,
          is_online:     false,
          ...baseData,
        },
      });

      updated++;
    } catch (error) {
      console.error(`[Pulse] ❌ Error syncing ${u.login}:`, error);
    }
  }

  console.log(`[Pulse] ✅ ${updated} cadets processed.`);
  return { updated, total: users.length };
}