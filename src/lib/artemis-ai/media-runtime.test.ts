import { describe, expect, it } from "vitest";
import {
  BoundedFrameBuffer,
  buildDirectionalCapturePlan,
  isLoopbackAddress,
  selectScopedAriChannels,
  assertCustomerIsolatedRoute,
  ARTEMIS_OUTPUT_TO_CUSTOMER,
} from "./media-runtime";

describe("media runtime safety", () => {
  it("makes customer AI output impossible by configuration", () => {
    expect(ARTEMIS_OUTPUT_TO_CUSTOMER).toBe(false);
  });
  it("maps agent and customer from independent PJSIP channels", () => {
    const selected = selectScopedAriChannels(
      [
        { id: "a", name: "PJSIP/1001-0001", state: "Up" },
        { id: "c", name: "PJSIP/TELNYX_ART1-0002", state: "Up" },
        { id: "x", name: "PJSIP/OTHER-0003", state: "Up" },
      ],
      "1001",
    );
    expect(selected.agent?.id).toBe("a");
    expect(selected.customer?.id).toBe("c");
  });
  it("does not select ringing or unrelated channels", () => {
    const selected = selectScopedAriChannels(
      [{ id: "a", name: "PJSIP/1001-0001", state: "Ringing" }],
      "1001",
    );
    expect(selected.agent).toBeUndefined();
    expect(selected.customer).toBeUndefined();
  });
  it("captures representative and customer inbound from independent PJSIP channels", () => {
    expect(buildDirectionalCapturePlan("agent-1", "telnyx-1")).toEqual([
      { speaker: "AGENT", targetChannelId: "agent-1", spyDirection: "in" },
      { speaker: "CUSTOMER", targetChannelId: "telnyx-1", spyDirection: "in" },
    ]);
  });
  it("fails closed if observer media can reach the customer or a mixed bridge", () => {
    expect(
      assertCustomerIsolatedRoute({
        speaker: "CUSTOMER",
        spyDirection: "in",
        whisperDirection: "none",
        outputDestination: "agent-ui",
      }),
    ).toBe(true);
    expect(() =>
      assertCustomerIsolatedRoute({
        speaker: "AGENT",
        spyDirection: "out",
        whisperDirection: "none",
        outputDestination: "customer",
      }),
    ).toThrow(/isolated/);
    expect(() =>
      assertCustomerIsolatedRoute({
        speaker: "CUSTOMER",
        spyDirection: "both",
        whisperDirection: "none",
        outputDestination: "agent-ui",
      }),
    ).toThrow(/Mixed/);
  });
  it("rejects cross-attributed outbound capture", () => {
    expect(() => assertCustomerIsolatedRoute({
      speaker: "AGENT",
      spyDirection: "out",
      whisperDirection: "none",
      outputDestination: "agent-ui",
    })).toThrow(/attribution/);
  });
  it("bounds queued audio and drops oldest frames", () => {
    const buffer = new BoundedFrameBuffer<number>(2);
    buffer.push(1);
    buffer.push(2);
    buffer.push(3);
    expect(buffer.drain()).toEqual([2, 3]);
    expect(buffer.dropped).toBe(1);
  });
  it("accepts only loopback media peers", () => {
    expect(isLoopbackAddress("127.0.0.1")).toBe(true);
    expect(isLoopbackAddress("::ffff:127.0.0.1")).toBe(true);
    expect(isLoopbackAddress("10.0.0.2")).toBe(false);
  });
});
