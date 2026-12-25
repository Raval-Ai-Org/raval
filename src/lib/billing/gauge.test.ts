import { describe, expect, it } from "vitest";
import { cr } from "./catalog";
import { gaugeView } from "./gauge";

const wallet = (left: number, month = 500) => ({
  credits: cr(left),
  allowance: cr(month),
  shown: left,
  fill: Math.min(1, left / month),
  tone: left <= 0 ? ("empty" as const) : left / month <= 0.2 ? ("low" as const) : ("ok" as const),
});

describe("the credits gauge", () => {
  it("Mox's mood follows what is left", () => {
    expect(gaugeView(wallet(480)).mood).toBe("full");
    expect(gaugeView(wallet(250)).mood).toBe("calm");
    expect(gaugeView(wallet(60)).mood).toBe("low");
    expect(gaugeView(wallet(0)).mood).toBe("empty");
  });

  it("says how much of the month is left, and never 'of 500' with more than that", () => {
    expect(gaugeView(wallet(250)).line).toBe("of 500 credits");
    expect(gaugeView(wallet(620)).line).toBe("credits left");
    expect(gaugeView(wallet(0)).line).toBe("Get more credits");
  });

  it("a price shows what stays", () => {
    const v = gaugeView({ ...wallet(250), preview: { credits: cr(50), label: "50 credits" } });
    expect(v).toMatchObject({ mood: "wow", cost: "50 credits", line: "200 left after" });
    expect(v.fill).toBeCloseTo(0.4);
    expect(v.takeTo).toBeCloseTo(0.5);
  });

  it("a small price from a large balance leaves the ring full", () => {
    const v = gaugeView({ ...wallet(900), preview: { credits: cr(50), label: "50 credits" } });
    expect(v.fill).toBe(1);
  });

  it("a price over the balance worries Mox and says so", () => {
    const v = gaugeView({ ...wallet(5), preview: { credits: cr(50), label: "50 credits" } });
    expect(v).toMatchObject({ mood: "low", short: true, line: "Not enough credits" });
  });
});
