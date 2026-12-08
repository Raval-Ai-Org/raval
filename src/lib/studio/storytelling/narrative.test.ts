import { describe, expect, it } from "vitest";
import { carouselNarrativeIssues } from "./narrative";

const good = [
  [
    { title: "Why do your basil leaves turn yellow?", body: "Three causes, one fix" },
    { title: "Too much water", body: "Roots sit wet and stop breathing" },
    { title: "Too little light", body: "Basil wants six hours by a bright window" },
    { title: "Water when the top inch is dry", body: "Do you have a sunny sill? Start there." },
  ],
  [
    { title: "A kitchen refit, day by day" },
    { title: "Day 1", body: "We strip out the old units and check every pipe behind the wall" },
    { title: "Day 2", body: "We strip out the old units and check every pipe behind the wall" },
    { title: "Book your survey", body: "We measure, you decide" },
  ],
  [
    { title: "كيف تحافظ على نباتاتك؟", body: "ثلاث خطوات" },
    { title: "الماء", body: "اسق عندما تجف التربة" },
    { title: "الضوء", body: "ضعها قرب النافذة" },
    { title: "ابدأ اليوم", body: "احفظ هذا المنشور" },
  ],
  [
    { title: "冬の植物の守り方" },
    { title: "水", body: "土の表面が乾いたら水をあげます" },
    { title: "光", body: "明るい窓の近くに置きます" },
    { title: "今日から始めましょう" },
  ],
  [
    { title: "Meet the team" },
    { title: "Ana", body: "Bakes" },
    { title: "Thanks for reading", body: "Come in Saturday and taste the rye" },
  ],
];

describe("carousel narrative", () => {
  it("raises nothing on good carousels in several scripts", () => {
    for (const slides of good) expect(carouselNarrativeIssues(slides)).toEqual([]);
  });

  it("finds two slides saying the same thing", () => {
    const same = "Water your basil only when the top inch of soil feels dry";
    expect(
      carouselNarrativeIssues([
        { title: "Basil" },
        { body: same },
        { body: `${same}.` },
        { title: "Save this" },
      ]),
    ).toEqual(["Slides 2 and 3 say the same thing."]);
  });

  it("finds a last slide that pays nothing off", () => {
    const start = [{ title: "Why do leaves turn yellow?" }, { title: "Water" }];
    for (const close of [
      {},
      { title: "Follow for more!" },
      { title: "Why do leaves turn yellow?" },
      { title: "What about yours?" },
    ]) {
      expect(carouselNarrativeIssues([...start, close])).toHaveLength(1);
    }
  });
});
