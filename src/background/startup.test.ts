import { beforeEach, describe, expect, it, vi } from "vitest";

// The phone's storage, as a map; the notification and task modules are the native edge.
const store = new Map<string, string>();
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => void store.set(k, v),
    removeItem: async (k: string) => void store.delete(k),
  },
}));
const calls: string[] = [];
const scheduleCheckIn = vi.fn(async (..._a: unknown[]) => {});
const cancelCheckIn = vi.fn(async () => {});
vi.mock("./notify", () => ({
  installNotificationHandler: () => {},
  notificationPermission: async () => "granted",
  scheduleCheckIn: (...a: unknown[]) => scheduleCheckIn(...(a as [])),
  cancelCheckIn: () => cancelCheckIn(),
}));
vi.mock("./task", () => ({ syncRegistration: async () => {} }));

const { applyCheckIn } = await import("./startup");
const { JOURNAL_HIDDEN_KEY } = await import("@/lib/journalSwitch");

beforeEach(() => {
  store.clear();
  calls.length = 0;
  scheduleCheckIn.mockReset();
  cancelCheckIn.mockReset();
  scheduleCheckIn.mockImplementation(async () => {});
  cancelCheckIn.mockImplementation(async () => {});
  scheduleCheckIn.mockClear();
  cancelCheckIn.mockClear();
});

describe("applyCheckIn and the journal switch", () => {
  const on = { checkIn: true, checkInTime: "21:30" };

  it("schedules the reminder at its time while the journal is shown", async () => {
    await applyCheckIn(on);
    expect(scheduleCheckIn).toHaveBeenCalledWith(21, 30);
    expect(cancelCheckIn).not.toHaveBeenCalled();
  });

  it("cancels it, and does not schedule, while the journal is hidden: the reminder opens a page that is not there", async () => {
    store.set(JOURNAL_HIDDEN_KEY, "1");
    await applyCheckIn(on);
    expect(scheduleCheckIn).not.toHaveBeenCalled();
    expect(cancelCheckIn).toHaveBeenCalledTimes(1);
  });

  it("brings it back when the journal is shown again, from the setting that was kept", async () => {
    store.set(JOURNAL_HIDDEN_KEY, "1");
    await applyCheckIn(on);
    store.delete(JOURNAL_HIDDEN_KEY);
    await applyCheckIn(on);
    expect(scheduleCheckIn).toHaveBeenCalledWith(21, 30);
  });

  it("stays off when the person never turned the reminder on", async () => {
    await applyCheckIn({ checkIn: false, checkInTime: "21:00" });
    expect(scheduleCheckIn).not.toHaveBeenCalled();
    expect(cancelCheckIn).toHaveBeenCalledTimes(1);
  });

  it("finishes one call before the next starts, so switching off right after on leaves no reminder", async () => {
    // The system takes a moment to schedule: the cancel from the second call must come after it, not in the middle.
    let release: () => void = () => {};
    scheduleCheckIn.mockImplementation(async () => {
      calls.push("schedule-start");
      await new Promise<void>((r) => (release = r));
      calls.push("schedule-end");
    });
    cancelCheckIn.mockImplementation(async () => void calls.push("cancel"));
    const first = applyCheckIn(on);
    await vi.waitFor(() => expect(calls).toEqual(["schedule-start"]));
    store.set(JOURNAL_HIDDEN_KEY, "1");
    const second = applyCheckIn(on);
    // The second waits: no cancel yet, while the first is still scheduling.
    await new Promise((r) => setTimeout(r, 20));
    expect(calls).toEqual(["schedule-start"]);
    release();
    await Promise.all([first, second]);
    expect(calls).toEqual(["schedule-start", "schedule-end", "cancel"]);
  });

  it("keeps the chain going when a call rejects, so a later call still runs", async () => {
    // applyCheckInNow catches everything; make its own catch throw once to get a rejected call.
    const warn = vi.spyOn(console, "warn").mockImplementationOnce(() => {
      throw new Error("boom");
    });
    scheduleCheckIn.mockRejectedValueOnce(new Error("system"));
    await expect(applyCheckIn(on)).rejects.toThrow("boom");
    await applyCheckIn(on);
    expect(scheduleCheckIn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
});
