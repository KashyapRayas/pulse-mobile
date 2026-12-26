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
const scheduleCheckIn = vi.fn(async () => {});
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
});
