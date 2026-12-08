import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { brandCountry } from "./skill-lines.server";

const ctx = (over: Record<string, unknown>) => ({ website: null, style: null, ...over }) as never;

describe("brandCountry", () => {
  it("takes the person's Main market over the site's domain", () => {
    expect(
      brandCountry({ ctx: ctx({ chosenCountry: "SA", website: "https://shop.example.co.uk" }) }),
    ).toBe("SA");
  });

  it("reads the domain when nothing was chosen", () => {
    expect(brandCountry({ ctx: ctx({ website: "https://shop.example.ae" }) })).toBe("AE");
  });

  it("lets the caller's code win", () => {
    expect(brandCountry({ ctx: ctx({ chosenCountry: "SA" }), country: "PK" })).toBe("PK");
  });
});
