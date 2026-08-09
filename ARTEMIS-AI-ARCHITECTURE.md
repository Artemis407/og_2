# Artemis AI architecture

## Status

The Artemis AI foundation and fail-open live-media observer are integrated into the existing TanStack Start application. They do not replace VICIdial or Asterisk and are never required for calls. Production health reports OpenAI configured, AI enabled, the event stream ready, and the separate media service ready. Secrets remain server-side in the root-only systemd environment file.

## Shared intelligence pipeline

`CallSession` is the canonical correlation object. It combines the opaque Artemis agent session, VICIdial lead/caller code, agent, extension, campaign, conference, channel placeholders, timestamps, recording/transcript/AI identifiers, and effective policy. Its ID is derived from agent session plus caller code/lead identity—never phone number alone.

One process-local event bus provides the canonical realtime stream. Authenticated SSE consumers subscribe by `callSessionId`. Final transcript and durable intelligence events are appended to a permission-restricted JSONL data directory; partial utterances remain transient. A production multi-instance deployment should replace the process-local fan-out with Redis/NATS while preserving the event contract.

All events carry `eventId`, `callSessionId`, timestamp, event type, source, and payload. Transcript events use deterministic `AGENT`, `CUSTOMER`, or `UNKNOWN` speaker values.

## OpenAI service

Only server modules read `OPENAI_API_KEY`. Health returns a boolean, never the credential. Non-realtime summary reasoning uses the OpenAI Responses API with a strict JSON schema, configurable model, 30-second timeout, grounded instructions, and null/empty values for missing facts. Browser bundles contain no API key or OpenAI authorization code.

Configured variables are documented in `.env.example`. Real secrets belong only in `.env.local` or the deployment secret provider; those files are git-ignored.

## Media observation decision

Asterisk 20 supports ARI snoop channels and ExternalMedia. The selected long-term design is separate spy-only snoops for the agent and customer channel, each forwarded through an ExternalMedia channel to the Artemis media gateway. This produces deterministic speaker direction and avoids diarization as the primary identity mechanism.

The media observer runs as the locked-down `artemis-media` system identity. It maintains a credential-header-authenticated ARI event socket and automatically scopes attachment to agent 6666/campaign 3333. Live evidence established the stable deterministic boundary at the Telnyx PJSIP channel: its inbound direction is CUSTOMER speech and its outbound direction is the AGENT audio delivered to that customer. Artemis creates separate receive-only snoop/ExternalMedia legs for those directions; it does not duplicate a mixed ConfBridge stream. Asterisk connects outbound to a loopback-only media WebSocket; PCMU frames go directly from the server to an OpenAI realtime transcription session. Bounded buffering, backpressure drops, bounded reconnect, health metrics, and observer-only cleanup are implemented. The internal fail-open test proved that terminating this service leaves the source channels and ConfBridge member alive.

Mixed ConfBridge capture remains a fallback, not the preferred design. It loses deterministic speaker identity. AI audio must never be bridged back into either call leg, preventing feedback loops. Future agent-only synthetic whisper requires a separately reviewed Asterisk whisper channel and is not enabled in version 1.

## Privacy and feature policy

Safe defaults disable transcription, coaching, objection analysis, momentum, recording, and Replay Coach. Summary generation is allowed by default but cannot run without finalized transcript and a configured server key. Policy resolver precedence is organization → campaign → agent → call. Each effective policy carries its source and consent state.

The cockpit controls call the authenticated server policy endpoint. Turning transcription off causes the ingestion endpoint to reject new audio/transcript events; it does not merely hide the UI. Recording has a separate toggle and remains off by default. Legal policy is configurable rather than asserted in code.

## Cockpit

- Live Transcript consumes the one SSE stream, distinguishes speakers, shows partial/final state, supports manual scrollback, and exposes processing status.
- Artemis Copilot inherits live lead/property/campaign/call context and subscribes to coaching and momentum events.
- Objection DNA and Momentum have explicit policy controls and canonical event types. Duplicate objection lifecycle handling belongs in the orchestrator implementation.
- Structured summaries are generated only on demand after a call and only from finalized transcript/context.
- The Artemis Orb derives its state from real health, policy, stream, and coaching state.
- Presentation and Calendar tabs sit immediately after Timeline and inherit the same active lead. Empty states do not fabricate customer data or external calendar records.

## Artemis Voice

Artemis Voice is a private user-to-Artemis WebRTC session, separate from the customer call transcript and from Asterisk call media. The authenticated browser sends an SDP offer only to `/api/ai/voice/session`; the server adds server-derived agent, lead, campaign, call, and recent transcript context and performs the OpenAI Realtime handshake with the permanent server credential. Neither the credential nor the OpenAI endpoint is present in the public bundle.

Opening the expanded Orb does not activate the microphone. Starting Voice requests explicit browser permission, streams media over WebRTC, plays Artemis output on the local device, and uses the Realtime data channel for transcript, state, text input, usage, and barge-in events. Server VAD and explicit response cancellation/output-buffer clearing support interruption. If microphone access fails, the same session remains usable by text with receive-only audio. Minimizing preserves the component/session; End closes tracks, peer connection, analysers, and data channel.

During a customer call, Voice remains private and the Orb separately reports call-coach observation. No Artemis output is routed into Asterisk. Future agent-only spoken whisper has an explicit architectural boundary but remains disabled until the two-speaker call transcript path is accepted.

## API surface

- `GET /api/ai/health` — redacted configuration/health.
- `GET /api/ai/context` — authenticated active agent/lead/property-safe context and available VICIdial memory.
- `GET|PATCH /api/ai/session` — authenticated correlation and per-call feature policy.
- `GET /api/ai/events?callSessionId=…` — authenticated SSE.
- `POST /api/ai/transcript` — authenticated browser/test ingestion with correlation and policy enforcement.
- `GET /api/ai/internal/context` — token-authenticated scoped auto-attach context.
- `POST /api/ai/internal/transcript` — token-authenticated gateway ingestion into the same canonical pipeline.
- `POST /api/ai/internal/usage` — token-authenticated per-call usage event ingestion.
- `GET /api/ai/admin/usage` — admin-only usage summary.
- `POST /api/ai/summary` — authenticated structured Responses API workflow.

## Next deployment gates

1. Complete the explicitly authorized live call acceptance test and verify speaker direction against human speech.
2. Add durable database/object-storage repositories, retention jobs, role-based recording access, and a multi-instance event broker before recording or horizontal scaling.
3. Configure organization/campaign consent policy for any scope beyond the isolated test agent/campaign.

No PSTN call is required for UI/unit testing. Media and live PSTN acceptance remain explicit opt-in tests.
## Direct voice versus customer-call observation

Artemis treats these as separate, purpose-bound audio modes:

- **Direct Artemis conversation** is an explicit Orb WebRTC session. Browser microphone audio is sent only after the representative presses Start voice. It uses server-authenticated OpenAI Realtime audio-to-audio; the permanent API key never enters the browser.
- **Customer-call observation** is the server media gateway's two direction-aware transcription streams. It is transcription/intelligence-only and never creates conversational voice responses. When the gateway reports an observed connected call, an existing direct Orb session is stopped automatically.
- **Private Ask during a call** is currently typed/receive-only. This keeps the representative's normal call microphone out of the conversational AI session. Spoken Ask remains unavailable until a private rep microphone path can be proven not to reach the customer.
- **Spoken coaching** is fail-closed behind `AgentOnlyWhisperOutput`. The disabled adapter cannot write audio. A future ARI implementation must pass customer-isolation testing before activation.

Direct Voice defaults to `gpt-realtime-2.1`, the validated `marin` voice, and low-eagerness semantic VAD. Voice/model remain server-configurable. Validated deployment voices are: `marin`, `cedar`, `alloy`, `ash`, `ballad`, `coral`, `echo`, `sage`, `shimmer`, and `verse`.

The permanent voice style is `whisper_coach`: the Realtime session preserves normal Artemis intelligence and conversational behavior while requesting an intimate, low-energy, non-announcer delivery. A separately configurable output gain mildly attenuates local browser playback; it never changes system volume or call media.

Model routing is centralized by workload. Realtime voice, call transcription, low-latency live coaching, deep reasoning, summary, Replay Coach, and knowledge-grounded answers each have independent environment overrides and feature-level usage telemetry.

## Knowledge and lead memory

Approved knowledge uses organization-isolated OpenAI vector stores and Responses file search with mandatory organization/active metadata filters and bounded retrieval. Document metadata is versioned and only one active version of a source may exist. The private upload bucket accepts PDF, DOCX, TXT, Markdown, and approved structured formats. Lead memory facts live in a separate table and are passed as a distinct lens, never indexed or represented as organizational policy.

Official implementation references: [Realtime WebRTC](https://developers.openai.com/api/docs/guides/realtime-webrtc), [Realtime VAD](https://developers.openai.com/api/docs/guides/realtime-vad), and [GPT-Realtime-2.1](https://developers.openai.com/api/docs/models/gpt-realtime-2.1).
