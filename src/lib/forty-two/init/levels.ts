// init/levels.ts
// Hits /users/:id per student to recover full cursus data.
// Sets is_cadet, cadet_level, and piscine_level in one pass.
// Run once after bootstrap — pulse keeps levels updated after that.

import { ftClient }                              from "../client";
import { prisma }                                from "../../prisma";
import { BLACKLIST, CURSUS_PISCINE, CURSUS_CADET, delay } from "../constants";

export async function recoverLevels() {
  console.log("[Levels] 🎓 Recovering levels and cadet status...");

  const students = await prisma.student.findMany({
    where:  { NOT: { login: { in: BLACKLIST } } },
    select: { id: true, login: true },
  });

  console.log(`[Levels] 📊 ${students.length} students to process`);

  let updated = 0;
  let errors  = 0;

  for (const s of students) {
    try {
      const user = await ftClient.getUser(s.id);

      const cadetEntry   = user.cursus_users?.find(
        (c: any) => (c.cursus_id ?? c.cursus?.id) === CURSUS_CADET
      );
      const piscineEntry = user.cursus_users?.find(
        (c: any) => (c.cursus_id ?? c.cursus?.id) === CURSUS_PISCINE
      );

      const is_cadet      = !!cadetEntry;
      const cadet_level   = cadetEntry?.level   ?? 0;
      const piscine_level = piscineEntry?.level ?? 0;

      await prisma.student.update({
        where: { id: s.id },
        data:  { is_cadet, cadet_level, piscine_level },
      });

      console.log(
        `   ${is_cadet ? "🎓" : "🌊"} ${s.login.padEnd(14)}` +
        `  cadet: ${cadet_level.toFixed(2).padStart(5)}` +
        `  piscine: ${piscine_level.toFixed(2).padStart(5)}`
      );

      updated++;
      await delay(600);

    } catch (e: any) {
      if (e.message?.includes("429")) {
        console.warn("⏳ Rate limited — pausing 60s...");
        await delay(60_000);
      } else {
        console.error(`   ❌ ${s.login}: ${e.message}`);
        errors++;
      }
    }
  }

  console.log(`[Levels] ✅ ${updated} updated, ${errors} errors.`);
  return { updated, errors };
}


