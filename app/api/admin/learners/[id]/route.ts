import { NextRequest, NextResponse } from "next/server";
import { getSession, requireRoles } from "@/lib/server/session";
import { updateLearner, type UpdateLearnerInput } from "@/lib/server/admin";
import { errorResponse, readJsonObject } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  const denied = requireRoles(session.profile, ["admin"]);
  if (denied) return denied;

  const parsed = await readJsonObject<Record<string, unknown>>(req);
  if (!parsed.ok) return parsed.response;

  try {
    const { id } = await params;
    await updateLearner(
      session.profile,
      id,
      parsed.body as UpdateLearnerInput
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(
      error,
      "Could not update the learner. Please try again.",
      "PATCH /api/admin/learners/[id]"
    );
  }
}
