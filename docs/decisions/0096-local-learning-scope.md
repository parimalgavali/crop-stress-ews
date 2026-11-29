# ADR 0096: Local learning scope and workspace implementation GO

Status: accepted, 2026-11-29, based on the owner's explicit clarification.

The owner made this for personal learning, has no real users/partners and chose to run sync and
adviser experiments locally in the repository. Defer #188/#192 as out of current scope; neither
is a completed study. Preserve preparation material for any future voluntary trial.

GO for a loopback-only learning workspace: separate local FastAPI service, persistent SQLite,
explicitly created accounts and browser-profile clients, no paid hosting. Docker was available
and checked before implementation. This supersedes ADR 0094's hosted prerequisite for the
local #190/#191 learning variants. The production/hosted NO-GO remains in force.

#190 uses explicit whole-backup opt-in, owner-bound snapshots, transaction revisions, visible
conflicts with both versions exportable, offline retry, sign-out/export/deletion and preservation
of account-free local use. Public builds hide workspace controls; service-worker API caching is
bypassed (cache v3). Same-computer profiles are clients, not evidence of physical-phone testing.
No credentials are pre-created or committed. See docs/local-workspace.md for limits and launch.

#191 follows with explicitly accepted local-account field access/assignments and separate review
records. No email or real-person invitations are sent. Internet-hosted production remains out
of scope and would require a new operational/security decision, not just exposing the local port.
