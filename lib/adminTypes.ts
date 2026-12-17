/* Shared types for the LMS administrator dashboard. */
import type { ProfileRole } from "./roles";
import type { SubscriptionInfo } from "./learnerTypes";

export interface AdminUser {
  userId: string;
  email: string;
  displayName: string;
  role: ProfileRole;
  grade: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
  lastSeenAt: string;
  completed: number;
  stars: number;
}

export interface AdminRef {
  userId: string;
  displayName: string;
  email: string;
}

export interface AdminLearner extends AdminUser {
  parents: AdminRef[];
  facilitators: AdminRef[];
  subscription: SubscriptionInfo | null;
}

export interface AdminInvite {
  id: string;
  email: string;
  displayName: string;
  grade: string;
  parentIds: string[];
  facilitatorIds: string[];
  subscriptionPlan: string;
  subscriptionStatus: string;
  subscriptionStartedAt: string | null;
  subscriptionExpiresAt: string | null;
  notes: string;
  createdAt: string;
  claimedAt: string | null;
  claimedUserId: string | null;
}

export interface AdminOverview {
  users: AdminUser[];
  learners: AdminLearner[];
  invites: AdminInvite[];
  stats: {
    users: number;
    learners: number;
    parents: number;
    facilitators: number;
    activeSubscriptions: number;
  };
}
