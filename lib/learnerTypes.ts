/* Shared client/server types for learners, subscriptions and messaging. */
import type { ProfileRole } from "./roles";

export interface SubscriptionInfo {
  plan: string;
  status: string;
  startedAt: string | null;
  expiresAt: string | null;
  notes: string;
}

export interface LearnerSummary {
  userId: string;
  email: string;
  displayName: string;
  role: "learner";
  grade: string;
  learnerLine: string;
  isActive: boolean;
  completed: number;
  stars: number;
  lastSeenAt: string;
  lastActivityAt: string | null;
  subscription: SubscriptionInfo | null;
}

export interface Contact {
  learnerId: string;
  learnerName: string;
  contactId: string;
  contactName: string;
  contactRole: ProfileRole;
  contactEmail: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  recipientId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
}
