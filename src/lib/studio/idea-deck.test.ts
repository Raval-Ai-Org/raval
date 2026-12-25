import { describe, expect, it } from "vitest";
import type { StudioIdea } from "./ideas";
import { addIdeas, newDeck, swipe, swipeFromDrag, undoSwipe, unsave } from "./idea-deck";

const idea = (id: string, title = `Idea ${id}`): StudioIdea => ({
  id,
  type: "image",
  title,
  why: "",
  brief: "brief",
  platforms: ["instagram"],
  source: "pillar",
});

describe("idea deck", () => {
  it("hides ideas already saved or skipped, by id or title", () => {
    const deck = newDeck(
      [idea("a"), idea("b"), idea("c", "Skipped one")],
      [idea("a")],
      [{ id: "x", title: "skipped ONE" }],
    );
    expect(deck.queue.map((i) => i.id)).toEqual(["b"]);
  });

  it("saves right, skips left, and undoes the last swipe", () => {
    let deck = newDeck([idea("a"), idea("b"), idea("c")], [], []);
    deck = swipe(deck, "save");
    deck = swipe(deck, "skip");
    expect(deck.saved.map((i) => i.id)).toEqual(["a"]);
    expect(deck.skipped.map((i) => i.id)).toEqual(["b"]);
    expect(deck.queue.map((i) => i.id)).toEqual(["c"]);
    deck = undoSwipe(deck);
    expect(deck.queue.map((i) => i.id)).toEqual(["b", "c"]);
    expect(deck.skipped).toEqual([]);
    expect(undoSwipe(deck)).toBe(deck);
  });

  it("does nothing on an empty deck", () => {
    const deck = newDeck([], [], []);
    expect(swipe(deck, "save")).toBe(deck);
  });

  it("adds more ideas without repeats", () => {
    const [a, b, c] = [idea("a", "Tea"), idea("b", "Coffee"), idea("c", "Water")];
    let deck = swipe(newDeck([a, b], [], []), "skip");
    deck = addIdeas(deck, [a, b, c]);
    expect(deck.queue.map((i) => i.id)).toEqual(["b", "c"]);
    expect(unsave(swipe(deck, "save"), "b").saved).toEqual([]);
  });

  it("leaves out a new idea that rewords a saved, skipped or waiting one", () => {
    const deck = newDeck(
      [idea("q", "Meet the roofers behind your street")],
      [idea("s", "Five signs your roof needs work")],
      [{ id: "x", title: "How long should a gutter last" }],
    );
    const next = addIdeas(deck, [
      idea("1", "5 signs your roof needs work now"),
      idea("2", "How long a gutter should last"),
      idea("3", "The roofers behind your street"),
      idea("4", "What a loft check really covers"),
    ]);
    expect(next.queue.map((i) => i.id)).toEqual(["q", "4"]);
  });

  it("reads a drag as a swipe only past the distance or with speed", () => {
    expect(swipeFromDrag(150, 0)).toBe("save");
    expect(swipeFromDrag(-150, 0)).toBe("skip");
    expect(swipeFromDrag(40, 900)).toBe("save");
    expect(swipeFromDrag(40, 100)).toBeNull();
  });
});
