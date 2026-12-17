"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { useProgress } from "./ProgressProvider";

export function CloudStatusPill() {
  const { user } = useAuth();
  const { cloudStatus, profile } = useProgress();

  if (!user) return null;

  if (cloudStatus === "guest") return null;

  const isLearner = !profile || profile.role === "learner";

  if (cloudStatus === "error") {
    return (
      <Link
        href="/setup"
        className="cloudpill error"
        title={
          isLearner
            ? "Live progress is temporarily unavailable. Your progress is cached on this device."
            : "The LMS service is temporarily unavailable."
        }
      >
        <span className="dot" />
        <span className="cloudlabel">Offline</span>
      </Link>
    );
  }

  if (cloudStatus === "loading") {
    return (
      <span
        className="cloudpill loading"
        title={
          isLearner
            ? "Saving progress to the live database"
            : "Connecting to the LMS database"
        }
      >
        <span className="dot" />
        <span className="cloudlabel">{isLearner ? "Syncing" : "Connecting"}</span>
      </span>
    );
  }

  return (
    <span
      className="cloudpill synced"
      title={
        isLearner
          ? "Progress is live in the database"
          : "Connected to the LMS database"
      }
    >
      <span className="dot" />
      <span className="cloudlabel">{isLearner ? "Live" : "Online"}</span>
    </span>
  );
}
