import { ftClient } from "../client";
import { prisma } from "../../prisma";
import { BLACKLIST, CURSUS_CADET, CURSUS_PISCINE, delay } from "../constants";

export async function syncNewUsers() {
  console.log("[NewUsers] 🔍 Fetching campus roster to detect new users...");
  
  // 1. Fetch current users in DB
  const existingRecords = await prisma.student.findMany({
    select: { id: true }
  });
  const existingIds = new Set(existingRecords.map(r => r.id));

  // 2. Fetch full roster
  const allUsers = await ftClient.getCampusUsers();

  // 3. Filter for new students only
  const newStudents = allUsers.filter((u) => {
    if (existingIds.has(u.id)) return false; // Skip existing
    if (u.kind !== "student") return false;
    if (BLACKLIST.includes(u.login)) return false;
    
    const imageUrl = u.image?.versions?.medium ?? u.image?.link;
    if (!imageUrl) return false; // Exclude users without an image URL

    return true;
  });

  if (newStudents.length === 0) {
    console.log("[NewUsers] ✨ No new students found.");
    return { created: 0 };
  }

  console.log(`[NewUsers] 🚀 Found ${newStudents.length} new students. Inserting...`);

  // 4. Insert new students (basic info)
  await prisma.student.createMany({
    data: newStudents.map((u) => ({
      id:             u.id,
      login:          u.login,
      display_name:   u.displayname,
      image_url:      u.image?.versions?.medium ?? u.image?.link ?? null,
      pool_month:     u.pool_month,
      pool_year:      u.pool_year,
      is_cadet:       false,
      cadet_level:    0,
      piscine_level:  0,
      correction_pts: u.correction_point ?? 0,
      wallet:         u.wallet           ?? 0,
      alumni:         u["alumni?"]       ?? false,
      status:         (u["active?"] === true) ? "ACTIVE" : "INACTIVE",
      is_online:      false,
    })),
    skipDuplicates: true,
  });

  // 5. Fetch full data (levels) for only the new students to save API calls
  console.log(`[NewUsers] 🎓 Fetching levels for ${newStudents.length} new students...`);
  
  let updated = 0;
  for (const s of newStudents) {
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

      console.log(`   [+] ${s.login.padEnd(14)} - cadet: ${is_cadet}, level: ${cadet_level}`);
      updated++;
      await delay(600); // Respect rate limit
    } catch (e: any) {
      if (e.message?.includes("429")) {
        console.warn("⏳ Rate limited — pausing 60s...");
        await delay(60_000);
      } else {
        console.error(`   ❌ ${s.login}: ${e.message}`);
      }
    }
  }

  console.log(`[NewUsers] ✅ Done. ${updated} new students fully processed.`);
  return { created: newStudents.length, fullyProcessed: updated };
}
