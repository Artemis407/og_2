import { describe, expect, it } from "vitest";
import { safeMicrophoneError } from "./browser-microphone";

describe("safe microphone errors", () => {
  it.each([
    ["NotAllowedError", "blocked"],
    ["SecurityError", "blocked"],
    ["NotFoundError", "not-found"],
    ["OverconstrainedError", "not-found"],
    ["NotReadableError", "error"],
    ["AbortError", "error"],
    ["TypeError", "error"],
  ] as const)("classifies %s", (name, state) => {
    const result = safeMicrophoneError({ name, message: "safe detail" }, "app.example.test");
    expect(result.name).toBe(name);
    expect(result.state).toBe(state);
    expect(result.message).toBe("safe detail");
  });
});
