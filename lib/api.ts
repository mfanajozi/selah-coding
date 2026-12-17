import { nhost } from "./nhost";

/** Return a usable access token, refreshing it shortly before it expires. */
async function accessToken(): Promise<string | null> {
  let session = nhost.getUserSession();
  if (!session) return null;

  // The Nhost SDK stores decodedToken.exp in milliseconds.
  const expiresAt = session.decodedToken?.exp;
  if (expiresAt && expiresAt - Date.now() < 60_000) {
    try {
      session = await nhost.refreshSession();
    } catch {
      return null;
    }
  }

  return session?.accessToken ?? null;
}

/** Fetch an authenticated app API route. */
export async function apiFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const token = await accessToken();
  if (!token) throw new Error("Please sign in to continue.");

  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
  } & Record<string, unknown>;

  if (!res.ok) {
    throw new Error(
      typeof body.error === "string"
        ? body.error
        : `Request failed (${res.status})`
    );
  }

  return body as T;
}
