// The design and video school for a brand's market (Round 11), as one short
// line a writer or director can be given. Guidance only: the brand's own look
// always wins, and each line says so. Pure and browser-safe.

import { COUNTRY_NAMES, marketGroupFor } from "../markets";
import { DESIGN_SCHOOLS, type School } from "./design";
import { VIDEO_SCHOOLS } from "./video";

export const SCHOOL_LINE_MAX = 220;

const BRAND_WINS = "Brand look wins.";

function schoolLine(
  schools: Readonly<Record<string, School>>,
  label: string,
  countryCode: string | null | undefined,
): string | null {
  const code = (countryCode ?? "").trim().toUpperCase();
  const group = marketGroupFor(code);
  const school = group ? schools[group.id] : undefined;
  if (!school) return null;
  const note = school.countries?.[code] ?? school.group;
  return `${COUNTRY_NAMES[code] ?? code} ${label}: ${note} ${BRAND_WINS}`;
}

/** How posts are usually designed in this country; null when the country is unknown. */
export function designSchoolLine(countryCode: string | null | undefined): string | null {
  return schoolLine(DESIGN_SCHOOLS, "design", countryCode);
}

/** Short-video hook, pace and caption habits here; null when the country is unknown. */
export function videoSchoolLine(countryCode: string | null | undefined): string | null {
  return schoolLine(VIDEO_SCHOOLS, "video", countryCode);
}
