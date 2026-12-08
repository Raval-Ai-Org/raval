import { describe, expect, it } from "vitest";
import { CAROUSEL_ARCS, carouselArcLine, pickCarouselArc } from "./carousel-arcs";

const brief = "Help people keep their houseplants alive in winter";

describe("carousel arcs", () => {
  it("has unique ids and whole short lines", () => {
    expect(CAROUSEL_ARCS).toHaveLength(20);
    expect(new Set(CAROUSEL_ARCS.map((a) => a.id)).size).toBe(20);
    for (const arc of CAROUSEL_ARCS) {
      const line = carouselArcLine(arc);
      expect(line.length).toBeLessThanOrEqual(300);
      expect(line.endsWith("…")).toBe(false);
    }
  });

  it("stays out of the way of a brief that sets its own structure", () => {
    for (const asked of [
      "A checklist for winter plant care",
      "5 tips for winter",
      "Slide 1: hello. Slide 2: bye",
      "Cover these:\n- light\n- water\n- soil",
      "We're hiring a barista",
    ]) {
      expect(pickCarouselArc({ brief: asked, slideCount: 6, seed: "a" })).toBeNull();
    }
  });

  it("never repeats the latest two and is stable per seed", () => {
    for (let i = 0; i < 60; i++) {
      const args = { brief, goal: "education" as const, slideCount: 6, seed: `s${i}` };
      const first = pickCarouselArc(args)!;
      expect(pickCarouselArc(args)!.id).toBe(first.id);
      const second = pickCarouselArc({ ...args, recent: [first.id] })!;
      const third = pickCarouselArc({ ...args, recent: [second.id, first.id] })!;
      expect(second.id).not.toBe(first.id);
      expect([first.id, second.id]).not.toContain(third.id);
    }
  });

  it("respects slide count, business kind and material", () => {
    for (let i = 0; i < 80; i++) {
      const arc = pickCarouselArc({ brief, slideCount: 3, seed: `k${i}`, kind: "product" })!;
      expect(arc.minSlides).toBe(3);
      expect(["mini-case", "before-process-after", "first-visit"]).not.toContain(arc.id);
    }
  });
});
