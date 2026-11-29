# ADR 0097: Local adviser permissions, assignments and separate reviews

Status: accepted, 2026-11-29. Local learning variant of #191, following ADR 0096/#190.

Grant access from an authenticated owner to an explicitly chosen existing local account and one
synced field. Recipient acceptance is required. Re-inviting with changed rights resets acceptance;
revocation blocks future server access. View permits reading scoped observations; edit adds
new findings/reviews and assignment-status updates. Owned snapshot and other fields remain
private. No local group or public field link grants access. No email/real-person invitation.

Use persistent grant/task/review tables with owner/recipient checks on every operation. Mutations
check edit rights inside transactions. Owners assign due-dated visits; planned/completed/cancelled
status is manual. New findings append to the owner's snapshot, advance its revision and preserve
prior records. Observer role is self-reported, defaults to other and is not a verified credential.

Reviews store a separate author, decision/note and immutable original observation/hash. They do
not alter the original review_status or public predictions. Revoked history remains readable to
the owner. Private API responses bypass the service worker. Already downloaded/displayed data
cannot be recalled. App JSON backups exclude collaboration tables; a separate labelled JSON
report is downloadable, while database/volume backup is needed for full collaboration recovery.

Validate with direct unauthorized API attempts and actual two-profile browser workflows, including
field isolation, pending/view/edit access, downgrade/revocation, assignment status, preserved original
observations and separate reviews. This remains a local learning service, not hosted production
or a real adviser field trial. See docs/local-workspace.md for account deletion/copy limitations.
