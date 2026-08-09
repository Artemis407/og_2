# Artemis model audit — 2026-08-09

Authenticated `GET /v1/models`: HTTP 200. The credential remained in the root-only systemd
`EnvironmentFile`; it was not copied into the repository or printed.

```text
CURRENT_REALTIME_MODEL=gpt-realtime-2.1
BEST_AVAILABLE_REALTIME_MODEL=gpt-realtime-2.1
CURRENT_TRANSCRIPTION_MODEL=gpt-4o-transcribe
BEST_AVAILABLE_TRANSCRIPTION_MODEL=gpt-transcribe
CURRENT_REASONING_MODEL=gpt-5-mini (application default; no deployment override)
BEST_AVAILABLE_REASONING_MODEL=gpt-5.6-sol
```

Available realtime models included `gpt-realtime-2.1`, `gpt-realtime-2.1-mini`,
`gpt-realtime-2`, `gpt-realtime-1.5`, `gpt-realtime`, and legacy/mini snapshots.

Available transcription models included `gpt-transcribe`, `gpt-live-transcribe`,
`gpt-realtime-whisper`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe`,
`gpt-4o-transcribe-diarize`, and `whisper-1`.

Available GPT-5-family routes included GPT-5 through GPT-5.6, including
`gpt-5.6-sol`, `gpt-5.6-terra`, and `gpt-5.6-luna`.

Compatibility probes:

- `gpt-realtime-2.1`: authenticated Realtime session update passed (468 ms).
- `gpt-transcribe`: PCMU Realtime transcription with server VAD passed.
- `gpt-live-transcribe`: session passed only without turn detection; it is not selected because
  Artemis depends on server-VAD utterance boundaries.
- `gpt-5.6-sol`, `gpt-5.6-terra`, and `gpt-5.6-luna`: Responses HTTP 200 and strict JSON
  structured output passed. Short low-effort probe latency was about 0.9 seconds for Sol/Terra;
  repeated live-classifier probes for Luna were 0.8–1.1 seconds after warm-up.

Selected deployment routing:

- Realtime voice: `gpt-realtime-2.1`
- Transcription: `gpt-transcribe`
- Live coaching: `gpt-5.6-luna`
- Deep reasoning and post-call summary: `gpt-5.6-sol`
- Knowledge-grounded answer: `gpt-5.6-terra`

