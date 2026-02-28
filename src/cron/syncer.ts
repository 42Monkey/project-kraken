import { syncPiscineUsers, syncStudentProjects, syncAllCoalitions } from "@/lib/forty-two/sync";
import cron from "node-cron";

export function startCron() {
  console.log("⏰ Kraken Cron Started (with node-cron).");

  // Every 10 minutes: Pulse Sync
  cron.schedule("*/10 * * * *", async () => {
    console.log("⏰ Scheduled Pulse Sync starting...");
    await syncPiscineUsers();
  });

  // Every 4 hours: Deep Sync
  cron.schedule("0 */4 * * *", async () => {
    console.log("⏰ Scheduled Deep Sync starting...");
    await syncStudentProjects();
  });

  // Once a day at 3am: Coalition Sync
  cron.schedule("0 3 * * *", async () => {
    console.log("⏰ Scheduled Coalition Sync starting...");
    await syncAllCoalitions();
  });

  // Friday special targets
  cron.schedule("5 13 * * 5", async () => { await syncPiscineUsers(); });
  cron.schedule("5 17 * * 5", async () => { await syncPiscineUsers(); });

  // Startup sync
  syncPiscineUsers().then(() => console.log("✅ Initial startup sync complete."));
}