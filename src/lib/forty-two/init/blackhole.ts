// src/lib/forty-two/init/blackhole.ts
// One-time init — fetches blackholed_at for all cadets from /users/:login/cursus_users
// Safe to re-run: updates all cadets every time (blackhole date can change as students earn XP)

import { ftClient } from "../client";
import { prisma }   from "../../prisma";

export async function initBlackholeDates() {
  console.log("[Blackhole] 🕳️  Syncing blackhole dates...");

  const cadets = await prisma.student.findMany({
    where:  { is_cadet: true, status: "ACTIVE" },
    select: { id: true, login: true },
  });

  console.log(`[Blackhole] 📋 ${cadets.length} active cadets to process...`);

  let updated = 0;
  let nulled  = 0;
  let failed  = 0;

  const BATCH_SIZE = 10;
  for (let i = 0; i < cadets.length; i += BATCH_SIZE) {
    const chunk = cadets.slice(i, i + BATCH_SIZE);

    await Promise.all(chunk.map(async (cadet) => {
      try {
        const cursusUsers = await ftClient.get(`/users/${cadet.login}/cursus_users`);
        const entry = cursusUsers?.find((c: any) => c.cursus_id === 21);

        const blackholeDate = entry?.blackholed_at
          ? new Date(entry.blackholed_at)
          : null;

        await prisma.student.update({
          where: { id: cadet.id },
          data:  { blackhole_date: blackholeDate },
        });

        if (blackholeDate) updated++;
        else               nulled++;

      } catch (err) {
        console.error(`[Blackhole] ❌ Failed for ${cadet.login}:`, err);
        failed++;
      }
    }));

    if (i + BATCH_SIZE < cadets.length) {
      await new Promise((r) => setTimeout(r, 500));
    }

    console.log(`[Blackhole] ... ${Math.min(i + BATCH_SIZE, cadets.length)}/${cadets.length}`);
  }

  console.log(`[Blackhole] ✅ Done — with date: ${updated}, null: ${nulled}, failed: ${failed}`);
  return { updated, nulled, failed };
}