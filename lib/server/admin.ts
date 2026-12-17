import "server-only";

import { executeTransaction, getPool, type SqlStatement } from "./db";
import { UserFacingError } from "./errors";
import {
  hasControlCharacters,
  isDateOnly,
  isEmail,
  isUuid,
} from "./validation";
import type { Profile } from "./profiles";
import { buildLearnerLinkStatements } from "./learners";
import type {
  AdminInvite,
  AdminLearner,
  AdminOverview,
  AdminRef,
  AdminUser,
} from "@/lib/adminTypes";
import type { SubscriptionInfo } from "@/lib/learnerTypes";
import { normalizeRole, type ProfileRole } from "@/lib/roles";

interface UserRow {
  user_id: string;
  email: string;
  display_name: string;
  role: string;
  grade: string | null;
  phone: string | null;
  is_active: boolean | null;
  created_at: Date | string | null;
  last_seen_at: Date | string | null;
  completed: number;
  stars: number;
}

interface RefRow {
  learner_id: string;
  user_id: string;
  display_name: string;
  email: string;
}

interface SubscriptionRow {
  learner_id: string;
  plan: string;
  status: string;
  started_at: Date | string | null;
  expires_at: Date | string | null;
  notes: string | null;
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
  created_at: Date | string | null;
  claimed_at: Date | string | null;
  claimed_user_id: string | null;
}

const PLANS = new Set(["free", "family", "school"]);
const STATUSES = new Set(["active", "trial", "past_due", "cancelled"]);
const ROLES = new Set(["learner", "parent", "facilitator", "admin"]);

function toIso(value: Date | string | null | undefined): string {
  if (!value) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function toDateOnly(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function cleanPlan(value: unknown, fallback = "free"): string {
  const plan = String(value ?? "").trim().toLowerCase();
  return PLANS.has(plan) ? plan : fallback;
}

function cleanStatus(value: unknown, fallback = "active"): string {
  const status = String(value ?? "").trim().toLowerCase();
  return STATUSES.has(status) ? status : fallback;
}

function cleanOptionalText(
  value: unknown,
  max: number,
  label: string
): string | null {
  if (value === undefined) return null;
  if (typeof value !== "string") {
    throw new UserFacingError(`${label} must be text.`);
  }
  const text = value.trim();
  if (text.length > max) {
    throw new UserFacingError(`${label} is too long (max ${max} characters).`);
  }
  if (hasControlCharacters(text)) {
    throw new UserFacingError(`${label} contains invalid characters.`);
  }
  return text;
}

function cleanOptionalBoolean(value: unknown, label: string): boolean | null {
  if (value === undefined) return null;
  if (typeof value !== "boolean") {
    throw new UserFacingError(`${label} must be true or false.`);
  }
  return value;
}

function cleanRole(value: unknown): ProfileRole | null {
  if (value === undefined || value === null) return null;
  const raw = String(value).trim().toLowerCase();
  if (!raw) return null;
  const mapped = raw === "teacher" ? "facilitator" : raw;
  if (!ROLES.has(mapped)) {
    throw new UserFacingError("Invalid role.");
  }
  return normalizeRole(mapped);
}

function cleanExpiry(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (!isDateOnly(raw)) {
    throw new UserFacingError("Expiry date must use YYYY-MM-DD.");
  }
  return raw;
}

function mapUser(row: UserRow): AdminUser {
  return {
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name || row.email.split("@")[0],
    role: normalizeRole(row.role),
    grade: row.grade ?? "",
    phone: row.phone ?? "",
    isActive: row.is_active !== false,
    createdAt: toIso(row.created_at),
    lastSeenAt: toIso(row.last_seen_at),
    completed: row.completed ?? 0,
    stars: row.stars ?? 0,
  };
}

function mapRef(row: RefRow): AdminRef {
  return {
    userId: row.user_id,
    displayName: row.display_name || row.email.split("@")[0],
    email: row.email,
  };
}

function mapSubscription(row: SubscriptionRow): SubscriptionInfo {
  return {
    plan: row.plan,
    status: row.status,
    startedAt: toDateOnly(row.started_at),
    expiresAt: toDateOnly(row.expires_at),
    notes: row.notes ?? "",
  };
}

function mapInvite(row: InviteRow): AdminInvite {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    grade: row.grade ?? "",
    parentIds: row.parent_ids ?? [],
    facilitatorIds: row.facilitator_ids ?? [],
    subscriptionPlan: row.subscription_plan ?? "free",
    subscriptionStatus: row.subscription_status ?? "active",
    subscriptionStartedAt: toDateOnly(row.subscription_started_at),
    subscriptionExpiresAt: toDateOnly(row.subscription_expires_at),
    notes: row.notes ?? "",
    createdAt: toIso(row.created_at),
    claimedAt: toIso(row.claimed_at) || null,
    claimedUserId: row.claimed_user_id,
  };
}

function subscriptionStatement(
  learnerId: string,
  plan: string,
  status: string,
  startedAt: string | null,
  expiresAt: string | null,
  notes: string,
  updatedBy: string
): SqlStatement {
  return {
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
    params: [learnerId, plan, status, startedAt, expiresAt, notes, updatedBy],
  };
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const pool = getPool();
  const [usersResult, parentsResult, facilitatorsResult, subscriptionsResult, invitesResult] =
    await Promise.all([
      pool.query<UserRow>(
        `select p.user_id,
                p.email,
                p.display_name,
                p.role,
                p.grade,
                p.phone,
                p.is_active,
                p.created_at,
                p.last_seen_at,
                count(lp.activity_id) filter (where lp.stars > 0)::int as completed,
                coalesce(sum(lp.stars), 0)::int as stars
           from public.profiles p
           left join public.lesson_progress lp on lp.user_id = p.user_id
          group by p.user_id
          order by p.role, p.display_name nulls last, p.email`
      ),
      pool.query<RefRow>(
        `select lp.learner_id, p.user_id, p.display_name, p.email
           from public.learner_parents lp
           join public.profiles p on p.user_id = lp.parent_id
          where p.role = 'parent'
          order by p.display_name nulls last`
      ),
      pool.query<RefRow>(
        `select lf.learner_id, p.user_id, p.display_name, p.email
           from public.learner_facilitators lf
           join public.profiles p on p.user_id = lf.facilitator_id
          where p.role = 'facilitator'
          order by p.display_name nulls last`
      ),
      pool.query<SubscriptionRow>(
        `select learner_id, plan, status, started_at, expires_at, notes
           from public.subscriptions`
      ),
      pool.query<InviteRow>(
        `select id, email, display_name, grade, parent_ids, facilitator_ids,
                subscription_plan, subscription_status,
                subscription_started_at, subscription_expires_at, notes,
                created_at, claimed_at, claimed_user_id
           from public.learner_invites
          order by claimed_at nulls first, created_at desc`
      ),
    ]);

  const users = usersResult.rows.map(mapUser);
  const parentMap = new Map<string, AdminRef[]>();
  for (const row of parentsResult.rows) {
    const list = parentMap.get(row.learner_id) ?? [];
    list.push(mapRef(row));
    parentMap.set(row.learner_id, list);
  }
  const facilitatorMap = new Map<string, AdminRef[]>();
  for (const row of facilitatorsResult.rows) {
    const list = facilitatorMap.get(row.learner_id) ?? [];
    list.push(mapRef(row));
    facilitatorMap.set(row.learner_id, list);
  }
  const subscriptionMap = new Map<string, SubscriptionInfo>();
  for (const row of subscriptionsResult.rows) {
    subscriptionMap.set(row.learner_id, mapSubscription(row));
  }

  const learners: AdminLearner[] = users
    .filter((user) => user.role === "learner")
    .map((user) => ({
      ...user,
      parents: parentMap.get(user.userId) ?? [],
      facilitators: facilitatorMap.get(user.userId) ?? [],
      subscription: subscriptionMap.get(user.userId) ?? null,
    }));

  const today = new Date().toISOString().slice(0, 10);
  const activeSubscriptions = learners.filter((learner) => {
    const sub = learner.subscription;
    if (!sub) return false;
    if (sub.status !== "active" && sub.status !== "trial") return false;
    return !sub.expiresAt || sub.expiresAt >= today;
  }).length;

  return {
    users,
    learners,
    invites: invitesResult.rows.map(mapInvite),
    stats: {
      users: users.length,
      learners: learners.length,
      parents: users.filter((user) => user.role === "parent").length,
      facilitators: users.filter((user) => user.role === "facilitator").length,
      activeSubscriptions,
    },
  };
}

export interface CreateLearnerInput {
  displayName?: string;
  email?: string;
  grade?: string;
  parentIds?: string[];
  facilitatorIds?: string[];
  plan?: string;
  status?: string;
  expiresAt?: string | null;
  notes?: string;
}

export type CreateLearnerResult =
  | { kind: "invite"; invite: AdminInvite }
  | { kind: "linked"; learnerId: string };

function cleanIds(value: unknown): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    throw new UserFacingError("Selected accounts must be a list.");
  }
  if (value.length > 100) {
    throw new UserFacingError("Too many linked accounts.");
  }
  const ids = Array.from(
    new Set(
      value
        .map((item) => String(item ?? "").trim())
        .filter((item) => item.length > 0)
    )
  );
  if (ids.some((id) => !isUuid(id))) {
    throw new UserFacingError("One or more selected accounts are invalid.");
  }
  return ids;
}

async function validIdsByRole(
  ids: string[],
  role: ProfileRole
): Promise<string[]> {
  if (!ids.length) return [];
  const safeIds = ids.filter(isUuid);
  if (!safeIds.length) return [];
  const result = await getPool().query<{ user_id: string }>(
    `select user_id from public.profiles
      where user_id = any($1::uuid[]) and role = $2`,
    [safeIds, role]
  );
  return result.rows.map((row) => row.user_id);
}

export async function createLearner(
  admin: Profile,
  input: CreateLearnerInput
): Promise<CreateLearnerResult> {
  const email = String(input.email ?? "").trim().toLowerCase();
  if (!isEmail(email)) {
    throw new UserFacingError("A valid learner email is required.");
  }

  const rawDisplayName = String(input.displayName ?? "").trim();
  if (hasControlCharacters(rawDisplayName)) {
    throw new UserFacingError("Display name contains invalid characters.");
  }
  const displayName =
    rawDisplayName.slice(0, 80) || email.split("@")[0] || "Learner";
  const grade = String(input.grade ?? "").trim().slice(0, 40);
  if (hasControlCharacters(grade)) {
    throw new UserFacingError("Grade contains invalid characters.");
  }
  const parentIds = await validIdsByRole(cleanIds(input.parentIds), "parent");
  const facilitatorIds = await validIdsByRole(
    cleanIds(input.facilitatorIds),
    "facilitator"
  );
  const plan = cleanPlan(input.plan);
  const status = cleanStatus(input.status);
  const expiresAt = cleanExpiry(input.expiresAt);
  const notes = String(input.notes ?? "").slice(0, 1000);

  const existing = await getPool().query<UserRow>(
    `select p.user_id, p.email, p.display_name, p.role, p.grade, p.phone,
            p.is_active, p.created_at, p.last_seen_at,
            count(lp.activity_id) filter (where lp.stars > 0)::int as completed,
            coalesce(sum(lp.stars), 0)::int as stars
       from public.profiles p
       left join public.lesson_progress lp on lp.user_id = p.user_id
      where lower(p.email) = lower($1)
      group by p.user_id
      limit 1`,
    [email]
  );

  if (existing.rows[0]) {
    const user = mapUser(existing.rows[0]);
    if (user.role !== "learner") {
      throw new UserFacingError(
        "That email already belongs to a non-learner account. Use a different email or change the role first.",
        409
      );
    }

    const subResult = await getPool().query<SubscriptionRow>(
      `select learner_id, plan, status, started_at, expires_at, notes
         from public.subscriptions where learner_id = $1`,
      [user.userId]
    );
    const current = subResult.rows[0];

    await executeTransaction([
      {
        sql: `update public.profiles
                set display_name = $2, grade = $3
              where user_id = $1`,
        params: [user.userId, displayName, grade],
      },
      ...buildLearnerLinkStatements(user.userId, parentIds, facilitatorIds),
      subscriptionStatement(
        user.userId,
        plan || current?.plan || "free",
        status || current?.status || "active",
        current ? toDateOnly(current.started_at) : null,
        expiresAt,
        notes || current?.notes || "",
        admin.userId
      ),
    ]);

    return { kind: "linked", learnerId: user.userId };
  }

  const openInvite = await getPool().query<InviteRow>(
    `select * from public.learner_invites
      where lower(email) = lower($1) and claimed_at is null
      order by created_at desc
      limit 1`,
    [email]
  );

  if (openInvite.rows[0]) {
    const updated = await getPool().query<InviteRow>(
      `update public.learner_invites
          set display_name = $2,
              grade = $3,
              parent_ids = $4::uuid[],
              facilitator_ids = $5::uuid[],
              subscription_plan = $6,
              subscription_status = $7,
              subscription_expires_at = $8::date,
              notes = $9
        where id = $1
        returning *`,
      [
        openInvite.rows[0].id,
        displayName,
        grade,
        parentIds,
        facilitatorIds,
        plan,
        status,
        expiresAt,
        notes,
      ]
    );
    return { kind: "invite", invite: mapInvite(updated.rows[0]) };
  }

  const inserted = await getPool().query<InviteRow>(
    `insert into public.learner_invites
       (email, display_name, grade, parent_ids, facilitator_ids,
        subscription_plan, subscription_status, subscription_expires_at,
        notes, created_by)
     values ($1, $2, $3, $4::uuid[], $5::uuid[], $6, $7, $8::date, $9, $10)
     returning *`,
    [
      email,
      displayName,
      grade,
      parentIds,
      facilitatorIds,
      plan,
      status,
      expiresAt,
      notes,
      admin.userId,
    ]
  );
  return { kind: "invite", invite: mapInvite(inserted.rows[0]) };
}

export interface UpdateUserInput {
  displayName?: string;
  role?: string;
  isActive?: boolean;
  phone?: string;
  grade?: string;
}

export async function updateUser(
  admin: Profile,
  userId: string,
  input: UpdateUserInput
): Promise<void> {
  if (!isUuid(userId)) {
    throw new UserFacingError("User not found.", 404);
  }

  const role = cleanRole(input.role);
  const isActive = cleanOptionalBoolean(input.isActive, "isActive");
  const displayName = cleanOptionalText(
    input.displayName,
    80,
    "Display name"
  );
  const phone = cleanOptionalText(input.phone, 40, "Phone number");
  const grade = cleanOptionalText(input.grade, 40, "Grade");

  if (
    userId === admin.userId &&
    ((role !== null && role !== "admin") || isActive === false)
  ) {
    throw new UserFacingError(
      "You cannot change your own role or disable your own account."
    );
  }

  const existing = await getPool().query<{ user_id: string }>(
    "select user_id from public.profiles where user_id = $1",
    [userId]
  );
  if (!existing.rows[0]) {
    throw new UserFacingError("User not found.", 404);
  }

  await getPool().query(
    `update public.profiles
        set display_name = coalesce($2, display_name),
            role = coalesce($3, role),
            is_active = coalesce($4, is_active),
            phone = coalesce($5, phone),
            grade = coalesce($6, grade)
      where user_id = $1`,
    [userId, displayName, role, isActive, phone, grade]
  );
}

export interface UpdateLearnerInput {
  displayName?: string;
  grade?: string;
  isActive?: boolean;
  parentIds?: string[];
  facilitatorIds?: string[];
  plan?: string;
  status?: string;
  expiresAt?: string | null;
  notes?: string;
}

export async function updateLearner(
  admin: Profile,
  learnerId: string,
  input: UpdateLearnerInput
): Promise<void> {
  if (!isUuid(learnerId)) {
    throw new UserFacingError("Learner not found.", 404);
  }

  const displayName = cleanOptionalText(
    input.displayName,
    80,
    "Display name"
  );
  const grade = cleanOptionalText(input.grade, 40, "Grade");
  const isActive = cleanOptionalBoolean(input.isActive, "isActive");
  if (input.notes !== undefined && typeof input.notes !== "string") {
    throw new UserFacingError("Notes must be text.");
  }
  const notesInput =
    input.notes === undefined ? null : String(input.notes).slice(0, 1000);

  const existing = await getPool().query<{ user_id: string; role: string }>(
    "select user_id, role from public.profiles where user_id = $1",
    [learnerId]
  );
  if (!existing.rows[0]) {
    throw new UserFacingError("Learner not found.", 404);
  }
  if (normalizeRole(existing.rows[0].role) !== "learner") {
    throw new UserFacingError("This account is not a learner.", 409);
  }

  const parentIds =
    input.parentIds === undefined
      ? null
      : await validIdsByRole(cleanIds(input.parentIds), "parent");
  const facilitatorIds =
    input.facilitatorIds === undefined
      ? null
      : await validIdsByRole(cleanIds(input.facilitatorIds), "facilitator");

  const statements: SqlStatement[] = [
    {
      sql: `update public.profiles
              set display_name = coalesce($2, display_name),
                  grade = coalesce($3, grade),
                  is_active = coalesce($4, is_active)
            where user_id = $1`,
      params: [learnerId, displayName, grade, isActive],
    },
  ];

  if (parentIds !== null || facilitatorIds !== null) {
    let effectiveParentIds = parentIds;
    let effectiveFacilitatorIds = facilitatorIds;

    if (effectiveParentIds === null) {
      const currentParents = await getPool().query<{ parent_id: string }>(
        "select parent_id from public.learner_parents where learner_id = $1",
        [learnerId]
      );
      effectiveParentIds = currentParents.rows.map((row) => row.parent_id);
    }
    if (effectiveFacilitatorIds === null) {
      const currentFacilitators = await getPool().query<{
        facilitator_id: string;
      }>(
        "select facilitator_id from public.learner_facilitators where learner_id = $1",
        [learnerId]
      );
      effectiveFacilitatorIds = currentFacilitators.rows.map(
        (row) => row.facilitator_id
      );
    }

    statements.push(
      ...buildLearnerLinkStatements(
        learnerId,
        effectiveParentIds,
        effectiveFacilitatorIds
      )
    );
  }

  const subResult = await getPool().query<SubscriptionRow>(
    `select learner_id, plan, status, started_at, expires_at, notes
       from public.subscriptions where learner_id = $1`,
    [learnerId]
  );
  const current = subResult.rows[0];
  const plan =
    input.plan === undefined ? current?.plan ?? "free" : cleanPlan(input.plan);
  const status =
    input.status === undefined
      ? current?.status ?? "active"
      : cleanStatus(input.status);
  const expiresAt =
    input.expiresAt === undefined
      ? toDateOnly(current?.expires_at)
      : cleanExpiry(input.expiresAt);
  const notes =
    notesInput === null ? current?.notes ?? "" : notesInput;

  statements.push(
    subscriptionStatement(
      learnerId,
      plan,
      status,
      current ? toDateOnly(current.started_at) : null,
      expiresAt,
      notes,
      admin.userId
    )
  );

  await executeTransaction(statements);
}

export async function deleteInvite(inviteId: string): Promise<boolean> {
  if (!isUuid(inviteId)) return false;
  const result = await getPool().query(
    "delete from public.learner_invites where id = $1 returning id",
    [inviteId]
  );
  return (result.rowCount ?? 0) > 0;
}
