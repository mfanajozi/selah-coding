"use client";

import { useEffect } from "react";
import { Icon } from "./Icon";
import { StarRow } from "./StarRow";
import { confetti } from "@/lib/confetti";
import { sfx } from "@/lib/audio";
import type { ActivityWithMeta, GameResult } from "@/lib/types";

const MESSAGES: Record<number, string[]> = {
  3: [
    "Perfect code!",
    "Wow! You are a superstar coder!",
    "Amazing work, Robo is so proud!",
  ],
  2: ["Great job!", "Well done, coder!", "Super work!"],
  1: ["You did it!", "Robo reached home - well done!", "Good try! You finished it!"],
};

export function RewardOverlay({
  activity,
  stars,
  isNew,
  result,
  nextId,
  onAgain,
  onNext,
  onMap,
}: {
  activity: ActivityWithMeta;
  stars: number;
  isNew: boolean;
  result: GameResult;
  nextId: string | null;
  onAgain: () => void;
  onNext: () => void;
  onMap: () => void;
}) {
  useEffect(() => {
    sfx.great();
    if (stars >= 2) confetti(stars === 3 ? 160 : 90);
  }, [stars]);

  const pool = MESSAGES[Math.max(1, Math.min(3, stars))];
  const message = pool[Math.floor(Math.random() * pool.length)];

  return (
    <div className="overlay" role="dialog" aria-modal="true">
      <div className="rewardcard">
        <div>
          <Icon name="robotCheer" size={110} />
        </div>
        <h2>{message}</h2>
        <StarRow best={stars} big />
        {typeof result.collected === "number" ? (
          <div className="rmsg">
            Stars collected on the map: {result.collected}/{result.total}
          </div>
        ) : null}
        <div className="rmsg">
          {isNew && stars >= 1
            ? "New stars added to your ladder!"
            : "Try again any time to earn more stars!"}
        </div>
        <div
          style={{
            display: "flex",
            gap: 10,
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <button className="iconbtn" onClick={onAgain}>
            <span className="lbl">Play again</span>
          </button>
          {nextId ? (
            <button className="bigbtn green" onClick={onNext}>
              Next activity
            </button>
          ) : (
            <button className="bigbtn green" onClick={onMap}>
              Back to map
            </button>
          )}
        </div>
        <div className="rewardmeta">{activity.title}</div>
      </div>
    </div>
  );
}
