import { describe, expect, it } from "vitest";
import type { Profile } from "@/data/types";
import { heightText } from "@/lib/format";
import { initials, saveProfileAction } from "./profile";

describe("initials", () => {
  it("takes the first and last words' letters, or null", () => {
    expect([initials("asha  rao"), initials("Asha Devi Rao"), initials(" Asha "), initials("  "), initials(null)]).toEqual(["AR", "AR", "A", null, null]);
  });
});

const form = { birthDate: "1990-05-01", sex: "female", maxHr: "", heightCm: " 170 ", timeZone: "Asia/Kolkata", name: "  Asha Rao " };

describe("saveProfileAction", () => {
  it("saves the checked fields over the previous profile, a blank max HR as estimated", async () => {
    const saved: Profile[] = [];
    const previous: Profile = { birthDate: "1980-01-01", sex: "male", maxHr: 190, heightCm: null, waistCm: 80, timeZone: "UTC", photo: "file:///avatar/1.jpg" };
    expect(await saveProfileAction(form, previous, async (p) => void saved.push(p))).toEqual({ ok: true });
    expect(saved).toEqual([{ birthDate: "1990-05-01", sex: "female", maxHr: null, heightCm: 170, waistCm: 80, timeZone: "Asia/Kolkata", name: "Asha Rao", photo: "file:///avatar/1.jpg" }]);
  });

  it("saves a blank name as none", async () => {
    const saved: Profile[] = [];
    await saveProfileAction({ ...form, name: "  " }, null, async (p) => void saved.push(p));
    expect(saved[0]!.name).toBeNull();
  });

  it("names each bad field and saves nothing", async () => {
    let calls = 0;
    const r = await saveProfileAction({ ...form, birthDate: "", sex: null, maxHr: "300", timeZone: "Mars/Base" }, null, async () => void calls++);
    expect(r).toEqual({
      ok: false,
      fields: { birthDate: "Enter your birth date", sex: "Choose one", maxHr: "Between 100 and 240", timeZone: "Choose a time zone" },
    });
    expect(calls).toBe(0);
  });

  it("takes a decimal comma, as the decimal pad types it in de, es, fr, it, pl, pt-BR and ru", async () => {
    const saved: Profile[] = [];
    expect(await saveProfileAction({ ...form, heightCm: "172,5" }, null, async (p) => void saved.push(p))).toEqual({ ok: true });
    expect(saved[0]!.heightCm).toBe(172.5);
  });

  it("says what is wrong with text that is not a number, in the app's words and not zod's", async () => {
    let calls = 0;
    const r = await saveProfileAction({ ...form, heightCm: "abc", maxHr: "fast" }, null, async () => void calls++);
    expect(r).toEqual({ ok: false, fields: { heightCm: `Between ${heightText(100)} and ${heightText(250)}`, maxHr: "Between 100 and 240" } });
    expect(calls).toBe(0);
    // A comma is not a license for a half beat: max heart rate is a whole number.
    const half = await saveProfileAction({ ...form, maxHr: "180,5" }, null, async () => void calls++);
    expect(half).toEqual({ ok: false, fields: { maxHr: "Between 100 and 240" } });
  });
});
