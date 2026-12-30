/**
 * Fetch code that a press will need, once the page is quiet, so the press
 * opens at once instead of waiting for a download. Returns a cancel.
 */
export function preloadWhenIdle(loaders: Array<() => Promise<unknown>>): () => void {
  if (typeof window === "undefined") return () => undefined;
  const run = () => loaders.forEach((load) => void load().catch(() => undefined));
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  const timer = window.setTimeout(run, 1200);
  return () => window.clearTimeout(timer);
}
