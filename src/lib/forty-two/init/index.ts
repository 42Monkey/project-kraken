// init/index.ts
// Full initialization sequence — run once on first deploy or after DB reset.
// Triggered by: POST /api/sync?type=init
//
// Sequence:
//   1. bootstrap  — seed all student records (safe to re-run)
//   2. levels     — recover is_cadet + cadet_level + piscine_level per student
//   3. coalitions — bulk assign both cadet and piscine coalition pools
//   4. projects   — first full project sync

import { bootstrap }      from "./bootstrap";
import { recoverLevels }  from "./levels";
import { syncCoalitions } from "../lanes/coalitions";
import { syncProjects }   from "../lanes/projects";

export async function runInit() {
  console.log("[Init] 🚀 Starting full initialization...");
  const start = Date.now();

  const bootstrapResult = await bootstrap();
  if (bootstrapResult.skipped) {
    console.log("[Init] ℹ️  DB already seeded — running levels + coalitions only.");
  }

  await recoverLevels();
  await syncCoalitions();
  await syncProjects();

  const elapsed = Math.round((Date.now() - start) / 1000);
  console.log(`[Init] ✅ Done in ${elapsed}s.`);
  return { ok: true, elapsed };
}