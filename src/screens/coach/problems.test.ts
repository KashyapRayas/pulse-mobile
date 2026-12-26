import { describe, expect, it } from "vitest";
import { problemAction, problemOf } from "./problems";

describe("problemOf", () => {
  it("reads the code transport.ts puts in the message, trimmed", () => {
    expect(problemOf(new Error("key"))).toBe("key");
    expect(problemOf(new Error(" network \n"))).toBe("network");
  });

  it("is null for an error with no code of ours", () => {
    expect(problemOf(new Error("socket hang up"))).toBeNull();
    expect(problemOf(new Error(""))).toBeNull();
  });
});

describe("problemAction", () => {
  it("sends a dead key to Coach settings and a missing profile to the profile, where Retry could never succeed", () => {
    expect(problemAction("key")).toBe("settings");
    expect(problemAction("profile")).toBe("profile");
  });

  it("keeps Retry for everything that can pass on its own, and for an unknown error", () => {
    for (const p of ["limit", "provider", "server", "network", null] as const) expect(problemAction(p)).toBe("retry");
  });
});
