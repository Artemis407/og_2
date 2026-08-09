# VICIdial known-good baseline

Captured: 2026-08-09 07:48 UTC

This baseline is protected. Artemis AI is an optional observer and must fail open: an unavailable media gateway, OpenAI API, transcription session, or event stream must never prevent registration, dialing, answering, bridging, disposition, or hangup.

## Proven voice path

- Asterisk 20.20.1.
- Agent `6666`, phone `1001`, campaign `3333`, conference `9600000`.
- PJSIP/WebRTC endpoint `1001` uses WSS and `ulaw` and has produced successful two-way audio.
- Agent routing: `PJSIP/1001 -> 29600000@default -> ConfBridge 9600000`.
- `TELNYX_ART1` is registered and has routed the authorized test destination successfully.
- Manual dialing from Artemis uses VICIdial manager/accounting—not a browser-originated raw Asterisk call.
- Power dialing, hopper selection, VDAD answered-call routing, lead screen pop, disposition, and two-way audio were human-verified.
- Campaign `3333` is `RATIO`, currently held safe at `auto_dial_level=0.0`.
- Isolated list `90001` (`CODEX_POWERDIAL_TEST`) contains exactly 20 test leads. No production list is part of AI development.
- `TIME_SYNC` has no pending manager action.

At capture time the agent DB heartbeat was active and PAUSED, but no ConfBridge existed because the browser phone session was not connected. This is a normal idle condition, not regression.

## AI isolation contract

1. AI observes call/session state; it does not own the call.
2. No OpenAI request originates in browser code and no permanent credential crosses the browser boundary.
3. Media observation is disabled by default until the ARI/ExternalMedia adapter is configured and explicitly enabled.
4. Disabling transcription stops ingestion/forwarding; hiding a panel is not treated as disabled processing.
5. Recording and transcription require independent policy decisions and visible state.
6. AI events correlate by `callSessionId`, never phone number alone.
7. Media adapter failures detach the observer only; they do not manipulate the customer/agent bridge.

## Rollback

Permission-preserving snapshots were written to `.artemis-backups/ai-baseline-20260809T074829Z/` (mode 0700 parent), including the relevant cockpit integration files and Asterisk PJSIP/ConfBridge configuration. The directory is git-ignored because Asterisk configuration can contain credentials.

No Asterisk or VICIdial configuration was changed during this baseline capture.
