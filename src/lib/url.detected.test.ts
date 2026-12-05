import { describe, expect, it } from "vitest";
import { detectedLogHref } from "./url";

describe("detectedLogHref", () => {
  // 2026-10-05 12:30:00 UTC is 18:00 in Kolkata.
  const start = Date.UTC(2026, 9, 5, 12, 30) / 1000;

  it("fills the log form with the window in the person's own clock", () => {
    expect(detectedLogHref({ start, end: start + 54 * 60 }, "Asia/Kolkata", ["badminton", "tennis"])).toBe(
      "/workout/log?d=2026-10-05&start=2026-10-05T18:00&minutes=54&guess=badminton,tennis",
    );
  });

  it("opens on a sport only when one is given, and keeps three likely at most", () => {
    const href = detectedLogHref({ start, end: start + 3600 }, "UTC", ["a", "b", "c", "d"], "badminton");
    expect(href).toBe("/workout/log?d=2026-10-05&start=2026-10-05T12:30&minutes=60&type=badminton&guess=a,b,c");
  });

  it("asks for at least the form's two minutes, and has no guess with none", () => {
    expect(detectedLogHref({ start, end: start + 30 }, "UTC")).toBe("/workout/log?d=2026-10-05&start=2026-10-05T12:30&minutes=2");
  });
});
