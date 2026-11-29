# Local learning workspace

The owner chose a personal learning setup. This is a real local API/database for trying account
isolation, sync and conflicts with separate browser profiles. It is not paid hosting or a public
farmer service. No accounts are pre-created; choose your own local account names/passwords.

## Run it

From the repository root:

```sh
docker compose -f docker-compose.workspace.yml up --build -d
npm --prefix web ci
VITE_LOCAL_WORKSPACE=1 VITE_STATIC_DEMO=1 npm --prefix web run dev -- --host 127.0.0.1
```

Open the URL printed by Vite (normally http://127.0.0.1:5173). The **Local learning workspace**
section appears only with VITE_LOCAL_WORKSPACE=1. Default/public builds retain local-only app
use and do not show this service. Historical replay JSON is bundled; Live requires real Live
data. Imported sample boundaries and their local visit logs can be used for learning without
claiming they are forecast-monitored fields.

Alternative without Docker, using the existing Python environment:

```sh
.venv/bin/uvicorn cropews.local_workspace:app --host 127.0.0.1 --port 8001
```

Both launch methods bind to the local computer. Do not expose this learning service to the
internet. The Docker workspace is separate from the existing PostGIS prediction API and uses
a named persistent SQLite volume. The direct Python command stores its database under ignored
data/local-workspace. Stopping the service preserves data; deleting its volume/database is a
separate destructive reset. Keep explicit backup files before doing that.

## Try two clients yourself

1. Open a regular browser profile. Create a local account (3–40 letters/digits/underscore/hyphen;
   password at least 12 characters). There is no email verification or password recovery.
2. For sample data, choose Live → My fields → Import field boundaries and select
   [fixtures/local-learning-fields.geojson](../fixtures/local-learning-fields.geojson). It contains
   two explicitly synthetic, unmonitored rectangles, not real surveyed parcels. Preview/add them,
   open a saved boundary and record a sample visit. A Live-data warning does not prevent local
   import/records. You can instead restore your own sample backup. Signing in sends no work.
3. Read the opt-in checkbox: enabling and pressing Sync now transfers the current backup,
   including private notes, attached photos and recorded coordinates, to your own computer.
   Snapshot limit is 5 MiB. Nothing is sent to an external hosting provider.
4. Open another browser profile/private window, sign in to the same account, enable sync and
   press Sync now. Existing remote work prompts a version choice. Download local or synced
   backups before replacing anything; applying the server copy needs an explicit acknowledgement.
5. Edit separately in each profile. A revision conflict keeps the browser's work and offers both
   exports plus a choice. Keeping the browser version explicitly replaces the server version;
   applying the server version explicitly replaces browser work. There is no silent merge.
6. Try offline edits in one profile. Local app work remains in its normal local storage. Sync
   failure reports waiting; reconnecting retries while enabled and signed in. Closing/reloading
   signs out; sign in and re-enable to continue. Revision metadata persists per account, not tokens.
7. Register a different local account and verify its server snapshot starts empty. Browser-local
   work is not automatically erased on account switches; transferring it needs the opt-in again.
8. Sign out or delete the server account. Signing out clears the token from app memory; account
   deletion removes logical server records/sessions. Browser-local work/backups stay unless you
   explicitly remove them. Keep separate profiles when testing accounts to avoid confusing local
   work with account-owned server copies.

## What is implemented and what is not

Passwords use salted PBKDF2; server sessions use random expiring tokens stored hashed in SQLite.
Private snapshots are selected by authenticated owner, never a client-supplied owner id. Writes
use transaction-protected revisions to detect stale clients. The whole backup is one snapshot;
there is no field-by-field merge. Tokens stay in memory. API responses are no-store and the
service worker bypasses /workspace requests. Snapshot deletion advances the revision so stale
writes cannot recreate it automatically.

This version has no public TLS deployment, email delivery, password reset, public registration
hardening, managed backup retention or claim of production readiness. Server data remains until
you delete it/reset the local database; local DB/volume/backup copies are under your control.
Logical deletion is not a claim of forensic disk erasure. Keep the future hosted privacy plan
separate. Two browser profiles are a self-test of clients, not a real field trial or usability
study with participants. No real users or trial partners are required for this learning setup.

## Validation

```sh
.venv/bin/pytest tests/test_local_workspace.py -q
cd web
PLAYWRIGHT_BROWSERS_PATH=/tmp/cropews-playwright npx playwright test -c playwright.local.config.ts
```

The browser check starts a real local API and two isolated browser clients, covering transfer,
explicit restore, offline conflict handling and sign-out. Database tests cover different-owner
isolation, stale writes, deletion, persisted sessions/state and authentication. Test accounts
use random names/passwords and only synthetic records; they are not actual participant data.

## Learn adviser access with a second local account

1. In another browser profile, create a second local account to act as adviser. These are
   self-chosen learning roles, not verified professional identities. No real person or email
   service is involved.
2. In the owner profile, sync your sample fields/visits, then refresh **Local adviser workspace**.
   Select one synced field, enter the other local account name, choose View only or Add findings
   and reviews, and acknowledge that the selected field's synced visit notes/photos/locations
   become accessible. Press Invite local account yourself.
3. In the adviser profile, refresh and accept the pending field access. Open the shared field.
   Other owner fields are not returned. View-only access can read but cannot add findings/reviews
   or change an assigned visit. Rights are checked on the server, not just by disabled controls.
4. To grant editing instead, the owner re-invites with that access level; it becomes pending again
   until the recipient accepts. The owner can then assign a visit with a date/instructions.
   Both sides can refresh to see planned, completed or cancelled status.
5. An editable adviser can add a new observation with a self-reported role and unknown cause/
   severity by default. This appends a finding to the owner's server snapshot and advances its
   revision. It never rewrites an earlier farmer observation. The owner's next sync detects the
   changed version and requests a choice rather than silently discarding it.
6. A review references an immutable copy/hash of the original observation and records the local
   reviewer's account, decision and note separately. Original records retain their stored
   review_status; independent decisions appear in Independent review records. This is not an
   automatic diagnosis, training label, model update or evidence of real independent field work.
7. The owner can revoke field access. Future adviser reads/writes/assignment updates are denied;
   refresh removes the shared panel. Owner review history stays available. Previously displayed
   or downloaded copies cannot be remotely erased.

Access grants, assignments and review records live in the local server database, separately
from ordinary app backups. **Download access and review records** exports a labelled JSON report
for reading; it includes review evidence/private details but no tokens. It is not an app restore
file. Preserve the SQLite database/volume separately if you need full collaboration restoration.
No email invitations, notifications or external messages are sent by these actions.

Deleting an owner account removes its server snapshot and owned access/tasks/reviews. Deleting
an adviser account removes its access/tasks and authored review records; observations already
appended to an owner's snapshot belong to that separate owner copy. Local/browser/exported
copies stay until you clear them. For learning experiments, keep your own backups before reset.
