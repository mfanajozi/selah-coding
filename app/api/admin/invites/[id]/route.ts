import { NextRequest, NextResponse } from "next/server";
import { getSession, requireRoles } from "@/lib/server/session";
import { deleteInvite } from "@/lib/server/admin";
import { errorResponse } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  const denied = requireRoles(session.profile, ["admin"]);
  if (denied) return denied;

  try {
    const { id } = await params;
    const deleted = await deleteInvite(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Invitation not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(
      error,
      "Could not delete the invitation. Please try again.",
      "DELETE /api/admin/invites/[id]"
    );
  }
}
