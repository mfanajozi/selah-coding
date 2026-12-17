import { NextRequest, NextResponse } from "next/server";
import { getSession, requireRoles } from "@/lib/server/session";
import { markThreadRead } from "@/lib/server/learners";
import { errorResponse, readJsonObject } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  const denied = requireRoles(session.profile, ["parent", "facilitator"]);
  if (denied) return denied;

  const parsed = await readJsonObject<{
    learnerId?: unknown;
    contactId?: unknown;
  }>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  if (
    typeof body.learnerId !== "string" ||
    typeof body.contactId !== "string"
  ) {
    return NextResponse.json(
      { error: "learnerId and contactId are required." },
      { status: 400 }
    );
  }
  const learnerId = body.learnerId.trim();
  const contactId = body.contactId.trim();
  if (!learnerId || !contactId) {
    return NextResponse.json(
      { error: "learnerId and contactId are required." },
      { status: 400 }
    );
  }

  try {
    const updated = await markThreadRead(
      session.profile,
      learnerId,
      contactId
    );
    if (updated === null) {
      return NextResponse.json(
        { error: "You cannot update this conversation." },
        { status: 403 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(
      error,
      "Could not mark messages as read. Please try again.",
      "POST /api/messages/read"
    );
  }
}
