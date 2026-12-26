import { describe, expect, it, vi } from "vitest";
import { noteSaver } from "./noteSaver";

const settle = () => new Promise((r) => setTimeout(r, 0));

describe("noteSaver", () => {
  it("writes changed text, so notes typed and left with Back (no blur) are saved when the screen leaves", () => {
    const write = vi.fn(async () => {});
    const save = noteSaver(null, write, () => {});
    save("I lift four days a week");
    expect(write).toHaveBeenCalledWith("I lift four days a week");
  });

  it("writes nothing for text that is the saved text, and once for blur followed by leaving", () => {
    const write = vi.fn(async () => {});
    const save = noteSaver("Short and direct", write, () => {});
    save("  Short and direct ");
    expect(write).not.toHaveBeenCalled();
    save("Short and direct, half marathon");
    save("Short and direct, half marathon"); // the unmount flush after the blur
    expect(write).toHaveBeenCalledTimes(1);
  });

  it("forgets a failed write and says so, so the next ask tries again", async () => {
    const write = vi.fn().mockRejectedValueOnce(new Error("disk")).mockResolvedValue(undefined);
    const onFail = vi.fn();
    const save = noteSaver(null, write, onFail);
    save("note");
    await settle();
    expect(onFail).toHaveBeenCalledTimes(1);
    save("note");
    expect(write).toHaveBeenCalledTimes(2);
  });

  it("saves a cleared field, which is a change from the saved text", () => {
    const write = vi.fn(async () => {});
    noteSaver("old", write, () => {})("");
    expect(write).toHaveBeenCalledWith("");
  });
});
