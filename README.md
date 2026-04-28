# 🦑 KRAKEN | 42 Piscine Tracker

A minimalist intranet tool for 42 Bangkok tutors.

---

## 🛠 Tech Stack

| Category | Technology Stack |
| -------- | ---------------- |
| **Framework** | Next.js 16 (App Router) + TypeScript |
| **Database** | PostgreSQL (Dockerized) + Prisma ORM |
| **Network** | Nginx Reverse Proxy (Port 80) + mDNS (`z3t10c3.42bangkok.com`) |
| **Background Jobs** | Node-Cron (Integrated API Syncer) |
| **Security** | 42 OAuth (Role-based) |

---

## 🔑 42 API Intelligence

Kraken extracts specific JSON keys to power tutor-centric features:

| Key Path | Entity | Feature | Purpose | Page |
| -------- | ------ | ------- | ------- | ---- |
| `user.login` | User | Identity | Primary student identifier. | All |
| `user.location` | User | Seat Map | Raw location string (`e1r2p3`) to find students physically. | Dashboard |
| `user.image["link"]` | User | Avatar | Student profile picture. | Dashboard |
| `user.correction_point` | User | SOS Flag | Identifies students stuck at 0 points. | Projects |
| `cursus_users.level` | Cursus | Velocity | Measures daily progress growth. | All |
| `projects_users.status` | Project | Status | Tracks `registered`, `in_progress`, `waiting_for_correction`, `finished`. | Projects |
| `projects_users.final_mark` | Project | Grades | Scores for Projects, Exams, and Rushes. | Projects |
| `projects_users.occurrence` | Project | Persistence | The Try Counter (Attempts per project). | Projects |
| `scale_teams.final_mark` | Scale | Peer Grade | Verification of peer-evaluated scores. | Projects |
| `scale_teams.flag` | Scale | Red Flag | Cheating or issue detection. | Projects |
| `coalitions.name` | Coalition | Team | Student's coalition (Stone/Forest/Compass). | All |
| `locations.begin_at` | Location | Attendance | Track when students last logged in. | Dashboard |

---

## 📊 Page Structure

Kraken consists of three core pages:

| Page | Primary Focus | Tutor Action |
| ---- | ------------- | ------------ |
| **Dashboard** | Who's here now? | Find students physically, spot attendance issues |
| **Projects** | How's everyone doing? | Identify failing patterns, track attempts |
| **Stats** | What's the big picture? | Plan interventions, spot hardest projects |
| **Audit** | How is it going? | Monitor red flags, cheating alerts and peer comments |

---

## 📅 Request Strategy (1,200/day Limit)

| Sync Type | Frequency | Description |
| --------- | --------- | ----------- |
| **Pulse** | Hourly (09:00–01:00) | Bulk fetch `/v2/campus/14/users` (2 requests/sync). Updates levels and locations. |
| **Deep Sync** | Every 4 hours | Individual `/v2/users/:id/projects_users` (120 requests/sync). Updates marks, tries, and status. |
| **Nighttime** | Every 3 hours (02:00–08:00) | Preserve API limit during low-activity hours. |
| **Event-Driven** | High-frequency on Friday | Polling during Exams for specific project slugs. |

---

## 🛡 Security

- **Role Check**: Next.js `(dashboard)/layout.tsx` redirects non-staff users to `/unauthorized`.
- **OAuth Scopes**: Limited to necessary 42 API permissions only.
- **Session Management**: 24-hour session expiry with automatic refresh.

---
## 🔄 Background Sync Jobs

| Job | Schedule | Request Cost | Description |
| --- | --- | --- | --- |
| **Pulse Sync** | Every 10m (Active) | Low | Updates location & current level |
| **Deep Sync** | Every 4h | Medium | Updates all project grades & attempts |
| **Night Sync** | 22:00, 02:00, 06:00 | Low | Keeps data fresh with minimal API hits |
| **Final Surge**| Friday 17:00 (Once) | High | Final capture of all results at Piscine end |

// TO OPTIMIZE

---

## 🐳 Infrastruction & Deployment

### Docker Environment (`docker-compose.yml`)

- **Purpose**: One-command to rule them all.
  - `db`: PostgreSQL database.
  - `app`: The application containerized.

### Nginx Reverse Proxy

- **Purpose**: Security and traffic control.
  - **SSL Termination**: Manages HTTPS certificates
  - **Request Buffering**: Protects app from slow clients and DDOS.
  - **Static Assets**: Serves images and CSS files.

## Developer Tools

### Scripts (`scripts/entrypoint.sh`)

 - **Purpose**:
 - **Logic**:

### Proxy (`src/app/proxy.ts`)

 - **Purpose**: Solving CORS and Intra IP restrictions.
 - **Logic**: The "Passport Control" routing requests through a consistent IP address to ensure our `UID/Secret` are never blocked.

## 🗄️ Database (PostgreSQL + Prisma)

### 🟦 The Schema (`prisma/schema.prisma`)

- **Purpose**: The "Blueprint" of the database.
- **Logic**: This file defines our data models (`Student`, `Coalition` and `Project`). It acts as the **single source of truth**; any change here automatically updates our TypeScript types and the actual database structure. It also configures the connection to our PostgreSQL container via `DATABASE_URL`.

### 🟦 Prisma Client (`src/lib/prisma.ts`)

- **Purpose**: The "Bridge" between Next.js and Postgres.
- **Logic**: We use a **Global Singleton** pattern here to prevent "Hot Reloading" from creating multiple database connections, which would crash the app.

### 🟦 Data Management Tools

- `npx prisma db push` to sync the `schema.prisma` with Docker database without the overhead of migration files.
- `npx prisma studio` is a build-in GUI to view and edit the student data. Accessible at `localhost:5555`.

## 🏗️ Architecture

### ▶️ 42 Intra Client (`src/lib/forty-two/client.ts`)

- **Purpose**: A dedicated wrapper for the 42 API.
- **Logic**: Handles OAuth 2.0 authentication, token refreshing and rate-limiting. It provides high-level methods like `getPisciners` and `getLocations` to fetch student data from the campus without the rest of the app needing to know about headers and secrets.

### ▶️ Sync Logic (`src/lib/forty-two/sync.ts`)

- **Purpose**: The "Harvester" that processes raw data.
- **Logic**: This is where the business rules lives. It maps 42 groups to our internal `Coalition` enum and uses **Prisma Upserts** to ensure student data is updated if they exist or created if they don't, keep our database "pulse" accurate.

### ▶️API Trigger (`src/app/api/sync/route.ts`)

- **Purpose**: The manual override and webhook entry point.
- **Logic**: A protected Next.js Route Handler that allows us to trigegr a full synchronization by hitting a URL. In production, this can be called by a CRON job or a Github Action.

## Production Setup

When Piscine starts

- `docker compose up -d` with the full stack
Set up `dnsmasq` to point `kraken.42bangkok.com` → `10.13.x.x`


## Database, Sync & 42API




