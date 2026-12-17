import { apiFetch } from "./api";
import type { UserProfile } from "./roles";
import type { Stars } from "./types";

export type LiveProfile = UserProfile;

export interface LiveProgress {
  stars: Stars;
  learnerLine: string;
  profile: LiveProfile;
}

export function progressStorageKey(userId: string): string {
  return `selah_progress_v2:${userId}`;
}

/** Merge two star maps, keeping the best result for each activity. */
export function mergeStars(a: Stars, b: Stars): Stars {
  const merged: Stars = { ...a };
  for (const [id, value] of Object.entries(b)) {
    if (!Number.isFinite(value)) continue;
    if (value > (merged[id] || 0)) merged[id] = value;
  }
  return merged;
}

/** Read the per-user offline cache. */
export function readLocalProgress(userId: string): {
  stars: Stars;
  learnerLine: string;
  createdAt: number;
} {
  const blank = { stars: {} as Stars, learnerLine: "", createdAt: Date.now() };
  if (typeof window === "undefined") return blank;
  try {
    const raw = localStorage.getItem(progressStorageKey(userId));
    if (!raw) return blank;
    const parsed = JSON.parse(raw) as {
      stars?: Stars;
      learnerLine?: string;
      createdAt?: number;
    };
    return {
      stars:
        parsed.stars && typeof parsed.stars === "object" ? parsed.stars : {},
      learnerLine:
        typeof parsed.learnerLine === "string" ? parsed.learnerLine : "",
      createdAt: parsed.createdAt || Date.now(),
    };
  } catch {
    return blank;
  }
}

/** Write the per-user offline cache. */
export function writeLocalProgress(
  userId: string,
  stars: Stars,
  learnerLine: string,
  createdAt = Date.now()
) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      progressStorageKey(userId),
      JSON.stringify({ stars, learnerLine, createdAt })
    );
  } catch {
    // Storage can be unavailable (private mode); the app still works in memory.
  }
}

/** Load the signed-in learner's live progress from Postgres. */
export async function loadLiveProgress(): Promise<LiveProgress> {
  return apiFetch<LiveProgress>("/api/progress");
}

/** Save the signed-in learner's full progress snapshot to Postgres. */
export async function saveLiveProgress(
  stars: Stars,
  learnerLine: string
): Promise<void> {
  await apiFetch<{ ok: true }>("/api/progress", {
    method: "POST",
    body: JSON.stringify({ stars, learnerLine }),
  });
}
