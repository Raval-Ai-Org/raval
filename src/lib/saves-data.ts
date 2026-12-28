/**
 * People on a data saver or a slow line get the picture, not the film. `light`
 * is for a film no bigger than a picture (about 200 KB): browsers call many
 * ordinary connections "3g", so only a real data saver or 2G holds those back.
 */
export function savesData(light = false): boolean {
  if (typeof navigator === "undefined") return false;
  const line = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection;
  return !!line?.saveData || (light ? /2g/ : /2g|3g/).test(line?.effectiveType ?? "");
}
