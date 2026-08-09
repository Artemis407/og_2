import type { ArtemisSpeaker } from "@/lib/artemis-ai/types";

export type MediaFrame = {
  callSessionId: string;
  streamId: string;
  speaker: ArtemisSpeaker;
  sequence: number;
  capturedAt: string;
  format: "slin16";
  sampleRate: 16000;
  payload: Uint8Array;
};

export interface AsteriskMediaObserver {
  readonly mode: "separate-snoops" | "mixed-confbridge";
  attach(input: {
    callSessionId: string;
    agentChannelId: string;
    customerChannelId: string;
  }): Promise<void>;
  detach(callSessionId: string): Promise<void>;
}

/**
 * Safety-first disabled adapter. The production call never depends on this
 * interface. A configured ARI adapter will create independent spy-only snoops
 * for agent and customer channels and feed ExternalMedia to the gateway; it
 * must never bridge generated audio back into either call leg.
 */
export class DisabledMediaObserver implements AsteriskMediaObserver {
  readonly mode = "separate-snoops" as const;
  async attach(_input: {
    callSessionId: string;
    agentChannelId: string;
    customerChannelId: string;
  }) {
    throw new Error("Artemis media observation is disabled");
  }
  async detach(_callSessionId: string) {
    /* no call-path action */
  }
}
