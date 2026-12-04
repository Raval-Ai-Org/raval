import { describe, expect, it } from "vitest";
import { qualityVerdict, scriptOf } from "./quality-ledger";

describe("scriptOf", () => {
  it("finds no script on a word-free picture", () => {
    expect(scriptOf("")).toBeNull();
    expect(scriptOf(null)).toBeNull();
    expect(scriptOf("50% — 2026!")).toBeNull();
  });

  it("reads Latin, including accents and Vietnamese", () => {
    expect(scriptOf("Big summer sale")).toBe("latin");
    expect(scriptOf("Café à la française")).toBe("latin");
    expect(scriptOf("Giảm giá cuối năm")).toBe("latin");
  });

  it("reads Arabic, Urdu and Persian as Arabic script", () => {
    expect(scriptOf("رمضان كريم")).toBe("arabic");
    expect(scriptOf("عید مبارک")).toBe("arabic");
    expect(scriptOf("خوش آمدید")).toBe("arabic");
  });

  it("counts a bilingual Arabic + English line as Arabic", () => {
    expect(scriptOf("Eid Mubarak عيد مبارك")).toBe("arabic");
  });

  it("keeps a Latin line with one foreign word Latin", () => {
    expect(scriptOf("Our new collection is here — قريبا in stores across the city today")).toBe(
      "latin",
    );
  });

  it("reads the other scripts", () => {
    expect(scriptOf("शुभ दीपावली")).toBe("devanagari");
    expect(scriptOf("শুভ নববর্ষ")).toBe("bengali");
    expect(scriptOf("இனிய பொங்கல்")).toBe("tamil");
    expect(scriptOf("สุขสันต์วันสงกรานต์")).toBe("thai");
    expect(scriptOf("새해 복 많이 받으세요")).toBe("hangul");
    expect(scriptOf("明けましておめでとう")).toBe("cjk");
    expect(scriptOf("新年快乐")).toBe("cjk");
    expect(scriptOf("С Новым годом")).toBe("cyrillic");
    expect(scriptOf("Καλά Χριστούγεννα")).toBe("greek");
    expect(scriptOf("חג שמח")).toBe("hebrew");
  });
});

describe("qualityVerdict", () => {
  it("calls hard defects and quick revisions bad", () => {
    expect(qualityVerdict({ score: 9, hard: true, reviewed: true })).toBe("bad");
    expect(qualityVerdict({ score: 8, hard: false, reviewed: true, quickRedo: true })).toBe("bad");
    expect(qualityVerdict({ score: 8, hard: false, reviewed: true, less: true })).toBe("bad");
    expect(qualityVerdict({ score: 5, hard: false, reviewed: true })).toBe("bad");
  });

  it("separates weak from good at 7", () => {
    expect(qualityVerdict({ score: 6.5, hard: false, reviewed: true })).toBe("weak");
    expect(qualityVerdict({ score: 7, hard: false, reviewed: true })).toBe("good");
  });

  it("never calls an unreviewed picture good", () => {
    expect(qualityVerdict({ score: null, hard: false, reviewed: false })).toBe("unreviewed");
    expect(qualityVerdict({ score: null, hard: false, reviewed: true })).toBe("good");
  });
});
