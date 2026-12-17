"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { useProgress } from "./ProgressProvider";

/**
 * A gentle banner shown only when live progress cannot be reached. The topbar
 * pill is the primary status indicator.
 */
export function CloudNotice() {
  const { user } = useAuth();
  const { cloudStatus, cloudError, retryCloud, profile } = useProgress();

  if (!user || cloudStatus !== "error") return null;

  const isLearner = !profile || profile.role === "learner";

  return (
    <div className="cloudnotice">
      <div>
        {isLearner ? (
          <>
            <b>Saved offline.</b> We could not reach the live progress service,
            so your stars are cached on this device and will sync when the
            connection returns.
          </>
        ) : (
          <>
            <b>Connection problem.</b> We could not reach the LMS service.
            Please retry in a moment.
          </>
        )}
        {cloudError ? (
          <span className="cloudnotice-detail"> {cloudError}</span>
        ) : null}
      </div>
      <div className="cloudnotice-actions">
        <button className="iconbtn" onClick={retryCloud}>
          <span className="lbl">Retry</span>
        </button>
        {isLearner ? (
          <Link className="iconbtn" href="/setup">
            <span className="lbl">Setup guide</span>
          </Link>
        ) : null}
      </div>
    </div>
  );
}
