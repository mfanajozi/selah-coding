import { NextRequest, NextResponse } from "next/server";
import { getSession, requireRoles } from "@/lib/server/session";
import { createLearner, type CreateLearnerInput } from "@/lib/server/admin";
import { errorResponse, readJsonObject } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  const denied = requireRoles(session.profile, ["admin"]);
  if (denied) return denied;

  const parsed = await readJsonObject<Record<string, unknown>>(req);
  if (!parsed.ok) return parsed.response;

  try {
    const result = await createLearner(
      session.profile,
      parsed.body as CreateLearnerInput
    );
    return NextResponse.json({ result });
  } catch (error) {
    return errorResponse(
      error,
      "Could not add the learner. Please try again.",
      "POST /api/admin/learners"
    );
  }
}
