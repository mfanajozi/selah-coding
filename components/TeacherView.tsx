"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { useAuth } from "./AuthProvider";
import { useProgress } from "./ProgressProvider";
import { toast } from "@/lib/toast";
import { apiFetch } from "@/lib/api";
import { COMPETENCIES, STRANDS, masteryLevelFor } from "@/data/caps";
import { GRADES, allActivities, totalMaxStars } from "@/data/curriculum";
import type { Stars } from "@/lib/types";

interface LearnerSummary {
  userId: string;
  email: string;
  displayName: string;
  role: string;
  grade: string;
  learnerLine: string;
  completed: number;
  stars: number;
  lastSeenAt: string;
  lastActivityAt: string | null;
}

const THEORY_CODES = [
  "R1",
  "R2",
  "R3",
  "R4",
  "D1",
  "D2",
  "D3",
  "D4",
  "D5",
  "D6",
  "D7",
];

export function TeacherView() {
  const router = useRouter();
  const { user } = useAuth();
  const { profile, stars, totalStars, completedCount, reset, exportJSON } =
    useProgress();
  const isLearner = profile?.role === "learner";
  const isAdmin = profile?.role === "admin";
  const isFacilitator = profile?.role === "facilitator";
  const canSeeClass = isFacilitator || isAdmin;

  const [learners, setLearners] = useState<LearnerSummary[] | null>(null);
  const [classError, setClassError] = useState<string | null>(null);
  const [classLoading, setClassLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [selected, setSelected] = useState<{
    learner: LearnerSummary;
    stars: Stars;
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const loadLearners = useCallback(
    async (showSpinner = false) => {
      if (!canSeeClass) {
        setClassLoading(false);
        setRefreshing(false);
        return;
      }
      if (showSpinner) setRefreshing(true);
      try {
        const data = await apiFetch<{ learners: LearnerSummary[] }>(
          "/api/learners"
        );
        setLearners(data.learners);
        setClassError(null);
        setLastUpdated(new Date());
      } catch (error) {
        setClassError(
          error instanceof Error ? error.message : "Could not load the class."
        );
      } finally {
        setClassLoading(false);
        if (showSpinner) setRefreshing(false);
      }
    },
    [canSeeClass]
  );

  useEffect(() => {
    if (!canSeeClass) {
      setClassLoading(false);
      return;
    }
    void loadLearners();
    const timer = window.setInterval(() => {
      void loadLearners();
    }, 20_000);
    return () => window.clearInterval(timer);
  }, [loadLearners, canSeeClass]);

  const openLearner = useCallback(async (learner: LearnerSummary) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const data = await apiFetch<{ learner: LearnerSummary; stars: Stars }>(
        `/api/learners/${learner.userId}`
      );
      setSelected({ learner: data.learner, stars: data.stars });
    } catch (error) {
      setDetailError(
        error instanceof Error ? error.message : "Could not load the learner."
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const activities = allActivities();
  const maxStars = totalMaxStars();

  const reportStars = selected?.stars ?? (isLearner ? stars : {});
  const reportTotalStars = selected
    ? Object.values(selected.stars).reduce((sum, value) => sum + value, 0)
    : isLearner
      ? totalStars
      : 0;
  const reportCompletedCount = selected
    ? Object.keys(selected.stars).length
    : isLearner
      ? completedCount
      : 0;
  const reportLevel = masteryLevelFor(reportTotalStars, maxStars);
  const reportName =
    selected?.learner.displayName ||
    selected?.learner.email ||
    (isLearner
      ? user?.displayName || user?.email || "Learner"
      : "Select a learner");

  const classTotals = learners
    ? (() => {
        const learnerRows = learners.filter(
          (learner) => learner.role === "learner"
        );
        return {
          accounts: learnerRows.length,
          active: learnerRows.filter((learner) => learner.completed > 0).length,
          completed: learnerRows.reduce(
            (sum, learner) => sum + learner.completed,
            0
          ),
          stars: learnerRows.reduce((sum, learner) => sum + learner.stars, 0),
        };
      })()
    : null;

  const competencyRows = Object.entries(COMPETENCIES).map(([code, competency]) => {
    const tagged = activities.filter((a) => a.caps.includes(code));
    const attempted = tagged.filter((a) => (reportStars[a.id] || 0) > 0);
    const avg = attempted.length
      ? attempted.reduce((sum, a) => sum + (reportStars[a.id] || 0), 0) /
        attempted.length
      : 0;
    const isTheory = THEORY_CODES.includes(code);

    let label: string;
    let color: string;
    if (isTheory) {
      const strong = attempted.filter((a) => (reportStars[a.id] || 0) >= 2).length;
      if (strong) {
        label = "Yes - can do";
        color = STRANDS[competency.strand].color;
      } else if (attempted.length) {
        label = "In progress";
        color = "#f59f0a";
      } else {
        label = "No";
        color = "#c9c3d8";
      }
    } else if (avg >= 2.75) {
      label = "Level 4 - Advanced";
      color = "#22a06b";
    } else if (avg >= 2.2) {
      label = "Level 3 - Good";
      color = "#7bbf5a";
    } else if (avg >= 1.4) {
      label = "Level 2 - Basic";
      color = "#f59f0a";
    } else if (avg > 0) {
      label = "Level 1 - Needs support";
      color = "#e8443f";
    } else {
      label = "Not yet";
      color = "#c9c3d8";
    }

    return {
      code,
      competency,
      total: tagged.length,
      done: attempted.length,
      label,
      color,
    };
  });

  const exportProgress = () => {
    const blob = new Blob([exportJSON()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "selah-progress.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportSelected = () => {
    if (!selected) return;
    const snapshot = {
      version: 1,
      stars: selected.stars,
      learnerLine: selected.learner.learnerLine,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(selected.learner.displayName || "learner")
      .replace(/\s+/g, "-")
      .toLowerCase()}-progress.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app">
      <div className="hero" style={{ paddingBottom: 0 }}>
        <h1>
          {isLearner
            ? "My Progress Report"
            : isAdmin
              ? "All Learners"
              : "Facilitator Dashboard"}
        </h1>
        <p>
          {isLearner
            ? "Your live CAPS-aligned progress report."
            : isAdmin
              ? "Every learner in the LMS, refreshed automatically."
              : "The learners assigned to you, refreshed automatically."}{" "}
          Signed in as <b>{user?.displayName || user?.email}</b>.
        </p>
      </div>

      <div className="panelgrid">
        {classTotals ? (
          <>
            <div className="card statcard">
              <div className="num">
                {classTotals.active}/{classTotals.accounts}
              </div>
              <div className="lab">Active learners</div>
            </div>
            <div className="card statcard">
              <div className="num">{classTotals.completed}</div>
              <div className="lab">Lessons completed (class)</div>
            </div>
            <div className="card statcard">
              <div className="num">{classTotals.stars}</div>
              <div className="lab">Stars earned (class)</div>
            </div>
            <div className="card statcard">
              <div className="num">
                {classTotals.accounts
                  ? Math.round(
                      (classTotals.completed /
                        (classTotals.accounts * activities.length)) *
                        100
                    )
                  : 0}
                %
              </div>
              <div className="lab">Class curriculum coverage</div>
            </div>
          </>
        ) : (
          <>
            <div className="card statcard">
              <div className="num">
                {reportCompletedCount}/{activities.length}
              </div>
              <div className="lab">Activities completed</div>
            </div>
            <div className="card statcard">
              <div className="num">
                {reportTotalStars}/{maxStars}
              </div>
              <div className="lab">Stars earned</div>
            </div>
            <div className="card statcard">
              <div className="num" style={{ color: reportLevel.color }}>
                {reportLevel.name}
              </div>
              <div className="lab">Mastery level ({reportLevel.kid})</div>
            </div>
            <div className="card statcard">
              <div className="num">
                {Math.round((reportCompletedCount / activities.length) * 100)}%
              </div>
              <div className="lab">Curriculum coverage</div>
            </div>
          </>
        )}
      </div>

      {canSeeClass ? (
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
              <h2>{isAdmin ? "All learners" : "My learners"}</h2>
              <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
                {learners
                  ? `${learners.length} learner${
                      learners.length === 1 ? "" : "s"
                    } ${isAdmin ? "in the LMS" : "assigned to you"}.`
                  : "Learners appear here after the LMS administrator links them."}
                {lastUpdated
                  ? ` Updated ${lastUpdated.toLocaleTimeString()}.`
                  : ""}{" "}
                Click a learner to open their detailed report.
              </p>
            </div>
            <button
              className="iconbtn"
              onClick={() => void loadLearners(true)}
              disabled={refreshing}
            >
              <span className="lbl">
                {refreshing ? "Refreshing..." : "Refresh"}
              </span>
            </button>
          </div>

          {classError && !learners ? (
            <p style={{ color: "var(--ink-soft)" }}>{classError}</p>
          ) : classLoading && !learners ? (
            <p style={{ color: "var(--ink-soft)" }}>Loading learners...</p>
          ) : learners ? (
            <>
              {classError ? (
                <p className="authalert error">{classError}</p>
              ) : null}
              {learners.length === 0 ? (
                <p style={{ color: "var(--ink-soft)" }}>
                  No learners are assigned to you yet.
                </p>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table className="rubric">
                    <thead>
                      <tr>
                        <th>Learner</th>
                        <th>Email</th>
                        <th>Grade</th>
                        <th>Lessons done</th>
                        <th>Stars</th>
                        <th>Last active</th>
                        <th>Report</th>
                      </tr>
                    </thead>
                    <tbody>
                      {learners.map((learner) => (
                        <tr
                          key={learner.userId}
                          onClick={() => void openLearner(learner)}
                          style={{ cursor: "pointer" }}
                          title={`Open ${
                            learner.displayName || learner.email
                          }'s report`}
                        >
                          <td data-label="Learner">
                            <b>
                              {learner.displayName ||
                                learner.email.split("@")[0]}
                            </b>
                          </td>
                          <td data-label="Email">{learner.email}</td>
                          <td data-label="Grade">{learner.grade || "-"}</td>
                          <td data-label="Lessons done">
                            {learner.completed}/{activities.length}
                          </td>
                          <td data-label="Stars">
                            {learner.stars}/{maxStars}
                          </td>
                          <td data-label="Last active">
                            {learner.lastActivityAt
                              ? new Date(
                                  learner.lastActivityAt
                                ).toLocaleString()
                              : "Not started"}
                          </td>
                          <td data-label="Report">
                            <button
                              className="iconbtn"
                              onClick={(event) => {
                                event.stopPropagation();
                                void openLearner(learner);
                              }}
                            >
                              <span className="lbl">View</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : null}
        </div>
      ) : null}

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
          <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem", margin: 0 }}>
            {selected
              ? `Showing ${reportName}'s live report.`
              : isLearner
                ? "Showing your own live report."
                : "Select a learner above to open their detailed CAPS report."}
            {detailLoading ? " Loading..." : ""}
          </p>
          {selected ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {isFacilitator ? (
                <button
                  className="iconbtn"
                  onClick={() =>
                    router.push(`/messages?learnerId=${selected.learner.userId}`)
                  }
                >
                  <Icon name="message" size={22} />
                  <span className="lbl">Message parent</span>
                </button>
              ) : null}
              <button className="iconbtn" onClick={() => setSelected(null)}>
                <span className="lbl">
                  {isLearner ? "Back to my report" : "Clear selection"}
                </span>
              </button>
            </div>
          ) : null}
        </div>
        {detailError ? <p className="authalert error">{detailError}</p> : null}
        <h2>CAPS Competency Tracker (C1-C7, R1-R7, D1-D9)</h2>
        <p style={{ color: "var(--ink-soft)", fontSize: "0.88rem" }}>
          Practical competencies show the CAPS 4-level rubric from activity
          stars. Theory competencies (R1-R4, D1-D7) show Yes / In progress / No
          as per the CAPS Foundation Phase rubric.
        </p>
        <div style={{ overflowX: "auto" }}>
          <table className="rubric">
            <thead>
              <tr>
                <th>Code</th>
                <th>Competency</th>
                <th>Strand</th>
                <th>Activities</th>
                <th>Assessment</th>
              </tr>
            </thead>
            <tbody>
              {competencyRows.map((row) => (
                <tr key={row.code}>
                  <td data-label="Code">
                    <b style={{ color: STRANDS[row.competency.strand].color }}>
                      {row.code}
                    </b>
                  </td>
                  <td data-label="Competency">{row.competency.formal}</td>
                  <td data-label="Strand">
                    {STRANDS[row.competency.strand].name}
                  </td>
                  <td data-label="Activities">
                    {row.done}/{row.total}
                  </td>
                  <td data-label="Assessment">
                    <span
                      className="levelpill"
                      style={{ background: row.color }}
                    >
                      {row.label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>CAPS Term Map - Grade R to 3</h2>
        <div className="capsmap">
          {GRADES.map((grade) => (
            <div key={grade.grade}>
              <div style={{ marginTop: 10 }}>
                <b style={{ color: grade.color }}>
                  Grade {grade.grade} - {grade.world}
                </b>
              </div>
              {grade.terms.map((term) => (
                <div className="mrow" key={term.term}>
                  <b>Term {term.term}</b>
                  {term.activities.map((activity) => {
                    const best = reportStars[activity.id] || 0;
                    return (
                      <span
                        key={activity.id}
                        title={`${activity.title} (${activity.caps.join(", ")})`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          background: best
                            ? STRANDS[activity.strand].colorSoft
                            : "#f4f0e6",
                          borderRadius: 10,
                          padding: "3px 9px",
                        }}
                      >
                        <span
                          className="dot"
                          style={{
                            background: best
                              ? STRANDS[activity.strand].color
                              : "#c9c3d8",
                          }}
                        />
                        {activity.title}
                        {best ? (
                          <b
                            style={{
                              marginLeft: 5,
                              color: STRANDS[activity.strand].color,
                            }}
                          >
                            {"\u2605".repeat(best)}
                          </b>
                        ) : null}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>Data tools</h2>
        <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
          {selected
            ? `You are viewing ${reportName}'s report. Export it here.`
            : isLearner
              ? "Progress is saved live to your learner account. Export it to keep a record, or reset it for the next learner group."
              : "Select a learner above to export their progress. Each learner's progress is saved live to their own account."}
        </p>
        <div
          className="footer-nav"
          style={{ justifyContent: "flex-start", marginTop: 8 }}
        >
          {selected || isLearner ? (
            <button
              className="bigbtn blue"
              onClick={selected ? exportSelected : exportProgress}
            >
              {selected
                ? `Export ${reportName}'s progress (JSON)`
                : "Export progress (JSON)"}
            </button>
          ) : null}
          {!selected && isLearner ? (
            <button
              className="bigbtn danger"
              onClick={() => {
                if (
                  window.confirm(
                    "Reset ALL progress for this learner account? This cannot be undone."
                  )
                ) {
                  reset();
                  toast("Progress reset.");
                }
              }}
            >
              Reset progress
            </button>
          ) : null}
        </div>
      </div>

      <div className="footer-nav">
        <button className="iconbtn" onClick={() => router.push("/")}>
          <Icon name="back" size={22} />
          <span className="lbl">Home</span>
        </button>
      </div>
    </div>
  );
}
