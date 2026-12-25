"use client";

// A number whose digits roll to the new value, like a counter. Screen readers
// get the plain number once; reduced motion just shows it.

import { cn } from "@/lib/utils";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function RollingNumber({ value, className }: { value: number; className?: string }) {
  // The digits are right from the first paint; rolling up is only CSS.
  const text = value.toLocaleString("en-US");

  return (
    <span className={cn("inline-flex tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="rolling-number inline-flex">
        {[...text].map((c, i) => {
          // Counted from the right, so the ones stay the ones.
          const place = text.length - i;
          return /\d/.test(c) ? (
            <span key={`d${place}`} className="rolling-digit">
              <span
                className="rolling-strip"
                style={{
                  transform: `translateY(${-Number(c) * 10}%)`,
                  transitionDelay: `${(place - 1) * 45}ms`,
                }}
              >
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={`s${place}`}>{c}</span>
          );
        })}
      </span>
    </span>
  );
}
