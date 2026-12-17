import "server-only";

import { getPool, type SqlStatement } from "./db";
import { isUuid } from "./validation";
import type { Profile } from "./profiles";
import type {
  ChatMessage,
  Contact,
  LearnerSummary,
  SubscriptionInfo,
} from "@/lib/learnerTypes";
import type { ProfileRole } from "@/lib/roles";
import { normalizeRole } from "@/lib/roles";
import type { Stars } from "@/lib/types";

interface LearnerRow {
  user_id: string;
  email: string;
  display_name: string;
  grade: string | null;
  learner_line: string | null;
  is_active: boolean | null;
  last_seen_at: Date | string | null;
  completed: number;
  stars: number;
  last_activity_at: Date | string | null;
  plan: string | null;
  status: string | null;
  started_at: Date | string | null;
  expires_at: Date | string | null;
  notes: string | null;
}

interface ContactRow {
  learner_id: string;
  learner_name: string | null;
  contact_id: string;
  contact_name: string | null;
  contact_email: string;
  contact_role: string;
}

interface MessageRow {
  id: string;
  learner_id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: Date | string;
  read_at: Date | string | null;
}

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function toDateOnly(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function mapSubscription(row: LearnerRow): SubscriptionInfo | null {
  if (!row.plan) return null;
  return {
    plan: row.plan,
    status: row.status ?? "active",
    startedAt: toDateOnly(row.started_at),
    expiresAt: toDateOnly(row.expires_at),
    notes: row.notes ?? "",
  };
}

function mapLearner(row: LearnerRow): LearnerSummary {
  return {
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name || row.email.split("@")[0],
    role: "learner",
    grade: row.grade ?? "",
    learnerLine: row.learner_line ?? "",
    isActive: row.is_active !== false,
    completed: row.completed ?? 0,
    stars: row.stars ?? 0,
    lastSeenAt: toIso(row.last_seen_at) ?? "",
    lastActivityAt: toIso(row.last_activity_at),
    subscription: mapSubscription(row),
  };
}

function mapMessage(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    senderId: row.sender_id,
    recipientId: row.recipient_id,
    body: row.body,
    createdAt: toIso(row.created_at) ?? "",
    readAt: toIso(row.read_at),
  };
}

async function listLearnerIds(profile: Profile): Promise<string[]> {
  if (profile.role === "admin") {
    const result = await getPool().query<{ user_id: string }>(
      `select user_id from public.profiles
        where role = 'learner'
        order by display_name nulls last, email`
    );
    return result.rows.map((row) => row.user_id);
  }

  if (profile.role === "learner") return [profile.userId];

  const table =
    profile.role === "parent"
      ? "learner_parents"
      : "learner_facilitators";
  const column =
    profile.role === "parent" ? "parent_id" : "facilitator_id";
  const result = await getPool().query<{ learner_id: string }>(
    `select learner_id from public.${table} where ${column} = $1`,
    [profile.userId]
  );
  return result.rows.map((row) => row.learner_id);
}

async function listLearnerSummariesByIds(ids: string[]): Promise<LearnerSummary[]> {
  const safeIds = ids.filter(isUuid);
  if (!safeIds.length) return [];
  const result = await getPool().query<LearnerRow>(
    `select p.user_id,
            p.email,
            p.display_name,
            p.grade,
            p.learner_line,
            p.is_active,
            p.last_seen_at,
            count(lp.activity_id) filter (where lp.stars > 0)::int as completed,
            coalesce(sum(lp.stars), 0)::int as stars,
            max(lp.updated_at) as last_activity_at,
            s.plan,
            s.status,
            s.started_at,
            s.expires_at,
            s.notes
       from public.profiles p
       left join public.lesson_progress lp on lp.user_id = p.user_id
       left join public.subscriptions s on s.learner_id = p.user_id
      where p.role = 'learner' and p.user_id = any($1::uuid[])
      group by p.user_id, s.plan, s.status, s.started_at, s.expires_at, s.notes
      order by p.display_name nulls last, p.email`,
    [safeIds]
  );
  return result.rows.map(mapLearner);
}

/** Learners visible to the signed-in parent, facilitator or administrator. */
export async function listLearnerSummaries(
  profile: Profile
): Promise<LearnerSummary[]> {
  const ids = await listLearnerIds(profile);
  return listLearnerSummariesByIds(ids);
}

export async function canAccessLearner(
  profile: Profile,
  learnerId: string
): Promise<boolean> {
  if (!isUuid(learnerId)) return false;
  if (profile.role === "learner") return profile.userId === learnerId;

  if (profile.role === "admin") {
    const result = await getPool().query(
      `select 1 from public.profiles
        where user_id = $1 and role = 'learner'`,
      [learnerId]
    );
    return (result.rowCount ?? 0) > 0;
  }

  if (profile.role === "parent") {
    const result = await getPool().query(
      `select 1
         from public.learner_parents lp
         join public.profiles p on p.user_id = lp.learner_id
        where lp.learner_id = $1
          and lp.parent_id = $2
          and p.role = 'learner'`,
      [learnerId, profile.userId]
    );
    return (result.rowCount ?? 0) > 0;
  }

  const result = await getPool().query(
    `select 1
       from public.learner_facilitators lf
       join public.profiles p on p.user_id = lf.learner_id
      where lf.learner_id = $1
        and lf.facilitator_id = $2
        and p.role = 'learner'`,
    [learnerId, profile.userId]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function getLearnerDetail(
  profile: Profile,
  learnerId: string
): Promise<{ learner: LearnerSummary; stars: Stars } | null> {
  if (!(await canAccessLearner(profile, learnerId))) return null;

  const summaries = await listLearnerSummariesByIds([learnerId]);
  const learner = summaries[0];
  if (!learner) return null;

  const progress = await getPool().query<{
    activity_id: string;
    stars: number;
  }>(
    `select activity_id, stars
       from public.lesson_progress
      where user_id = $1 and stars > 0`,
    [learnerId]
  );

  const stars: Stars = {};
  for (const row of progress.rows) stars[row.activity_id] = row.stars;
  return { learner, stars };
}

/** Parent/facilitator contacts, grouped by learner in the UI. */
export async function getContacts(profile: Profile): Promise<Contact[]> {
  if (profile.role !== "parent" && profile.role !== "facilitator") return [];

  const contactQuery =
    profile.role === "parent"
      ? `select lp.learner_id,
                l.display_name as learner_name,
                f.user_id as contact_id,
                f.display_name as contact_name,
                f.email as contact_email,
                f.role as contact_role
           from public.learner_parents lp
           join public.profiles l on l.user_id = lp.learner_id
           join public.learner_facilitators lf on lf.learner_id = lp.learner_id
           join public.profiles f on f.user_id = lf.facilitator_id
          where lp.parent_id = $1
            and l.role = 'learner'
            and f.role = 'facilitator'
          order by l.display_name nulls last, f.display_name nulls last`
      : `select lf.learner_id,
                l.display_name as learner_name,
                p.user_id as contact_id,
                p.display_name as contact_name,
                p.email as contact_email,
                p.role as contact_role
           from public.learner_facilitators lf
           join public.profiles l on l.user_id = lf.learner_id
           join public.learner_parents lp on lp.learner_id = lf.learner_id
           join public.profiles p on p.user_id = lp.parent_id
          where lf.facilitator_id = $1
            and l.role = 'learner'
            and p.role = 'parent'
          order by l.display_name nulls last, p.display_name nulls last`;

  const [contactResult, messageResult] = await Promise.all([
    getPool().query<ContactRow>(contactQuery, [profile.userId]),
    getPool().query<MessageRow>(
      `select id, learner_id, sender_id, recipient_id, body, created_at, read_at
         from public.messages
        where sender_id = $1 or recipient_id = $1
        order by created_at desc`,
      [profile.userId]
    ),
  ]);

  const messageMap = new Map<
    string,
    { lastMessage: string; lastMessageAt: string; unreadCount: number }
  >();

  for (const row of messageResult.rows) {
    const contactId =
      row.sender_id === profile.userId ? row.recipient_id : row.sender_id;
    const key = `${row.learner_id}:${contactId}`;
    const existing = messageMap.get(key);
    if (!existing) {
      messageMap.set(key, {
        lastMessage: row.body,
        lastMessageAt: toIso(row.created_at) ?? "",
        unreadCount:
          row.recipient_id === profile.userId && !row.read_at ? 1 : 0,
      });
    } else if (
      row.recipient_id === profile.userId &&
      !row.read_at
    ) {
      existing.unreadCount += 1;
    }
  }

  return contactResult.rows.map((row) => {
    const key = `${row.learner_id}:${row.contact_id}`;
    const messages = messageMap.get(key);
    return {
      learnerId: row.learner_id,
      learnerName: row.learner_name || "Learner",
      contactId: row.contact_id,
      contactName:
        row.contact_name || row.contact_email.split("@")[0] || "Contact",
      contactRole: normalizeRole(row.contact_role),
      contactEmail: row.contact_email,
      lastMessage: messages?.lastMessage ?? null,
      lastMessageAt: messages?.lastMessageAt ?? null,
      unreadCount: messages?.unreadCount ?? 0,
    };
  });
}

/** A parent may message a facilitator of their child, and vice versa. */
export async function canMessage(
  profile: Profile,
  learnerId: string,
  contactId: string
): Promise<boolean> {
  if (!isUuid(learnerId) || !isUuid(contactId)) return false;
  if (profile.userId === contactId) return false;
  if (profile.role !== "parent" && profile.role !== "facilitator") return false;

  const query =
    profile.role === "parent"
      ? `select 1
           from public.learner_parents lp
           join public.learner_facilitators lf on lf.learner_id = lp.learner_id
           join public.profiles f on f.user_id = lf.facilitator_id
          where lp.learner_id = $1
            and lp.parent_id = $2
            and lf.facilitator_id = $3
            and f.role = 'facilitator'`
      : `select 1
           from public.learner_facilitators lf
           join public.learner_parents lp on lp.learner_id = lf.learner_id
           join public.profiles p on p.user_id = lp.parent_id
          where lf.learner_id = $1
            and lf.facilitator_id = $2
            and lp.parent_id = $3
            and p.role = 'parent'`;

  const result = await getPool().query(query, [
    learnerId,
    profile.userId,
    contactId,
  ]);
  return (result.rowCount ?? 0) > 0;
}

export async function getThread(
  profile: Profile,
  learnerId: string,
  contactId: string
): Promise<ChatMessage[] | null> {
  if (!(await canMessage(profile, learnerId, contactId))) return null;

  const result = await getPool().query<MessageRow>(
    `select id, learner_id, sender_id, recipient_id, body, created_at, read_at
       from public.messages
      where learner_id = $1
        and ((sender_id = $2 and recipient_id = $3)
          or (sender_id = $3 and recipient_id = $2))
      order by created_at asc
      limit 200`,
    [learnerId, profile.userId, contactId]
  );
  return result.rows.map(mapMessage);
}

export async function sendMessage(
  profile: Profile,
  learnerId: string,
  recipientId: string,
  body: string
): Promise<ChatMessage | null> {
  const text = body.trim();
  if (!text || text.length > 2000) return null;
  if (!(await canMessage(profile, learnerId, recipientId))) return null;

  const result = await getPool().query<MessageRow>(
    `insert into public.messages
       (learner_id, sender_id, recipient_id, body)
     values ($1, $2, $3, $4)
     returning id, learner_id, sender_id, recipient_id, body, created_at, read_at`,
    [learnerId, profile.userId, recipientId, text]
  );
  return mapMessage(result.rows[0]);
}

export async function markThreadRead(
  profile: Profile,
  learnerId: string,
  contactId: string
): Promise<number | null> {
  if (!(await canMessage(profile, learnerId, contactId))) return null;
  const result = await getPool().query(
    `update public.messages
        set read_at = now()
      where learner_id = $1
        and sender_id = $3
        and recipient_id = $2
        and read_at is null
      returning id`,
    [learnerId, profile.userId, contactId]
  );
  return result.rowCount ?? 0;
}

/** Statements used by the admin learner editor to replace links atomically. */
export function buildLearnerLinkStatements(
  learnerId: string,
  parentIds: string[],
  facilitatorIds: string[]
): SqlStatement[] {
  const statements: SqlStatement[] = [
    {
      sql: "delete from public.learner_parents where learner_id = $1",
      params: [learnerId],
    },
    {
      sql: "delete from public.learner_facilitators where learner_id = $1",
      params: [learnerId],
    },
  ];

  for (const parentId of parentIds) {
    statements.push({
      sql: `insert into public.learner_parents (learner_id, parent_id)
            values ($1, $2)
            on conflict do nothing`,
      params: [learnerId, parentId],
    });
  }
  for (const facilitatorId of facilitatorIds) {
    statements.push({
      sql: `insert into public.learner_facilitators (learner_id, facilitator_id)
            values ($1, $2)
            on conflict do nothing`,
      params: [learnerId, facilitatorId],
    });
  }

  return statements;
}

export type { ProfileRole };
