import { describe, expect, it } from "vitest";
import { HOME_DEFAULT, isDefaultLayout, listed, moveSection, normalizeLayout, resetListed, sameLayout, sameListed, showSection, visibleIn } from "./homeLayout";

describe("normalizeLayout", () => {
  it("is the default with nothing stored, or with something that is not a layout", () => {
    expect(normalizeLayout(null)).toEqual(HOME_DEFAULT);
    expect(normalizeLayout(undefined)).toEqual(HOME_DEFAULT);
    expect(normalizeLayout("monitors")).toEqual(HOME_DEFAULT);
    expect(normalizeLayout({ order: "nope", hidden: 3 })).toEqual(HOME_DEFAULT);
  });

  it("drops unknown keys and puts back sections added since the save, in their default place", () => {
    const l = normalizeLayout({ order: ["energy", "journal", "nope", "activities"], hidden: ["coach", "nope", 7] });
    expect(l.order).toHaveLength(HOME_DEFAULT.order.length);
    expect(l.hidden).toEqual(["coach"]);
    // The saved My Day order survives; "day" and "tonight" come back next to their default neighbours.
    expect(visibleIn(l, "day")).toEqual(["day", "energy", "journal", "activities", "tonight"]);
  });

  it("keeps every section in its own area whatever the stored order", () => {
    const l = normalizeLayout({ order: ["week", ...HOME_DEFAULT.order.filter((k) => k !== "week")], hidden: [] });
    expect(visibleIn(l, "top")).toEqual(["heartRate", "monitors", "coach"]);
    expect(visibleIn(l, "side")).toEqual(["week", "dashboard", "strainRecovery"]);
  });

  it("drops a key listed twice", () => {
    const l = normalizeLayout({ order: ["coach", "coach", "monitors"], hidden: ["week", "week"] });
    expect(new Set(l.order).size).toBe(l.order.length);
    expect(l.hidden).toEqual(["week"]);
  });

  it("compares layouts ignoring the order of hidden keys", () => {
    expect(sameLayout({ ...HOME_DEFAULT, hidden: ["coach", "week"] }, { ...HOME_DEFAULT, hidden: ["week", "coach"] })).toBe(true);
    expect(isDefaultLayout(normalizeLayout({ order: [], hidden: [] }))).toBe(true);
  });
});

describe("moveSection and showSection", () => {
  it("moves only within the area and stops at its ends", () => {
    const down = moveSection(HOME_DEFAULT, "day", 1);
    expect(visibleIn(down, "day")).toEqual(["activities", "day", "tonight", "journal", "energy"]);
    expect(moveSection(HOME_DEFAULT, "day", -1)).toBe(HOME_DEFAULT);
    expect(moveSection(HOME_DEFAULT, "coach", 1)).toBe(HOME_DEFAULT);
    expect(visibleIn(moveSection(HOME_DEFAULT, "week", -1), "side")).toEqual(["dashboard", "week", "strainRecovery"]);
  });

  it("steps over sections the page does not list, so a move never swaps with an invisible row", () => {
    const day = ["day", "activities", "tonight", "journal", "energy"];
    const inDay = (l: typeof HOME_DEFAULT) => l.order.filter((k) => day.includes(k));
    // Energy up with the journal's card unlisted swaps with Tonight, the row above it that the person can see. Without
    // the skip it would swap with the journal's card, and the tap would look like it did nothing.
    expect(inDay(moveSection(HOME_DEFAULT, "energy", -1, ["journal"]))).toEqual(["day", "activities", "energy", "journal", "tonight"]);
    expect(inDay(moveSection(HOME_DEFAULT, "energy", -1))).toEqual(["day", "activities", "tonight", "energy", "journal"]);
    // Tonight down steps over it the same way.
    expect(inDay(moveSection(HOME_DEFAULT, "tonight", 1, ["journal"]))).toEqual(["day", "activities", "energy", "journal", "tonight"]);
    // At the end of what is listed it stays put, though a skipped section lies beyond.
    expect(moveSection(HOME_DEFAULT, "energy", 1, ["journal"])).toBe(HOME_DEFAULT);
  });

  it("hides and shows a section once", () => {
    const hidden = showSection(showSection(HOME_DEFAULT, "energy", false), "energy", false);
    expect(hidden.hidden).toEqual(["energy"]);
    expect(visibleIn(hidden, "day")).not.toContain("energy");
    expect(showSection(hidden, "energy", true).hidden).toEqual([]);
  });
});

describe("a page that does not list the journal's card", () => {
  const skip = ["journal"] as const;

  it("leaves the unlisted section out of what it compares and counts", () => {
    const hiddenJournal = showSection(HOME_DEFAULT, "journal", false);
    expect(sameLayout(hiddenJournal, HOME_DEFAULT)).toBe(false);
    // Only the unlisted card differs, so on that page the layouts are the same and Reset has nothing to do.
    expect(sameListed(hiddenJournal, HOME_DEFAULT, skip)).toBe(true);
    expect(listed(hiddenJournal, skip).order).not.toContain("journal");
    expect(listed(hiddenJournal, skip).hidden).toEqual([]);
  });

  it("resets what the page lists and keeps the choice made for the unlisted card", () => {
    const arranged = showSection(showSection(moveSection(HOME_DEFAULT, "day", 1), "energy", false), "journal", false);
    const reset = resetListed(arranged, skip);
    expect(reset.order).toEqual(HOME_DEFAULT.order);
    expect(reset.hidden).toEqual(["journal"]);
    expect(sameListed(reset, HOME_DEFAULT, skip)).toBe(true);
    // Not hidden before, not hidden after.
    expect(resetListed(showSection(HOME_DEFAULT, "energy", false), skip).hidden).toEqual([]);
  });

  it("is the plain default when nothing is skipped", () => {
    expect(resetListed(showSection(HOME_DEFAULT, "energy", false), [])).toEqual(HOME_DEFAULT);
  });
});
