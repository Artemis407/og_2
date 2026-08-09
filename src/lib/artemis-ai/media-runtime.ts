export type MediaAriChannel = { id: string; name: string; state: string };
export const ARTEMIS_OUTPUT_TO_CUSTOMER = false as const;

export function selectScopedAriChannels(
  channels: MediaAriChannel[],
  phoneExtension: string,
  trunkName = "TELNYX_ART1",
) {
  const agent = channels.find(
    (channel) =>
      channel.state === "Up" && channel.name.startsWith(`PJSIP/${phoneExtension}-`),
  );
  const customer = channels.find(
    (channel) =>
      channel.state === "Up" &&
      channel.name.startsWith(`PJSIP/${trunkName}-`) &&
      channel.id !== agent?.id,
  );
  return { agent, customer };
}

/** Independent source channels make attribution deterministic without a mixed bridge. */
export function buildDirectionalCapturePlan(agentChannelId: string, customerChannelId: string) {
  return [
    { speaker: "AGENT" as const, targetChannelId: agentChannelId, spyDirection: "in" as const },
    { speaker: "CUSTOMER" as const, targetChannelId: customerChannelId, spyDirection: "in" as const },
  ];
}

export function assertCustomerIsolatedRoute(input: {
  speaker: "AGENT" | "CUSTOMER";
  spyDirection: "in" | "out" | "both";
  whisperDirection: "none" | "in" | "out" | "both";
  outputDestination: "agent-ui" | "customer" | "shared-bridge";
}) {
  if (input.whisperDirection !== "none") throw new Error("Observer snoops must never whisper");
  if (input.outputDestination !== "agent-ui")
    throw new Error("Artemis output must remain isolated from customer media");
  if (input.spyDirection === "both") throw new Error("Mixed or duplicated observer audio is forbidden");
  const expected = "in";
  if (input.spyDirection !== expected) throw new Error("Speaker direction does not match attribution");
  return true;
}

export class BoundedFrameBuffer<T> {
  private frames: T[] = [];
  dropped = 0;
  constructor(readonly capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error("capacity must be positive");
  }
  push(frame: T) {
    this.frames.push(frame);
    if (this.frames.length > this.capacity) {
      this.frames.shift();
      this.dropped += 1;
    }
  }
  drain() {
    const current = this.frames;
    this.frames = [];
    return current;
  }
  get size() {
    return this.frames.length;
  }
}

export function isLoopbackAddress(address: string) {
  return address === "127.0.0.1" || address === "::1" || address === "::ffff:127.0.0.1";
}
