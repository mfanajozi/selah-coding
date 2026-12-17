"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { SpeakButton } from "./SpeakButton";
import { RewardOverlay } from "./RewardOverlay";
import { useProgress } from "./ProgressProvider";
import { MazeGame } from "./games/MazeGame";
import { PatternGame } from "./games/PatternGame";
import { QuizGame } from "./games/QuizGame";
import { DebugGame } from "./games/DebugGame";
import { BuildBotGame } from "./games/BuildBotGame";
import { isMuted, speak, stopSpeaking } from "@/lib/audio";
import { COMPETENCIES, STRANDS } from "@/data/caps";
import { GRADES, findActivity } from "@/data/curriculum";
import {
  activityUnlocked,
  gradeUnlocked,
  nextActivityId,
} from "@/lib/stats";
import type { GameResult } from "@/lib/types";

export function PlayView({ activityId }: { activityId: string }) {
  const router = useRouter();
  const { stars, record, ready } = useProgress();

  const activity = useMemo(() => findActivity(activityId), [activityId]);
  const gradeIndex = activity
    ? GRADES.findIndex((g) => g.grade === activity.grade)
    : -1;
  const unlocked =
    activity && gradeIndex >= 0
      ? gradeUnlocked(stars, gradeIndex) &&
        activityUnlocked(stars, GRADES[gradeIndex], activity.id)
      : false;

  const [reward, setReward] = useState<{
    stars: number;
    isNew: boolean;
    result: GameResult;
  } | null>(null);
  const [runId, setRunId] = useState(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    stopSpeaking();
    if (ready && (!activity || !unlocked)) router.replace("/");
  }, [ready, activity, unlocked, router]);

  useEffect(() => {
    if (!activity) return;
    const timer = window.setTimeout(() => {
      if (!isMuted()) speak(activity.story);
    }, 300);
    return () => {
      window.clearTimeout(timer);
      stopSpeaking();
    };
  }, [activity]);

  if (!ready || !activity || !unlocked) return null;

  const strand = STRANDS[activity.strand];

  const finish = (result: GameResult) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const earned = Math.max(1, Math.min(3, result.stars || 1));
    const isNew = record(activity.id, earned);
    setReward({ stars: earned, isNew, result });
  };

  const nextId = nextActivityId(activity);
  const storyIcon =
    activity.kind === "maze" || activity.kind === "debug"
      ? "robot"
      : activity.kind === "build"
        ? "wrench"
        : "bulb";

  return (
    <div className="app player">
      <div className="storybar">
        <div style={{ flex: "0 0 auto" }}>
          <Icon name={storyIcon} size={56} />
        </div>
        <div className="storytext">
          <div
            style={{
              fontSize: "0.85rem",
              color: strand.color,
              fontWeight: 800,
            }}
          >
            {activity.title} &bull; {strand.kidName}
          </div>
          {activity.story}
          <div className="capchips">
            {activity.caps.map((code) => {
              const competency = COMPETENCIES[code];
              const color = competency
                ? STRANDS[competency.strand].color
                : strand.color;
              return (
                <span
                  className="capchip"
                  key={code}
                  style={{ background: color }}
                  title={competency?.formal}
                >
                  {code}
                </span>
              );
            })}
          </div>
        </div>
        <SpeakButton text={activity.story} />
      </div>

      <div key={runId}>
        {activity.kind === "maze" ? (
          <MazeGame activity={activity} onWin={finish} />
        ) : null}
        {activity.kind === "debug" ? (
          <DebugGame activity={activity} onWin={finish} />
        ) : null}
        {activity.kind === "quiz" ? (
          <QuizGame activity={activity} onWin={finish} />
        ) : null}
        {activity.kind === "pattern" ? (
          <PatternGame activity={activity} onWin={finish} />
        ) : null}
        {activity.kind === "build" ? (
          <BuildBotGame activity={activity} onWin={finish} />
        ) : null}
      </div>

      {reward ? (
        <RewardOverlay
          activity={activity}
          stars={reward.stars}
          isNew={reward.isNew}
          result={reward.result}
          nextId={nextId}
          onAgain={() => {
            finishedRef.current = false;
            setReward(null);
            setRunId((n) => n + 1);
          }}
          onNext={() => {
            if (nextId) router.push(`/play/${nextId}`);
          }}
          onMap={() => router.push(`/world/${activity.grade}`)}
        />
      ) : null}
    </div>
  );
}
