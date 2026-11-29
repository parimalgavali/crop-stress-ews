> Scope update, 2026-11-29: the owner clarified this is a personal learning project and chose
> to run the workspace locally from the repository. ADR 0096 records GO for that loopback-only
> learning implementation. The hosted-production plan below is retained as future reference;
> its NO-GO still applies to an internet-facing service, not to the local workspace.

# Optional device sync — #189

Decision date: 2026-11-29. **NO-GO for implementing/enabling shared storage today.** There is
no selected provisioned project, confirmed operating owner/budget or verified account-isolation
environment. Account-free local use remains available. This completes a planning decision, not
sync implementation. #190 starts only after a new recorded GO and a supported environment;
#191 starts after #190. No existing records have been uploaded.

## What the farmer chooses

Local use is the default, including saved/imported fields, groups, checks, visits, reduced photos,
precise visit coordinates and backups. Monitoring data remains public and separate. Viewing a
field link, creating a local group or installing the app never enables sync.

Sign-in alone also does not upload existing work. Enable sync shows the destination account,
selected fields/record counts, approximate photo bytes and precise-location warning. The farmer
chooses fields and whether to include photos and coordinates, previews the transfer and confirms.
Nonselected items stay local. Display waiting/saved/failed status per item with last successful
sync time; a failed upload is never labelled saved. Local backups/downloads still work offline.
Turning sync off pauses the queue; it does not silently delete remote data. Explain the separate
Delete synced copy and Delete account actions and their consequences before executing either.

## Hosting choice and operating costs

Chosen architecture for a future small pilot: keep the static public app on the existing
GitHub Pages deployment; use a separate managed Supabase project for authentication, private
Postgres records, private object storage and narrowly scoped server functions. Choose the
specific Frankfurt region eu-central-1, rather than the generic Europe grouping; region choice
alone does not establish legal compliance. This remains an architecture choice, not a provisioned
service or permission to spend. An existing owner-provided equivalent environment can replace
it only through an amended decision. [Provider region documentation](https://supabase.com/docs/guides/platform/regions).

Provider prices checked on 2026-11-29: Free is $0/month but projects pause after one inactive
week. Pro starts at US$25/month with one project included; additional projects start at $10/month.
Pro includes 8 GB disk, 100 GB file storage and 250 GB egress; overages and optional services
can increase the bill. Do not promise a free production service. These are published starting
prices, not an all-in operating quote. [Official pricing](https://supabase.com/pricing).

Budget must also cover authentication-email delivery, application monitoring, separate media
backups/restore testing, tax, any extra staging project and operator time. Do not assume the
provider's database backup includes photo objects. Verify that separately before GO. Start with
spend limits/alerts, bounded photo size, per-account quotas and a defined shutdown/export process.
No credit card, account, paid project or subscription is created by this plan.

Name an operator before launch. Responsibilities: weekly error/queue and quota review; monthly
access, dependency and cost review; restore rehearsal before pilot and after schema/storage
changes; prompt incident response and participant communication. Record the actual monthly
bill and maintenance time. Stop onboarding if cost, backup or permission controls fail.

## Sign-in and server permissions

Use a managed, verified sign-in flow with recovery and configured allowed redirect origins.
Use short-lived sessions; never place server/admin/service-role credentials in the web build.
Validate authentication on every sync request. The server derives owner_id from the authenticated
identity; a client-supplied owner id is not authority. New/imported records get stable UUIDs in
addition to original field identifiers so retries and device migrations do not create duplicates.

Every private table and private photo-object path must be deny-by-default to unauthenticated
access, other owners, public field links and shared local groups. Restrict both database grants
and row-level policies; RLS alone does not replace appropriate grants. Supabase service-role
credentials bypass RLS and stay server-side. Test any exposed views/functions separately.
[Provider permission documentation](https://supabase.com/docs/guides/database/postgres/row-level-security).

For #190, only the owner can read/write their records. #191 later adds explicit field-level
invitations and separate view/edit rights; no implicit access from email domains or groups.
A server-controlled invitation expires and grants access only after the invited person accepts.
Invitations are sent solely after an explicit owner action. Revoke access on the server before
acknowledging success. Previously exported reports or offline copies cannot be remotely erased;
explain that limit when sharing.

## Offline edits and conflicts

Every synced object has UUID, owner_id, revision, updated_at and deletion state. Devices maintain
an account-bound durable queue with an idempotency key and the revision last seen. Authenticated
server writes use a conditional revision check in one transaction. Repeating the same queue item
returns the same result. A timeout means unknown outcome until reconciled, not a failed duplicate
write followed by a second visit.

On conflict, retain both versions locally. Display the differing fields and let the user choose
a version or save a merged copy; never choose by device clock or silently use last-write-wins.
Observations are original visit evidence. Adviser reviews are separate records referencing the
observation revision; a review never rewrites what the farmer reported or a model prediction.
Photo deletion/replacement and field/group membership also participate in revision checks.

Process server deletions before applying pending edits. A stale device must not resurrect a
deleted object. Use 30-day content-free tombstones; after that recovery window require a fresh
account snapshot and explicit reconciliation of old queues. Report revoked permissions as a
failure with local work retained, not as successful sync.

Switching/signing out clears credentials and account-bound remote caches, stops in-flight queue
processing and prevents account A's pending work uploading to B. Preserve unsynced local work,
show how to export it, and require explicit rebinding/transfer approval. Offer a separate clear
local copy action for shared devices. Local-only mode remains usable when auth/hosting is down.

## Retention, export and deletion

Proposed pilot policy, to disclose before enabling sync:

- Active records/photos remain until owner deletion or the agreed pilot end cleanup. Agree a
  pilot cleanup date before collecting data; default target is 30 days after the trial report.
- Delete live copies and photo objects within 24 hours of confirmed owner/account deletion;
  revoke access immediately. Content-free tombstones remain for 30 days to block resurrection.
- Keep no raw notes, photo content, coordinates or session tokens in operational logs. Retain
  minimal application audit metadata for 30 days. Confirm provider log retention/configuration.
- Encrypted disaster-recovery copies expire within 7 days; media backups must meet the same
  policy. Restore procedures reapply deletion records before serving data. These are required
  implementation targets, not claims about an unconfigured provider account.
- Before deletion or pilot shutdown, offer a versioned export containing owned records and
  actual selected photo bytes. Re-import is explicit; downloaded third-party copies remain
  outside the app's deletion control. Never claim remote deletion clears someone's saved report.

No central records exist today, so these retention jobs are not running. The operator must verify
actual provider behaviour, contractual terms and any applicable privacy obligations before GO.

## Implementation GO and release GO are separate decisions

1. Record provider/project, specific region, operating owner, approved budget/quotas and rollback
   destination. Configure auth, private storage and secure server secret delivery.
2. Review plain-language data/retention/deletion notices, consent choices and export format.
After items 1–2, record a narrowly scoped **GO for staging implementation** and begin #190
against that supported environment. This does not permit a live service or transfer of real
participant data. The implementation then has to produce the following release evidence:

3. Demonstrate owner A/B/signed-out isolation with real service policies, including photos,
   guessed ids, import/restore, views/functions and account switching. Add CI policy checks.
4. Demonstrate offline/online retry, simultaneous edits, visible conflicts, deletion versus stale
   queue, sign-out during upload and revoked access without losing local work.
5. Demonstrate database **and photo** backup/restore, export and deletion against the stated
   retention limits. Verify spend alerts and a safe pilot shutdown.
6. Record **GO for release** only after items 3–5 pass with the implemented service. Complete
   #190 validation before adviser invitations/reviews in #191. A simulated UI or local mock is
   not completed device sync.

Until then #190/#191 stay open. No shared-storage implementation, credentials, invitations or
uploads have been added as a workaround for their prerequisites.
