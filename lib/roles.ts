/* Shared role helpers for the Selah Coding and Robotics LMS.
 *
 * This module is safe to import from client components and server routes: it
 * contains no database or Node-only code.
 */

export type ProfileRole = "learner" | "parent" | "facilitator" | "admin";

export const PROFILE_ROLES: ProfileRole[] = [
  "learner",
  "parent",
  "facilitator",
  "admin",
];

export const ROLE_LABELS: Record<ProfileRole, string> = {
  learner: "Learner",
  parent: "Parent / Guardian",
  facilitator: "Facilitator",
  admin: "LMS Administrator",
};

export const ROLE_SHORT_LABELS: Record<ProfileRole, string> = {
  learner: "Learner",
  parent: "Parent",
  facilitator: "Facilitator",
  admin: "Admin",
};

/** Normalise legacy role names (for example "teacher") to the current model. */
export function normalizeRole(value: unknown): ProfileRole {
  const role = String(value ?? "").trim().toLowerCase();
  if (role === "teacher") return "facilitator";
  if (role === "parent") return "parent";
  if (role === "facilitator") return "facilitator";
  if (role === "admin") return "admin";
  return "learner";
}

/** The page a signed-in user should land on for their role. */
export function roleHome(role: ProfileRole): string {
  switch (role) {
    case "parent":
      return "/parent";
    case "facilitator":
      return "/teacher";
    case "admin":
      return "/admin";
    default:
      return "/";
  }
}

export function canManageOwnProfile(role: ProfileRole): boolean {
  return role !== "learner";
}

/** Shared shape of a signed-in user's app profile. */
export interface UserProfile {
  userId: string;
  email: string;
  displayName: string;
  role: ProfileRole;
  learnerLine: string;
  phone: string;
  grade: string;
  isActive: boolean;
  createdAt: string;
  lastSeenAt: string;
}
