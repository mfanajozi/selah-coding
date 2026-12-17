"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { sfx, speak } from "@/lib/audio";

export function SpeakButton({
  text,
  className = "",
  title = "Read aloud",
}: {
  text: string;
  className?: string;
  title?: string;
}) {
  const [pulse, setPulse] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <button
      type="button"
      className={`speakbtn ${pulse ? "pulse" : ""} ${className}`.trim()}
      title={title}
      aria-label={title}
      onClick={(event) => {
        event.stopPropagation();
        sfx.tap();
        speak(text);
        setPulse(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setPulse(false), 1300);
      }}
    >
      <Icon name="speaker" size={24} />
    </button>
  );
}
