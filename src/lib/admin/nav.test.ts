import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ADMIN_NAV, locate, searchPages, visibleSections } from "./nav";
import { ADMIN_ROLE_KEYS, ROLE_PRESETS } from "./permissions";

const tabs = ADMIN_NAV.flatMap((section) => section.tabs);
const CONSOLE = path.resolve(import.meta.dirname, "../../app/admin/(console)");

describe("the admin map", () => {
  it("stays short: seven sections, five tabs at most, no page twice", () => {
    expect(ADMIN_NAV).toHaveLength(7);
    for (const section of ADMIN_NAV) expect(section.tabs.length).toBeLessThanOrEqual(5);
    expect(new Set(tabs.map((tab) => tab.href)).size).toBe(tabs.length);
    expect(new Set(tabs.map((tab) => tab.id)).size).toBe(tabs.length);
  });

  it("points every tab at a page inside the console frame", () => {
    for (const tab of tabs) {
      const file = path.join(CONSOLE, tab.href.replace(/^\/admin\/?/, ""), "page.tsx");
      expect(existsSync(file), tab.href).toBe(true);
    }
  });

  it("shows every role only what it may open, and never an empty section", () => {
    for (const key of ADMIN_ROLE_KEYS) {
      const granted = ROLE_PRESETS[key].permissions;
      const sections = visibleSections(granted);
      expect(sections.length, key).toBeGreaterThan(0);
      for (const section of sections) {
        expect(section.tabs.length).toBeGreaterThan(0);
        for (const tab of section.tabs) expect(granted).toContain(tab.permission);
      }
    }
    expect(visibleSections([])).toEqual([]);
    expect(visibleSections(ROLE_PRESETS.super_admin.permissions)).toEqual(ADMIN_NAV);
  });
});

describe("locate", () => {
  it("lights the tab of a page and of the pages inside it", () => {
    expect(locate("/admin")).toEqual({ section: "home", tab: "overview" });
    expect(locate("/admin/billing")).toEqual({ section: "money", tab: "billing" });
    expect(locate("/admin/workspaces/abc")).toEqual({ section: "customers", tab: "workspaces" });
  });

  it("keeps a customer's page and a support view under Customers", () => {
    expect(locate("/admin/users/abc")).toEqual({ section: "customers", tab: "people" });
    expect(locate("/admin/view/abc")).toEqual({ section: "customers", tab: "workspaces" });
  });

  it("falls back to Home, and doesn't match half a word", () => {
    expect(locate("/admin/nowhere")).toEqual({ section: "home", tab: "overview" });
    expect(locate("/admin/aircraft")).toEqual({ section: "home", tab: "overview" });
  });
});

describe("searchPages", () => {
  it("finds a page by its name first, then by what it is for", () => {
    expect(searchPages(ADMIN_NAV, "aud")[0]?.id).toBe("audit");
    expect(searchPages(ADMIN_NAV, "retention").map((tab) => tab.id)).toEqual(["growth"]);
    expect(searchPages(ADMIN_NAV, "zzz")).toEqual([]);
  });

  it("only searches the pages it is given", () => {
    const analyst = visibleSections(ROLE_PRESETS.analyst.permissions);
    expect(searchPages(analyst, "admin team")).toEqual([]);
  });
});
