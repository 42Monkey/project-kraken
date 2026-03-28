# KRAKEN — Build Roadmap

## Phase 0 — Foundation
**Goal: clean slate, schema locked, containers running**

- [ x ] Update `prisma/schema.prisma` with new schema
- [ x ] Run migration `npx prisma migrate dev --name foundation`
- [ ] Update `Student` SET `is_cadet = true` WHERE `cadet_level > 0`
- [ ] Verify schema in Prisma Studio
- [ ] Rebuild containers `docker compose down && docker compose up --build -d`

---

## Phase 1 — API Client
**Goal: every API call we need, nothing more**

`src/lib/forty-two/client.ts`
- [ x ] OAuth token caching
- [ x ] Request wrapper (timeout + retry + 429 handling)
- [ x ] `getCampusUsers()` — paginated, returns full roster
- [ x ] `getActiveLocations()` — single call, who is online right now
- [ x ] `getStudentLogtime()` — individual, online-only
- [ x ] `getStudentProjects()` — individual, deep sync
- [ x ] `getScaleTeams()` — peer audit data

`src/lib/forty-two/types.ts`
- [ x ] `FortyTwoCampusUser`
- [ x ] `FortyTwoLocation`
- [ x ] `FortyTwoProject`
- [ x ] `FortyTwoScaleTeam`

---

## Phase 2 — Sync Engine
**Goal: 3-lane architecture, ~228 req/hr, modular**

`src/lib/forty-two/presence.ts` — Lane B (1 req/run)
- [ x ] `syncPresence()` — 1 API call → bulk `updateMany` is_online/location
- [ x ] Diff logic (mark all offline → mark online in `$transaction`)

`src/lib/forty-two/pulse.ts` — Lane A (2 req/run)
- [ x ] `syncPulse()` — campus users → bulk `updateMany` level/correction_pts/wallet
- [ x ] Bootstrap detection (`createMany` for missing students)

`src/lib/forty-two/deep.ts` — Lane C (N req/run, online-only where possible)
- [ x ] `syncLogtime()` — online students only
- [ x ] `syncProjects()` — batched, all students
- [ x ] `syncScaleTeams()` — batched, all students
- [ x ] `syncCoalitions()` — bulk `updateMany`
- [ x ] `syncPiscineLevels()` — individual `/users/:id`, on-demand only

`src/lib/forty-two/sync.ts` — Router only
- [ x ] `bootstrapStudents()` — seed DB from campus roster on first run
- [ x ] `handleSync(type: SyncType)` — routes to correct lane
- [ x ] `SyncType` exported union type

`src/cron/syncer.ts`
- [ x ] `started` guard (prevent duplicate init on hot reload)
- [ x ] Every 1 min → `presence`
- [ x ] Every 5 min → `pulse`
- [ x ] Every 30 min → `deep` (logtime, online-only)
- [ x ] Every 8 hrs → `deep` (projects + scale teams)
- [ x ] Daily 3am → `coalitions`
- [ x ] Startup → `bootstrap` then `presence`

`src/app/api/sync/route.ts`
- [ x ] POST handler, validates `SyncType`
- [ x ] Returns immediately, runs async

---

## Phase 3 — Dashboard
**Goal: who is here, what are they doing, how are they doing**

`src/app/(protected)/dashboard/`
- [ ] Server component — query with `is_cadet` split
- [ ] `StudentCard` — login, level, avatar, location, coalition border
- [ ] Time-based grouping (online / <1h / <24h / <3d / inactive)
- [ ] Cycle buttons — coalition filter, sort, presence
- [ ] Piscine / Cadet view toggle
- [ ] Pool batch filter (MAY / JUNE / JULY)
- [ ] Pace grouping (Speedrunners / On Pace / Behind)
- [ ] Weekly logtime leaderboard (The Resident badge)
- [ ] Last sync timestamp in header

---

## Phase 4 — Projects Matrix
**Goal: visual map of every student × every project**

`src/app/(protected)/projects/`
- [ ] Seed `ProjectCatalog` (piscine + core + CPP slugs)
- [ ] Server component — columns driven by `ProjectCatalog`
- [ ] Tab cycle (PISCINE / CORE / OUTER)
- [ ] Badge system — pass / fail / perfect / in_progress
- [ ] First Blood badge
- [ ] Retry count (`×N`)
- [ ] Row highlight on click
- [ ] Sort by login / level / score
- [ ] Hover tooltip — audit feedback snippets

---

## Phase 5 — Stats
**Goal: analytics, hall of fame, campus health**

`src/app/(protected)/stats/`
- [ ] Piscine leaderboard (weighted: C modules + exams + rush/bsq)
- [ ] Projected letter grades (A / B+ / B / C+ / C)
- [ ] Hall of Fame — First Blood timeline
- [ ] Hall of Fame — Tenacious Award (most retries → validated)
- [ ] Hall of Fame — Log Time Peaks
- [ ] Campus Health — correction pts trends
- [ ] Campus Health — logtime trends
- [ ] Coalition points breakdown

---

## Phase 6 — Audit
**Goal: intervention flags, peer feedback, red flags**

`src/app/(protected)/audit/`
- [ ] `TutorNote` model + migration (vibe flags per student)
- [ ] Vibe flag dropdown on student card (OK / Concerning / Stressed / Dropped)
- [ ] Red flag feed — keyword detection in peer feedback
- [ ] Peer comment browser (ScaleTeam comments + feedback)
- [ ] Live event feed (first bloods, exam results, TIG alerts)
- [ ] SOS flag — students with 0 correction pts

---

## Phase 7 — Student Profiles
**Goal: per-student deep dive**

`src/app/(protected)/student/[login]/`
- [ ] Dynamic route `/student/[login]`
- [ ] Project history with badge timeline
- [ ] Level progression
- [ ] Audit history (evaluations given + received)
- [ ] TutorNote history

---

## Infrastructure (ongoing)

- [ ] IP whitelist in `nginx.conf`
- [ ] `ProjectCatalog` seeder script
- [ ] Rate limit monitoring via `SystemMeta`
- [ ] Weekly logtime reset cron (every Monday)
- [ ] `weekly_logtime` snapshot logic
