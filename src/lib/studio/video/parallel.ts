// Run work for a video's pieces side by side, a few at a time. Pure and
// browser-safe. Results keep the input order; the first error is thrown once
// every piece already started has settled (nothing is left running unseen).

/** How many recap clips start at once, and how many frames are reviewed at once. */
export const VIDEO_PARALLEL = 3;

export async function mapBounded<T, R>(
  items: readonly T[],
  limit: number,
  run: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  const width = Math.max(1, Math.min(Math.floor(limit) || 1, items.length));
  let next = 0;
  let failure: { error: unknown } | null = null;
  const lane = async () => {
    while (!failure && next < items.length) {
      const index = next++;
      try {
        results[index] = await run(items[index], index);
      } catch (error) {
        failure ??= { error };
      }
    }
  };
  await Promise.all(Array.from({ length: width }, lane));
  if (failure) throw (failure as { error: unknown }).error;
  return results;
}
