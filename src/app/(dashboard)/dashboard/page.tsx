import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { COALITION_CONFIG } from "@/lib/forty-two/coalitions";
import DashboardClient from "./DashboardClient";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");

  const [students, meta] = await Promise.all([
    prisma.student.findMany({
      where: {
        OR: [
          { is_online: true },
          { last_seen: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
        ],
      },
      orderBy: [{ is_online: "desc" }, { level: "desc" }],
      select: {
        id: true,
        login: true,
        display_name: true,
        image_url: true,
        level: true,
        is_online: true,
        location: true,
        coalition: true,
        last_seen: true,
        correction_pts: true,
      },
    }),
    prisma.systemMeta.findUnique({ where: { key: "last_pulse_sync" } }),
  ]);

  const onlineCount = students.filter((s) => s.is_online).length;
  const lastSync = meta ? new Date(meta.value) : null;
  const minutesAgo = lastSync
    ? Math.floor((Date.now() - lastSync.getTime()) / 60000)
    : null;

  return (
    <DashboardClient
      students={students}
      onlineCount={onlineCount}
      totalCount={students.length}
      minutesAgo={minutesAgo}
      coalitionConfig={COALITION_CONFIG}
    />
  );
}