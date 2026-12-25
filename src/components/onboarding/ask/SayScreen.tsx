"use client";

import { useState, type Ref } from "react";
import type { SayScreen as Screen } from "@/lib/onboarding/questions";
import { KeyHint } from "./KeyHint";
import { TypeLines } from "./text";

/**
 * Mox talks: the line types itself in the sky of a living scene (the Stage
 * draws it: a small Mox writing, looking, planning or resting in a real
 * landscape). Tap, Space or → moves on; the whole screen is the button.
 */
export function SayScreen({
  screen,
  reduce,
  headingRef,
  onNext,
}: {
  screen: Screen;
  reduce: boolean;
  headingRef?: Ref<HTMLHeadingElement>;
  onNext: () => void;
}) {
  const [typed, setTyped] = useState(reduce);
  return (
    // The whole screen moves on when tapped; keys and the dock's Continue
    // pill do the same for keyboards and screen readers.
    <div onClick={onNext} className="ob-say h-full w-full cursor-pointer">
      <h1 ref={headingRef} tabIndex={-1} className="ob-say-line ob-serif outline-none">
        <TypeLines lines={screen.lines} reduce={reduce} onDone={() => setTyped(true)} />
      </h1>
      <div className="mt-3 h-6">
        <KeyHint visible={typed} />
      </div>
    </div>
  );
}
