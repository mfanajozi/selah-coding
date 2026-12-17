"use client";

import { useState } from "react";
import { Icon } from "../Icon";
import { sfx } from "@/lib/audio";
import { toast } from "@/lib/toast";
import type { Activity, GameResult } from "@/lib/types";

type Mode = "next" | "decode" | "encode" | "create";

export function PatternGame({
  activity,
  onWin,
}: {
  activity: Activity;
  onWin: (result: GameResult) => void;
}) {
  const mode = (activity.data.mode as Mode) || "next";
  const key = activity.id;

  if (mode === "decode") {
    return <DecodePattern key={key} data={activity.data} onWin={onWin} />;
  }
  if (mode === "encode") {
    return <EncodePattern key={key} data={activity.data} onWin={onWin} />;
  }
  if (mode === "create") {
    return <CreatePattern key={key} data={activity.data} onWin={onWin} />;
  }
  return <NextPattern key={key} data={activity.data} onWin={onWin} />;
}

function NextPattern({
  data,
  onWin,
}: {
  data: Record<string, any>;
  onWin: (result: GameResult) => void;
}) {
  const [wrongs, setWrongs] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);

  const choose = (index: number) => {
    if (locked) return;
    if (index === data.answer) {
      setLocked(true);
      setPicked(index);
      sfx.great();
      const stars = wrongs === 0 ? 3 : wrongs === 1 ? 2 : 1;
      window.setTimeout(() => onWin({ stars }), 700);
    } else {
      setWrongs((n) => n + 1);
      sfx.oops();
      setPicked(index);
      window.setTimeout(() => setPicked(null), 600);
    }
  };

  return (
    <>
      <div className="seqwrap">
        {(data.seq as string[]).map((symbol, i) =>
          symbol === "?" ? (
            <div className="sq q" key={i}>
              ?
            </div>
          ) : (
            <div className="sq" key={i}>
              <Icon name={symbol} size={64} />
            </div>
          )
        )}
      </div>
      <div className="opts">
        {(data.options as string[]).map((option, i) => (
          <button
            key={option + i}
            className={
              "opt" +
              (locked && i === data.answer ? " right" : "") +
              (picked === i && i !== data.answer ? " wrong" : "")
            }
            onClick={() => choose(i)}
            style={locked ? { pointerEvents: "none" } : undefined}
          >
            <Icon name={option} size={110} />
            <div className="olbl">Option {i + 1}</div>
          </button>
        ))}
      </div>
    </>
  );
}

function DecodePattern({
  data,
  onWin,
}: {
  data: Record<string, any>;
  onWin: (result: GameResult) => void;
}) {
  const [wrongs, setWrongs] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);

  const choose = (index: number) => {
    if (locked) return;
    if (index === data.answer) {
      setLocked(true);
      setPicked(index);
      sfx.great();
      const stars = wrongs === 0 ? 3 : wrongs === 1 ? 2 : 1;
      window.setTimeout(() => onWin({ stars }), 700);
    } else {
      setWrongs((n) => n + 1);
      sfx.oops();
      setPicked(index);
      window.setTimeout(() => setPicked(null), 600);
    }
  };

  return (
    <>
      <div className="codemap">
        {(data.map as { sym: string; letter: string }[]).map((item) => (
          <div className="mapitem" key={item.letter}>
            <Icon name={item.sym} size={46} />
            <b>{item.letter}</b>
          </div>
        ))}
      </div>
      <div className="seqwrap">
        {(data.secret as string[]).map((symbol, i) => (
          <div className="sq" key={i}>
            <Icon name={symbol} size={64} />
          </div>
        ))}
      </div>
      <div className="wordopts">
        {(data.options as string[]).map((word, i) => (
          <button
            key={word}
            className={
              "wordopt" +
              (locked && i === data.answer ? " right" : "") +
              (picked === i && i !== data.answer ? " wrong" : "")
            }
            onClick={() => choose(i)}
            style={locked ? { pointerEvents: "none" } : undefined}
          >
            {word.split("").join(" ")}
          </button>
        ))}
      </div>
    </>
  );
}

function EncodePattern({
  data,
  onWin,
}: {
  data: Record<string, any>;
  onWin: (result: GameResult) => void;
}) {
  const target: string[] =
    (data.target as string[] | undefined) ??
    String(data.word ?? "").split("");
  const map = data.map as { letter: string; sym: string }[] | undefined;
  const mapOf = (letter: string) =>
    map ? map.find((m) => m.letter === letter)?.sym : letter;

  const [slots, setSlots] = useState<(string | null)[]>(() =>
    Array(target.length).fill(null)
  );
  const [wrongs, setWrongs] = useState(0);

  const fill = (symbol: string) => {
    setSlots((current) => {
      const index = current.findIndex((s) => !s);
      if (index === -1) return current;
      const next = [...current];
      next[index] = symbol;
      return next;
    });
    sfx.tap();
  };

  const clear = () => {
    setSlots(Array(target.length).fill(null));
    sfx.tap();
  };

  const check = () => {
    const ok = target.every((letter, i) => slots[i] === mapOf(letter));
    if (ok) {
      sfx.great();
      const stars = wrongs === 0 ? 3 : wrongs === 1 ? 2 : 1;
      window.setTimeout(() => onWin({ stars }), 600);
    } else {
      setWrongs((n) => n + 1);
      sfx.oops();
      setSlots(Array(target.length).fill(null));
      toast("Not yet! Look at the code map and try again.");
    }
  };

  return (
    <>
      {map ? (
        <div className="codemap">
          {map.map((item) => (
            <div className="mapitem" key={item.letter}>
              <b>{item.letter}</b>
              <Icon name={item.sym} size={46} />
            </div>
          ))}
        </div>
      ) : (
        <div className="specbox">
          {data.specText ||
            "Tap the blocks in the right order to encode your message!"}
        </div>
      )}

      <div className="encodebar">
        {target.map((letter, i) => (
          <div
            className={"encodeslot" + (slots[i] ? " filled" : "")}
            key={i}
          >
            <span className="sl">{letter}</span>
            {slots[i] ? <Icon name={slots[i] as string} size={56} /> : null}
          </div>
        ))}
      </div>

      <div className="createtray">
        {(data.palette as string[]).map((symbol) => (
          <button className="sq" key={symbol} onClick={() => fill(symbol)}>
            <Icon name={symbol} size={66} />
          </button>
        ))}
      </div>

      <div className="ctrls">
        <button className="bigbtn green" onClick={check}>
          Check!
        </button>
        <button className="iconbtn" onClick={clear}>
          <span className="lbl">Clear</span>
        </button>
      </div>
    </>
  );
}

function CreatePattern({
  data,
  onWin,
}: {
  data: Record<string, any>;
  onWin: (result: GameResult) => void;
}) {
  const [strip, setStrip] = useState<string[]>([]);
  const [wrongs, setWrongs] = useState(0);

  const add = (symbol: string) => {
    if (strip.length >= 8) return;
    sfx.tap();
    setStrip((current) => [...current, symbol]);
  };

  const check = () => {
    const half = strip.length / 2;
    const ok =
      strip.length >= data.minLen &&
      strip.length % 2 === 0 &&
      strip.slice(0, half).join("|") === strip.slice(half).join("|");
    if (ok) {
      sfx.great();
      const stars = wrongs === 0 ? 3 : 2;
      window.setTimeout(() => onWin({ stars }), 600);
    } else {
      setWrongs((n) => n + 1);
      sfx.oops();
      toast(
        `A repeating pattern says the same thing twice! Make at least ${data.minLen} shapes where the first half matches the second half.`
      );
    }
  };

  return (
    <>
      <div className="seqwrap">
        {strip.length === 0 ? (
          <span className="emptyhint">
            Tap shapes below to build a repeating pattern!
          </span>
        ) : (
          strip.map((symbol, i) => (
            <div className="sq" key={i}>
              <Icon name={symbol} size={64} />
            </div>
          ))
        )}
      </div>

      <div className="createtray">
        {(data.palette as string[]).map((symbol) => (
          <button className="sq" key={symbol} onClick={() => add(symbol)}>
            <Icon name={symbol} size={66} />
          </button>
        ))}
      </div>

      <div className="ctrls">
        <button
          className="iconbtn"
          onClick={() => {
            setStrip((current) => current.slice(0, -1));
            sfx.tap();
          }}
        >
          <span className="lbl">Undo</span>
        </button>
        <button
          className="iconbtn"
          onClick={() => {
            setStrip([]);
            sfx.tap();
          }}
        >
          <span className="lbl">Clear</span>
        </button>
        <button className="bigbtn green" onClick={check}>
          Check my pattern!
        </button>
      </div>
    </>
  );
}
