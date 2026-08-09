export type PrivateWhisperRequest = {
  callSessionId: string;
  agentChannelId: string;
  audio: AsyncIterable<Uint8Array>;
};

export interface AgentOnlyWhisperOutput {
  readonly enabled: boolean;
  readonly customerAudible: false;
  speak(request: PrivateWhisperRequest): Promise<void>;
  stop(callSessionId: string): Promise<void>;
}

/**
 * Fail-closed foundation for future ARI agent-only whisper injection.
 * It is intentionally impossible for this adapter to write audio anywhere.
 * A production adapter must prove customer isolation before it can replace it.
 */
export class DisabledAgentOnlyWhisper implements AgentOnlyWhisperOutput {
  readonly enabled = false;
  readonly customerAudible = false as const;
  async speak(_request: PrivateWhisperRequest): Promise<void> {
    throw new Error("Agent-only spoken whisper is not enabled");
  }
  async stop(_callSessionId: string): Promise<void> {
    // No media path to stop.
  }
}
