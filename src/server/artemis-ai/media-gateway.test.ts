import { describe, expect, it } from "vitest";
import { DisabledMediaObserver } from "./media-gateway.server";

describe("fail-open media observer", () => {
  it("does no call-path work when detached", async () => {
    const observer = new DisabledMediaObserver();
    await expect(observer.detach("call-1")).resolves.toBeUndefined();
    await expect(
      observer.attach({ callSessionId: "call-1", agentChannelId: "a", customerChannelId: "c" }),
    ).rejects.toThrow("disabled");
  });
});
