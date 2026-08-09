# Artemis Sales Coaching Knowledge

This is the human-readable working specification for durable Artemis coaching knowledge. Production authority lives in the versioned structured knowledge layer; this document is maintained alongside approved changes for review and source attribution.

## Governance

- Lifecycle: `DRAFT → APPROVED → RETIRED`.
- Only human-approved knowledge is eligible for production coaching.
- Approved versions are immutable. Revisions create a new version and retire the superseded version.
- Global, organization, vertical, campaign, team, agent, product, and process scopes are resolved explicitly.
- Organization knowledge never crosses tenant boundaries.
- Lead/customer facts belong to Memory Lens, not this knowledge base.

## Initial approved principles

Status: `APPROVED`  
Version: `1`  
Scope: `GLOBAL_ARTEMIS`  
Source: Product direction approved 2026-08-09

### Pre-call coaching

Approved cues:

- “Stay dialed in.”
- “Smile and dial.”
- “Stay dialed in. Smile and dial.”
- “Reset for the next one.”
- “Customers can hear your mood. Smile before you answer.”
- “Good energy. Carry that into the next call.”

Customers can hear the representative's mood through tone. Pre-call cues should be timely and infrequent.

### Live coaching

Spoken guidance during an active customer call is one short phrase or one short sentence. Detailed guidance belongs visually in Artemis Copilot. Artemis listens more than it speaks and never competes with the customer.

When an approved rebuttal is surfaced visually, the preferred private cue is: “Read the script.”

Voice is the tiny private cue; the screen is the complete coaching surface. Production live-call cues are limited to one short phrase or one short sentence. Approved examples include “Slow down.”, “Let them finish.”, “Ask about timing.”, “Clarify budget.”, “Stay with them.”, “Lower your voice.”, “Good question.”, “Nice.”, and “Good job. Keep going.”

### Buying signals and appointments

Buying readiness is cumulative. Evaluate multiple supported signals and their trend rather than treating one phrase as proof. When sufficient evidence supports appointment readiness, display the appointment script and use the private cue: “Set the appointment.”

Supported evidence categories include schedule, start timing, financing, price detail, installation, permitting, design options, decision-maker involvement, availability, next steps, proposals, site visits, appointment times, payment, and project-specific planning. The behavioral system decides when evidence is sufficient; approved knowledge supplies the appointment wording.

### Tonality

Coach pacing, volume, interruptions, pauses, talk balance, and delivery only when audio/timing evidence supports the observation. Do not claim emotional certainty from weak evidence.

### Positive reinforcement

Recognize good behavior selectively. Reinforcement must be earned and should remain brief.

### Post-call

Detailed coaching belongs after the call, when it will not interfere with listening to the customer.

## Retrieval contract

Live retrieval uses the current organization plus relevant vertical, campaign, team, agent, product, and process filters. It retrieves a small set of active `APPROVED` sources with attribution. The entire knowledge base is never inserted into a live prompt.

Artemis combines four distinct lenses without conflating them:

1. Approved knowledge
2. Lead-specific Memory Lens
3. Live transcript evidence
4. Server-derived call state

## Approved knowledge categories

`SALES_PHILOSOPHY`, `CALL_FLOW`, `OPENING`, `RAPPORT`, `DISCOVERY`, `QUALIFICATION`, `BUDGET`, `TIMING`, `DECISION_MAKERS`, `OBJECTIONS`, `REBUTTALS`, `BUYING_SIGNALS`, `APPOINTMENT_SETTING`, `TONALITY`, `CALL_CONTROL`, `FOLLOW_UP`, `CLOSING`, and `COACHING_PRINCIPLES`.

Knowledge defines what the organization approves saying or doing. Runtime behavior determines when that knowledge should be retrieved and surfaced. These responsibilities must remain separate.

## Continuous improvement

Call evidence and outcomes may produce a proposed improvement. Proposals enter as `DRAFT`, require human review, and become authoritative only after explicit approval. Artemis never promotes its own conclusions directly into production knowledge.
