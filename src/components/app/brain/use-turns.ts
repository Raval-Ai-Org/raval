"use client";
// useTurns — a group of characters acts one at a time, never all together. It
// answers one counter per member; the one whose turn it is goes up, which is the
// `cue` its film plays on. `on` says who may take a turn (an empty brain waits).
import { useEffect, useState } from "react";

/** The longest performance (6 s) and a breath before the next one starts. */
const TURN_MS = 6500;

export function useTurns(on: readonly boolean[], turnMs = TURN_MS): number[] {
  const key = on.map(Number).join("");
  const [turns, setTurns] = useState<number[]>(() => on.map(() => 0));
  useEffect(() => {
    const members = [...key].flatMap((c, i) => (c === "1" ? [i] : []));
    if (!members.length) return;
    let at = 0;
    const next = () => {
      const who = members[at % members.length];
      at += 1;
      setTurns((t) => [...key].map((_, i) => (t[i] ?? 0) + (i === who ? 1 : 0)));
    };
    const first = setTimeout(next, 700);
    const every = setInterval(next, turnMs);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [key, turnMs]);
  return turns;
}
