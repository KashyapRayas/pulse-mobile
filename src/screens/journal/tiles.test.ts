import { describe, expect, it } from "vitest";
import type { DayLogVM } from "@/queries/journalExtras";
import { logHref, tileText, tileValue } from "./tiles";

const vm = (over: Partial<DayLogVM> = {}): DayLogVM => ({
  kinds: [],
  day: "2026-10-02",
  today: "2026-10-02",
  timeZone: "Asia/Kolkata",
  water: { total: 0 },
  food: { kcal: null },
  body: { latest: null },
  spo2: null,
  moods: [],
  symptoms: [],
  week: [],
  ...over,
});

describe("tileText: what the Journal's tiles and the Log page's rows both say", () => {
  it("names a kind, gives the day's figure, and says the same in the sentence a screen reader hears", () => {
    const t = tileText("water", vm({ water: { total: 1250 } }), false);
    expect(t.label).toBe("Water");
    // The formatter keeps the number and its unit together with a no-break space; the words are what is held here.
    const plain = (x: string | undefined) => x?.replace(/\s/g, " ");
    expect(plain(t.figure?.value)).toBe("1,250 ml");
    expect(plain(t.aria)).toBe("Water, 1,250 ml. Log water");
  });

  it("offers to log when nothing is logged yet", () => {
    const t = tileText("spo2", vm(), false);
    expect(t.figure).toBeNull();
    expect(t.aria).toBe("Log blood oxygen");
  });

  it("uses the short names on the tiles, which are 112 px wide, and the full ones on the page's rows", () => {
    expect(tileText("spo2", vm(), true).label).toBe("SpO₂");
    expect(tileText("spo2", vm(), false).label).toBe("Blood oxygen");
    expect(tileText("ovulation", vm(), true).label).toBe("Ovulation");
    expect(tileText("ovulation", vm(), false).label).toBe("Ovulation test");
    // The rest have one name.
    expect(tileText("water", vm(), true).label).toBe(tileText("water", vm(), false).label);
  });

  it("dates a weight that is not from the day shown", () => {
    const t = tileText("weight", vm({ body: { latest: { kg: 71.4, day: "2026-09-30" } } }), false);
    expect(t.figure?.sub).toBeTruthy();
    expect(t.aria).toContain(t.figure!.sub!);
    // Today's weight needs no date.
    expect(tileValue("weight", vm({ body: { latest: { kg: 71.4, day: "2026-10-02" } } }))?.sub).toBeUndefined();
  });

  it("counts symptoms, and says None when there are no calories, rather than a zero", () => {
    expect(tileValue("food", vm())?.value).toBe("None");
    expect(tileValue("food", vm({ food: { kcal: 1840 } }))?.value.replace(/\s/g, " ")).toBe("1,840 kcal");
    expect(tileValue("symptoms", vm())?.value).toBe("None");
  });
});

describe("logHref", () => {
  it("opens a kind's sheet over the day shown, and leaves the day out for today", () => {
    expect(logHref("water", { day: "2026-10-02", today: "2026-10-02" })).toBe("/log?kind=water");
    expect(logHref("mood", { day: "2026-09-28", today: "2026-10-02" })).toBe("/log?kind=mood&d=2026-09-28");
  });

  it("sends food to the food sheet, which is Nutrition's", () => {
    expect(logHref("food", { day: "2026-10-02", today: "2026-10-02" })).toBe("/food");
    expect(logHref("food", { day: "2026-09-28", today: "2026-10-02" })).toBe("/food?d=2026-09-28");
  });
});
