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
  // Every 30 minutes → 2 req/hour
  cron.schedule("*/30 * * * *", () => {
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
  // LANE C — Daily Batch (staggered to avoid peak overlap)
  // ============================================================
  cron.schedule("*/30 * * * *", () => {
    handleSync("logtime").catch(console.error);
  });

  // ============================================================
  // LANE C — Scale-teams Freshness
  // ============================================================
  // Every hour → 1 req/hour
  cron.schedule("0 * * * *", () => {
    handleSync("scale-teams").catch(console.error);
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