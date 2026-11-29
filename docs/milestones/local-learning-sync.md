# Local learning sync — #190

The owner clarified local-in-repository personal learning, with no real users/partners. Recorded
local implementation GO; hosted production and real participant/trial work remain out of scope.

Implemented a separate persistent SQLite/FastAPI workspace, explicit local accounts, whole-backup
opt-in and transaction-protected snapshot revisions. Same-account browser profiles exchange actual
records through a real server. Conflicts keep local work until an explicit choice; both sides
can be exported. Offline retry, sign-out and account/data deletion preserve local-only use.
No paid hosting, seeded credentials, public deployment or real-person invitations.

Validation: Python/lint/type checks, existing public-app regressions and two-profile real-server
browser tests cover account isolation, persistent state, stale updates, deletion, offline
conflicts and sign-out. Local Docker image build and service-worker private-cache exclusion are
checked. No claim of physical-phone, real-user usability or production security validation.
