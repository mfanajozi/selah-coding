"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "../Icon";
import { botSVG } from "@/lib/icons";
import { sfx } from "@/lib/audio";
import type { Activity, GameResult } from "@/lib/types";

const PART_LABELS: Record<string, string> = {
  body: "Body",
  brain: "Brain chip",
  sensorEye: "Eye sensor",
  sensorEar: "Ear sensor",
  robotArm: "Arm",
  wheels: "Wheels",
  battery: "Battery",
  toolBrush: "Cleaning brush",
  toolPen: "Drawing pen",
  toolWater: "Water sprayer",
  toolBell: "Bell",
  toolLight: "Night light",
};

interface Trick {
  key: "spin" | "jump" | "wave" | "beep" | "dance";
  label: string;
}

const TRICKS: Trick[] = [
  { key: "spin", label: "Spin!" },
  { key: "jump", label: "Jump!" },
  { key: "wave", label: "Wave!" },
  { key: "beep", label: "Beep!" },
  { key: "dance", label: "Dance!" },
];

const TRICK_ANIM: Record<Trick["key"], string> = {
  spin: "spinAnim 0.5s",
  jump: "jumpAnim 0.5s",
  wave: "waveAnim 0.5s",
  beep: "pulse 0.4s",
  dance: "danceAnim 0.5s",
};

export function BuildBotGame({
  activity,
  onWin,
}: {
  activity: Activity;
  onWin: (result: GameResult) => void;
}) {
  const data = activity.data;
  const parts = data.parts as string[];
  const required = data.required as string[];
  const hasTrick = Boolean(data.trick);

  const [chosen, setChosen] = useState<string[]>([]);
  const [tested, setTested] = useState(false);
  const [trickOpen, setTrickOpen] = useState(false);
  const [picks, setPicks] = useState<Trick[]>([]);
  const [anim, setAnim] = useState("");
  const intervalRef = useRef<number | null>(null);
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;

  useEffect(() => {
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, []);

  const has = (part: string) => chosen.includes(part);

  const toggle = (part: string) => {
    if (tested) return;
    sfx.tap();
    setChosen((current) =>
      current.includes(part)
        ? current.filter((p) => p !== part)
        : [...current, part]
    );
  };

  const canTest = required.every((part) => has(part));

  const test = () => {
    if (!canTest) return;
    setTested(true);
    sfx.great();
    setAnim("floaty 1s ease 2");
    window.setTimeout(() => setAnim(""), 2000);
    if (!hasTrick) {
      const extras = chosen.filter((part) => !required.includes(part)).length;
      const stars = extras === 0 ? 3 : extras <= 2 ? 2 : 1;
      window.setTimeout(() => onWinRef.current({ stars }), 1100);
    }
  };

  const addPick = (trick: Trick) => {
    if (picks.length >= 3) return;
    sfx.tap();
    setPicks((current) => [...current, trick]);
  };

  const runTrick = () => {
    if (picks.length !== 3) return;
    let i = 0;
    if (intervalRef.current) window.clearInterval(intervalRef.current);
    const id = window.setInterval(() => {
      const trick = picks[i % 3];
      setAnim(TRICK_ANIM[trick.key]);
      sfx[trick.key === "beep" ? "tap" : "turn"]();
      window.setTimeout(() => setAnim(""), 500);
      i += 1;
      if (i >= 6) {
        window.clearInterval(id);
        intervalRef.current = null;
        window.setTimeout(() => onWinRef.current({ stars: 3 }), 700);
      }
    }, 620);
    intervalRef.current = id;
  };

  return (
    <div className="botstage">
      <div className="specbox">{data.specText}</div>

      <div
        className="botsvg"
        style={anim ? { animation: anim } : undefined}
        dangerouslySetInnerHTML={{ __html: botSVG(chosen, 250) }}
      />

      <div className="checklist">
        {required.map((part) => (
          <span
            key={part}
            className={"ck" + (has(part) ? " done" : "")}
          >
            {has(part) ? "OK  " : ""}
            {PART_LABELS[part] || part}
          </span>
        ))}
      </div>

      <div className="partshelf">
        {parts.map((part) => (
          <button
            key={part}
            className={"partbtn" + (has(part) ? " on" : "")}
            onClick={() => toggle(part)}
          >
            <Icon name={part} size={54} />
            <span className="plbl2">{PART_LABELS[part] || part}</span>
          </button>
        ))}
      </div>

      <div className="ctrls">
        {!(tested && hasTrick) ? (
          <button className="bigbtn green" onClick={test} disabled={!canTest}>
            Test my robot!
          </button>
        ) : null}
        {tested && hasTrick && !trickOpen ? (
          <button className="bigbtn pink" onClick={() => setTrickOpen(true)}>
            Code a trick!
          </button>
        ) : null}
      </div>

      {trickOpen ? (
        <div className="card" style={{ marginTop: 12 }}>
          <h3 style={{ textAlign: "center" }}>Code a trick: pick 3 cards!</h3>
          <div className="program">
            {picks.length === 0 ? (
              <span className="emptyhint">Pick 3 trick cards below</span>
            ) : (
              picks.map((pick, i) => (
                <span
                  className="pcard"
                  key={`${pick.key}-${i}`}
                  style={{
                    background: "#7b4bd6",
                    width: "auto",
                    padding: "8px 14px",
                  }}
                >
                  {pick.label}
                </span>
              ))
            )}
          </div>
          <div className="tray">
            {TRICKS.map((trick) => (
              <button
                className="tcard"
                key={trick.key}
                style={{
                  background: "#7b4bd6",
                  width: "auto",
                  minWidth: 84,
                  padding: "8px 12px",
                }}
                onClick={() => addPick(trick)}
              >
                <span style={{ fontWeight: 800, fontSize: "0.9rem" }}>
                  {trick.label}
                </span>
              </button>
            ))}
          </div>
          <div className="ctrls">
            <button
              className="bigbtn green"
              onClick={runTrick}
              disabled={picks.length !== 3}
            >
              GO!
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
