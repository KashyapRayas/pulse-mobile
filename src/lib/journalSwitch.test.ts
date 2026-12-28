import { beforeEach, describe, expect, it, vi } from "vitest";

// The phone's storage, as a map.
const store = new Map<string, string>();
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => void store.set(k, v),
    removeItem: async (k: string) => void store.delete(k),
  },
}));
const { hideJournal, JOURNAL_HIDDEN_KEY, journalFrom, readJournal, writeJournal } = await import("./journalSwitch");

beforeEach(() => store.clear());

describe("journalFrom", () => {
  it("shows the journal unless the stored value says it was hidden", () => {
    expect(journalFrom(null)).toBe(true);
    expect(journalFrom("1")).toBe(false);
    // Anything else (a value from some future version, a stray string) is the default, not a hidden journal.
    expect(journalFrom("0")).toBe(true);
    expect(journalFrom("")).toBe(true);
  });
});

describe("readJournal and writeJournal", () => {
  it("reads shown on a fresh phone", async () => {
    expect(await readJournal()).toBe(true);
  });

  it("keeps a hidden journal, and clears the key when it is shown again", async () => {
    await writeJournal(false);
    expect(store.get(JOURNAL_HIDDEN_KEY)).toBe("1");
    expect(await readJournal()).toBe(false);
    await writeJournal(true);
    expect(store.has(JOURNAL_HIDDEN_KEY)).toBe(false);
    expect(await readJournal()).toBe(true);
  });
});

describe("hideJournal", () => {
  const tabs = [{ route: "journal" }, { route: "index" }, { route: "more" }];

  it("lists everything while the journal is shown", () => {
    expect(hideJournal(tabs, (t) => t.route, true)).toEqual(tabs);
  });

  it("drops the journal tab, and the journal's page and action in Search, when it is hidden", () => {
    expect(hideJournal(tabs, (t) => t.route, false).map((t) => t.route)).toEqual(["index", "more"]);
    const commands = [{ id: "home" }, { id: "journal" }, { id: "insights" }, { id: "checkIn" }, { id: "review" }];
    // The insights page is a read-only view of data that stays, so it is not hidden.
    expect(hideJournal(commands, (c) => c.id, false).map((c) => c.id)).toEqual(["home", "insights", "review"]);
  });

  it("does not change the list it is given", () => {
    const keys = ["day", "journal", "energy"];
    hideJournal(keys, (k) => k, false);
    expect(keys).toEqual(["day", "journal", "energy"]);
  });
});
