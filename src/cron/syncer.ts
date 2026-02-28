import { syncPiscineUsers, syncStudentProjects } from "@/lib/forty-two/sync";
import cron from "node-cron";

export function startCron() {
  console.log("⏰ Kraken Cron Started (with node-cron).");

  cron.schedule("*/10 * * * *", async () => {
    console.log("⏰ Scheduled Pulse Sync starting...");
    await syncPiscineUsers();
  });

  // Every 4 hours: Deep Sync (projects, marks)
  cron.schedule("0 */4 * * *", async () => {
    console.log("⏰ Scheduled Deep Sync starting...");
    await syncStudentProjects();
  });

  // After Friday Exans (1, 2, 3)
  cron.schedule("5 13 * * 5", async () => {
    console.log("⏰ Friday 13:05 Targeted Sync...");
    await syncPiscineUsers();
  });

  // After Final Exam
  cron.schedule("5 17 * * 5", async () => {
    console.log("⏰ Friday 17:05 Targeted Sync...");
    await syncPiscineUsers();
  });

  // Run once on startup to ensure data is fresh.
  syncPiscineUsers().then(() => {
    console.log("✅ Initial startup sync complete.");
  });
}