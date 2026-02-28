import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import LogoutButton from "@/components/LogoutButton";

export default async function DashboardPage() {
  const t0 = Date.now();
  const session = await getServerSession(authOptions);
  console.log(`session: ${Date.now() - t0}ms`);
  if (!session) redirect("/");

  const t1 = Date.now();
  const [students, meta] = await Promise.all([
  prisma.student.findMany({
    where: {
      OR: [
        { is_online: true },
        { last_seen: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
      ],
    },
    orderBy: [{ is_online: "desc" }, { level: "desc" }],
    select: { id: true, login: true, display_name: true, image_url: true, level: true, is_online: true, location: true },
  }),
  prisma.systemMeta.findUnique({ where: { key: "last_pulse_sync" } }),
]);

  const online = students.filter((s) => s.is_online);
  const lastSync = meta ? new Date(meta.value) : null;
  const minutesAgo = lastSync ? Math.floor((Date.now() - lastSync.getTime()) / 60000) : null;

  return (
    <div className="min-h-screen bg-black font-mono p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-emerald-400 font-bold tracking-widest text-lg">KRAKEN</h1>
            <p className="text-zinc-600 text-xs mt-1">
              {online.length} ONLINE / {students.length} TOTAL — 42 BANGKOK
            </p>
            {minutesAgo !== null && (
              <p className="text-zinc-700 text-xs mt-0.5">synced {minutesAgo}m ago</p>
            )}
          </div>
          <LogoutButton />
        </div>

        <div className="grid grid-cols-5 gap-3">
          {students
            .filter((s) => s.is_online)
            .map((s) => (
              <StudentCard key={s.id} student={s} host={s.location ?? "—"} online />
            ))}
          {students
            .filter((s) => !s.is_online)
            .map((s) => (
              <StudentCard key={s.id} student={s} host="OFFLINE" online={false} />
            ))}
        </div>
      </div>
    </div>
  );
}

function StudentCard({ student: s, host, online }: {
  student: { login: string; display_name: string | null; image_url: string | null; level: number };
  host: string;
  online: boolean;
}) {
  return (
    <div className={`border flex flex-col gap-3 p-3 transition-all ${
      online
        ? "border-emerald-900 bg-emerald-950/20"
        : "border-zinc-800/50 opacity-40"
    }`}>
      <div className="flex items-center gap-3">
        {s.image_url ? (
          <img
            src={s.image_url}
            alt={s.login}
            className={`w-10 h-10 rounded-full ${online ? "" : "grayscale"}`}
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-500 text-sm">
            {s.login[0].toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <p className={`text-xs font-bold truncate ${online ? "text-emerald-400" : "text-zinc-400"}`}>
            {s.login}
          </p>
          {s.display_name && (
            <p className="text-zinc-600 text-xs truncate">{s.display_name}</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className={`text-xs px-2 py-0.5 border ${
          online
            ? "border-emerald-700 text-emerald-400"
            : "border-zinc-700 text-zinc-600"
        }`}>
          {host}
        </span>
        <span className="text-zinc-600 text-xs">
          LVL {s.level.toFixed(2)}
        </span>
      </div>
    </div>
  );
}