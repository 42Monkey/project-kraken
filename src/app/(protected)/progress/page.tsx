// src/app/(protected)/progress/page.tsx

interface ProgressItem {
  label:    string;
  file:     string;
  done:     boolean;
  skipped?: boolean;
}

interface ProgressSection {
  title: string;
  items: ProgressItem[];
}

export default function KrakenProgress() {
  const sections: ProgressSection[] = [
    {
      title: "🗄️ Data Layer",
      items: [
        { label: "Prisma Schema — Student, Project, ScaleTeam, Snapshot", file: "prisma/schema.prisma", done: true },
        { label: "Enums (Coalition, ProjectStatus, AuditFlag)", file: "prisma/schema.prisma", done: true },
        { label: "Indexes & Relations", file: "prisma/schema.prisma", done: true },
        { label: "StudentSnapshot — weekly archival for all-time leaderboards", file: "prisma/schema.prisma", done: true },
        { label: "cadet_batch — cursus begin_at per student", file: "prisma/schema.prisma", done: true },
        { label: "blackhole_date — per cadet", file: "prisma/schema.prisma", done: true },

      ],
    },
    {
      title: "🦑 42 API Client",
      items: [
        { label: "OAuth Token Caching", file: "src/lib/forty-two/client.ts", done: true },
        { label: "Request wrapper (timeout + 429 retry)", file: "src/lib/forty-two/client.ts", done: true },
        { label: "getCampusUsers() — full roster", file: "src/lib/forty-two/client.ts", done: true },
        { label: "getActiveLocations()", file: "src/lib/forty-two/client.ts", done: true },
        { label: "getStudentLogtime()", file: "src/lib/forty-two/client.ts", done: true },
        { label: "getStudentProjects() — paginated", file: "src/lib/forty-two/client.ts", done: true },
        { label: "getRecentScaleTeams() — campus endpoint", file: "src/lib/forty-two/client.ts", done: true },

        { label: "Coalition config + ID map (Bangkok)", file: "src/lib/forty-two/coalitions.ts", done: true },
      ],
    },
    {
      title: "🔄 Sync Lanes",
      items: [
        { label: "syncPresence() — active locations", file: "src/lib/forty-two/lanes/presence.ts", done: true },
        { label: "syncPulse() — levels, stats, blackhole_date", file: "src/lib/forty-two/lanes/pulse.ts", done: true },
        { label: "syncLogtime() — weekly logtime", file: "src/lib/forty-two/lanes/logtime.ts", done: true },
        { label: "syncProjects() — piscine + cadet, is_perfect", file: "src/lib/forty-two/lanes/projects.ts", done: true },
        { label: "syncCoalitions() — bulk via /coalitions/:id/users", file: "src/lib/forty-two/lanes/coalitions.ts", done: true },

        { label: "archiveWeekly() — snapshot lane (cron)", file: "src/lib/forty-two/lanes/archive-weekly.ts", done: false },
      ],
    },
    {
      title: "🛠️ Init Lanes (Manual)",
      items: [
        { label: "bootstrap() — seed all students once", file: "src/lib/forty-two/init/bootstrap.ts", done: true },
        { label: "initCadetBatch() — backfill cursus begin_at", file: "src/lib/forty-two/init/cadet-batch.ts", done: true },
        { label: "initBlackholeDates() — backfill blackholed_at", file: "src/lib/forty-two/init/blackhole.ts", done: true },
        { label: "levels.ts — level recovery for edge cases", file: "src/lib/forty-two/init/levels.ts", done: true },
      ],
    },
    {
      title: "⚙️ Infrastructure",
      items: [
        { label: "Docker Compose (PostgreSQL + Next.js + Nginx)", file: "docker-compose.yml", done: true },
        { label: "Nginx reverse proxy + 120s timeout", file: "nginx.conf", done: true },
        { label: "Entrypoint script", file: "scripts/entrypoint.sh", done: true },
        { label: "Cron scheduler — presence/pulse/logtime/projects", file: "src/cron/syncer.ts", done: true },
        { label: "archiveWeekly cron — Saturday 11pm", file: "src/cron/syncer.ts", done: false },
        { label: "IP Whitelist", file: "nginx.conf", done: false, skipped: true },
      ],
    },
    {
      title: "🔐 Auth",
      items: [
        { label: "42 OAuth provider (NextAuth v4)", file: "src/lib/auth.ts", done: true },
        { label: "JWT session strategy", file: "src/lib/auth.ts", done: true },
        { label: "Staff whitelist (ALLOWED_LOGINS)", file: "src/lib/auth.ts", done: true },
        { label: "Route protection", file: "src/app/(protected)/layout.tsx", done: true },
        { label: "Login + unauthorized pages", file: "src/app/page.tsx", done: true },
      ],
    },
    {
      title: "📊 Dashboard",
      items: [
        { label: "Student cards — login, level, avatar, location, coalition", file: "src/app/(protected)/dashboard/StudentCard.tsx", done: true },
        { label: "Cadet rank badge (R00–R06)", file: "src/app/(protected)/dashboard/StudentCard.tsx", done: true },
        { label: "Title winner badges (gold, per view)", file: "src/app/(protected)/dashboard/StudentCard.tsx", done: true },
        { label: "Time-based grouping (online/<1h/<6h/<24h/inactive)", file: "src/app/(protected)/dashboard/Client.tsx", done: true },
        { label: "Collapsible sections", file: "src/app/(protected)/dashboard/Section.tsx", done: true },
        { label: "View — CAMPUS / PISCINE / CADET", file: "src/app/(protected)/dashboard/Controls.tsx", done: true },
        { label: "Coalition filter + presence toggle + sort", file: "src/app/(protected)/dashboard/Controls.tsx", done: true },
        { label: "URL state sync", file: "src/app/(protected)/dashboard/Client.tsx", done: true },
      ],
    },
    {
      title: "🧪 Projects — The Matrix",
      items: [
        { label: "Project grid (students × projects)", file: "src/app/(protected)/projects/page.tsx", done: true },
        { label: "PISCINE view — Shell/C/Rush/BSQ/Exam", file: "src/app/(protected)/projects/constants.ts", done: true },
        { label: "CORE view — R00–R06 + exams", file: "src/app/(protected)/projects/constants.ts", done: true },
        { label: "Badge — gold/green/red/pending + retry count", file: "src/app/(protected)/projects/Badge.tsx", done: true },
        { label: "Piscine score + grade (A/B+/B/C+/C)", file: "src/app/(protected)/projects/StudentRow.tsx", done: true },
        { label: "PISCINE batch filter — CURRENT / CAMPUS", file: "src/app/(protected)/projects/Controls.tsx", done: true },
        { label: "CORE batch filter — BATCH #1–#8", file: "src/app/(protected)/projects/Controls.tsx", done: true },
        { label: "Coalition filter, URL state sync, sort", file: "src/app/(protected)/projects/Client.tsx", done: true },
        { label: "OUTER view", file: "src/app/(protected)/projects/page.tsx", done: false, skipped: true },
        { label: "First Blood badge", file: "src/app/(protected)/projects/Badge.tsx", done: false },

      ],
    },
    {
      title: "📈 Stats",
      items: [
        { label: "PISCINE / CADET view toggle + CURRENT/CAMPUS batch", file: "src/app/(protected)/stats/Client.tsx", done: true },
        { label: "The Resident — weekly logtime top 10", file: "src/app/(protected)/stats/page.tsx", done: true },
        { label: "The Auditor — evaluation points top 10", file: "src/app/(protected)/stats/page.tsx", done: true },
        { label: "The Billionaire — wallet top 10 (cadet)", file: "src/app/(protected)/stats/page.tsx", done: true },
        { label: "The Tenacious — most retries top 10", file: "src/app/(protected)/stats/page.tsx", done: true },
        // { label: "The Danger Zone — closest to blackhole (cadet)", file: "src/app/(protected)/stats/page.tsx", done: true },
        { label: "ALL TIME toggle — best week ever (snapshots)", file: "src/app/(protected)/stats/Client.tsx", done: true },

      ],
    },
    {
      title: "👤 Profile",
      items: [
        { label: "/profile — own profile page", file: "src/app/(protected)/profile/page.tsx", done: true },
        { label: "Level bar + progression chart (snapshots)", file: "src/app/(protected)/profile/Client.tsx", done: true },
        { label: "Stats — correction pts, wallet, logtime, projects", file: "src/app/(protected)/profile/Client.tsx", done: true },
        { label: "Blackhole countdown (color-coded)", file: "src/app/(protected)/profile/Client.tsx", done: true },
        { label: "Batch + coalition + pool tags", file: "src/app/(protected)/profile/Client.tsx", done: true },
        { label: "Projects list — ALL/VALIDATED/FAILED tabs", file: "src/app/(protected)/profile/Client.tsx", done: true },
        { label: "Titles + Achievements from 42 API (live)", file: "src/app/(protected)/profile/Client.tsx", done: true },
        { label: "/profile/[login] — view any student", file: "src/app/(protected)/profile/[login]/page.tsx", done: false },
      ],
    },

  ];

  const allItems       = sections.flatMap((s) => s.items).filter((i) => !i.skipped);
  const doneItems      = allItems.filter((i) => i.done);
  const overallPercent = Math.round((doneItems.length / allItems.length) * 100);

  return (
    <div className="min-h-screen bg-black text-zinc-100 p-8 font-mono">
      <div className="max-w-3xl mx-auto">

        <div className="mb-8">
          <h1 className="text-emerald-400 font-bold tracking-widest text-lg">KRAKEN</h1>
          <p className="text-zinc-600 text-xs mt-1">42 Bangkok — Build Progress</p>
        </div>

        {/* Overall */}
        <div className="border border-zinc-700 p-5 mb-8">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs text-zinc-500 tracking-widest">OVERALL</span>
            <span className="text-2xl font-bold text-white">{overallPercent}%</span>
          </div>
          <div className="w-full bg-zinc-900 h-1.5">
            <div className="bg-emerald-500 h-1.5 transition-all" style={{ width: `${overallPercent}%` }} />
          </div>
          <p className="text-zinc-600 text-xs mt-2">{doneItems.length} / {allItems.length} tasks complete</p>
        </div>


        <div className="flex flex-col gap-4">
          {sections.map((section) => {
            const sectionItems   = section.items.filter((i) => !i.skipped);
            const sectionDone    = sectionItems.filter((i) => i.done).length;
            const sectionPercent = sectionItems.length > 0
              ? Math.round((sectionDone / sectionItems.length) * 100)
              : 0;
            const barColor = sectionPercent === 100 ? "bg-emerald-500"
              : sectionPercent > 0 ? "bg-yellow-400"
              : "bg-zinc-700";

            return (
              <div key={section.title} className="border border-zinc-800 p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-semibold text-zinc-300">{section.title}</span>
                  <span className="text-xs text-zinc-500">{sectionPercent}%</span>
                </div>
                <div className="w-full bg-zinc-900 h-1 mb-4">
                  <div className={`${barColor} h-1 transition-all`} style={{ width: `${sectionPercent}%` }} />
                </div>
                <div className="flex flex-col gap-2">
                  {section.items.map((item) => (
                    <div key={item.label} className="flex items-start gap-2 text-xs">
                      {item.skipped ? (
                        <span className="text-zinc-700 mt-0.5">—</span>
                      ) : item.done ? (
                        <span className="text-emerald-400 mt-0.5">✓</span>
                      ) : (
                        <span className="text-zinc-600 mt-0.5">○</span>
                      )}
                      <div className="flex flex-col gap-0.5">
                        <span className={
                          item.skipped ? "text-zinc-700 line-through" :
                          item.done    ? "text-zinc-300" :
                          "text-zinc-500"
                        }>
                          {item.label}
                        </span>
                        <span className="text-zinc-700">{item.file}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-zinc-700 text-xs text-center mt-8">
          Next: archiveWeekly lane → /profile/[login] → First Blood badge → evals scope request
        </p>
      </div>
    </div>
  );
}