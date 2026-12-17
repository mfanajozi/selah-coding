import "server-only";

import type { NextRequest } from "next/server";

export interface AuthUser {
  id: string;
  email: string;
  displayName?: string | null;
  emailVerified?: boolean;
}

const AUTH_URL = (process.env.NEXT_PUBLIC_NHOST_AUTH_URL ?? "")
  .trim()
  .replace(/\/+$/, "");

interface NhostUserResponse extends Partial<AuthUser> {
  disabled?: boolean;
  isAnonymous?: boolean;
}

/**
 * Verify the Nhost access token by asking the auth service who it belongs to.
 * Only verified, active, non-anonymous accounts are accepted.
 */
export async function getAuthUser(req: NextRequest): Promise<AuthUser | null> {
  const header = req.headers.get("authorization");
  if (!header?.startsWith("Bearer ") || !AUTH_URL) return null;

  const token = header.slice("Bearer ".length).trim();
  if (!token || token.length > 4096) return null;

  try {
    const res = await fetch(`${AUTH_URL}/user`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;

    const user = (await res.json()) as NhostUserResponse;
    if (typeof user?.id !== "string" || !user.id) return null;
    if (typeof user?.email !== "string" || !user.email) return null;
    if (user.emailVerified !== true) return null;
    if (user.disabled === true || user.isAnonymous === true) return null;

    return {
      id: user.id,
      email: user.email,
      displayName:
        typeof user.displayName === "string" ? user.displayName : null,
      emailVerified: true,
    };
  } catch {
    return null;
  }
}
