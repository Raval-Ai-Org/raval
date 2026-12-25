/** People on a data saver or a slow line get the picture, not the film. */
export function savesData(): boolean {
  if (typeof navigator === "undefined") return false;
  const line = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection;
  return !!line?.saveData || /2g|3g/.test(line?.effectiveType ?? "");
}
