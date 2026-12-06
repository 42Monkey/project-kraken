# 🦑 KRAKEN

Intranet dashboard for 42 Bangkok C Piscine Tutors. 

Tracks student presence, project progress, peer evaluations, and coalition analytics in real time.

## Stack

- **Next.js 16** (App Router) + TypeScript
- **PostgreSQL** + Prisma ORM
- **Docker**
- **42 OAuth**

## Pages

| Page | Purpose |
|------|---------|
| **Dashboard** | Who's on campus right now, seat map, blackhole alerts |
| **Projects** | Grade matrix across all cadets and projects |
| **Stats** | Coalition-wide analytics — levels, logtime, correction points |
| **Audit** | Peer evaluation feed with flag monitoring |
| **Profile** | Individual cadet overview: projects, evaluations, level chart |

## Background Sync

Pulls from the 42 API within the 1,200 req/day limit:

| Job | Frequency | Purpose |
|-----|-----------|---------|
| Presence | Every 5 min | Online students and seat locations |
| Pulse | Hourly | Levels, correction points, wallet |
| Scale Teams | Hourly | Peer evaluation feed |
| Projects | Every 4h | Grades and attempt counts |

## Setup

```bash
cp .env.example .env        # fill in credentials
docker compose up -d
```

Seed the database (run once, in order):

```bash
SECRET="your-sync-secret"
curl -X POST "http://localhost:8080/api/sync?type=init-cadet-batch" -H "x-sync-secret: $SECRET"
curl -X POST "http://localhost:8080/api/sync?type=init-blackhole"   -H "x-sync-secret: $SECRET"
curl -X POST "http://localhost:8080/api/sync?type=init-projects"    -H "x-sync-secret: $SECRET"
```

## Environment Variables

```env
FORTY_TWO_CLIENT_ID=
FORTY_TWO_CLIENT_SECRET=
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://localhost:8080
ALLOWED_LOGINS=login1,login2
DATABASE_URL=postgresql://kraken:kraken@db:5432/kraken
SYNC_SECRET=
CAMPUS_ID=33
```
