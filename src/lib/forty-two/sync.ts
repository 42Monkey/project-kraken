// // src/lib/forty-two/sync.ts
// // Pure router — no business logic.
// import { syncPresence }   from "./lanes/presence";
// import { syncPulse }      from "./lanes/pulse";
// import { syncCoalitions } from "./lanes/coalitions";
// import { syncLogtime }    from "./lanes/logtime";
// import { syncProjects }   from "./lanes/projects";
// import { syncScaleTeams } from "./lanes/scale-teams";
// import { runInit }        from "./init/index";
// import { initCadetBatch } from "./init/cadet-batch";

// /**
//  * Sync Types — 3-Lane Architecture
//  * Lane A (Pulse)    → Every 4 hrs: Stats & Levels
//  * Lane B (Presence) → Every 1 min: Online Status
//  * Lane C (Deep)     → Daily: Logtime, Projects, Scale-teams
//  * Init (Sequence)   → Manual only: Bootstrap & Recovery
//  */
// export type SyncType =
//   | "presence"          // Lane B — online/offline (every 1 min)
//   | "pulse"             // Lane A — levels + stats (every 4 hrs)
//   | "coalitions"        // Manual — coalition assignments
//   | "logtime"           // Lane C — weekly logtime online-only (daily 3am)
//   | "projects"          // Manual — full project sync (all students)
//   | "projects-piscine"  // Lane C — piscine projects (daily 1am)
//   | "projects-cadet"    // Lane C — cadet projects (daily 2am)
//   | "scale-teams"       // Lane C — peer evaluations (3am + 11am + 7pm)
//   | "init"              // Manual — full initialization sequence
//   | "init-cadet-batch"; // Manual — one-time cadet batch backfill

// export function isValidSyncType(type: string): type is SyncType {
//   const valid: SyncType[] = [
//     "presence", "pulse", "coalitions", "logtime",
//     "projects", "projects-piscine", "projects-cadet",
//     "scale-teams", "init", "init-cadet-batch",
//   ];
//   return valid.includes(type as SyncType);
// }

// export async function handleSync(type: SyncType) {
//   console.log(`[Router] → ${type}`);
//   try {
//     switch (type) {
//       case "presence":          return await syncPresence();
//       case "pulse":             return await syncPulse();
//       case "coalitions":        return await syncCoalitions();
//       case "logtime":           return await syncLogtime();
//       case "projects":          return await syncProjects();
//       case "projects-piscine":  return await syncProjects(false);
//       case "projects-cadet":    return await syncProjects(true);
//       case "scale-teams":       return await syncScaleTeams();
//       case "init":              return await runInit();
//       case "init-cadet-batch":  return await initCadetBatch();
//       default:                  throw new Error(`Unknown sync type: ${type}`);
//     }
//   } catch (e) {
//     console.error(`[Router] ❌ ${type} failed:`, e);
//     throw e;
//   }
// }

// src/lib/forty-two/sync.ts
// Pure router — no business logic.
import { syncPresence }     from "./lanes/presence";
import { syncPulse }        from "./lanes/pulse";
import { syncCoalitions }   from "./lanes/coalitions";
import { syncLogtime }      from "./lanes/logtime";
import { syncProjects }     from "./lanes/projects";
import { syncScaleTeams }   from "./lanes/scale-teams";
import { runInit }          from "./init/index";
import { initCadetBatch }   from "./init/cadet-batch";
import { initBlackholeDates } from "./init/blackhole";
import { syncNewUsers }       from "./init/new-users";

/**
 * Sync Types — 3-Lane Architecture
 * Lane A (Pulse)    → Every 4 hrs: Stats & Levels
 * Lane B (Presence) → Every 1 min: Online Status
 * Lane C (Deep)     → Daily: Logtime, Projects, Scale-teams
 * Init (Sequence)   → Manual only: Bootstrap & Recovery
 */
export type SyncType =
  | "presence"          // Lane B — online/offline (every 1 min)
  | "pulse"             // Lane A — levels + stats (every 4 hrs)
  | "coalitions"        // Manual — coalition assignments
  | "logtime"           // Lane C — weekly logtime online-only (daily 3am)
  | "projects"          // Manual — full project sync (all students)
  | "projects-piscine"  // Lane C — piscine projects (daily 1am)
  | "projects-cadet"    // Lane C — cadet projects (daily 2am)
  | "scale-teams"       // Lane C — peer evaluations (3am + 11am + 7pm)
  | "init"              // Manual — full initialization sequence
  | "init-cadet-batch"  // Manual — one-time cadet batch backfill
  | "init-blackhole"    // Manual — backfill blackhole dates (re-run anytime)
  | "sync-new-users";   // Manual — sync new users specifically

export function isValidSyncType(type: string): type is SyncType {
  const valid: SyncType[] = [
    "presence", "pulse", "coalitions", "logtime",
    "projects", "projects-piscine", "projects-cadet",
    "scale-teams", "init", "init-cadet-batch", "init-blackhole", "sync-new-users",
  ];
  return valid.includes(type as SyncType);
}

export async function handleSync(type: SyncType) {
  console.log(`[Router] → ${type}`);
  try {
    switch (type) {
      case "presence":          return await syncPresence();
      case "pulse":             return await syncPulse();
      case "coalitions":        return await syncCoalitions();
      case "logtime":           return await syncLogtime();
      case "projects":          return await syncProjects();
      case "projects-piscine":  return await syncProjects(false);
      case "projects-cadet":    return await syncProjects(true);
      case "scale-teams":       return await syncScaleTeams();
      case "init":              return await runInit();
      case "init-cadet-batch":  return await initCadetBatch();
      case "init-blackhole":    return await initBlackholeDates();
      case "sync-new-users":    return await syncNewUsers();
      default:                  throw new Error(`Unknown sync type: ${type}`);
    }
  } catch (e) {
    console.error(`[Router] ❌ ${type} failed:`, e);
    throw e;
  }
}