import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

// Rank deduction based on standard 42 projects
function deduceRank(projectSlugs: string[]): string {
  if (projectSlugs.includes("ft_transcendence")) return "RANK 06";
  if (projectSlugs.includes("cpp-module-09"))    return "RANK 05";
  if (projectSlugs.includes("minishell"))        return "RANK 03";
  if (projectSlugs.includes("get_next_line"))    return "RANK 01";
  return "RANK 00";
}

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const presenceMode = searchParams.get("presence") || "status";
  const sortMode     = searchParams.get("sort") || "level";
  const viewMode     = searchParams.get("view") || "cadet";

  const where: any = {};
  if (presenceMode === "on")  where.is_online = true;
  if (presenceMode === "off") where.is_online = false;
  
  if (viewMode === "piscine") where.is_cadet = false;
  if (viewMode === "cadet")   where.is_cadet = true;

  try {
    const rawStudents = await prisma.student.findMany({
      where,
      select: {
        id: true,
        login: true,
        display_name: true,
        image_url: true,
        is_online: true,
        is_cadet: true,
        alumni: true,
        location: true,
        last_seen: true,
        cadet_level: true,
        piscine_level: true,
        projects: {
          where: { status: "finished" },
          select: { slug: true },
        },
      },
      orderBy: sortMode === "level" 
        ? (viewMode === "piscine" ? { piscine_level: 'desc' } : { cadet_level: 'desc' })
        : { login: 'asc' }
    });

    const students = rawStudents.map(s => ({
      id: s.id,
      login: s.login,
      display_name: s.display_name,
      image_url: s.image_url,
      is_online: s.is_online,
      is_cadet: s.is_cadet,
      is_alumni: s.alumni,
      location: s.location,
      last_seen: s.last_seen,
      level: viewMode === "piscine" ? (s.piscine_level ?? 0) : (s.cadet_level ?? 0),
      display_rank: deduceRank(s.projects.map(p => p.slug)),
    }));

    return NextResponse.json(students, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("Dashboard API Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
