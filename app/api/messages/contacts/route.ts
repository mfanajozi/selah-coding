import { NextRequest, NextResponse } from "next/server";
import { getSession, requireRoles } from "@/lib/server/session";
import { getContacts } from "@/lib/server/learners";
import { errorResponse } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  const denied = requireRoles(session.profile, ["parent", "facilitator"]);
  if (denied) return denied;

  try {
    return NextResponse.json({
      contacts: await getContacts(session.profile),
    });
  } catch (error) {
    return errorResponse(
      error,
      "Could not load contacts. Please try again.",
      "GET /api/messages/contacts"
    );
  }
}
