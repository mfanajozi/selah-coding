"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { useAuth } from "./AuthProvider";
import { useProgress } from "./ProgressProvider";
import { apiFetch } from "@/lib/api";
import { ROLE_LABELS } from "@/lib/roles";
import type { LearnerSummary } from "@/lib/learnerTypes";

export function StaffHome() {
  const router = useRouter();
  const { user } = useAuth();
  const { profile } = useProgress();
  const [learners, setLearners] = useState<LearnerSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const role = profile?.role ?? "learner";

  useEffect(() => {
    let active = true;
    apiFetch<{ learners: LearnerSummary[] }>("/api/learners")
      .then((data) => {
        if (active) setLearners(data.learners);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load your learners."
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const totalStars = (learners ?? []).reduce(
    (sum, learner) => sum + learner.stars,
    0
  );
  const activeLearners = (learners ?? []).filter(
    (learner) => learner.completed > 0
  ).length;
  const activeSubscriptions = (learners ?? []).filter((learner) => {
    const sub = learner.subscription;
    return (
      sub &&
      (sub.status === "active" || sub.status === "trial") &&
      (!sub.expiresAt ||
        sub.expiresAt >= new Date().toISOString().slice(0, 10))
    );
  }).length;

  const actions =
    role === "parent"
      ? [
          { href: "/parent", icon: "parent", label: "My children" },
          { href: "/messages", icon: "message", label: "Messages" },
          { href: "/profile", icon: "profile", label: "My profile" },
        ]
      : role === "facilitator"
        ? [
            { href: "/teacher", icon: "teacher", label: "My learners" },
            { href: "/messages", icon: "message", label: "Messages" },
            { href: "/profile", icon: "profile", label: "My profile" },
          ]
        : [
            { href: "/admin", icon: "admin", label: "Admin dashboard" },
            { href: "/teacher", icon: "teacher", label: "All learners" },
            { href: "/profile", icon: "profile", label: "My profile" },
          ];

  const learnerLabel =
    role === "parent" ? "children" : role === "admin" ? "learners" : "learners";

  return (
    <div className="app">
      <div className="hero">
        <div className="mascot">
          <Icon name={role === "admin" ? "admin" : "robotCheer"} size={130} />
        </div>
        <h1>
          Welcome back,{" "}
          <span className="rainbow">
            {user?.displayName || user?.email?.split("@")[0] || "friend"}
          </span>
        </h1>
        <p>
          You are signed in as a <b>{ROLE_LABELS[role]}</b>. This is your
          dashboard for the Selah Coding and Robotics LMS.
        </p>
        <div className="capsline">
          <span className="chip">{user?.email}</span>
          <span className="chip">{ROLE_LABELS[role]}</span>
        </div>
        <div className="hero-actions">
          {actions.map((action) => (
            <button
              key={action.href}
              className="bigbtn green"
              onClick={() => router.push(action.href)}
            >
              <Icon name={action.icon} size={22} /> {action.label}
            </button>
          ))}
        </div>
      </div>

      <div className="panelgrid">
        <div className="card statcard">
          <div className="num">{learners?.length ?? "..."}</div>
          <div className="lab">My {learnerLabel}</div>
        </div>
        <div className="card statcard">
          <div className="num">{activeLearners}</div>
          <div className="lab">Active {learnerLabel}</div>
        </div>
        <div className="card statcard">
          <div className="num">{totalStars}</div>
          <div className="lab">Stars earned</div>
        </div>
        <div className="card statcard">
          <div className="num">{activeSubscriptions}</div>
          <div className="lab">Active subscriptions</div>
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
              {role === "parent"
                ? "Your children"
                : role === "admin"
                  ? "Learners in the LMS"
                  : "Learners assigned to you"}
            </h2>
            <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
              {role === "parent"
                ? "You can only see progress for the children linked to your account."
                : role === "admin"
                  ? "You can see every learner and manage their subscription."
                  : "You can only see learners assigned to you by the LMS administrator."}
            </p>
          </div>
          <button
            className="iconbtn"
            onClick={() => {
              const target =
                role === "parent"
                  ? "/parent"
                  : role === "admin"
                    ? "/admin"
                    : "/teacher";
              router.push(target);
            }}
          >
            <span className="lbl">Open dashboard</span>
          </button>
        </div>

        {error ? (
          <p className="authalert error">{error}</p>
        ) : !learners ? (
          <p style={{ color: "var(--ink-soft)" }}>Loading learners...</p>
        ) : learners.length === 0 ? (
          <p style={{ color: "var(--ink-soft)" }}>
            {role === "parent"
              ? "No children are linked to your account yet. Please ask the LMS administrator to link them."
              : "No learners are assigned yet. The LMS administrator can add learners and assign them to you."}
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
                  <th>Report</th>
                </tr>
              </thead>
              <tbody>
                {learners.slice(0, 8).map((learner) => (
                  <tr key={learner.userId}>
                    <td data-label="Learner">
                      <b>{learner.displayName}</b>
                    </td>
                    <td data-label="Grade">{learner.grade || "-"}</td>
                    <td data-label="Activities">{learner.completed}</td>
                    <td data-label="Stars">{learner.stars}</td>
                    <td data-label="Subscription">
                      {learner.subscription ? (
                        <span className="levelpill" style={{ background: "#4ba3e3" }}>
                          {learner.subscription.plan} / {learner.subscription.status}
                        </span>
                      ) : (
                        "None"
                      )}
                    </td>
                    <td data-label="Report">
                      <Link
                        className="iconbtn"
                        href={
                          role === "parent"
                            ? `/parent?child=${learner.userId}`
                            : "/teacher"
                        }
                      >
                        <span className="lbl">View</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {learners.length > 8 ? (
              <p style={{ color: "var(--ink-soft)", fontSize: "0.85rem" }}>
                Showing 8 of {learners.length}. Open the dashboard to see all.
              </p>
            ) : null}
          </div>
        )}
      </div>

      <div className="footer-note">
        Selah Coding and Robotics - CAPS Coding and Robotics, Grade R to 3. Parents,
        facilitators and LMS administrators have separate, scoped dashboards.
      </div>
    </div>
  );
}
