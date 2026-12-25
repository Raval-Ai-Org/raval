import { describe, expect, it } from "vitest";
import { CUSTOM_STYLE, type PictureStyleId } from "@/lib/brand-look/picture-styles";
import {
  FIRST_ROUND_PAIRS,
  GAME_STYLES,
  chooseStyle,
  gameProgress,
  gameStyles,
  startStyleGame,
  type StyleGame,
} from "./style-game";

const SUITED: PictureStyleId[] = ["bold-poster", "product-hero", "clean-type", "big-idea"];

function play(game: StyleGame, pick: (g: StyleGame) => PictureStyleId | null) {
  let g = game;
  let last = -1;
  for (let i = 0; i < 40 && g.round !== "done"; i++) {
    expect(gameProgress(g)).toBeGreaterThan(last);
    last = gameProgress(g);
    g = chooseStyle(g, pick(g));
  }
  expect(g.round).toBe("done");
  expect(gameProgress(g)).toBe(1);
  return g;
}

describe("this or that", () => {
  it("shows every style once, the suited ones included, and never Custom", () => {
    for (let seed = 1; seed < 40; seed++) {
      const g = startStyleGame(SUITED, seed);
      const shown = g.pairs.flat();
      expect(g.pairs).toHaveLength(FIRST_ROUND_PAIRS);
      expect(new Set(shown).size).toBe(shown.length);
      expect(shown).not.toContain(CUSTOM_STYLE);
      for (const id of SUITED) expect(shown).toContain(id);
      for (const pair of g.pairs) expect(pair.every((id) => SUITED.includes(id))).toBe(false);
    }
  });

  it("ends with three styles the person picked", () => {
    const g = play(startStyleGame(SUITED, 7), (s) => s.pairs[s.index][0]);
    expect(gameStyles(g)).toHaveLength(GAME_STYLES);
    for (const id of gameStyles(g)) expect(g.first).toContain(id);
  });

  it("keeps an odd winner and skips the final when three or fewer won", () => {
    let n = 0;
    const five = play(startStyleGame(SUITED, 3), (s) =>
      s.round === "first" && n++ === 0 ? null : s.pairs[s.index][1],
    );
    expect(five.first).toHaveLength(5);
    expect(gameStyles(five)).toHaveLength(3);
    let m = 0;
    const two = play(startStyleGame(SUITED, 3), (s) => (m++ < 2 ? s.pairs[s.index][0] : null));
    expect(gameStyles(two)).toHaveLength(2);
  });

  it("invents nothing when nothing was liked, and ignores a style not on screen", () => {
    expect(gameStyles(play(startStyleGame([], 5), () => null))).toEqual([]);
    const g = startStyleGame(SUITED, 5);
    expect(chooseStyle(g, "custom").first).toEqual([]);
  });
});
