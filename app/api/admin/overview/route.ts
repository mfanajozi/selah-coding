import { NextRequest, NextResponse } from "next/server";
import { getSession, requireRoles } from "@/lib/server/session";
import { getAdminOverview } from "@/lib/server/admin";
import { errorResponse } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  const denied = requireRoles(session.profile, ["admin"]);
  if (denied) return denied;

  try {
    return NextResponse.json(await getAdminOverview());
  } catch (error) {
    return errorResponse(
      error,
      "Could not load the admin dashboard. Please try again.",
      "GET /api/admin/overview"
    );
  }
}
