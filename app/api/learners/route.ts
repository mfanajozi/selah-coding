import { NextRequest, NextResponse } from "next/server";
import { getSession, requireRoles } from "@/lib/server/session";
import { listLearnerSummaries } from "@/lib/server/learners";
import { errorResponse } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Learners visible to the signed-in user:
 *   parent      -> their own children
 *   facilitator -> learners assigned to them
 *   admin       -> every learner
 *   learner     -> 403 (their own report comes from /api/progress)
 */
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  const denied = requireRoles(session.profile, [
    "parent",
    "facilitator",
    "admin",
  ]);
  if (denied) return denied;

  try {
    const learners = await listLearnerSummaries(session.profile);
    return NextResponse.json({ learners });
  } catch (error) {
    return errorResponse(
      error,
      "Could not load learners. Please try again.",
      "GET /api/learners"
    );
  }
}
