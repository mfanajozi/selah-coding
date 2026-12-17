import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/server/session";
import { getProfile } from "@/lib/server/profiles";
import { listLearnerSummaries } from "@/lib/server/learners";
import { getPool } from "@/lib/server/db";
import { errorResponse, readJsonObject } from "@/lib/server/http";
import { hasControlCharacters } from "@/lib/server/validation";
import { canManageOwnProfile } from "@/lib/roles";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  try {
    const assignedLearners = canManageOwnProfile(session.profile.role)
      ? await listLearnerSummaries(session.profile)
      : [];

    return NextResponse.json({
      profile: session.profile,
      assignedLearners,
    });
  } catch (error) {
    return errorResponse(
      error,
      "Could not load your profile. Please try again.",
      "GET /api/me"
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  if (!canManageOwnProfile(session.profile.role)) {
    return NextResponse.json(
      {
        error:
          "Learner profiles are managed by a parent or the LMS administrator.",
      },
      { status: 403 }
    );
  }

  const parsed = await readJsonObject<{
    displayName?: unknown;
    phone?: unknown;
  }>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  if (typeof body.displayName !== "string") {
    return NextResponse.json(
      { error: "Display name must be text." },
      { status: 400 }
    );
  }
  const displayName = body.displayName.trim();
  if (!displayName) {
    return NextResponse.json(
      { error: "Display name cannot be empty." },
      { status: 400 }
    );
  }
  if (displayName.length > 80 || hasControlCharacters(displayName)) {
    return NextResponse.json(
      { error: "Display name is too long or contains invalid characters." },
      { status: 400 }
    );
  }

  if (body.phone !== undefined && typeof body.phone !== "string") {
    return NextResponse.json(
      { error: "Phone number must be text." },
      { status: 400 }
    );
  }
  const phone = (body.phone ?? "").trim();
  if (phone.length > 40 || hasControlCharacters(phone)) {
    return NextResponse.json(
      { error: "Phone number is too long or contains invalid characters." },
      { status: 400 }
    );
  }

  try {
    await getPool().query(
      `update public.profiles
          set display_name = $2, phone = $3, last_seen_at = now()
        where user_id = $1`,
      [session.profile.userId, displayName, phone]
    );

    const profile = await getProfile(session.profile.userId);
    return NextResponse.json({ profile });
  } catch (error) {
    return errorResponse(
      error,
      "Could not update your profile. Please try again.",
      "PATCH /api/me"
    );
  }
}
