import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import { UserFacingError } from "./errors";

/** Small JSON bodies only: this app never accepts uploads or bulk payloads. */
const MAX_JSON_BYTES = 32 * 1024;

type JsonObjectResult<T extends Record<string, unknown>> =
  | { ok: true; body: T }
  | { ok: false; response: NextResponse };

/**
 * Parse a JSON object request body with size, media-type and shape checks.
 * Authentication is handled by the route before calling this helper.
 */
export async function readJsonObject<T extends Record<string, unknown>>(
  req: NextRequest
): Promise<JsonObjectResult<T>> {
  const fail = (error: string, status = 400) => ({
    ok: false as const,
    response: NextResponse.json({ error }, { status }),
  });

  const contentType = req.headers.get("content-type");
  if (contentType && !/^application\/json(?:\s*;|$)/i.test(contentType)) {
    return fail("Expected an application/json request body.", 415);
  }

  const lengthHeader = req.headers.get("content-length");
  if (lengthHeader) {
    const length = Number(lengthHeader);
    if (!Number.isFinite(length) || length > MAX_JSON_BYTES) {
      return fail("Request body is too large.", 413);
    }
  }

  let text: string;
  try {
    text = await req.text();
  } catch {
    return fail("Could not read the request body.");
  }

  if (Buffer.byteLength(text, "utf8") > MAX_JSON_BYTES) {
    return fail("Request body is too large.", 413);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return fail("Invalid JSON body.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return fail("Invalid JSON body.");
  }

  return { ok: true, body: parsed as T };
}

/**
 * Return a safe JSON error. Only explicitly user-facing errors keep their
 * message; everything else is logged server-side and returned as a generic 500.
 */
export function errorResponse(
  error: unknown,
  fallback: string,
  context: string
): NextResponse {
  if (error instanceof UserFacingError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status }
    );
  }

  console.error(
    `[api] ${context}:`,
    error instanceof Error ? error.message : "Unexpected error"
  );
  return NextResponse.json({ error: fallback }, { status: 500 });
}
