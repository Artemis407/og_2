# Artemis Agent Cockpit

The shared AI intelligence architecture, privacy controls, realtime event contract, and media observation decision are documented in `ARTEMIS-AI-ARCHITECTURE.md`.

Artemis owns the agent experience. VICIdial, Asterisk, PJSIP/WebRTC, ConfBridge, and Telnyx remain the telephony engine.

## Architecture

The TanStack Start UI calls typed server functions in `src/lib/vicidial`. Those functions load server-only services in `src/server/vicidial`; only this layer can access MariaDB. Database and AMI credentials are never serialized to the browser.

The production flow is:

`Artemis login → server-side phone authentication → agent/campaign authentication → VICIdial live session → WebRTC phone → Artemis cockpit polling`

Native VICIdial remains available from the **Native** link in the cockpit for authorized diagnostics.

The phone engine is loaded from an authenticated same-origin Artemis route. The legacy VICIphone
document remains a hidden SIP.js engine; a narrow `postMessage` bridge maps its real registration,
incoming-session, answer, hangup, mute, and DTMF behavior into the Artemis control surface. No SIP
credential is put in a frontend URL. The legacy panel can be revealed only as a temporary diagnostics
view while the bridge is being accepted.

## State model

The cockpit polls its authenticated bootstrap every 1.5 seconds. `vicidial_live_agents.status` maps to Artemis states:

- `READY` → Ready / waiting for next lead
- `PAUSED` → Paused
- `QUEUE` → Ringing / connecting
- `INCALL` → In call
- `DISPO` → Wrap-up

The runtime payload also includes the current caller code, conference ID, ready hopper count, power-dial flag, and last state change. Missing or expired server sessions return the user to login.

Each authenticated poll also refreshes that exact live-agent row's `last_update_time`. This is the
native VICIdial heartbeat contract: VDAD excludes stale agents even when their conference channel is
healthy, so read-only polling alone is insufficient for answered-call delivery.

Phone presentation has its own state model: Offline, Registering, Ready, Incoming agent call,
Connected, Muted, Disconnected, and Error/Reconnecting. Registration is automatic. Hold and transfer
are intentionally not presented as working phone-engine controls until the installed SIP stack proves
those operations.

Before answering, Artemis acquires the microphone from the top-level application origin and passes the
live `MediaStream` into the same-origin VICIphone engine. Browser permission granted to the former
hosted VICIphone origin does not automatically transfer to Artemis. The activation control disappears
only after a live audio track exists.

## Lead screen pop

When `vicidial_live_agents.lead_id` changes, the server loads that exact `vicidial_list` row and returns a browser-safe lead record. `vicidialLeadToCockpitLead` maps it into the existing Artemis contact model. The selected lead's name, phone, address, list, source, status, and lead ID therefore update without embedding native VICIdial.

The property workspace follows that same lead. It clears the previous property immediately, then
transitions through No lead → Lead loaded → Geocoding → Location resolved → Map ready. No address,
invalid/geocode failure, and map-provider failure have explicit empty states. A production lead never
falls back to the demo satellite location. Successful geocoding centers a hybrid/satellite Google map,
updates the marker, displays the resolved address, and makes Street View available through the existing
Google Maps browser integration.

## Controls

- Pause and Go ready update only the authenticated live-agent row.
- Manual dial validates the agent permission and active conference, requires an existing active-list
  campaign lead, and follows the native `manDiaLonly` accounting path. In one transaction it writes the
  manager Originate request plus dial, auto-call, 24-hour, caller-ID, and user-dial records, and binds the
  caller code/lead to the authenticated live agent. A raw browser-to-Asterisk Originate is never used.
- Disposition options are loaded from the active campaign and system VICIdial statuses. Submission updates only the active lead, clears its transient auto-call row, and moves the agent to wrap-up/paused.
- Answer, End call, Mute/Unmute, keypad/DTMF, and Reconnect invoke the real hidden WebRTC session.
  Preview-only simulations remain isolated to `/cockpit-preview`.
- Logout closes the Artemis/VICIdial session through the real server logout function.

## Login experience

The Artemis login retains the existing visual language and uses two secure stages: phone connection, then agent and campaign. It shows agent-friendly progress labels: Authenticating, Connecting phone, Phone registered, and Joining agent session. Credentials are not stored in browser state after successful use.

## Running locally

Install dependencies and configure the server-only values documented in `.env.example`, then run:

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm start
```

## Testing without PSTN

```bash
npx vitest run
npx tsc --noEmit
npm run build
```

Use `/cockpit-preview` for isolated visual/component review. It uses preview fixtures and never queries VICIdial or places calls. Live PSTN testing must remain explicit and opt-in.

The runtime mapping tests cover lead screen-pop, phone formatting, and agent call-state mapping. The
phone-bridge suite verifies that Artemis commands delegate to the installed VICIphone session methods
without credential material. Existing suites cover login, permissions, session inserts, manual-dial
logging, and preview isolation.

## Protected telephony baseline

The UI adapter does not alter PJSIP codecs, the `29600000@default` agent route, ConfBridge `9600000`, Telnyx configuration, carrier dialplan, hopper scripts, or auto-dial routing. Native VICIdial remains the fallback while Artemis control coverage expands.
