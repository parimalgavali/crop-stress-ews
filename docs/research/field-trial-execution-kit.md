# Partner-led field trial execution kit — #192

**Status: not started. No partners recruited, consent collected, visits conducted or results
measured.** This operational kit implements preparation only. Use the existing
[trial plan](../field_trial.md) from #171; do not replace the actual trial with simulated visits,
historical playback, screenshots or automated tests. #192 stays open until real execution/reporting.

## Before any field observation

The owner and willing NRW winter-wheat partners must agree and record:

| Required item | Current state |
| --- | --- |
| Partner/farmer and independent adviser, with availability | Not arranged |
| Consent, field-access permission, data recipients and withdrawal process | Not obtained |
| Eligible monitored fields and growing-season dates | Not agreed |
| Queue/comparison allocation and weekly visit budget | Not agreed |
| Useful finding definition and acceptable repeated-alert burden | Not agreed |
| Timing, travel/inspection time measurement and independent review method | Not agreed |
| Data custodian, private transfer route and deletion date | Not agreed |
| App/model/data version and preregistration locked before outcome review | Not recorded |

Keep participant identities and consent records privately, separate from pseudonymous study
codes. Do not commit private field notes, photos, coordinates or names. Explain all recipients,
retention/deletion and limits of withdrawing previously downloaded copies. No automatic outreach
or invitation is authorised. Obtain field-entry permission; the app supplies no safe public route.
The project owner is responsible for arranging actual participants and access.

## Freeze the trial rules before seeing findings

1. Choose monitored fields within the supported crop/region and valid forecast window. Imported
   unmonitored boundaries cannot become forecast-treated fields by being imported. Record
   unavailable forecasts separately; never treat them as green.
2. Fix the visit budget and queue-versus-comparison allocation in advance. Randomly choose
   eligible comparison visits, including non-warned fields. Record the draw seed/rule and skipped
   fields. Do not hand-pick comparison visits after seeing crop damage.
3. Save issued forecasts, horizon, issue/cutoff date, model version and evidence quality before
   outcomes. Keep each forecast-window distinct from later updates. Record repeats, not only
   the first alert. Frozen forecast-log data is preferable to screenshots of mutable current data.
4. Agree what a useful finding is, including examples and unknown cases; what constitutes an
   adequately inspected window; and the acceptable repeated-alert/time burden. These values
   are blank until the partner agrees them. Do not tune them after inspecting the results.
5. Plan independent adviser review. Use a blind copy of observation records with warning/queue
   assignment hidden where practical; record unblinding. Keep original findings, suspected cause,
   review decision and model target separate. Do not rewrite records to force agreement.

## During each real visit

Use Live → Start a field visit. Record the actual visit date, finding, unknown severity/cause
when uncertain, and an optional reduced photo or recorded location only with appropriate consent.
Prepare an offline pack beforehand if needed; keep its saved and Live dates. A stale pack does
not create a new forecast. A no-patches or green display does not establish crop health.

The app's visit form is not a full study database. Maintain a private study sheet linked by
study visit id and field id/date. At minimum record:

- selection arm and rule; assigned forecast/window and evidence quality;
- completed, skipped, declined or inaccessible, with reasons;
- actual visit time, travel and inspection minutes, repeated-alert count;
- observation JSON id/reference, symptom/severity/cause including unknown;
- independent review decision (useful / no relevant finding / uncertain), reviewer code/date,
  and whether the reviewer could see the warning;
- permission/consent status, photos/location inclusion, deviations and follow-up visit coverage.

Export local JSON plus a backup at agreed intervals; embedded photo bytes and chosen recorded
locations are included in current backups, with the 5 MiB limit. CSV is useful for reading but
omits attachments and is not a restore file. Preview adviser reports before choosing private
details. A basic field link carries no private observations. Use only the agreed private transfer
route; central sync/adviser accounts are not currently available.

## Blank final report — fill only after the trial

| Measure | Queue visits | Comparison visits | Limitations |
| --- | --- | --- | --- |
| Assigned / completed / skipped / uncertain | Not measured | Not measured | No trial run |
| Independently confirmed useful visits / completed visits | Not measured | Not measured | Define outcome beforehand |
| Checked warned windows without relevant finding | Not measured | Not applicable | Require adequate window coverage |
| Confirmed findings in sampled non-warned windows | Not applicable | Not measured | Not whole-population sensitivity |
| Repeated alerts per field/week and reported alert burden | Not measured | Not measured | Retain all alert counts |
| Travel / inspection minutes, reported separately | Not measured | Not measured | Include skipped/access constraints |
| Missing/unreviewed/unobservable cases | Not measured | Not measured | Never silently count as negative |

Report denominators, sampling/coverage differences and uncertainty alongside any comparison.
Account for repeated visits to the same field when interpreting uncertainty; do not treat them
as independent farms. Include deviations and unknown cases. Do not claim causal yield savings,
diagnosed disease or universal usefulness from a small observational trial. Create small
follow-up issues only from actual findings, with anonymised evidence and concrete acceptance
checks. Update #192 with the actual report and remaining limitations only after real execution.
