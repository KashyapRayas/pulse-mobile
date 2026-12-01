import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The two repositories a link may name: the fork the phone builds come from (KashyapRayas/pulse-mobile) and the
// upstream it grew from (adityaongit/pulse-mobile). A release link with a mistyped owner is a 404 for the owner on the
// phone, and nothing in the app catches it (a plain link opens a browser error), so the text is checked here.
// `.git` and a trailing slash are part of the address, not the slug; a longer repository (`pulse-mobile-web`) is not
// this one and is skipped.
const OWNERS = new Set(["KashyapRayas", "adityaongit"]);
const SLUG = /(?:github\.com|api\.github\.com\/repos)\/([A-Za-z0-9_.-]+)\/pulse-mobile(?![\w-])/g;
const TEXT = /\.(md|mdx|ts|tsx|js|jsx|json|sh|ya?ml|txt|html)$/;

const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter((f) => f && TEXT.test(f));

describe("repository links", () => {
  it("names only the fork or its upstream, so a mistyped owner cannot reach a release note", () => {
    const wrong: string[] = [];
    for (const file of tracked) {
      for (const match of readFileSync(file, "utf8").matchAll(SLUG)) {
        if (!OWNERS.has(match[1])) wrong.push(`${file}: ${match[0]}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("publishes test APKs to the fork, never to upstream", () => {
    expect(readFileSync("scripts/test-apk.sh", "utf8")).toContain("REPO=${PULSE_FORK_REPO:-KashyapRayas/pulse-mobile}");
  });
});
