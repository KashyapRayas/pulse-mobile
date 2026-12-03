import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { KEPT, RESET_KEYS } from "./resetKeys";

// Keys that are not AsyncStorage entries (notification ids, task and database names, a feedback source) or that reset()
// or eraseCoach already remove on their own.
const NOT_STORAGE_OR_HANDLED = new Set([
  "pulse.checkin", "pulse.bedtime", "pulse.report", "pulse.background.sync", "pulse.db", "pulse.sync",
  "pulse.source", "pulse.ownProfile", "pulse.hc.changesToken", "pulse.hc.readTypes", "pulse.hc.importState",
  "pulse.telemetry.id", "pulse.coach.setup", "pulse.coach.apiKey",
]);

function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

describe("Delete everything's key list", () => {
  it("decides every persisted pulse.* key: reset it, keep it with a reason, or handle it elsewhere", () => {
    const found = new Set<string>();
    for (const file of sources(join(__dirname, ".."))) {
      for (const m of readFileSync(file, "utf8").matchAll(/["'`](pulse\.[A-Za-z0-9_.-]+)["'`]/g)) found.add(m[1]);
    }
    const decided = new Set<string>([...RESET_KEYS, ...Object.keys(KEPT), ...NOT_STORAGE_OR_HANDLED]);
    expect([...found].filter((k) => !decided.has(k)).sort()).toEqual([]);
  });

  it("lists no key twice and none as both reset and kept", () => {
    expect(new Set(RESET_KEYS).size).toBe(RESET_KEYS.length);
    for (const k of RESET_KEYS) expect(Object.keys(KEPT)).not.toContain(k);
  });
});
