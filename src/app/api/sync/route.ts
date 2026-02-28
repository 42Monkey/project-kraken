import { NextRequest, NextResponse } from "next/server";
import { syncPiscineUsers, syncStudentProjects } from "@/lib/forty-two/sync";

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-sync-secret");
  if (secret !== process.env.SYNC_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const deep = req.nextUrl.searchParams.get("deep") === "1";

  if (deep) {
    syncStudentProjects().catch(console.error);
  } else {
    syncPiscineUsers().catch(console.error);
  }

  return NextResponse.json({ ok: true, status: "started" });
}