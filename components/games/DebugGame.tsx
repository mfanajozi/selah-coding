"use client";

import { useEffect, useRef, useState } from "react";
import { createMaze, type MazeApi } from "@/lib/games/mazeCore";
import { sfx } from "@/lib/audio";
import type { Activity, GameResult } from "@/lib/types";

type Phase = "watch" | "pick" | "fix";

/**
 * Bug Hunter: run the buggy program, tap the wrong card, then swap it for a
 * correct one. Uses the shared maze engine with a fixed program/tray.
 */
export function DebugGame({
  activity,
  onWin,
}: {
  activity: Activity;
  onWin: (result: GameResult) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<MazeApi | null>(null);
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;

  const [hint, setHint] = useState(
    "Step 1: Press GO! and watch Robo get lost. Then tap the card you think is WRONG."
  );
  const [showTray, setShowTray] = useState(false);

  const phaseRef = useRef<Phase>("watch");
  const pickedRef = useRef(false);
  const fixesRef = useRef(0);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const data = activity.data;
    const tray = (data.tray as string[] | undefined) || ["U", "D", "L", "R"];

    mount.innerHTML = "";

    function onPick(cardIndex: number) {
      if (cardIndex === data.bugIndex) {
        sfx.good();
        pickedRef.current = true;
        phaseRef.current = "fix";
        setHint(
          "Great spotting! That card is the bug! Now tap the RIGHT card below to replace it."
        );
        setShowTray(true);
      } else {
        fixesRef.current += 1;
        sfx.oops();
        setHint(
          "Not that one! Look at where Robo stops. Watch again (GO!) and pick a different card."
        );
      }
    }

    const core = createMaze(mount, data as never, {
      fixedProgram: data.program as string[],
      fixedTray: tray,
      onFail: () => {
        if (phaseRef.current === "fix") {
          fixesRef.current += 1;
          phaseRef.current = "pick";
          setHint(
            "Still lost! Hmm, there may be another bug - or tap the wrong card again and choose a different fix."
          );
          pickedRef.current = false;
          core.enableCardPick(onPick);
        } else if (!pickedRef.current) {
          phaseRef.current = "pick";
          setHint(
            "Step 2: Robo got lost! Tap the card in your code that you think is the BUG."
          );
          core.enableCardPick(onPick);
        } else {
          fixesRef.current += 1;
          pickedRef.current = false;
          phaseRef.current = "pick";
          setHint("Try again! Tap another card you think is the bug.");
          core.enableCardPick(onPick);
        }
      },
      onWin: (result) => {
        const stars =
          fixesRef.current === 0 ? 3 : fixesRef.current === 1 ? 2 : 1;
        onWinRef.current({ ...result, stars });
      },
    });

    coreRef.current = core;

    return () => {
      mount.innerHTML = "";
      coreRef.current = null;
    };
  }, [activity.id, activity.data]);

  const replace = (token: string) => {
    const core = coreRef.current;
    if (!core) return;
    core.replaceCard(activity.data.bugIndex as number, token);
    core.disableCardPick();
    setShowTray(false);
    phaseRef.current = "watch";
    setHint("Fixed! Press GO! and test your bug-free code.");
  };

  return (
    <>
      <div ref={mountRef} />
      <div className="card" style={{ marginTop: 14, textAlign: "center" }}>
        <div>{hint}</div>
      </div>
      {showTray ? (
        <div className="tray" style={{ marginTop: 10 }}>
          {((activity.data.tray as string[] | undefined) || [
            "U",
            "D",
            "L",
            "R",
          ]).map((token) => (
            <button
              className="tcard"
              key={token}
              style={{ background: "#3a3353" }}
              onClick={() => replace(token)}
            >
              <span
                dangerouslySetInnerHTML={{
                  __html: coreRef.current?.cardHTML(token) ?? "",
                }}
              />
              <span className="tlbl">{token}</span>
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}
