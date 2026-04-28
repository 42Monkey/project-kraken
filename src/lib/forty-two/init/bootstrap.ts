import { ftClient } from "../client";
import { prisma }   from "../../prisma"; // Ensure this points to your prisma instance
import { 
  BLACKLIST, 
  CURSUS_CADET, 
  CURSUS_PISCINE 
} from "../constants";

export async function bootstrap() {
  console.log("[Bootstrap] 🌱 Seeding student records...");

  // 1. Check if we already have data
  const existing = await prisma.student.count();
  if (existing > 0) {
    console.log(`[Bootstrap] ⏭️ Already have ${existing} students — skipping.`);
    return { skipped: true, count: existing };
  }

  // 2. Fetch the roster
  const allUsers = await ftClient.getCampusUsers();
  
  // 3. Relaxed Filter: Catch potential students (Active or Alumni)
  const students = allUsers.filter((u) => {
    if (u.kind !== "student") return false;
    if (BLACKLIST.includes(u.login)) return false;
    return u["active?"] === true || u["alumni?"] === true;
  });

  console.log(`[Bootstrap] 📊 Found ${students.length} potential students.`);

  // 4. Batch Insert
  await prisma.student.createMany({
    data: students.map((u) => ({
      id:             u.id,
      login:          u.login,
      display_name:   u.displayname,
      image_url:      u.image?.versions?.medium ?? u.image?.link ?? null,
      pool_month:     u.pool_month,
      pool_year:      u.pool_year,
      is_cadet:       false, // Will be corrected by 'pulse' sync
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

  console.log(`[Bootstrap] ✅ ${students.length} students seeded.`);
  return { skipped: false, created: students.length };
}