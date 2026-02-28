import { NextRequest, NextResponse } from "next/server";
import { syncPiscineUsers, syncStudentProjects, syncAllCoalitions } from "@/lib/forty-two/sync";

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-sync-secret");
  if (secret !== process.env.SYNC_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const type = req.nextUrl.searchParams.get("type");

  if (type === "deep") {
    syncStudentProjects().catch(console.error);
    return NextResponse.json({ ok: true, status: "started", type: "deep" });
  }

  if (type === "coalitions") {
    syncAllCoalitions().catch(console.error);
    return NextResponse.json({ ok: true, status: "started", type: "coalitions" });
  }

  syncPiscineUsers().catch(console.error);
  return NextResponse.json({ ok: true, status: "started", type: "pulse" });
}