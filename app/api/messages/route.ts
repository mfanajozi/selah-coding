import { NextRequest, NextResponse } from "next/server";
import { getSession, requireRoles } from "@/lib/server/session";
import { getThread, sendMessage } from "@/lib/server/learners";
import { errorResponse, readJsonObject } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  const denied = requireRoles(session.profile, ["parent", "facilitator"]);
  if (denied) return denied;

  const learnerId = req.nextUrl.searchParams.get("learnerId")?.trim() ?? "";
  const contactId = req.nextUrl.searchParams.get("contactId")?.trim() ?? "";
  if (!learnerId || !contactId) {
    return NextResponse.json(
      { error: "learnerId and contactId are required." },
      { status: 400 }
    );
  }

  try {
    const messages = await getThread(session.profile, learnerId, contactId);
    if (!messages) {
      return NextResponse.json(
        { error: "You cannot view this conversation." },
        { status: 403 }
      );
    }

    return NextResponse.json({ messages });
  } catch (error) {
    return errorResponse(
      error,
      "Could not load this conversation. Please try again.",
      "GET /api/messages"
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession(req);
  if (!session.ok) return session.response;

  const denied = requireRoles(session.profile, ["parent", "facilitator"]);
  if (denied) return denied;

  const parsed = await readJsonObject<{
    learnerId?: unknown;
    recipientId?: unknown;
    body?: unknown;
  }>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  if (
    typeof body.learnerId !== "string" ||
    typeof body.recipientId !== "string" ||
    typeof body.body !== "string"
  ) {
    return NextResponse.json(
      { error: "A learner, recipient and message are required." },
      { status: 400 }
    );
  }

  const learnerId = body.learnerId.trim();
  const recipientId = body.recipientId.trim();
  const text = body.body.trim();
  if (!learnerId || !recipientId || !text) {
    return NextResponse.json(
      { error: "A learner, recipient and message are required." },
      { status: 400 }
    );
  }
  if (text.length > 2000) {
    return NextResponse.json(
      { error: "Message is too long (max 2000 characters)." },
      { status: 400 }
    );
  }

  try {
    const message = await sendMessage(
      session.profile,
      learnerId,
      recipientId,
      text
    );
    if (!message) {
      return NextResponse.json(
        { error: "You cannot message this person about this learner." },
        { status: 403 }
      );
    }

    return NextResponse.json({ message });
  } catch (error) {
    return errorResponse(
      error,
      "Could not send the message. Please try again.",
      "POST /api/messages"
    );
  }
}
