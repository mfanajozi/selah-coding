"use client";

import { useEffect, useRef } from "react";
import { createMaze } from "@/lib/games/mazeCore";
import type { Activity, GameResult } from "@/lib/types";

/**
 * Mounts the imperative Robot Maze engine into a plain DOM node.
 * The engine is intentionally framework-free; React only owns the mount point.
 */
export function MazeGame({
  activity,
  onWin,
}: {
  activity: Activity;
  onWin: (result: GameResult) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    mount.innerHTML = "";
    createMaze(mount, activity.data as never, {
      onWin: (result) => onWinRef.current(result),
    });

    return () => {
      mount.innerHTML = "";
    };
  }, [activity.id, activity.data]);

  return <div ref={mountRef} />;
}
