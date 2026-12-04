// moment-dates.ts — the calendar maths behind the moments calendar (Round 10).
//
// Every date is computed for any year, so the calendar never runs out:
// - Hijri dates through Intl's Umm al-Qura calendar (Saudi Arabia's official
//   one). Real dates follow the moon sighting and can differ by a day; the
//   moments that people plan around carry a lead time, so that is fine.
// - Lunar New Year, Mid-Autumn, Qixi and Dragon Boat through Intl's Chinese
//   calendar, Chuseok and Seollal through the Korean one. ICU misplaces a new
//   moon that falls a few minutes from midnight in Beijing, so the published
//   Lunar New Year dates to 2035 are tabled (checked in moments.test.ts).
// - Hanukkah through Intl's Hebrew calendar.
// - Western and Orthodox Easter by the Computus.
// - Hindu festivals (Diwali, Holi, Navratri, Onam) as a table to 2035, worked
//   out from new and full moons in India (Meeus) and checked against the
//   published dates for 2026-2028. Past the table they have no date.
// Pure and browser-safe. A runtime without these Intl calendars gives no date
// (never a wrong one).

export function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function ymd(year: number, month: number, day: number): string {
  return iso(new Date(Date.UTC(year, month - 1, day)));
}

export function plusDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return iso(d);
}

/** Nth weekday of a month (month 0-based, weekday 0 = Sunday). n = -1 → last. */
export function nthWeekday(year: number, month: number, weekday: number, n: number): string {
  if (n > 0) {
    const first = new Date(Date.UTC(year, month, 1));
    const offset = (weekday - first.getUTCDay() + 7) % 7;
    return iso(new Date(Date.UTC(year, month, 1 + offset + (n - 1) * 7)));
  }
  const last = new Date(Date.UTC(year, month + 1, 0));
  const offset = (last.getUTCDay() - weekday + 7) % 7;
  return iso(new Date(Date.UTC(year, month + 1, -offset)));
}

/** The first `weekday` on or after a date. */
export function weekdayOnOrAfter(date: string, weekday: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  return plusDays(date, (weekday - d.getUTCDay() + 7) % 7);
}

/** Western (Gregorian) Easter Sunday: the anonymous Gregorian Computus. */
export function easter(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return ymd(year, month, day);
}

/** Orthodox Easter Sunday (Julian Computus, shown on the Gregorian calendar; 1900-2099). */
export function orthodoxEaster(year: number): string {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  return plusDays(ymd(year, month, day), 13);
}

type Parts = { month: string; day: string };
const formatters = new Map<string, Intl.DateTimeFormat | null>();
function formatter(calendar: string, monthStyle: "numeric" | "long"): Intl.DateTimeFormat | null {
  const key = `${calendar}:${monthStyle}`;
  if (!formatters.has(key)) {
    try {
      const f = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, {
        month: monthStyle,
        day: "numeric",
        timeZone: "UTC",
      });
      // A runtime without the calendar silently falls back to Gregorian.
      formatters.set(key, f.resolvedOptions().calendar === calendar ? f : null);
    } catch {
      formatters.set(key, null);
    }
  }
  return formatters.get(key) ?? null;
}

const yearMaps = new Map<string, Map<string, string[]>>();
/** Every Gregorian day of `year`, indexed by its "month-day" in another calendar. */
function calendarYear(calendar: string, monthStyle: "numeric" | "long", year: number) {
  const key = `${calendar}:${monthStyle}:${year}`;
  const hit = yearMaps.get(key);
  if (hit) return hit;
  const map = new Map<string, string[]>();
  const f = formatter(calendar, monthStyle);
  if (f) {
    for (let t = Date.UTC(year, 0, 1); t < Date.UTC(year + 1, 0, 1); t += 86_400_000) {
      const parts: Partial<Parts> = {};
      for (const p of f.formatToParts(new Date(t))) {
        if (p.type === "month" || p.type === "day") parts[p.type] = p.value;
      }
      const k = `${parts.month}-${parts.day}`;
      map.set(k, [...(map.get(k) ?? []), iso(new Date(t))]);
    }
  }
  if (yearMaps.size > 120) yearMaps.clear();
  yearMaps.set(key, map);
  return map;
}

/** Gregorian dates in `year` that are day `day` of Hijri month `month` (Umm al-Qura). */
export function hijriDates(year: number, month: number, day: number): string[] {
  return calendarYear("islamic-umalqura", "numeric", year).get(`${month}-${day}`) ?? [];
}

/** Gregorian dates in `year` that are lunar `month`/`day` in the Chinese calendar. */
export function chineseDates(year: number, month: number, day: number): string[] {
  return calendarYear("chinese", "numeric", year).get(`${month}-${day}`) ?? [];
}

/** The same in the Korean (dangi) calendar. */
export function koreanDates(year: number, month: number, day: number): string[] {
  return calendarYear("dangi", "numeric", year).get(`${month}-${day}`) ?? [];
}

/** Gregorian dates in `year` for a Hebrew month (by English name) and day. */
export function hebrewDates(year: number, month: string, day: number): string[] {
  return calendarYear("hebrew", "long", year).get(`${month}-${day}`) ?? [];
}

/** Published Lunar New Year dates (ICU is a day off in 2027 and 2030). */
const LUNAR_NEW_YEAR: Record<number, string> = {
  2026: "2026-02-17",
  2027: "2027-02-06",
  2028: "2028-01-26",
  2029: "2029-02-13",
  2030: "2030-02-03",
  2031: "2031-01-23",
  2032: "2032-02-11",
  2033: "2033-01-31",
  2034: "2034-02-19",
  2035: "2035-02-08",
};

export function lunarNewYear(year: number): string[] {
  const known = LUNAR_NEW_YEAR[year];
  if (known) return [known];
  return chineseDates(year, 1, 1).filter((d) => d.slice(5, 7) <= "02");
}

const ZODIAC = [
  "Rat",
  "Ox",
  "Tiger",
  "Rabbit",
  "Dragon",
  "Snake",
  "Horse",
  "Goat",
  "Monkey",
  "Rooster",
  "Dog",
  "Pig",
] as const;

/** The zodiac animal of the lunar year that starts in `year` (2026 = Horse). */
export function zodiacAnimal(year: number): string {
  return ZODIAC[(((year - 2020) % 12) + 12) % 12];
}

/**
 * Hindu festival dates, worked out from the new and full moons as seen in
 * India (Meeus, ch. 49) with the amanta month rules, and checked against
 * the published dates for 2026-2028. Diwali is Lakshmi Puja; Navratri is the
 * first day of Sharad Navratri; Holi is the day of colours; Onam is
 * Thiruvonam.
 */
const HINDU: Record<"diwali" | "holi" | "navratri" | "onam", Record<number, string>> = {
  diwali: {
    2026: "2026-11-08",
    2027: "2027-10-29",
    2028: "2028-10-17",
    2029: "2029-11-05",
    2030: "2030-10-26",
    2031: "2031-11-14",
    2032: "2032-11-02",
    2033: "2033-10-22",
    2034: "2034-11-10",
    2035: "2035-10-30",
  },
  holi: {
    2026: "2026-03-04",
    2027: "2027-03-22",
    2028: "2028-03-11",
    2029: "2029-03-01",
    2030: "2030-03-20",
    2031: "2031-03-09",
    2032: "2032-03-27",
    2033: "2033-03-16",
    2034: "2034-03-05",
    2035: "2035-03-24",
  },
  navratri: {
    2026: "2026-10-11",
    2027: "2027-10-01",
    2028: "2028-09-19",
    2029: "2029-10-08",
    2030: "2030-09-28",
    2031: "2031-10-17",
    2032: "2032-10-05",
    2033: "2033-09-24",
    2034: "2034-10-13",
    2035: "2035-10-02",
  },
  onam: {
    2026: "2026-08-26",
    2027: "2027-09-14",
    2028: "2028-09-02",
    2029: "2029-08-22",
    2030: "2030-09-10",
    2031: "2031-08-30",
    2032: "2032-09-17",
    2033: "2033-09-07",
    2034: "2034-08-27",
    2035: "2035-09-15",
  },
};

export function hinduDate(festival: keyof typeof HINDU, year: number): string[] {
  const d = HINDU[festival][year];
  return d ? [d] : [];
}

/** The last year the Hindu table covers. */
export const HINDU_TABLE_UNTIL = 2035;
