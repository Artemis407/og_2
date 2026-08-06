# VICIdial schema inspection — required before real agent authentication

Artemis will not guess the VICIdial login contract. Run the read-only block in
`docs/vicidial-schema-inspection.sql` on the live VPS (revision 4009 / db schema
1744) and return the full output.

What each section determines:

1. **`vicidial_users` columns** — the exact authentication columns (password
   storage/encryption columns, `active`, `user_level`, `user_group`,
   `phone_login`/`phone_pass` presence) plus every permission flag Artemis must
   honour instead of hard-coding.
2. **`system_settings` login-related columns** — whether password encryption,
   allowed-IP checks, single-login enforcement, or webserver-auth settings change
   how a login must be validated.
3. **`phones` columns** — how a phone/extension is associated with a user and
   server, so Artemis can auto-assign the extension instead of asking the agent.
4. **`vicidial_campaigns` columns** — campaign auth/permission-relevant fields
   (`active`, `dial_method`, `campaign_allow_inbound`, `campaign_vdad_exten`,
   `campaign_rec_exten`, etc.) needed to start an agent session correctly.
5. **User-group tables** — how allowed campaigns/inbound groups and group-level
   permissions are stored (`vicidial_user_groups.allowed_campaigns`, group
   permission columns), which drives the campaign selector logic.
6. **`vicidial_live_agents` columns** — the exact session/live-state columns
   Artemis must populate and mirror.
7. **`vicidial_campaign_agents` / `vicidial_inbound_groups`** — per-agent campaign
   association and inbound-group permissions.
8. **Statuses / pause codes** — dispositions and pause codes the cockpit must
   present, system-wide and per campaign.
9. **Server/conference tables** — server binding and conference allocation used
   when a session goes live.
10. **Row counts / sample non-sensitive values** — confirms Y/N conventions and
    which columns are actually populated on this installation.

No password values are requested. Column metadata only, except a handful of
non-sensitive enum-style values needed to confirm conventions.
