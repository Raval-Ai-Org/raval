// step-up.ts — asks for a fresh second factor in one place.
//
// A sensitive route answers "reauth_required" when the last check is too old.
// adminApi then calls requestStepUp(); the shell shows the code box, and the
// same request is sent once more after the code is accepted. Screens don't deal
// with it at all. The server decides what counts as fresh; this only asks.

import { useSyncExternalStore } from "react";

type Snapshot = { asking: boolean };

let snapshot: Snapshot = { asking: false };
let hosts = 0;
let waiting: { promise: Promise<boolean>; settle: (ok: boolean) => void } | null = null;
const listeners = new Set<() => void>();
const sessionListeners = new Set<() => void>();

function set(next: Snapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}

/**
 * Ask the admin to confirm it's them. True once a code was accepted, false when
 * they closed the box or nothing on the page can show it. Requests that fail
 * together share one question.
 */
export function requestStepUp(): Promise<boolean> {
  if (hosts === 0) return Promise.resolve(false);
  if (waiting) return waiting.promise;
  let settle: (ok: boolean) => void = () => undefined;
  const promise = new Promise<boolean>((resolve) => {
    settle = resolve;
  });
  waiting = { promise, settle };
  set({ asking: true });
  return promise;
}

export function answerStepUp(ok: boolean) {
  const current = waiting;
  waiting = null;
  if (snapshot.asking) set({ asking: false });
  current?.settle(ok);
}

/** The shell registers itself as the place that shows the code box. */
export function registerStepUpHost(): () => void {
  hosts += 1;
  return () => {
    hosts -= 1;
    if (hosts === 0) answerStepUp(false);
  };
}

const NOT_ASKING: Snapshot = { asking: false };

export function useStepUp(): Snapshot {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => snapshot,
    () => NOT_ASKING,
  );
}

/** The server said the admin session is over; the shell shows the sign-in check. */
export function sessionEnded() {
  for (const listener of sessionListeners) listener();
}

export function onSessionEnded(listener: () => void): () => void {
  sessionListeners.add(listener);
  return () => sessionListeners.delete(listener);
}
