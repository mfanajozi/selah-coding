"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { StarRow } from "./StarRow";
import { useProgress } from "./ProgressProvider";
import { sfx, stopSpeaking } from "@/lib/audio";
import { toast } from "@/lib/toast";
import { STRANDS } from "@/data/caps";
import { GRADES } from "@/data/curriculum";
import { activityUnlocked, gradeStats, gradeUnlocked } from "@/lib/stats";

const TERM_COLORS = ["#4ba3e3", "#22a06b", "#f59f0a", "#7b4bd6"];

const KIND_ICONS: Record<string, string> = {
  maze: "cards",
  pattern: "pattern",
  quiz: "bulb",
  debug: "bug",
  build: "wrench",
};

export function WorldView({ gradeKey }: { gradeKey: string }) {
  const router = useRouter();
  const { stars, ready } = useProgress();

  const gradeIndex = GRADES.findIndex((g) => g.grade === gradeKey);
  const grade = gradeIndex >= 0 ? GRADES[gradeIndex] : null;
  const unlocked = grade ? gradeUnlocked(stars, gradeIndex) : false;

  useEffect(() => {
    stopSpeaking();
    if (ready && (!grade || !unlocked)) router.replace("/");
  }, [ready, grade, unlocked, router]);

  if (!ready || !grade || !unlocked) return null;

  const stats = gradeStats(stars, grade);
  const termColors = [grade.color, ...TERM_COLORS];

  return (
    <div className="app">
      <div className="hero" style={{ paddingBottom: 0 }}>
        <h1 style={{ color: grade.color }}>
          <Icon name={grade.icon} size={44} /> {grade.title} - {grade.world}
        </h1>
        <p>
          {grade.subtitle}. {stats.done} of {stats.total} activities done - keep
          going!
        </p>
        <div style={{ marginTop: 6 }}>
          <button className="iconbtn" onClick={() => router.push("/")}>
            <Icon name="back" size={22} />
            <span className="lbl">Home</span>
          </button>
        </div>
      </div>

      <div className="termgrid">
        {grade.terms.map((term, termIndex) => (
          <div
            className="termcard"
            key={term.term}
            style={{ ["--term" as string]: termColors[termIndex % termColors.length] }}
          >
            <h3>
              <span className="badge">Term {term.term}</span>
            </h3>
            <div className="acts">
              {term.activities.map((activity) => {
                const best = stars[activity.id] || 0;
                const open = activityUnlocked(stars, grade, activity.id);
                const strand = STRANDS[activity.strand];
                return (
                  <button
                    key={activity.id}
                    className={"actrow" + (open ? "" : " locked")}
                    onClick={() => {
                      if (open) {
                        sfx.tap();
                        router.push(`/play/${activity.id}`);
                      } else {
                        toast("Finish the activity before it first!");
                      }
                    }}
                  >
                    <span
                      className="aic"
                      style={{ background: strand.color }}
                    >
                      <Icon
                        name={open ? KIND_ICONS[activity.kind] ?? "bulb" : "lock"}
                        size={26}
                      />
                    </span>
                    <span className="tt">
                      <b>{activity.title}</b>
                      <span>{strand.kidName}</span>
                    </span>
                    <StarRow best={best} />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
