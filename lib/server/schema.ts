/**
 * Live app schema for the Nhost Postgres database.
 *
 * Kept in TypeScript so the server can provision a fresh database on the first
 * API request. The same SQL is copied to the ignored `_local/db/schema.sql`
 * for local operators.
 *
 * The DDL is intentionally idempotent: it upgrades an existing profiles /
 * lesson_progress database with the role, relationship, subscription,
 * messaging and course-catalogue tables added for the live LMS.
 */
export const SCHEMA_SQL = `
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  user_id uuid primary key,
  email text not null,
  display_name text not null default '',
  role text not null default 'learner',
  learner_line text not null default '',
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

alter table public.profiles add column if not exists phone text not null default '';
alter table public.profiles add column if not exists grade text not null default '';
alter table public.profiles add column if not exists is_active boolean not null default true;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists last_seen_at timestamptz not null default now();

-- The old app used "teacher"; the live RBAC model calls this role
-- "facilitator". Normalise any existing rows in place.
update public.profiles set role = 'facilitator' where role = 'teacher';

create table if not exists public.lesson_progress (
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  activity_id text not null,
  stars integer not null default 0 check (stars between 0 and 3),
  updated_at timestamptz not null default now(),
  primary key (user_id, activity_id)
);

create index if not exists lesson_progress_user_id_idx
  on public.lesson_progress (user_id);

create index if not exists profiles_last_seen_idx
  on public.profiles (last_seen_at desc);

create index if not exists profiles_role_idx
  on public.profiles (role);

-- A parent/guardian can be linked to many learners, and a learner can have
-- more than one guardian (for example two parents).
create table if not exists public.learner_parents (
  learner_id uuid not null references public.profiles(user_id) on delete cascade,
  parent_id uuid not null references public.profiles(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (learner_id, parent_id)
);

create index if not exists learner_parents_parent_idx
  on public.learner_parents (parent_id);

-- Facilitators are scoped to the learners explicitly assigned to them.
create table if not exists public.learner_facilitators (
  learner_id uuid not null references public.profiles(user_id) on delete cascade,
  facilitator_id uuid not null references public.profiles(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (learner_id, facilitator_id)
);

create index if not exists learner_facilitators_facilitator_idx
  on public.learner_facilitators (facilitator_id);

-- One subscription row per learner. The LMS administrator manages these.
create table if not exists public.subscriptions (
  learner_id uuid primary key references public.profiles(user_id) on delete cascade,
  plan text not null default 'free',
  status text not null default 'active',
  started_at date not null default current_date,
  expires_at date,
  notes text not null default '',
  updated_by uuid references public.profiles(user_id) on delete set null,
  updated_at timestamptz not null default now()
);

create index if not exists subscriptions_status_idx
  on public.subscriptions (status);

-- Parent <-> facilitator messages, always scoped to a specific learner.
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.profiles(user_id) on delete cascade,
  sender_id uuid not null references public.profiles(user_id) on delete cascade,
  recipient_id uuid not null references public.profiles(user_id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists messages_thread_idx
  on public.messages (learner_id, sender_id, recipient_id, created_at);

create index if not exists messages_recipient_idx
  on public.messages (recipient_id, read_at);

-- An administrator can add a learner by email before the learner has signed up.
-- The first verified sign-up with that email claims the invitation and receives
-- the pre-configured grade, parent/facilitator links and subscription.
create table if not exists public.learner_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  display_name text not null,
  grade text not null default '',
  parent_ids uuid[] not null default '{}',
  facilitator_ids uuid[] not null default '{}',
  subscription_plan text not null default 'free',
  subscription_status text not null default 'active',
  subscription_started_at date not null default current_date,
  subscription_expires_at date,
  notes text not null default '',
  created_by uuid references public.profiles(user_id) on delete set null,
  created_at timestamptz not null default now(),
  claimed_user_id uuid references public.profiles(user_id) on delete set null,
  claimed_at timestamptz
);

create unique index if not exists learner_invites_open_email_idx
  on public.learner_invites (lower(email))
  where claimed_at is null;

-- ---------------------------------------------------------------------------
-- Live course catalogue (seeded from data/*.ts by: npm run db:seed-courses)
-- ---------------------------------------------------------------------------
-- One course per grade. The course is the published, database-backed copy of
-- the CAPS curriculum; the TypeScript files remain the authoring source and
-- are used as a fallback when the database is unreachable.
create table if not exists public.courses (
  id text primary key,
  grade text not null unique,
  title text not null,
  world text not null default '',
  subtitle text not null default '',
  color text not null default '#4ba3e3',
  icon text not null default 'cub',
  mode text not null default 'slide',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.course_terms (
  course_id text not null references public.courses(id) on delete cascade,
  term integer not null check (term between 1 and 4),
  title text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (course_id, term)
);

create table if not exists public.course_activities (
  id text primary key,
  course_id text not null references public.courses(id) on delete cascade,
  term integer not null,
  kind text not null,
  strand text not null,
  caps text[] not null default '{}',
  title text not null,
  story text not null default '',
  data jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (course_id, term)
    references public.course_terms(course_id, term) on delete cascade
);

create index if not exists courses_grade_idx
  on public.courses (grade);

create index if not exists course_activities_course_term_idx
  on public.course_activities (course_id, term, sort_order);

create index if not exists course_activities_strand_idx
  on public.course_activities (strand);
`;
