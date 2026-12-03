import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiKey, coachSetup, eraseCoach, saveProvider, setConsent, setInstructions, subscribe } from "./storage";

const mocks = vi.hoisted(() => ({
  secure: new Map<string, string>(),
  local: new Map<string, string>(),
  deleteSecure: vi.fn(),
}));

vi.mock("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  setItemAsync: async (k: string, v: string) => void mocks.secure.set(k, v),
  getItemAsync: async (k: string) => mocks.secure.get(k) ?? null,
  deleteItemAsync: async (k: string) => {
    mocks.deleteSecure(k);
    mocks.secure.delete(k);
  },
}));
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async (k: string) => mocks.local.get(k) ?? null,
    setItem: async (k: string, v: string) => void mocks.local.set(k, v),
    removeItem: async (k: string) => void mocks.local.delete(k),
  },
}));
vi.mock("@/state/app", () => ({ appStore: () => ({}) }));

beforeEach(() => {
  mocks.secure.clear();
  mocks.local.clear();
  mocks.deleteSecure.mockClear();
});

describe("eraseCoach", () => {
  it("removes the key, the setup with its consent and notes, and every chat", async () => {
    await saveProvider({ provider: "openai", model: "m", apiKey: "sk-secret-1234", baseUrl: null });
    await setConsent(true);
    await setInstructions("I train for a marathon");
    expect(await apiKey()).toBe("sk-secret-1234");
    const deleteCoachChats = vi.fn(async () => {});
    const changed = vi.fn();
    const off = subscribe(changed);

    await eraseCoach({ deleteCoachChats });

    expect(await apiKey()).toBeNull();
    const setup = await coachSetup();
    expect(setup).toMatchObject({ provider: null, model: null, last4: null, consent: false, instructions: null });
    expect(deleteCoachChats).toHaveBeenCalledWith();
    expect(changed).toHaveBeenCalled();
    off();
  });

  it("still clears the key and setup when the store is not open yet", async () => {
    await saveProvider({ provider: "openai", model: "m", apiKey: "sk-secret-1234", baseUrl: null });
    await eraseCoach(null);
    expect(await apiKey()).toBeNull();
    expect((await coachSetup()).provider).toBeNull();
  });

  it("fails loudly when the key cannot be deleted, so Delete everything reports it", async () => {
    mocks.deleteSecure.mockImplementationOnce(() => {
      throw new Error("keystore_locked");
    });
    await expect(eraseCoach(null)).rejects.toThrow("keystore_locked");
  });
});
