import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/server/session";
import { getLearnerDetail } from "@/lib/server/learners";
import { errorResponse } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  try {
    const { id } = await params;
    const detail = await getLearnerDetail(session.profile, id);
    if (!detail) {
      return NextResponse.json(
        { error: "Learner not found or you do not have access to this learner." },
        { status: 404 }
      );
    }

    return NextResponse.json(detail);
  } catch (error) {
    return errorResponse(
      error,
      "Could not load this learner. Please try again.",
      "GET /api/learners/[id]"
    );
  }
}
