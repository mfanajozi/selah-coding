"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "../Icon";
import { sfx, speak, stopSpeaking } from "@/lib/audio";
import type { Activity, GameResult } from "@/lib/types";

interface Question {
  cap: string;
  q: string;
  say?: string;
  options: string[];
  labels: string[];
  answer: number;
}

export function QuizGame({
  activity,
  onWin,
}: {
  activity: Activity;
  onWin: (result: GameResult) => void;
}) {
  const questions = activity.data.questions as Question[];
  const [index, setIndex] = useState(0);
  const [misses, setMisses] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;
  const missesRef = useRef(0);

  const question = questions[index];

  const readAloud = () => {
    if (!question) return;
    speak(question.say || question.q);
  };

  /* Auto-read each new question, like the original quiz show. */
  useEffect(() => {
    if (!question) return;
    stopSpeaking();
    const timer = window.setTimeout(() => {
      speak(question.say || question.q);
    }, 350);
    return () => {
      window.clearTimeout(timer);
      stopSpeaking();
    };
  }, [question]);

  const choose = (optionIndex: number) => {
    if (locked || !question) return;
    if (optionIndex === question.answer) {
      setLocked(true);
      setPicked(optionIndex);
      sfx.great();
      window.setTimeout(() => {
        if (index + 1 < questions.length) {
          setIndex((n) => n + 1);
          setPicked(null);
          setLocked(false);
        } else {
          const stars = missesRef.current === 0 ? 3 : missesRef.current === 1 ? 2 : 1;
          onWinRef.current({ stars });
        }
      }, 800);
    } else {
      missesRef.current += 1;
      setMisses((n) => n + 1);
      sfx.oops();
      setPicked(optionIndex);
      window.setTimeout(() => setPicked(null), 700);
    }
  };

  if (!question) return null;

  return (
    <>
      <div className="quizbox">
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: "0.85rem",
              color: "var(--ink-soft)",
              fontWeight: 700,
            }}
          >
            Question {index + 1} of {questions.length}
          </div>
          <h2 style={{ margin: "8px auto 4px", maxWidth: 560 }}>{question.q}</h2>
        </div>
        <div className="opts">
          {question.options.map((option, i) => (
            <button
              key={option + i}
              className={
                "opt" +
                (locked && i === question.answer ? " right" : "") +
                (picked === i && i !== question.answer ? " wrong" : "")
              }
              onClick={() => choose(i)}
              style={locked ? { pointerEvents: "none" } : undefined}
            >
              <Icon name={option} size={110} />
              <div className="olbl">{question.labels[i]}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="ctrls" style={{ marginTop: 16 }}>
        <button className="iconbtn" onClick={readAloud}>
          <span className="lbl">Read again</span>
        </button>
      </div>
      <div className="quizmeta" aria-live="polite">
        {misses > 0 ? `${misses} try${misses === 1 ? "" : "s"} so far` : ""}
      </div>
    </>
  );
}
