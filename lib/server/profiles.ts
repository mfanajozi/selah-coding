import "server-only";

import type { AuthUser } from "./auth";
import { executeTransaction, getPool, type SqlStatement } from "./db";
import {
  normalizeRole,
  type ProfileRole,
  type UserProfile,
} from "@/lib/roles";

export type Profile = UserProfile;

interface ProfileRow {
  user_id: string;
  email: string;
  display_name: string;
  role: string;
  learner_line: string | null;
  phone: string | null;
  grade: string | null;
  is_active: boolean | null;
  created_at: Date | string | null;
  last_seen_at: Date | string | null;
}

interface InviteRow {
  id: string;
  email: string;
  display_name: string;
  grade: string | null;
  parent_ids: string[] | null;
  facilitator_ids: string[] | null;
  subscription_plan: string | null;
  subscription_status: string | null;
  subscription_started_at: Date | string | null;
  subscription_expires_at: Date | string | null;
  notes: string | null;
  created_by: string | null;
}

function emailsFrom(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function adminEmails(): string[] {
  return emailsFrom(process.env.ADMIN_EMAILS);
}

export function parentEmails(): string[] {
  return emailsFrom(process.env.PARENT_EMAILS);
}

export function facilitatorEmails(): string[] {
  return [
    ...emailsFrom(process.env.FACILITATOR_EMAILS),
    // Legacy alias kept so existing deployments do not lose their teacher.
    ...emailsFrom(process.env.TEACHER_EMAILS),
  ];
}

/** @deprecated use facilitatorEmails */
export function teacherEmails(): string[] {
  return facilitatorEmails();
}

/** @deprecated use envRoleFor */
export function isTeacherEmail(email: string): boolean {
  return facilitatorEmails().includes(email.toLowerCase());
}

/** Resolve a role from the server-side allow-lists, if the email is listed. */
export function envRoleFor(email: string): ProfileRole | null {
  const lower = email.trim().toLowerCase();
  if (adminEmails().includes(lower)) return "admin";
  if (parentEmails().includes(lower)) return "parent";
  if (facilitatorEmails().includes(lower)) return "facilitator";
  return null;
}

function toIso(value: Date | string | null | undefined): string {
  if (!value) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export function mapProfile(row: ProfileRow): Profile {
  return {
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name ?? "",
    role: normalizeRole(row.role),
    learnerLine: row.learner_line ?? "",
    phone: row.phone ?? "",
    grade: row.grade ?? "",
    isActive: row.is_active !== false,
    createdAt: toIso(row.created_at),
    lastSeenAt: toIso(row.last_seen_at),
  };
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const result = await getPool().query<ProfileRow>(
    "select * from public.profiles where user_id = $1",
    [userId]
  );
  return result.rows[0] ? mapProfile(result.rows[0]) : null;
}

export async function getProfileByEmail(
  email: string
): Promise<Profile | null> {
  const result = await getPool().query<ProfileRow>(
    `select * from public.profiles
      where lower(email) = lower($1)
      order by created_at asc
      limit 1`,
    [email]
  );
  return result.rows[0] ? mapProfile(result.rows[0]) : null;
}

async function claimInvite(invite: InviteRow, userId: string) {
  const parentIds = invite.parent_ids ?? [];
  const facilitatorIds = invite.facilitator_ids ?? [];
  const statements: SqlStatement[] = [];

  if (parentIds.length) {
    const valid = await getPool().query<{ user_id: string }>(
      `select user_id from public.profiles
        where user_id = any($1::uuid[]) and role = 'parent'`,
      [parentIds]
    );
    for (const row of valid.rows) {
      statements.push({
        sql: `insert into public.learner_parents (learner_id, parent_id)
              values ($1, $2)
              on conflict do nothing`,
        params: [userId, row.user_id],
      });
    }
  }

  if (facilitatorIds.length) {
    const valid = await getPool().query<{ user_id: string }>(
      `select user_id from public.profiles
        where user_id = any($1::uuid[]) and role = 'facilitator'`,
      [facilitatorIds]
    );
    for (const row of valid.rows) {
      statements.push({
        sql: `insert into public.learner_facilitators (learner_id, facilitator_id)
              values ($1, $2)
              on conflict do nothing`,
        params: [userId, row.user_id],
      });
    }
  }

  statements.push({
    sql: `insert into public.subscriptions
            (learner_id, plan, status, started_at, expires_at, notes, updated_by)
          values ($1, $2, $3, coalesce($4::date, current_date), $5::date, $6, $7)
          on conflict (learner_id) do update
            set plan = excluded.plan,
                status = excluded.status,
                started_at = excluded.started_at,
                expires_at = excluded.expires_at,
                notes = excluded.notes,
                updated_by = excluded.updated_by,
                updated_at = now()`,
    params: [
      userId,
      invite.subscription_plan || "free",
      invite.subscription_status || "active",
      invite.subscription_started_at,
      invite.subscription_expires_at,
      invite.notes || "",
      invite.created_by,
    ],
  });

  statements.push({
    sql: `update public.learner_invites
             set claimed_user_id = $2, claimed_at = now()
           where id = $1`,
    params: [invite.id, userId],
  });

  await executeTransaction(statements);
}

/**
 * Create or refresh the app profile for a signed-in Nhost user.
 *
 * New learners claim a pending admin invitation by email. The env allow-lists
 * choose the role when a profile is first created; after that the role stored
 * in the app database is authoritative. This lets the LMS administrator change
 * a role in /admin without the env list resetting it on the next request.
 */
export async function upsertProfile(user: AuthUser): Promise<Profile> {
  const email = user.email.trim().toLowerCase();
  const displayName = (user.displayName ?? "").trim();
  const envRole = envRoleFor(email);

  const existing = await getPool().query<ProfileRow>(
    "select * from public.profiles where user_id = $1",
    [user.id]
  );

  if (existing.rows[0]) {
    const current = mapProfile(existing.rows[0]);
    const updated = await getPool().query<ProfileRow>(
      `update public.profiles
          set email = $2,
              display_name = case
                when display_name = '' then coalesce($3, '')
                else display_name
              end,
              role = $4,
              last_seen_at = now()
        where user_id = $1
        returning *`,
      [user.id, email, displayName, current.role]
    );
    return mapProfile(updated.rows[0]);
  }

  const inviteResult = await getPool().query<InviteRow>(
    `select * from public.learner_invites
      where lower(email) = lower($1) and claimed_at is null
      order by created_at desc
      limit 1`,
    [email]
  );
  const invite = inviteResult.rows[0];
  const role: ProfileRole = envRole ?? "learner";
  const fallbackName =
    displayName ||
    (invite?.display_name ?? "").trim() ||
    email.split("@")[0] ||
    "Learner";
  const grade = role === "learner" ? invite?.grade ?? "" : "";

  const inserted = await getPool().query<ProfileRow>(
    `insert into public.profiles
       (user_id, email, display_name, role, grade, last_seen_at)
     values ($1, $2, $3, $4, $5, now())
     returning *`,
    [user.id, email, fallbackName, role, grade]
  );

  if (invite && role === "learner") {
    await claimInvite(invite, user.id);
  }

  return mapProfile(inserted.rows[0]);
}

export function roleLabel(role: ProfileRole): string {
  switch (role) {
    case "parent":
      return "Parent";
    case "facilitator":
      return "Facilitator";
    case "admin":
      return "LMS Administrator";
    default:
      return "Learner";
  }
}
