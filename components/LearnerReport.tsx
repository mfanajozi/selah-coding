"use client";

import { COMPETENCIES, STRANDS, masteryLevelFor } from "@/data/caps";
import { GRADES, allActivities, totalMaxStars } from "@/data/curriculum";
import type { Stars } from "@/lib/types";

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

export function LearnerReport({
  learnerName,
  stars,
  showTermMap = true,
}: {
  learnerName: string;
  stars: Stars;
  showTermMap?: boolean;
}) {
  const activities = allActivities();
  const maxStars = totalMaxStars();
  const totalStars = Object.values(stars).reduce((sum, value) => sum + value, 0);
  const completedCount = Object.keys(stars).length;
  const level = masteryLevelFor(totalStars, maxStars);

  const competencyRows = Object.entries(COMPETENCIES).map(
    ([code, competency]) => {
      const tagged = activities.filter((activity) =>
        activity.caps.includes(code)
      );
      const attempted = tagged.filter((activity) => (stars[activity.id] || 0) > 0);
      const avg = attempted.length
        ? attempted.reduce(
            (sum, activity) => sum + (stars[activity.id] || 0),
            0
          ) / attempted.length
        : 0;
      const isTheory = THEORY_CODES.includes(code);

      let label: string;
      let color: string;
      if (isTheory) {
        const strong = attempted.filter(
          (activity) => (stars[activity.id] || 0) >= 2
        ).length;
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
    }
  );

  return (
    <>
      <div className="panelgrid">
        <div className="card statcard">
          <div className="num">
            {completedCount}/{activities.length}
          </div>
          <div className="lab">Activities completed</div>
        </div>
        <div className="card statcard">
          <div className="num">
            {totalStars}/{maxStars}
          </div>
          <div className="lab">Stars earned</div>
        </div>
        <div className="card statcard">
          <div className="num" style={{ color: level.color }}>
            {level.name}
          </div>
          <div className="lab">Mastery level ({level.kid})</div>
        </div>
        <div className="card statcard">
          <div className="num">
            {Math.round((completedCount / activities.length) * 100)}%
          </div>
          <div className="lab">Curriculum coverage</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>CAPS Competency Tracker (C1-C7, R1-R7, D1-D9)</h2>
        <p style={{ color: "var(--ink-soft)", fontSize: "0.88rem" }}>
          {learnerName}&apos;s practical competencies use the CAPS 4-level
          rubric from activity stars. Theory competencies (R1-R4, D1-D7) show
          Yes / In progress / No as per the CAPS Foundation Phase rubric.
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
                    <span className="levelpill" style={{ background: row.color }}>
                      {row.label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showTermMap ? (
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
                      const best = stars[activity.id] || 0;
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
      ) : null}
    </>
  );
}
