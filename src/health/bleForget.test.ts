// "Delete everything" and the band: the real controller, with the native Bluetooth pieces mocked out.
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ store: new Map<string, string>() }));

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (k: string) => mocks.store.get(k) ?? null,
    setItem: async (k: string, v: string) => void mocks.store.set(k, v),
    removeItem: async (k: string) => void mocks.store.delete(k),
  },
}));
vi.mock("react-native", () => ({
  AppState: { addEventListener: () => ({ remove: () => {} }), currentState: "active" },
  Linking: {},
  PermissionsAndroid: {},
  Platform: { OS: "android", Version: 34 },
}));
vi.mock("react-native-ble-plx", () => ({
  BleErrorCode: {},
  BleManager: class {},
  ScanMode: {},
  State: { PoweredOn: "PoweredOn" },
}));
vi.mock("../../modules/pulse-bt", () => ({ bondedDevices: async () => [] }));
vi.mock("@/i18n/config", () => ({ i18n: { t: (k: string) => k } }));

import { AUTO_CONNECT_KEY, DEVICE_KEY, liveBle, STOPPED_KEY } from "./ble";

beforeEach(() => mocks.store.clear());

describe("liveBle.forgetAll", () => {
  it("leaves no remembered band and auto-connect off, as a fresh start has", async () => {
    mocks.store.set(DEVICE_KEY, JSON.stringify({ id: "AA:BB", name: "Band" }));
    await liveBle.setAutoConnect(true);
    expect(liveBle.getSnapshot().autoConnect).toBe(true);
    expect(mocks.store.get(AUTO_CONNECT_KEY)).toBe("1");

    await liveBle.forgetAll();

    const s = liveBle.getSnapshot();
    expect(s.remembered).toBeNull();
    expect(s.autoConnect).toBe(false);
    expect(mocks.store.has(DEVICE_KEY)).toBe(false);
    expect(mocks.store.has(STOPPED_KEY)).toBe(false);
  });
});
