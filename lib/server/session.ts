import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import { getAuthUser, type AuthUser } from "./auth";
import { ensureSchema } from "./db";
import { upsertProfile, type Profile } from "./profiles";
import type { ProfileRole } from "@/lib/roles";

export type SessionResult =
  | { ok: true; user: AuthUser; profile: Profile }
  | { ok: false; response: NextResponse };

/**
 * Verify the bearer token, ensure the database schema exists, and load the
 * signed-in user's app profile. Every protected API route starts here.
 */
export async function getSession(req: NextRequest): Promise<SessionResult> {
  const user = await getAuthUser(req);
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  let profile: Profile;
  try {
    await ensureSchema();
    profile = await upsertProfile(user);
  } catch (error) {
    console.error(
      "[session] Could not load the signed-in profile:",
      error instanceof Error ? error.message : "Unexpected error"
    );
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Service temporarily unavailable. Please try again." },
        { status: 503 }
      ),
    };
  }

  if (!profile.isActive) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "This account has been disabled by the LMS administrator." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user, profile };
}

/** Return a 403 response when the profile is outside the allowed roles. */
export function requireRoles(
  profile: Profile,
  roles: ProfileRole[]
): NextResponse | null {
  if (roles.includes(profile.role)) return null;
  return NextResponse.json(
    { error: "You do not have access to this resource." },
    { status: 403 }
  );
}
