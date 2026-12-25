import { describe, expect, it } from "vitest";
import { finishEngageReply, sendableReply } from "./reply";
import { DM_WINDOW_MS, fbCommentRows, hasComments, igCommentRows, readConversation } from "./sync";

const NOW = Date.parse("2026-11-25T12:00:00Z");

describe("finishEngageReply", () => {
  it("drops a sentence with a figure the brand never gave", () => {
    const out = finishEngageReply("Thanks so much! We ship in 2 days. Come say hi.", {
      platform: "instagram",
      brandDomain: "mellox.ai",
      facts: "We make marketing posts.",
    });
    expect(out.text).not.toContain("2 days");
    expect(out.removed).toBe(1);
  });

  it("keeps the brand's own link and removes others", () => {
    const out = finishEngageReply("See https://mellox.ai/pricing or https://evil.example/x", {
      platform: "facebook",
      brandDomain: "mellox.ai",
      facts: "",
    });
    expect(out.text).toContain("https://mellox.ai/pricing");
    expect(out.text).not.toContain("evil.example");
  });

  it("strips wrapping quotes", () => {
    expect(
      finishEngageReply('"Thank you!"', { platform: "instagram", brandDomain: null, facts: "" })
        .text,
    ).toBe("Thank you!");
  });
});

describe("links and figures in a reply nobody reads first", () => {
  const finish = (draft: string, facts = "") =>
    finishEngageReply(draft, { platform: "instagram", brandDomain: "mellox.ai", facts });

  it("counts an address without http as a link", () => {
    for (const line of [
      "Visit evil.com/deal now",
      "Visit WWW.EVIL.COM",
      "Visit HTTPS://evil.com/x",
      "Write to help@evil.com",
      "See mellox.ai.evil.com",
    ]) {
      const out = finish(line);
      expect(out.foreignLinks, line).toBe(1);
      expect(out.text.toLowerCase()).not.toContain("evil");
    }
  });

  it("keeps the brand's own address, an address the team gave, and names", () => {
    for (const line of [
      "It's on mellox.ai/pricing.",
      "See https://www.mellox.ai/a.b/c",
      "Write to team@mellox.ai",
      "Thank you @sara.khan!",
      "Thanks... see you at 9.30am",
    ])
      expect(finish(line, "Open 9.30"), line).toMatchObject({ text: line, foreignLinks: 0 });
    expect(finish("Mail bloom@gmail.com", "Orders: bloom@gmail.com.").foreignLinks).toBe(0);
  });

  it("keeps the words but still counts what may be a missing space", () => {
    expect(finish("Thanks.We love it")).toMatchObject({
      text: "Thanks.We love it",
      foreignLinks: 1,
    });
  });

  it("reads figures in every digit script", () => {
    for (const price of ["۵۰۰۰", "٥٠٠٠", "५०००", "৫০০০", "૫૦૦૦", "５０００", "၅၀၀၀"]) {
      expect(finish(`Price ${price}`).removed, price).toBe(1);
      expect(finish(`Price ${price}`, "Rs 5,000").removed, price).toBe(0);
    }
    expect(finish("٩٠٪ off").removed).toBe(1);
  });
});

describe("sendableReply", () => {
  it("refuses blank, too long and foreign links", () => {
    expect(sendableReply("  ", "instagram", null).ok).toBe(false);
    expect(sendableReply("a".repeat(2_201), "instagram", null).ok).toBe(false);
    expect(sendableReply("look https://other.com", "facebook", "mellox.ai").ok).toBe(false);
    expect(sendableReply("Thanks! https://www.mellox.ai", "facebook", "mellox.ai")).toEqual({
      ok: true,
      text: "Thanks! https://www.mellox.ai",
    });
  });
});

describe("comment rows", () => {
  it("keeps other people's recent Instagram comments only", () => {
    const rows = igCommentRows(
      { id: "1790", caption: "New drop", permalink: "https://www.instagram.com/p/x/" },
      [
        { id: "1", text: "Love it", timestamp: "2026-11-24T10:00:00+0000", username: "fan" },
        { id: "2", text: "Our post", timestamp: "2026-11-24T10:00:00+0000", username: "Brand" },
        {
          id: "3",
          text: "Answered",
          timestamp: "2026-11-24T10:00:00+0000",
          username: "fan2",
          replies: { data: [{ id: "4", username: "brand" }] },
        },
        { id: "5", text: "Old", timestamp: "2026-09-01T10:00:00+0000", username: "fan3" },
        { id: "6", text: "", timestamp: "2026-11-24T10:00:00+0000", username: "fan4" },
      ],
      { igUserId: "999", igUsername: "brand" },
      NOW,
    );
    expect(rows.map((r) => r.external_id)).toEqual(["1"]);
    expect(rows[0]).toMatchObject({ platform: "instagram", author_name: "fan", post_id: "1790" });
  });

  it("skips the Page's own Facebook comments and ones it answered", () => {
    const rows = fbCommentRows(
      { id: "10_20", message: "Hello", permalink_url: "http://insecure.example" },
      [
        {
          id: "20_1",
          message: "Price?",
          created_time: "2026-11-25T09:00:00+0000",
          from: { id: "7", name: "Ann" },
        },
        { id: "20_2", message: "Us", created_time: "2026-11-25T09:00:00+0000", from: { id: "10" } },
        {
          id: "20_3",
          message: "Done",
          created_time: "2026-11-25T09:00:00+0000",
          comments: { data: [{ id: "20_4", from: { id: "10" } }] },
        },
      ],
      { pageId: "10" },
      NOW,
    );
    expect(rows.map((r) => r.external_id)).toEqual(["20_1"]);
    expect(rows[0].post_permalink).toBeNull();
    expect(rows[0].author_name).toBe("Ann");
  });
});

describe("readConversation (DMs)", () => {
  const now = Date.parse("2026-11-27T12:00:00Z");
  const at = (min: number) => new Date(now - min * 60_000).toISOString();
  const page = "111";
  const conv = (messages: { id: string; message?: string; from: string; min: number }[]) => ({
    id: "t_abc123",
    messages: {
      data: messages.map((m) => ({
        id: m.id,
        message: m.message,
        created_time: at(m.min),
        from: { id: m.from, name: m.from === page ? "Brand" : "Ayesha" },
      })),
    },
  });

  it("joins every message since the brand's last reply into one row to answer", () => {
    const r = readConversation(
      "facebook",
      conv([
        { id: "m_3", message: "and do you deliver to Lahore?", from: "222", min: 1 },
        { id: "m_2", message: "Hi, how much is the cold brew?", from: "222", min: 2 },
        { id: "m_1", message: "Thanks!", from: page, min: 60 },
      ]),
      [page],
      now,
    );
    expect(r.kind).toBe("waiting");
    if (r.kind !== "waiting") return;
    expect(r.row.external_id).toBe("m_3");
    expect(r.row.sender_id).toBe("222");
    expect(r.row.post_id).toBe("t_abc123");
    expect(r.row.body).toBe("Hi, how much is the cold brew?\nand do you deliver to Lahore?");
  });

  it("knows the brand answered last (also from Meta's own app)", () => {
    const r = readConversation(
      "instagram",
      conv([
        { id: "m_2", message: "Yes we do!", from: page, min: 1 },
        { id: "m_1", message: "Open today?", from: "222", min: 5 },
      ]),
      [page],
      now,
    );
    expect(r).toMatchObject({ kind: "answered", conversationId: "t_abc123", text: "Yes we do!" });
  });

  it("leaves a message older than Meta's 24-hour window alone", () => {
    const old = DM_WINDOW_MS / 60_000 + 5;
    expect(
      readConversation(
        "facebook",
        conv([{ id: "m_1", message: "hi", from: "222", min: old }]),
        [page],
        now,
      ).kind,
    ).toBe("none");
  });

  it("names a photo without words instead of dropping it", () => {
    const r = readConversation(
      "instagram",
      conv([{ id: "m_1", from: "222", min: 1 }]),
      [page],
      now,
    );
    expect(r.kind === "waiting" && r.row.body).toMatch(/photo/);
  });
});

describe("hasComments", () => {
  it("skips only a stated zero", () => {
    expect(hasComments(0)).toBe(false);
    expect(hasComments(3)).toBe(true);
    expect(hasComments(undefined)).toBe(true);
  });
});
