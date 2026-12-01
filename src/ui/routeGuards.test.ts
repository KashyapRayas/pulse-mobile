import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Expo Router only guards routes explicitly declared inside Stack.Protected (app/_layout.tsx).
describe("onboarded route guards", () => {
  it("keeps Illness insights behind onboarding for direct and notification deep links", () => {
    const layout = readFileSync(join(__dirname, "../../app/_layout.tsx"), "utf8");
    const guarded = layout.split("<Stack.Protected guard={onboarded}>")[1]?.split("</Stack.Protected>")[0] ?? "";
    expect(guarded).toContain('<Stack.Screen name="health/illness" />');
  });
});
