import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/server/session";
import {
  executeTransaction,
  getPool,
  type SqlStatement,
} from "@/lib/server/db";
import { errorResponse, readJsonObject } from "@/lib/server/http";
import { hasControlCharacters } from "@/lib/server/validation";
import { allActivities } from "@/data/curriculum";
import type { Stars } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const VALID_ACTIVITY_IDS = new Set(
  allActivities().map((activity) => activity.id)
);

function sanitizeStars(input: unknown): Stars {
  const stars: Stars = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return stars;
  for (const [id, value] of Object.entries(input as Record<string, unknown>)) {
    if (!VALID_ACTIVITY_IDS.has(id)) continue;
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed > 0) {
      stars[id] = Math.max(1, Math.min(3, Math.round(parsed)));
    }
  }
  return stars;
}

async function replaceProgress(
  userId: string,
  stars: Stars,
  learnerLine: string
) {
  const statements: SqlStatement[] = [
    {
      sql: "update public.profiles set learner_line = $2, last_seen_at = now() where user_id = $1",
      params: [userId, learnerLine],
    },
  ];

  const ids = Object.keys(stars);
  if (ids.length === 0) {
    statements.push({
      sql: "delete from public.lesson_progress where user_id = $1",
      params: [userId],
    });
  } else {
    statements.push({
      sql: `delete from public.lesson_progress
             where user_id = $1 and not (activity_id = any($2::text[]))`,
      params: [userId, ids],
    });

    const params: unknown[] = [userId];
    const values: string[] = [];
    ids.forEach((id, index) => {
      params.push(id, stars[id]);
      values.push(`($1, $${index * 2 + 2}, $${index * 2 + 3}, now())`);
    });

    statements.push({
      sql: `insert into public.lesson_progress (user_id, activity_id, stars, updated_at)
            values ${values.join(", ")}
            on conflict (user_id, activity_id) do update
              set stars = greatest(public.lesson_progress.stars, excluded.stars),
                  updated_at = now()`,
      params,
    });
  }

  await executeTransaction(statements);
}

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  const { profile } = session;
  const stars: Stars = {};

  try {
    if (profile.role === "learner") {
      const result = await getPool().query<{
        activity_id: string;
        stars: number;
      }>(
        "select activity_id, stars from public.lesson_progress where user_id = $1 and stars > 0",
        [profile.userId]
      );
      for (const row of result.rows) stars[row.activity_id] = row.stars;
    }

    return NextResponse.json({
      stars,
      learnerLine: profile.learnerLine,
      profile,
    });
  } catch (error) {
    return errorResponse(
      error,
      "Could not load lesson progress. Please try again.",
      "GET /api/progress"
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  if (session.profile.role !== "learner") {
    return NextResponse.json(
      { error: "Only learner accounts can save lesson progress." },
      { status: 403 }
    );
  }

  const parsed = await readJsonObject<{
    stars?: unknown;
    learnerLine?: unknown;
  }>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  if (body.learnerLine !== undefined && typeof body.learnerLine !== "string") {
    return NextResponse.json(
      { error: "learnerLine must be text." },
      { status: 400 }
    );
  }
  const learnerLine = (body.learnerLine ?? "").slice(0, 60);
  if (hasControlCharacters(learnerLine)) {
    return NextResponse.json(
      { error: "learnerLine contains invalid characters." },
      { status: 400 }
    );
  }

  const stars = sanitizeStars(body.stars);

  try {
    await replaceProgress(session.profile.userId, stars, learnerLine);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(
      error,
      "Could not save lesson progress. Please try again.",
      "POST /api/progress"
    );
  }
}
