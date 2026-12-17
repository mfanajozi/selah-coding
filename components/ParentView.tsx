"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { useAuth } from "./AuthProvider";
import { LearnerReport } from "./LearnerReport";
import { apiFetch } from "@/lib/api";
import { COMPETENCIES } from "@/data/caps";
import { allActivities } from "@/data/curriculum";
import type { LearnerSummary } from "@/lib/learnerTypes";
import type { Stars } from "@/lib/types";

const TIPS: [string, string][] = [
  [
    "Floor robot game",
    "Draw a big grid with chalk or tape on the floor. Your child walks the route only when you say the arrows: forward, back, left, right - just like Robo!",
  ],
  [
    "Be the robot",
    "Take turns: your child gives YOU cards ('forward, forward, turn left') and you must do exactly what the code says - even the mistakes!",
  ],
  [
    "Pattern hunt",
    "Spot patterns together: beads, fruit, car number plates, tiles in the kitchen. Ask: what comes next?",
  ],
  [
    "Screen-time agreement",
    "Decide together how long screens stay on, and keep playing outside, reading and building as part of every day (CAPS digital citizenship).",
  ],
  [
    "Secret symbol messages",
    "Draw a symbol code (sun = S, heart = U) and leave secret messages for each other - real encoding, just like computers.",
  ],
  [
    "Box robot",
    "Build a robot from a cereal box: it needs a brain, sensors, moving parts, power and a body. Ask what each part does.",
  ],
];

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

export function ParentView() {
  const router = useRouter();
  const { user } = useAuth();
  const [learners, setLearners] = useState<LearnerSummary[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{
    learner: LearnerSummary;
    stars: Stars;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLearners = useCallback(async () => {
    try {
      const data = await apiFetch<{ learners: LearnerSummary[] }>(
        "/api/learners"
      );
      setLearners(data.learners);
      setError(null);

      const requested =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("child")
          : null;
      setSelectedId((current) => {
        if (current && data.learners.some((l) => l.userId === current)) {
          return current;
        }
        if (requested && data.learners.some((l) => l.userId === requested)) {
          return requested;
        }
        return data.learners[0]?.userId ?? null;
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load your children."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLearners();
  }, [loadLearners]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let active = true;
    // Clear the previous child's report so a slow request can never show the
    // wrong child's progress under the newly selected name.
    setDetail(null);
    setDetailLoading(true);
    apiFetch<{ learner: LearnerSummary; stars: Stars }>(
      `/api/learners/${selectedId}`
    )
      .then((data) => {
        if (active) {
          setDetail(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load the report."
          );
        }
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const selected =
    detail?.learner ?? learners?.find((l) => l.userId === selectedId) ?? null;
  const stars = detail?.stars ?? {};
  const totalActivities = allActivities().length;

  const strengths = useMemo(() => {
    const compAgg: Record<string, { sum: number; n: number }> = {};
    Object.keys(COMPETENCIES).forEach((code) => {
      compAgg[code] = { sum: 0, n: 0 };
    });
    // We only have the selected learner's activity stars here, so derive the
    // strongest competency codes from the CAPS tags on the activity data.
    allActivities().forEach((activity) => {
      const best = stars[activity.id] || 0;
      if (!best) return;
      activity.caps.forEach((code) => {
        if (compAgg[code]) {
          compAgg[code].sum += best;
          compAgg[code].n += 1;
        }
      });
    });
    const ranked = Object.entries(compAgg)
      .filter(([, value]) => value.n > 0)
      .map(([code, value]) => ({ code, avg: value.sum / value.n }))
      .sort((a, b) => b.avg - a.avg);
    return {
      strengths: ranked.slice(0, 3),
      growth: ranked
        .slice(-3)
        .reverse()
        .filter((item) => item.avg < 3),
    };
  }, [stars]);

  const parentName =
    user?.displayName || user?.email?.split("@")[0] || "Parent";

  return (
    <div className="app">
      <div className="hero" style={{ paddingBottom: 0 }}>
        <h1>Parent Corner</h1>
        <p>
          Welcome, <b>{parentName}</b>. You can see the learning progress of
          your own children and message the facilitator assigned to each child.
        </p>
      </div>

      {error ? <p className="authalert error">{error}</p> : null}

      {loading && !learners ? (
        <div className="card" style={{ marginTop: 16 }}>
          <p style={{ color: "var(--ink-soft)" }}>Loading your children...</p>
        </div>
      ) : learners && learners.length === 0 ? (
        <div className="card" style={{ marginTop: 16 }}>
          <h2>No children linked yet</h2>
          <p style={{ color: "var(--ink-soft)" }}>
            Your account is not linked to any learners. Please ask the LMS
            administrator to link your children to your parent account. You
            will then see their progress here.
          </p>
        </div>
      ) : (
        <>
          <div className="card" style={{ marginTop: 16 }}>
            <h2>My children</h2>
            <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
              Select a child to see their full CAPS report. You only see the
              children linked to your account.
            </p>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: 12,
              }}
            >
              {(learners ?? []).map((learner) => {
                const active = learner.userId === selectedId;
                return (
                  <button
                    key={learner.userId}
                    onClick={() => setSelectedId(learner.userId)}
                    style={{
                      textAlign: "left",
                      border: active
                        ? "3px solid var(--blue)"
                        : "2px solid #ece5d8",
                      background: active ? "#eaf5ff" : "var(--white)",
                      borderRadius: 16,
                      padding: 14,
                      cursor: "pointer",
                      boxShadow: active ? "var(--shadow)" : "none",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <b style={{ fontSize: "1.05rem" }}>
                        {learner.displayName}
                      </b>
                      <span
                        className="levelpill"
                        style={{
                          background: statusColor(
                            learner.subscription?.status ?? "none"
                          ),
                        }}
                      >
                        {learner.subscription
                          ? `${learner.subscription.plan} / ${learner.subscription.status}`
                          : "No subscription"}
                      </span>
                    </div>
                    <div
                      style={{
                        color: "var(--ink-soft)",
                        fontSize: "0.85rem",
                        marginTop: 4,
                      }}
                    >
                      {learner.grade || "Grade not set"} &bull;{" "}
                      {learner.completed} activities &bull;{" "}
                      <span style={{ color: "var(--orange)" }}>&#9733;</span>{" "}
                      {learner.stars}
                    </div>
                    <div className="progress-big" style={{ marginTop: 10 }}>
                      <div
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (learner.completed /
                                Math.max(1, totalActivities)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <div
                      style={{
                        color: "var(--ink-soft)",
                        fontSize: "0.78rem",
                        marginTop: 6,
                      }}
                    >
                      {learner.lastActivityAt
                        ? `Last activity ${new Date(
                            learner.lastActivityAt
                          ).toLocaleDateString()}`
                        : "Not started yet"}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {selected ? (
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
                  <h2 style={{ marginBottom: 4 }}>
                    {selected.displayName}&apos;s progress
                  </h2>
                  <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
                    {selected.grade || "Grade not set"}
                    {selected.subscription
                      ? ` • Subscription: ${selected.subscription.plan} (${selected.subscription.status})`
                      : " • No subscription on record"}
                  </p>
                </div>
                <Link
                  className="bigbtn blue"
                  href={`/messages?learnerId=${selected.userId}`}
                >
                  <Icon name="message" size={22} /> Message facilitator
                </Link>
              </div>
              {detailLoading ? (
                <p style={{ color: "var(--ink-soft)" }}>Loading report...</p>
              ) : (
                <LearnerReport
                  learnerName={selected.displayName}
                  stars={stars}
                />
              )}
            </div>
          ) : null}

          <div className="panelgrid tipgrid">
            <div className="card">
              <h2>Proud moments</h2>
              {strengths.strengths.length ? (
                <ul className="tiplist">
                  {strengths.strengths.map((item) => (
                    <li key={item.code}>
                      <b>{COMPETENCIES[item.code].kid}</b> -{" "}
                      {COMPETENCIES[item.code].formal}
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ color: "var(--ink-soft)" }}>
                  Play the first activities to see strengths appear here.
                </p>
              )}
            </div>
            <div className="card">
              <h2>Let&apos;s practise</h2>
              {strengths.growth.length ? (
                <ul className="tiplist">
                  {strengths.growth.map((item) => (
                    <li key={item.code}>
                      <b>{COMPETENCIES[item.code].kid}</b> - try the related
                      activity again together and praise every attempt.
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ color: "var(--ink-soft)" }}>
                  All attempted skills look strong so far!
                </p>
              )}
            </div>
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <h2>Fun home activities (unplugged)</h2>
            <ul className="tiplist">
              {TIPS.map(([title, body]) => (
                <li key={title}>
                  <b>{title}:</b> {body}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      <div className="footer-nav">
        <button className="iconbtn" onClick={() => window.print()}>
          <span className="lbl">Print this report</span>
        </button>
        <button className="iconbtn" onClick={() => router.push("/")}>
          <Icon name="back" size={22} />
          <span className="lbl">Home</span>
        </button>
      </div>
    </div>
  );
}
