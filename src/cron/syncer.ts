// src/cron/syncer.ts

import cron from "node-cron";
import { handleSync } from "@/lib/forty-two/sync";

let started = false;

export function startCron() {
  if (started) {
    console.log("⏰ Cron already running, skipping duplicate init.");
    return;
  }
  started = true;
  console.log("⏰ Kraken Cron Started.");

  // ============================================================
  // LANE B — Presence (1 req/run)
  // ============================================================
  // Every 5 minutes → 12 req/hour
  cron.schedule("*/5 * * * *", () => {
    handleSync("presence").catch(console.error);
  });

  // ============================================================
  // LANE A — Pulse (2-4 req/run)
  // ============================================================
  // Every 4 hours → ~1 req/hour avg
  cron.schedule("0 */4 * * *", () => {
    handleSync("pulse").catch(console.error);
  });

  // ============================================================
  // LANE C — Logtime (online students only)
  // ============================================================
  // Every 30 minutes
  cron.schedule("*/30 * * * *", () => {
    handleSync("logtime").catch(console.error);
  });

  // ============================================================
  // LANE C — Projects & Scale-teams (hour-parity stagger)
  // ============================================================
  // Odd  hours → cadet projects  + scale-teams
  // Even hours → piscine projects
  // This halves the API call count per cycle.
  cron.schedule("0 * * * *", () => {
    const hour = new Date().getUTCHours();
    const isOddHour = hour % 2 === 1;

    if (isOddHour) {
      console.log(`[Cron] 🕐 Odd hour (${hour}h UTC) → cadet projects + scale-teams`);
      handleSync("projects-cadet").catch(console.error);
      // Stagger scale-teams 2 min after projects start
      setTimeout(() => {
        handleSync("scale-teams").catch(console.error);
      }, 2 * 60 * 1000);
    } else {
      console.log(`[Cron] 🕐 Even hour (${hour}h UTC) → piscine projects`);
      handleSync("projects-piscine").catch(console.error);
    }
  });

  // ============================================================
  // Startup — first presence only
  // ============================================================
  setTimeout(() => {
    handleSync("presence").catch(console.error);
  }, 3000);
}

// ============================================================
// MANUAL TRIGGERS
// ============================================================
// Init (run once after DB reset, ~4-5 min):
// curl -X POST "http://localhost:8080/api/sync?type=init" -H "x-sync-secret: SYNC_SECRET"
//
// Coalitions (run after init or when coalitions change):
// curl -X POST "http://localhost:8080/api/sync?type=coalitions" -H "x-sync-secret: SYNC_SECRET"
//
// Full project sync (all students):
// curl -X POST "http://localhost:8080/api/sync?type=projects" -H "x-sync-secret: SYNC_SECRET"
//
// Piscine projects only:
// curl -X POST "http://localhost:8080/api/sync?type=projects-piscine" -H "x-sync-secret: SYNC_SECRET"
//
// Cadet projects only:
// curl -X POST "http://localhost:8080/api/sync?type=projects-cadet" -H "x-sync-secret: SYNC_SECRET"