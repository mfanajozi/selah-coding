"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { useAuth } from "./AuthProvider";
import { useProgress } from "./ProgressProvider";
import { apiFetch } from "@/lib/api";
import { nhost } from "@/lib/nhost";
import { ROLE_LABELS, type UserProfile } from "@/lib/roles";
import type { LearnerSummary } from "@/lib/learnerTypes";

interface MeResponse {
  profile: UserProfile;
  assignedLearners: LearnerSummary[];
}

function statusColor(status: string): string {
  switch (status) {
    case "active":
      return "#22a06b";
    case "trial":
      return "#4ba3e3";
    case "past_due":
      return "#f59f0a";
    case "cancelled":
      return "#e8443f";
    default:
      return "#9aa3b2";
  }
}

export function ProfileView() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { refreshProfile } = useProgress();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<MeResponse>("/api/me")
      .then((data) => {
        if (!active) return;
        setMe(data);
        setDisplayName(data.profile.displayName);
        setPhone(data.profile.phone);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load your profile."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const data = await apiFetch<{ profile: UserProfile }>("/api/me", {
        method: "PATCH",
        body: JSON.stringify({ displayName, phone }),
      });
      setMe((current) =>
        current ? { ...current, profile: data.profile } : current
      );
      await refreshProfile();
      setNotice("Your profile has been updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordError(null);
    setPasswordNotice(null);
    if (newPassword.length < 8) {
      setPasswordError("Use at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("The two passwords do not match.");
      return;
    }
    setPasswordBusy(true);
    try {
      await nhost.auth.changeUserPassword({ newPassword });
      setNewPassword("");
      setConfirmPassword("");
      setPasswordNotice("Your password has been changed.");
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : "Could not change your password."
      );
    } finally {
      setPasswordBusy(false);
    }
  };

  if (loading && !me) {
    return (
      <div className="app authwrap">
        <div className="card authcard">
          <p>Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="app authwrap">
        <div className="card authcard">
          <h1>Profile unavailable</h1>
          <p className="authlead">{error || "Please try again."}</p>
          <button className="bigbtn green" onClick={() => router.push("/")}>
            Back to home
          </button>
        </div>
      </div>
    );
  }

  const role = me.profile.role;
  const isParent = role === "parent";
  const isFacilitator = role === "facilitator";
  const isAdmin = role === "admin";
  const learners = me.assignedLearners;
  const totalStars = learners.reduce((sum, learner) => sum + learner.stars, 0);

  return (
    <div className="app">
      <div className="hero" style={{ paddingBottom: 0 }}>
        <div className="mascot">
          <Icon name="profile" size={100} />
        </div>
        <h1>My Profile</h1>
        <p>
          Manage your own account details and see the learners linked to you.
          Learners do not manage their own profiles; a parent or the LMS
          administrator manages them.
        </p>
      </div>

      {error ? <p className="authalert error">{error}</p> : null}
      {notice ? <p className="authalert ok">{notice}</p> : null}

      <div className="panelgrid formgrid">
        <div className="card">
          <h2>Account details</h2>
          <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
            Signed in as <b>{user?.email}</b> &bull;{" "}
            <span className="levelpill" style={{ background: "#4ba3e3" }}>
              {ROLE_LABELS[role]}
            </span>
          </p>
          <form className="authform" onSubmit={saveProfile}>
            <label className="field">
              <span>Display name</span>
              <input
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                maxLength={80}
                required
              />
            </label>
            <label className="field">
              <span>Phone number (optional)</span>
              <input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                maxLength={40}
                placeholder="+27 82 000 0000"
              />
            </label>
            <label className="field">
              <span>Email (managed by Nhost)</span>
              <input type="email" value={me.profile.email} readOnly />
            </label>
            {me.profile.grade ? (
              <label className="field">
                <span>Grade</span>
                <input type="text" value={me.profile.grade} readOnly />
              </label>
            ) : null}
            <button
              className="bigbtn green authsubmit"
              type="submit"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save profile"}
            </button>
          </form>
        </div>

        <div className="card">
          <h2>Change password</h2>
          <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
            Use at least 8 characters. You stay signed in after changing your
            password.
          </p>
          <form className="authform" onSubmit={changePassword}>
            <label className="field">
              <span>New password</span>
              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                minLength={8}
                autoComplete="new-password"
                required
              />
            </label>
            <label className="field">
              <span>Confirm new password</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={8}
                autoComplete="new-password"
                required
              />
            </label>
            {passwordError ? (
              <div className="authalert error">{passwordError}</div>
            ) : null}
            {passwordNotice ? (
              <div className="authalert ok">{passwordNotice}</div>
            ) : null}
            <button
              className="bigbtn blue authsubmit"
              type="submit"
              disabled={passwordBusy}
            >
              {passwordBusy ? "Changing..." : "Change password"}
            </button>
          </form>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2>
              {isParent
                ? "My children"
                : isAdmin
                  ? "Learners in the LMS"
                  : "My learners"}
            </h2>
            <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
              {isParent
                ? "You can see progress for your own children and message their facilitators."
                : isAdmin
                  ? "You can manage all users, learners, links and subscriptions from the admin dashboard."
                  : "You can see progress for the learners assigned to you and message their parents."}
              {learners.length
                ? ` ${learners.length} learner${
                    learners.length === 1 ? "" : "s"
                  } linked, ${totalStars} stars earned.`
                : ""}
            </p>
          </div>
          <button
            className="bigbtn green"
            onClick={() =>
              router.push(
                isParent ? "/parent" : isAdmin ? "/admin" : "/teacher"
              )
            }
          >
            {isParent
              ? "Open Parent Corner"
              : isAdmin
                ? "Open Admin Dashboard"
                : "Open My Learners"}
          </button>
        </div>

        {learners.length === 0 ? (
          <p style={{ color: "var(--ink-soft)" }}>
            {isParent
              ? "No children are linked to your account yet. Ask the LMS administrator to link them."
              : "No learners are linked to your account yet."}
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="rubric">
              <thead>
                <tr>
                  <th>Learner</th>
                  <th>Grade</th>
                  <th>Activities</th>
                  <th>Stars</th>
                  <th>Subscription</th>
                  <th>Open</th>
                </tr>
              </thead>
              <tbody>
                {learners.map((learner) => (
                  <tr key={learner.userId}>
                    <td data-label="Learner">
                      <b>{learner.displayName}</b>
                    </td>
                    <td data-label="Grade">{learner.grade || "-"}</td>
                    <td data-label="Activities">{learner.completed}</td>
                    <td data-label="Stars">{learner.stars}</td>
                    <td data-label="Subscription">
                      {learner.subscription ? (
                        <span
                          className="levelpill"
                          style={{
                            background: statusColor(
                              learner.subscription.status
                            ),
                          }}
                        >
                          {learner.subscription.plan} /{" "}
                          {learner.subscription.status}
                        </span>
                      ) : (
                        "None"
                      )}
                    </td>
                    <td data-label="Open">
                      <Link
                        className="iconbtn"
                        href={
                          isParent
                            ? `/parent?child=${learner.userId}`
                            : isAdmin
                              ? "/admin"
                              : "/teacher"
                        }
                      >
                        <span className="lbl">Open</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="footer-nav">
        <button
          className="iconbtn"
          onClick={async () => {
            await signOut();
            router.push("/");
          }}
        >
          <span className="lbl">Sign out</span>
        </button>
        <button className="iconbtn" onClick={() => router.push("/")}>
          <Icon name="back" size={22} />
          <span className="lbl">Home</span>
        </button>
      </div>
    </div>
  );
}
