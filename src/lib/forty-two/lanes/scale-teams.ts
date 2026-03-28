// src/lib/forty-two/lanes/scale-teams.ts

import { ftClient }          from "../client";
import { prisma }            from "../../prisma";
import { delay, runBatched } from "../constants";
import { AuditFlag }         from "@prisma/client";

// ─── Constants ────────────────────────────────────────────────────────────────

const TEAM_BATCH = 5;   // team fetches in parallel
const TEAM_DELAY = 500; // ms between team batches

// ─── Flag map ─────────────────────────────────────────────────────────────────

// Keys are flag.name from the API, lowercased and trimmed
const FLAG_MAP: Record<string, AuditFlag> = {
  "ok":                           AuditFlag.OK,
  "outstanding project":          AuditFlag.OUTSTANDING,
  "concerning situation":         AuditFlag.CONCERNING,
  "cheat":                        AuditFlag.CHEAT,
  "empty work":                   AuditFlag.EMPTY,
  "incomplete work":              AuditFlag.INCOMPLETE,
  "invalid compilation":          AuditFlag.INVALID_COMPILATION,
  "crash":                        AuditFlag.CRASH,
  "leaks":                        AuditFlag.LEAKS,
  "forbidden function":           AuditFlag.FORBIDDEN_FUNCTION,
  "can't support / explain code": AuditFlag.CANT_EXPLAIN,
  "norm error":                   AuditFlag.NORME,
  "offensive":                    AuditFlag.OFFENSIVE,
  "unfinished":                   AuditFlag.UNFINISHED,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Extracts project slug from team.project_gitlab_path.
 * e.g. "pedago_world/42-cursus/inner-circle/cpp-03" → "cpp-03"
 */
function slugFromGitlabPath(path: string): string {
  const parts = path.split("/");
  return parts[parts.length - 1];
}

// ─── Core ─────────────────────────────────────────────────────────────────────

/**
 * Processes all scale_teams embedded in a /teams/:id response.
 * Each team response includes full scale_teams[] inline — no extra hop needed.
 */
async function processTeam(
  teamId:      number,
  gitlabPath:  string | null,
  projectId:   number | null,
  knownIds:    Set<number>,
): Promise<{ synced: number; skipped: number }> {
  let synced  = 0;
  let skipped = 0;

  let teamData: any;
  try {
    teamData = await ftClient.get(`/teams/${teamId}`, 10_000);
  } catch (err) {
    console.error(`[ScaleTeams] ❌ Failed to fetch team ${teamId}:`, err);
    return { synced: 0, skipped: 1 };
  }

  const scaleTeams: any[] = teamData.scale_teams ?? [];
  if (!scaleTeams.length) return { synced: 0, skipped: 0 };

  // Resolve slug — prefer gitlab path (most reliable), fall back to team name
  const resolvedPath   = teamData.project_gitlab_path ?? gitlabPath;
  const resolvedSlug   = resolvedPath
    ? slugFromGitlabPath(resolvedPath)
    : (teamData.name ?? "unknown");
  const resolvedProjId = teamData.project_id ?? projectId;

  for (const st of scaleTeams) {
    if (knownIds.has(st.id)) { skipped++; continue; }

    const evaluatee = st.correcteds?.[0];
    if (!evaluatee || !st.corrector) { skipped++; continue; }

    // Both students must exist in our DB
    if (!evaluatee.id || !st.corrector.id) { skipped++; continue; }
    const ev = await prisma.student.findUnique({ where: { id: evaluatee.id },    select: { id: true } });
    const or = await prisma.student.findUnique({ where: { id: st.corrector.id }, select: { id: true } });
    if (!ev || !or) { skipped++; continue; }

    const flag = FLAG_MAP[st.flag?.name?.toLowerCase().trim() ?? ""] ?? AuditFlag.NONE;

    await prisma.scaleTeam.upsert({
      where: { id: st.id },
      update: {
        final_mark:          st.final_mark,
        comment:             st.comment   ?? null,
        feedback:            st.feedback  ?? null,
        flag,
        project_slug:        resolvedSlug,
        project_id:          resolvedProjId,
        project_gitlab_path: resolvedPath ?? null,
      },
      create: {
        id:                  st.id,
        team_id:             teamId,
        evaluatee_id:        evaluatee.id,
        evaluator_id:        st.corrector.id,
        project_slug:        resolvedSlug,
        project_id:          resolvedProjId  ?? null,
        project_gitlab_path: resolvedPath    ?? null,
        final_mark:          st.final_mark,
        comment:             st.comment      ?? null,
        feedback:            st.feedback     ?? null,
        rating:              null,           // not available in team response
        flag,
        begin_at:            new Date(st.begin_at),
      },
    });

    knownIds.add(st.id);
    synced++;
    console.log(`[ScaleTeams] ✅ ${resolvedSlug} — ${st.corrector.login} → ${evaluatee.login} (${flag})`);
  }

  return { synced, skipped };
}

// ─── Main ─────────────────────────────────────────────────────────────────────

/**
 * Lane — Scale Teams Sync (hourly)
 *
 * Strategy:
 *   1. Find students with finished projects updated within daysBack (from our DB)
 *   2. Only fetch /users/:id/projects_users for those students — not all 193 cadets
 *   3. Collect unique team IDs updated within window
 *   4. Fetch /teams/:id — returns scale_teams[] inline with full data
 *   5. Upsert each scale team
 *
 * Cost: ~1 req per recently-active student + ~1 req per new team
 */
export async function syncScaleTeams(daysBack = 3) {
  const start  = Date.now();
  const cutoff = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);
  console.log(`[ScaleTeams] 🔄 Starting sync (last ${daysBack} days)...`);

  // ── Step 1: Students with recent project activity (from DB — no API cost) ──
  const recentRows = await prisma.studentProject.findMany({
    where:    { status: "finished", updated_at: { gte: cutoff } },
    select:   { student_id: true, student: { select: { login: true } } },
    distinct: ["student_id"],
  });

  if (!recentRows.length) {
    console.log("[ScaleTeams] ✅ No recent project activity — nothing to sync.");
    return { synced: 0, skipped: 0, elapsed: 0 };
  }

  const activeStudents = recentRows.map((r) => ({
    id:    r.student_id,
    login: r.student.login,
  }));
  console.log(`[ScaleTeams] 👥 ${activeStudents.length} students with recent activity`);

  // ── Step 2: Already-known scale team IDs ──────────────────────────────────
  const knownIds = new Set<number>(
    (await prisma.scaleTeam.findMany({ select: { id: true } })).map((s) => s.id)
  );
  console.log(`[ScaleTeams] 📦 ${knownIds.size} scale teams already in DB`);

  // ── Step 3: Collect team IDs from projects_users ──────────────────────────
  const teamMap = new Map<number, { gitlabPath: string | null; projectId: number | null }>();

  await runBatched(activeStudents, async (student) => {
    try {
      const pus: any[] = await ftClient.get(`/users/${student.id}/projects_users?page[size]=100`);
      if (!pus?.length) return;

      for (const pu of pus) {
        if (pu.status !== "finished") continue;
        for (const team of (pu.teams ?? [])) {
          if (new Date(team.updated_at) < cutoff) continue;
          if (!teamMap.has(team.id)) {
            teamMap.set(team.id, {
              gitlabPath: team.project_gitlab_path ?? null,
              projectId:  team.project_id          ?? null,
            });
          }
        }
      }
    } catch (err) {
      console.warn(`[ScaleTeams] ⚠️ Could not fetch projects for ${student.login}:`, err);
    }
  });

  // ── Step 4: Filter and log ────────────────────────────────────────────────
  const teamIds = [...teamMap.keys()];
  console.log(`[ScaleTeams] 🗂 ${teamIds.length} teams in window to check`);

  if (!teamIds.length) {
    console.log("[ScaleTeams] ✅ Nothing to sync.");
    return { synced: 0, skipped: 0, elapsed: 0 };
  }

  // ── Step 5: Fetch teams and process scale teams ───────────────────────────
  let synced  = 0;
  let skipped = 0;

  for (let i = 0; i < teamIds.length; i += TEAM_BATCH) {
    const batch = teamIds.slice(i, i + TEAM_BATCH);
    const results = await Promise.allSettled(
      batch.map((tid) => {
        const meta = teamMap.get(tid)!;
        return processTeam(tid, meta.gitlabPath, meta.projectId, knownIds);
      })
    );

    for (const r of results) {
      if (r.status === "fulfilled") {
        synced  += r.value.synced;
        skipped += r.value.skipped;
      } else {
        console.error("[ScaleTeams] ❌ Team batch error:", r.reason);
      }
    }

    if (i + TEAM_BATCH < teamIds.length) await delay(TEAM_DELAY);
  }

  const elapsed = Math.round((Date.now() - start) / 1000);
  console.log(`[ScaleTeams] ✅ Done — synced: ${synced}, skipped: ${skipped} in ${elapsed}s`);
  return { synced, skipped, elapsed };
}