// // src/app/api/sync/route.ts

// import { NextRequest, NextResponse } from "next/server";
// import { handleSync, isValidSyncType, SyncType } from "@/lib/forty-two/sync";

// const LANE_MAP: Record<SyncType, string> = {
//   presence:         "B",
//   pulse:            "A",
//   logtime:          "C",
//   projects:         "C",
//   "projects-piscine": "C",
//   "projects-cadet":   "C",
//   "scale-teams":    "C",
//   coalitions:       "C",
//   init:             "init",
// };

// export async function POST(req: NextRequest) {
//   const secret = req.headers.get("x-sync-secret");
//   if (secret !== process.env.SYNC_SECRET) {
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   }

//   const type = req.nextUrl.searchParams.get("type") ?? "";

//   if (!type) {
//     return NextResponse.json({
//       error:      "Missing type parameter",
//       validTypes: Object.keys(LANE_MAP),
//     }, { status: 400 });
//   }

//   if (!isValidSyncType(type)) {
//     return NextResponse.json({
//       error:      `Unknown type: ${type}`,
//       validTypes: Object.keys(LANE_MAP),
//     }, { status: 400 });
//   }

//   handleSync(type)
//     .then((r) => console.log(`[API] ✅ ${type} completed:`, r))
//     .catch((e) => console.error(`[API] ❌ ${type} failed:`, e));

//   return NextResponse.json({
//     ok:        true,
//     status:    "started",
//     type,
//     lane:      LANE_MAP[type as SyncType],
//     timestamp: new Date().toISOString(),
//   });
// }

// src/app/api/sync/route.ts

import { NextRequest, NextResponse } from "next/server";
import { handleSync, isValidSyncType, SyncType } from "@/lib/forty-two/sync";

const LANE_MAP: Record<SyncType, string> = {
  presence:         "B",
  pulse:            "A",
  logtime:          "C",
  projects:         "C",
  "projects-piscine": "C",
  "projects-cadet":   "C",
  "scale-teams":    "C",
  coalitions:       "C",
  init:             "init",
  "init-cadet-batch": "init",  // ← ADD THIS
  "init-blackhole":    "init",  // ← ADD THIS
  "sync-new-users":   "init",  // ← ADD THIS
};

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-sync-secret");
  if (secret !== process.env.SYNC_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const type = req.nextUrl.searchParams.get("type") ?? "";

  if (!type) {
    return NextResponse.json({
      error:      "Missing type parameter",
      validTypes: Object.keys(LANE_MAP),
    }, { status: 400 });
  }

  if (!isValidSyncType(type)) {
    return NextResponse.json({
      error:      `Unknown type: ${type}`,
      validTypes: Object.keys(LANE_MAP),
    }, { status: 400 });
  }

  handleSync(type as SyncType)
    .then((r) => console.log(`[API] ✅ ${type} completed:`, r))
    .catch((e) => console.error(`[API] ❌ ${type} failed:`, e));

  return NextResponse.json({
    ok:        true,
    status:    "started",
    type,
    lane:      LANE_MAP[type as SyncType],
    timestamp: new Date().toISOString(),
  });
}