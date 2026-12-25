import { describe, expect, it } from "vitest";
import { brandReport, piecesFrom, type CheckRow } from "./report";

const now = new Date("2026-12-25T12:00:00Z");
const SUBJECTS = [
  "Our bakers start at four so the crust is ready before school",
  "Rain ruins leather unless you wax it twice each autumn",
  "Meet Amina who paints every mug by hand in Lahore",
  "Parking behind the shop is free on Sundays from now",
  "We tested nine kettles and kept only the quiet one",
  "Your grandmother was right about storing onions in the dark",
  "Friday orders leave the warehouse before lunch without exception",
  "A good knife needs one stone and ten slow strokes",
  "Students asked for smaller notebooks and here they finally are",
  "The oldest chair in our studio still seats eight people",
  "Coffee tastes flat when the water has no minerals inside",
  "Winter tyres matter most on dry and freezing motorway mornings",
];
const row = (i: number, over: Partial<CheckRow> = {}): CheckRow => ({
  id: `c${i}`,
  title: `Piece ${i}`,
  body: SUBJECTS[i % SUBJECTS.length],
  kind: "social",
  channel: "linkedin",
  status: "pending",
  created_at: new Date(now.getTime() - i * 3_600_000).toISOString(),
  studio_type: "image",
  group_id: `g${i}`,
  studio_state: "ready",
  ...over,
});
const rows = (n: number, over: (i: number) => Partial<CheckRow> = () => ({})) =>
  Array.from({ length: n }, (_, i) => row(i, over(i)));

const report = (list: CheckRow[], over: Partial<Parameters<typeof brandReport>[0]> = {}) =>
  brandReport({
    pieces: piecesFrom(list, now),
    look: { writing: {} },
    styleScores: [],
    reusedGroups: new Set(),
    hasWebsite: true,
    chosenFormats: [],
    ...over,
  });
const codes = (r: ReturnType<typeof report>) => r.findings.map((f) => f.code);

describe("which pieces are read", () => {
  it("counts one post on four networks as one piece", () => {
    const four = ["linkedin", "x", "facebook", "instagram"].map((channel, i) =>
      row(0, { id: `n${i}`, channel }),
    );
    expect(piecesFrom(four, now)).toHaveLength(1);
    expect(report([...four, ...rows(6).slice(1)]).findings).toEqual([]);
  });

  it("skips rejected, unfinished, old and non-Studio rows", () => {
    const skipped = [
      row(1, { status: "rejected" }),
      row(2, { studio_state: "generating" }),
      row(3, { studio_state: "failed" }),
      row(4, { created_at: "2026-09-01T00:00:00Z" }),
    ];
    expect(piecesFrom(skipped, now)).toEqual([]);
    expect(piecesFrom(rows(40), now)).toHaveLength(30);
  });
});

describe("brandReport", () => {
  it("claims nothing from fewer than five pieces", () => {
    const same = rows(4, () => ({ body: SUBJECTS[0] }));
    expect(report(same)).toEqual({ checked: 4, enough: false, findings: [] });
  });

  it("finds nothing in varied pieces", () => {
    expect(report(rows(12))).toEqual({ checked: 12, enough: true, findings: [] });
  });

  it("finds repeats, but not a piece made from another on purpose", () => {
    const list = rows(6, (i) => (i === 5 ? { body: SUBJECTS[0] } : {}));
    expect(report(list).findings).toMatchObject([
      { code: "same_copy", items: [{ id: "c0" }, { id: "c5" }] },
    ]);
    expect(report(list, { reusedGroups: new Set(["g5"]) }).findings).toEqual([]);
    const opening = rows(6, (i) =>
      i < 2
        ? { body: `Three quiet habits that save mornings\n\n${SUBJECTS[i]} ${SUBJECTS[i + 6]}` }
        : {},
    );
    expect(codes(report(opening))).toEqual(["same_opening"]);
  });

  it("reports a layout from four of the last eight, not three", () => {
    const layout = (n: number) => rows(9, (i) => ({ layout: i < n ? "diorama" : `l${i}` }));
    expect(codes(report(layout(4)))).toEqual(["same_layout"]);
    expect(codes(report(layout(3)))).toEqual([]);
  });

  it("reports a low look score only from five pictures", () => {
    const scores = (n: number, score: number) =>
      Array.from({ length: n }, (_, i) => ({ groupId: `g${i}`, score }));
    expect(codes(report(rows(6), { styleScores: scores(5, 4) }))).toEqual(["off_look"]);
    expect(codes(report(rows(6), { styleScores: scores(4, 4) }))).toEqual([]);
    expect(codes(report(rows(6), { styleScores: scores(5, 6) }))).toEqual([]);
  });

  it("reports missing links only for selling posts where links work", () => {
    const selling = (over: Partial<CheckRow>) =>
      rows(6, (i) => (i < 3 ? { goal: "offer", ...over } : {}));
    expect(codes(report(selling({})))).toEqual(["no_link"]);
    expect(codes(report(selling({ channel: "instagram" })))).toEqual([]);
    expect(codes(report(selling({ studio_type: "ad" })))).toEqual([]);
    expect(codes(report(selling({}), { hasWebsite: false }))).toEqual([]);
    const linked = rows(6, (i) => ({
      goal: "offer",
      body: `${SUBJECTS[i]} https://mellox.ai/l/a${i}`,
    }));
    expect(codes(report(linked))).toEqual([]);
  });

  it("reports a missing format only when a person chose it", () => {
    expect(codes(report(rows(12)))).toEqual([]);
    const gap = report(rows(12), { chosenFormats: ["social", "image", "carousel"] });
    expect(gap.findings).toMatchObject([{ code: "format_gap", items: [] }]);
    expect(gap.findings[0].message).toContain("Carousel");
    expect(gap.findings[0].message).not.toContain("Social");
  });

  it("reads the words on slides against the brand's list", () => {
    const list = rows(6, (i) => (i === 2 ? { slides: [{ heading: "Cheap thrills" }] } : {}));
    const found = report(list, { look: { writing: { bannedWords: ["cheap"] } } });
    expect(found.findings).toMatchObject([{ code: "banned_word", items: [{ id: "c2" }] }]);
  });
});
