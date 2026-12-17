# Selah Coding and Robotics LMS

A CAPS-aligned **Coding & Robotics** learning platform for South African ECD and
Foundation Phase learners (**Grade R–3**). The app is login-first and supports
four scoped roles: **learner**, **parent/guardian**, **facilitator** and **LMS
administrator**.

Nhost handles both authentication (email/password + verification) and the
Postgres database. The database stores profiles, lesson progress,
parent/facilitator links, subscriptions, invitations, parent↔facilitator
messages and the published course catalogue. The server verifies every Nhost
token before reading or writing app data.

---

## Roles and permissions

| Capability | Learner | Parent | Facilitator | LMS Admin |
| --- | --- | --- | --- | --- |
| Play lessons and save own progress | ✅ | — | — | — |
| See own progress report | ✅ | — | — | — |
| See children’s progress | — | ✅ own children | — | ✅ all learners |
| See assigned learners’ progress | — | — | ✅ assigned only | ✅ all learners |
| Message the other adult | — | ✅ child’s facilitators | ✅ learner’s parents | — |
| Edit own profile and password | — | ✅ | ✅ | ✅ |
| Manage all users and roles | — | — | — | ✅ |
| Add learners / send invitations | — | — | — | ✅ |
| Assign parents and facilitators | — | — | — | ✅ |
| Manage subscriptions per learner | — | — | — | ✅ |

Learners are children: they cannot open `/profile`, edit their account, list
other learners, or access admin/messaging screens. A parent or the LMS
administrator manages learner details.

The access rules are enforced **server-side** in every API route, not only in
the UI.

---

## What’s inside

- **64 activities** across **4 grades** (R, 1, 2, 3) and **4 terms** each.
- **5 game engines**: Maze, Pattern, Quiz, Debug and Build-a-Bot.
- **Role-aware dashboards**
  - `/teacher` — learner’s own report, facilitator’s assigned learners, or the
    admin’s full learner list.
  - `/parent` — parent’s own children, subscription status and a plain-language
    CAPS report.
  - `/admin` — users, roles, invitations, learner links and subscriptions.
  - `/profile` — account details and password for every non-learner.
  - `/messages` — parent↔facilitator chat, scoped to a specific learner.
- **Live progress** — per-user rows in `profiles` + `lesson_progress`, with a
  local cache for offline resilience.
- **Admin invitations** — add a learner by email before they sign up. The first
  verified sign-up with that email claims the invitation, grade, links and
  subscription automatically.
- **Subscriptions** — free / family / school plans with active, trial, past-due
  and cancelled states.
- Mastery ladder, stars, badges, audio narration and confetti rewards.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, React 19) |
| Language | TypeScript |
| Styling | Plain CSS (`app/globals.css`) |
| Auth | Nhost (`@nhost/nhost-js` v4) |
| Live data | Nhost Postgres via server-only API routes |
| Offline | `localStorage` cache per learner |

---

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in your Nhost project values
npm run dev
```

Open <http://localhost:3000>. The home page is public; lessons and dashboards
require sign-in.

The app creates/upgrades its tables automatically on the first API request.
Optional one-shot database setup scripts live in the ignored **`_local/`**
folder (see [Local-only files](#local-only-files)).

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm run db:bootstrap` | Local-only: apply schema, publish courses, seed local demo users |
| `npm run db:apply` | Local-only: apply the idempotent schema |
| `npm run db:seed` | Local-only: seed local demo profiles, links, subscriptions and messages |
| `npm run db:seed-courses` | Local-only: publish/update courses from `data/*.ts` |
| `npm run db:reset-passwords` | Local-only: reset local demo auth passwords |

The `db:*` commands require the ignored `_local/` folder and a local
`DATABASE_URL`; they are not needed for a Vercel deployment.

---

## Environment variables

Copy `.env.example` to `.env.local` for local development, and add the same
variables in **Vercel → Project → Settings → Environment Variables** for a
deployment. Only `NEXT_PUBLIC_*` variables reach the browser — **never** put
the database URL, Hasura admin secret or any other credential in a
`NEXT_PUBLIC_*` variable.

### Required at runtime

```env
# Public Nhost project configuration
NEXT_PUBLIC_NHOST_SUBDOMAIN=your-subdomain
NEXT_PUBLIC_NHOST_REGION=eu-central-1
NEXT_PUBLIC_NHOST_AUTH_URL=https://your-subdomain.auth.eu-central-1.nhost.run/v1
NEXT_PUBLIC_NHOST_GRAPHQL_URL=https://your-subdomain.graphql.eu-central-1.nhost.run/v1
NEXT_PUBLIC_NHOST_STORAGE_URL=https://your-subdomain.storage.eu-central-1.nhost.run/v1
NEXT_PUBLIC_NHOST_FUNCTIONS_URL=https://your-subdomain.functions.eu-central-1.nhost.run/v1
NEXT_PUBLIC_SITE_URL=https://your-production-domain.example

# Server-only Nhost Hasura access
NHOST_HASURA_URL=https://your-subdomain.hasura.eu-central-1.nhost.run
HASURA_GRAPHQL_ADMIN_SECRET=replace-with-real-secret

# Server-only role allow-lists (comma-separated)
ADMIN_EMAILS=admin@example.com
PARENT_EMAILS=parent@example.com
FACILITATOR_EMAILS=facilitator@example.com
```

`NHOST_ADMIN_SECRET` is accepted as an alias for
`HASURA_GRAPHQL_ADMIN_SECRET`. `TEACHER_EMAILS` is a legacy alias for
`FACILITATOR_EMAILS`. The role allow-lists choose the role when a verified
Nhost email signs in for the first time; after that, the role stored in the app
database is authoritative.

### Optional/local-only

```env
# Only used by the ignored _local/db scripts, never by Next.js at runtime.
DATABASE_URL=postgres://postgres:[password]@db.your-subdomain.nhost.run:5432/postgres?sslmode=require
```

Nhost’s Postgres database is not exposed publicly: the Next.js server talks to
it through the Nhost Hasura admin API using the server-only admin secret.

The live course catalogue is served from `GET /api/courses`. The database is
the published source of truth; if it is unreachable the API falls back to the
bundled `data/*.ts` curriculum.

---

## Security

- **Secrets stay server-only.** `.env*` files are ignored except the safe
  `.env.example` template; `.env.local` and the Hasura admin secret are never
  committed. Server database/auth modules import `server-only` so they cannot
  be bundled into client components.
- **Verified, active users only.** Every protected API route verifies the Nhost
  bearer token with the Nhost auth service and rejects unverified,
  anonymous or disabled accounts.
- **Server-side authorization.** Routes enforce allowed roles and relationship
  checks (parent ↔ own children, facilitator ↔ assigned learners). UI guards
  are not trusted on their own.
- **Input validation.** JSON request bodies are size-limited, checked for a
  JSON content type and validated for expected types, UUIDs, dates and length.
- **Safe errors.** Unexpected database/configuration errors are logged on the
  server and returned as generic 500 responses; internal details are never
  sent to the browser.
- **Query safety.** SQL parameters are escaped before being sent to the
  server-only Hasura SQL endpoint, and external requests use timeouts.
- **HTTP hardening.** `next.config.ts` disables `X-Powered-By` and adds CSP,
  HSTS (production), clickjacking protection, `nosniff`, a referrer policy,
  permissions policy and cross-origin isolation headers.
- **No committed credentials.** Demo fixtures and database scripts live in the
  ignored `_local/` folder. Do not use shared demo passwords in production;
  rotate them and enable Nhost email verification before launch.

---

## Authentication and access flow

1. A user signs in through Nhost. The session token is stored by the Nhost SDK.
2. `RequireRole` protects pages. Unauthenticated visitors go to
   `/login?next=...`; signed-in users outside the allowed role are sent to their
   own dashboard.
3. The client calls API routes with the Nhost access token.
4. `lib/server/session.ts` verifies the token with Nhost, applies the schema,
   loads/creates the profile, and rejects disabled accounts.
5. Each route applies a role check and a relationship check. For example, a
   parent can only read a learner linked in `learner_parents`; a facilitator can
   only read a learner linked in `learner_facilitators`.
6. Progress is cached in `localStorage` under
   `selah_progress_v2:<userId>` for learners. On sign-in, local and database
   stars are merged by taking the higher star count per activity.

### Role resolution

- `ADMIN_EMAILS` → `admin`
- `PARENT_EMAILS` → `parent`
- `FACILITATOR_EMAILS` / `TEACHER_EMAILS` → `facilitator`
- Everyone else → `learner`
- Legacy `teacher` rows are migrated to `facilitator` by the schema.

---

## Database schema

The server creates these tables automatically on the first API request. The
schema SQL lives in `lib/server/schema.ts` (also shown in `/setup`).

| Table | Purpose |
| --- | --- |
| `profiles` | One row per user: role, display name, email, grade, phone, active flag, last seen |
| `lesson_progress` | Best star score per learner + activity |
| `learner_parents` | Parent/guardian ↔ learner links |
| `learner_facilitators` | Facilitator ↔ learner links |
| `subscriptions` | One subscription per learner (plan, status, dates, notes) |
| `messages` | Parent ↔ facilitator messages, scoped to a learner |
| `learner_invites` | Pending admin-created learner invitations |
| `courses` | Published course per grade (R–3) |
| `course_terms` | Terms for each course |
| `course_activities` | Activities (with CAPS caps + JSON game data) for each course term |

The schema is idempotent and safe to re-run. Run `npm run db:seed-courses`
(local-only) after changing anything under `data/` to publish updated courses
to Nhost.

---

## Adding a learner

1. Sign in as the LMS administrator and open `/admin`.
2. Use **Add a learner** and enter the learner’s name, email and grade.
3. Choose one or more parents/guardians and facilitators.
4. Choose a subscription plan/status and optional expiry.
5. Submit.

If the email already belongs to a learner profile, the admin dashboard updates
that learner’s links and subscription immediately. Otherwise it creates a
pending invitation. When someone signs up with that email and verifies it, the
invitation is claimed automatically and the learner receives the configured
grade, links and subscription.

### Adding a parent or facilitator

There are two supported ways to give an adult the right role:

1. **Before sign-up (operator):** add their email to `PARENT_EMAILS` or
   `FACILITATOR_EMAILS` in `.env.local` (or Vercel env vars) and restart/redeploy.
   Their first verified sign-in creates the profile with that role.
2. **After sign-up (LMS administrator):** the person signs up normally, then the
   administrator opens `/admin` → **All users**, changes their role to
   **Parent / Guardian** or **Facilitator**, and saves.

After the role is set, the administrator links the parent to their children
and/or the facilitator to their learners in **Learners and subscriptions**. A
parent sees only those children; a facilitator sees only those learners.

---

## Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page; role-aware dashboard when signed in |
| `/login` | Public | Sign in / sign up, supports `?next=` |
| `/setup` | Public | Live database setup guide |
| `/world/[grade]` | Learner | Grade world: terms + activities |
| `/play/[id]` | Learner | Activity player |
| `/teacher` | Learner, facilitator, admin | Own report, assigned learners, or all learners |
| `/parent` | Parent | Own children’s progress and subscription |
| `/admin` | Admin | Users, roles, invitations, learner links, subscriptions |
| `/profile` | Parent, facilitator, admin | Account details and password |
| `/messages` | Parent, facilitator | Learner-scoped parent↔facilitator chat |

### API routes

| Route | Method | Access |
| --- | --- | --- |
| `/api/courses` | GET | Public live course catalogue (falls back to bundled data) |
| `/api/progress` | GET | Signed-in (progress only for learners) |
| `/api/progress` | POST | Learner only |
| `/api/learners` | GET | Parent, facilitator, admin (scoped list) |
| `/api/learners/[id]` | GET | Learner (self), parent (own child), facilitator (assigned), admin (all) |
| `/api/me` | GET | Signed-in |
| `/api/me` | PATCH | Parent, facilitator, admin |
| `/api/admin/overview` | GET | Admin |
| `/api/admin/learners` | POST | Admin (link existing learner or create invite) |
| `/api/admin/learners/[id]` | PATCH | Admin |
| `/api/admin/users/[id]` | PATCH | Admin |
| `/api/admin/invites/[id]` | DELETE | Admin |
| `/api/messages/contacts` | GET | Parent, facilitator |
| `/api/messages` | GET/POST | Parent, facilitator |
| `/api/messages/read` | POST | Parent, facilitator |

---

## Project structure

```
app/
  api/progress/         Live progress for the signed-in learner
  api/learners/         Scoped learner list + detail
  api/me/               Own profile read/update
  api/admin/            Admin overview, users, learners, invitations
  api/messages/         Contacts, thread, send, mark read
  layout.tsx            Root layout, metadata, providers, topbar
  page.tsx              Public landing + role-aware home
  world/[grade]/        Grade world (learner only)
  play/[id]/            Activity player (learner only)
  teacher/              Learner report / facilitator / admin learner list
  parent/               Parent corner
  admin/                LMS administration
  profile/              Own profile for non-learners
  messages/             Parent↔facilitator chat
  login/                Sign in / sign up
  setup/                Live database setup guide
  globals.css           Theme + all UI styles

components/             Client UI (dashboards, players, providers, nav)
data/                   CAPS curriculum and activity content
lib/
  roles.ts              Shared role type, labels, normalisation, home routes
  learnerTypes.ts       Shared learner/subscription/contact/message types
  adminTypes.ts         Shared admin dashboard types
  api.ts                Authenticated fetch helper
  progress.ts           Live progress + per-user local cache
  setupSql.ts           Schema shown in the setup guide
  server/
    auth.ts             Verified Nhost token checks
    db.ts               Server-only Hasura SQL access + auto schema
    errors.ts           Safe user-facing error type
    http.ts             JSON body validation + safe error responses
    validation.ts       UUID/email/date/control-character checks
    session.ts          Token verification + profile + role helpers
    profiles.ts         Profile upsert + role allow-lists + invite claiming
    learners.ts         Scoped learner queries, contacts, messaging
    admin.ts            Admin overview and mutations
    courses.ts          Live course catalogue queries + fallback
    schema.ts           Idempotent SQL schema

public/                 Logo, favicon and static assets

_local/                 IGNORED: local-only tools and reference material
  db/                   One-shot schema/seed scripts
  data/users.ts         Local demo account fixtures
  nhost/                Optional Nhost CLI configuration
  .agents/              Local agent skills
  _archive/             Reference PDFs and old source
```

### Local-only files

Files that are **not required to build or deploy on Vercel** were moved into
one ignored folder, **`_local/`**, and `.gitignore` excludes the whole folder:

- `_local/db/` — local database bootstrap/seed/password scripts
- `_local/data/users.ts` — local demo account fixtures (not committed)
- `_local/nhost/` — optional Nhost CLI project configuration
- `_local/.agents/` — local agent skills
- `_local/_archive/` — CAPS reference PDFs and old source material

The deployed app only reads from `app/`, `components/`, `lib/`, `data/`,
`public/`, `package.json`, `package-lock.json`, `next.config.ts`,
`tsconfig.json` and the environment variables configured in Vercel.

---

## Deploying to Vercel

1. Push the repository to GitHub (ensure `.env.local` and `_local/` are **not**
   tracked; check with `git status --ignored`).
2. Import the repository in Vercel as a Next.js project.
3. Add the runtime environment variables listed under
   [Environment variables](#environment-variables):
   - all public `NEXT_PUBLIC_*` Nhost values and your production
     `NEXT_PUBLIC_SITE_URL`;
   - `NHOST_HASURA_URL`;
   - `HASURA_GRAPHQL_ADMIN_SECRET` (server-only);
   - the role allow-lists (`ADMIN_EMAILS`, `PARENT_EMAILS`,
     `FACILITATOR_EMAILS`).
   Do **not** add `DATABASE_URL` for the app runtime.
4. Deploy. The first authenticated API request creates/upgrades the schema
   automatically.
5. Before going live: rotate any demo or shared passwords, enable Nhost email
   verification, and confirm the admin allow-list only contains real
   administrators.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Topbar shows **Offline** / setup status shows an error | Check `NHOST_HASURA_URL`, `HASURA_GRAPHQL_ADMIN_SECRET` and that the Nhost Hasura project is reachable. |
| `NHOST_HASURA_URL` or admin secret missing (server logs) | Add `NHOST_HASURA_URL` and `HASURA_GRAPHQL_ADMIN_SECRET` (or `NHOST_ADMIN_SECRET`) to `.env.local` or Vercel env vars. |
| Lessons redirect to `/login` | Expected when signed out. Sign in and you return to the lesson. |
| A parent sees no children | The admin must link the parent to learners in `/admin`. |
| A facilitator sees no learners | The admin must assign learners to that facilitator. |
| Admin dashboard is empty or 403 | Sign in with an email listed in `ADMIN_EMAILS`. |
| A learner cannot open `/profile` | By design. Learners are children; a parent or the admin manages their details. |
| Nhost returns 429 during signup | Nhost limits verification emails. Wait and retry. |
| Local `db:*` script missing | Those scripts and demo fixtures live in the ignored `_local/` folder and are not part of the Vercel deployment. |
