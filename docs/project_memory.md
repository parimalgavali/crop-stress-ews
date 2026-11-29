### Review correctness fixes (ADR 0100)
- Check/note persistence failures are visible; untouched notes stay intact. Replacement restore
  validates incoming data without requiring damaged current records to be readable.
- Visit writes/restores share one record validator and 10,000-character note limit.
- Season-date responses ignore obsolete requests; map readiness replays selection/focus/draft.
- Field import validates exact CRS and geographic polygon coordinates; CLI kind is required.
- Optical-coverage facts require stale optical evidence, not radar/weather missingness.
- Scouting persistence values and keys use the same sorted rows. Historical comparisons are
  withdrawn pending rerun; required historical data is unavailable in this checkout.

### Maintainability cleanup (ADR 0099)
- SeasonTimeline owns replay-control rendering; App retains playback/selection state. Browser
  connectivity lives in useOnline. Shared LEVEL_RANK orders all frontend warning severities.
- Group validation checks unknown records before accessing fields and uses sets for duplicate
  IDs/names. Malformed imports fail without replacing stored work. Existing limits are unchanged.
- Exact duplicated historical memory sections were removed; unique decisions remain.

### Current scope: personal learning (ADR 0098)
- The owner is the intended user. Real participant studies (#188) and partner field trials
  (#192) are removed from the active roadmap and closed as not planned. Earlier preparation
  records below are historical; no recruitment, observations or validation took place.
- Historical Play season requires a field present in the current collection, with a bilingual
  selection hint. Changing/clearing the field or changing mode/year stops playback.

### Regional-warning research plan (ADR 0077)
- docs/regional_warning_experiment.md (#172) requires independent dated outcomes and a future
  season check. No new regional score or change to the served model has been implemented.

### Field-trial preparation (ADR 0076)
- Proposed protocol in docs/field_trial.md (#171); no recruitment or field validation performed.
  Device-local records remain unchanged. Comparison visits and independent review are required.

### Visible evidence summary (ADR 0075)
- Live cards show existing quality status and last clear image before conditions (#170).
  Missing status is unknown; risk and quality remain separate. Summary is read aloud.

### Clear field-warning language (ADR 0074)
- Alerts describe the peer-relative canopy target, suggest inspection, and do not diagnose or
  prescribe treatment. Forecast cards share bilingual next steps with read-aloud (#169).
  Green does not confirm health; no forecast is not low risk. Cooldown and sending rules are unchanged (story #168).

# Project memory

### Alerts only on write-protected ntfy topics (ADR 0073)
- `alerts.send()` needs `NTFY_TOKEN` (Actions secret) and posts to `NTFY_URL` (repo variable)
  with a Bearer token; no token → nothing sent. Server must allow only that token to write
  `cropews-nrw-*`. Live card link needs build var `VITE_NTFY_URL`.

### Read-aloud and layout UX pass (ADRs 0071/0072)
- `web/src/speech.ts`: shared read-aloud helper — best-voice selection
  (natural/neural/Google preferred), per-sentence utterances, rate 0.98;
  `RiskCard` + `LiveCard` both use it.
- Split layout: `.main` 50/50 map|panel on desktop, sticky `.panel-tools`
  (field picker + prev/next); mobile map 45 vh → 26 vh once a field is picked
  (`main.has-selection`). Card order: status → Listen → CheckedIt → weather →
  chart → patch map → photo → evidence → spring note → "More" details
  (alerts, link, print, visit log) → scoreboard.

### Subfield anomaly view (ADR 0070)
- `cropews.subfield`: mask_quality / anomaly_zones (median−0.15, 4-conn, ≥4 px) /
  downsample(≤28) / field_subfield; `live_update._subfield_maps` fills
  `payload["subfield"]`; web `SubfieldMap` renders grid + bilingual patch line.

### EO encoder check rejected (ADR 0069)
- Frozen embedding is strictly weaker than trained GRU-D, which already failed the
  2022 gate; input cadence also mismatches Presto/Prithvi. Not run.

### Thermal fusion rejected (ADR 0068)
- Landsat ST check: ~2 usable obs/field/month at 100 m — 10× below 5-day cadence;
  licensing/latency fine. Bounded check failed before implementation.

### GRU-D corrective rerun (ADR 0067)
- Post-decay-fix rerun: GRU-D 30d 0.833/0.804/0.792 on 2022 — below LightGBM at every
  horizon; sequence models stay non-adopted. Pre-fix "GRU-D wins" claims superseded.

### Matched peers rejected (ADR 0063)
- District × soil-class peers (min_peers=5) lose on 2022 at all horizons, both models;
  district peers stay. `build_features(peer_key=)` kept for future experiments.

### Run manifest (ADR 0066)
- `demo_evaluation` manifest: observations, parameters, runtime_seconds,
  artifact_sha256; `--check fixtures/demo_expected.json` verifies stable keys.

### Run budget (ADR 0065)
- `run_health` emits extraction_minutes/scenes_s2/s1/cache_hit/freshest_s2; health
  line shows "update took X min". Cost tracked as runtime + scenes, not money.

### Weekly digest (ADR 0064)
- `web/src/live.ts` weeklyDigest: deterministic one-liner over live.scouting —
  queue size, dominant first reason, freshest s2_days_ago. No LLM.

### Interchange contract (ADR 0062)
- `src/cropews/interchange.py`: cropews-fields v1 GeoJSON (EPSG:4326, ha),
  cropews-scores v1 CSV (directive line, issued_at/feature_cutoff mandatory),
  cropews-observations v1 (= web envelope). ContractError on violations.
- Simulated adapter fixture in `fixtures/adapter_demo/`; CLI `scripts/import_validate.py`.

### Scorecard v2 (ADR 0061)
- scoreboard schema_version 2: issued/eligible/withheld/pending/evaluated/pending_outcome/
  unobservable + auroc_persistence; rebuild outcomes.parquet with keep_nan=True for the split.

### Visit observations (ADR 0060)
- `web/src/observations.ts` (key `cropews.observations.v1`): structured visit records +
  versioned JSON export; device-local only, review_status tracks adjudication state.

### Alert cooldown (ADR 0059)
- `alert_state` on latest.json dedups ntfy repeats: re-alert only after 10-day cooldown once
  the field went non-red. send_alerts stamps state back onto the payload every run.

### Scouting queue (ADR 0058)
- `scouting.scout_queue` (14d, budget 10, stable tie-break, unavailable visible) →
  `payload.scouting`. Historical capture comparisons are superseded by ADR 0100: the
  persistence calculation misaligned sorted values and field/date keys. Rerun before claiming superiority.

### Evidence card (ADR 0057)
- `live.evidence` → `payload.evidence`: per-field observation ages, model_version, issued_at,
  usable_peer_count, quality_status (ok/limited/insufficient) + reason codes; null = unknown.

### Environment lock (ADR 0056)
- `requirements-lock.txt` (pip-compile, all extras, py3.10) pins the full tree; regenerate on dep
  changes.

### Reproducible mini-run (ADR 0055)
- `python -m cropews.demo_evaluation`: synthetic fixture → labels → model → AUROC + lead time.

### Model comparison (ADR 0054)
- `paired_auroc_diff` (field bootstrap of AUROC_A−AUROC_B) is the decision rule for challenger
  checks; CI-overlap superseded.

### Check-my-field gap (ADR 0053)
- `optical` skips scenes <20d before the latest clear one (was inverted); exported with injectable
  deps for flow-level tests.

### Reason text (ADR 0052)
- `top_reasons(contrib, x)`: physical phrasing only when raw data supports it, else attribution
  ("X contributed to the estimate"); `kind` field = fact|attribution.

### Aligned issuance (ADR 0051)
- Scoreboard: rows with issued_at day > origin date = `stale_origin`, never scored. Log rows
  carry `model_version`.

### Event lead time (ADR 0050)
- Alarm hits only if origin < onset <= origin + horizon_days; exact event onsets, all events
  reported, `n_alarms` = repeated-alert burden. 2024: 21/31 warned, median 13 d (supersedes
  "21 of 29, median 15 d").

### GRU-D input decay
- `w_x`/`b_x` init 0.1/0.01 (ADR 0049); zero-init left the decay dead (review 4.1). Pre-fix GRU-D scores predate learned decay.

## Purpose

Personal learning project, clarified by the owner on 2026-11-29. The owner has no recruited
users or trial partners. Prior portfolio context is historical; real participant/field trials
are deferred, not completed. Local workspace experiments are in scope; no paid/public hosting
is required. This is not a production product for farmers.

## Current decisions

- Region NRW, crop winter wheat, seasons 2019–2025 — [0001](decisions/0001-region-crop-seasons.md)
- Data sources and access — [0002](decisions/0002-data-sources.md)
- Test season is 2024 (wet year), not 2022: in NRW, 2022 was a good wheat year.
- Sentinel-1 RTC backscatter per field, ascending/descending kept separate — [0004](decisions/0004-sentinel1-rtc.md)
- Weather from DWD HYRAS + AMBAV 1 km daily grids at field points — [0005](decisions/0005-dwd-weather-grids.md)
- 5-day grid (t − 5 d, t], satellite values never forward-filled, `*_observed`/`*_days_since` masks — [0006](decisions/0006-five-day-grid.md)
- Stress label: NDVI/NDMI z < −1.5 vs training-only (district, 10-day bin) baseline, ≥ 2 clear dates, onset ≤ 30 June — [0007](decisions/0007-stress-label.md), [labels](labels.md)
- Label sanity outcome: tracks yield loss within seasons (ρ −0.46), not across seasons; revise before US-09 — [0009](decisions/0009-label-sanity-outcome.md), [results](label_sanity.md)
- Stress label reference: same-date district peers, not climatology (removes dry-spring season shifts) — [0010](decisions/0010-peer-reference-label.md)
- Sequence models: GRU-D + LSTM on causal windows, mask + time gaps, validation-only selection, Platt calibration; torch in optional `seq` extra — [0011](decisions/0011-sequence-models.md)
- API serves precomputed test/extra-season predictions from the validation-calibrated logistic model; reasons = summed logistic contributions; red/amber at 90%/75% validation specificity — [0012](decisions/0012-api-and-demo-model.md)
- UI: one screen (map + accessible field list + timeline), colour never alone (symbol + word), Web Speech read-aloud EN/DE, Playwright E2E with mocked API — [0013](decisions/0013-one-screen-ui.md)
- Live demo: GitHub Pages static build reading committed `web/public/demo/<year>.json` (only exception to the no-derived-data rule); FastAPI + PostGIS stays the local/CI backend — [0014](decisions/0014-static-pages-demo.md)
- Live season 2026/27: Pages job every 5 days writes `live/latest.json` (180 arable LWK parcels, observations only; forecasts from 5 April 2027) — [0015](decisions/0015-live-season.md)
- Code is MIT-licensed; datasets are not redistributed and keep their own licences — [0003](decisions/0003-code-licence.md)

## Week-1 data inspection results (2026-10-26)

| Year | Winter-wheat fields | Area (ha) | NRW yield (t/ha) |
|---|---:|---:|---:|
| 2019 | 71,421 | 244,865 | — |
| 2020 | 65,152 | 223,959 | 8.66 |
| 2021 | 64,911 | 222,794 | 7.93 |
| 2022 | 67,438 | 231,667 | ~8.9 (preliminary) |
| 2023 | 69,286 | 235,247 | 8.22 |
| 2024 | 54,384 | 188,218 | 7.02 |
| 2025 | 69,546 | 238,629 | ~9.0 (preliminary) |

- Median field size 2.4 ha; 59% of fields ≥ 2 ha.
- Largest wheat districts (mean ha): Soest 18.9k, Warendorf 16.2k, Höxter 16.1k, Coesfeld 15.5k,
  Düren 13.7k, Lippe 12.3k, Rhein-Erft 10.9k.
- Sentinel-2 cloud check (60 fields ≥ 2 ha near Soest, April–July, field clear if ≥ 80% of
  pixels are SCL 4/5): median 15 clear dates per field in 2022, 12 in 2024; median longest gap
  ~25 days. Sentinel-1 is needed for the 14/21-day horizons.

## US-13 live demo hosting (decided 2026-10-27)

Options presented to the owner:

- **A) GitHub Pages + precomputed JSON (chosen, recommended).** Free, no accounts, never sleeps.
  The same React UI loads `demo/2024.json` / `demo/2025.json` (demo fields, dates, 7/14/21-day
  risk, level, reason codes, EN/DE texts, attribution). Needs one exception to the
  "no derived data in git" rule, for these files only; sources allow redistribution with credit.
- **B) Render / Fly.io with the full FastAPI + PostGIS stack (rejected).** Needs the owner's
  account and an API token; free tiers sleep, so the first load is slow; DB must be reloaded.

How it works:

- Generate: `python scripts/export_predictions.py && python scripts/export_static.py`
  (writes `web/public/demo/<year>.json`; commit them).
- Build: `VITE_STATIC_DEMO=1 VITE_BASE=/crop-stress-ews/ npm run build` in `web/`.
- Deploy: `.github/workflows/pages.yml` on every push to `main` (Pages source = GitHub Actions).
- URL: https://parimalgavali.github.io/crop-stress-ews/ (live once the stacked PRs reach `main`).
- Regenerate the JSON after any change to served predictions. Current JSON: six districts, 190 fields per season (~0.64 MB each).
- Details and trade-off table: [ADR 0014](decisions/0014-static-pages-demo.md).

## Open questions / next steps

- W9 live season (Issues #34–#40): US-15 live pipeline done (ADR 0015). Next: US-16 winter checks (emergence, waterlogging), US-17 check my field, US-18 in-season winter-wheat mapping (needed before 5 April 2027), US-19 forecast weather, US-20 prospective forecast log, US-21 alerts. LWK `TSCHLAG` = current declared parcels (dl-de/by-2-0); HYRAS current-year file is updated daily; AMBAV is monthly.
- US-16 winter checks (Issue #35, ADR 0016, [winter_checks.md](winter_checks.md)): extractors take `--window winter` (1 Oct – 31 Mar, `_winter` files in `data/interim/s2w`, `s1w`). Emergence peer-z flag: spring event rate 0.43–0.69 flagged vs 0.12–0.19 others, AUROC 0.69–0.75, but fails in test 2024 (0.56; cloudy winter, problems came in spring). Waterlogging = VV drop ≥ 3 dB after ≥ 20 mm/7 d rain; flags 124/240 fields in winter 2023/24 vs 28/240 in 2021/22, but does not predict which field gets a spring event. Live use waits on US-18 (which current parcels are winter cereals).
- US-18 winter-wheat map (Issue #37, ADR 0018, [winter_wheat_map.md](winter_wheat_map.md)): training population = arable Europe-LAND parcels (`ARABLE_CROP_CODES`, matches LWK `ARABLE_USES`), files in `data/interim/s1wa`, `s2wa` with `crops_*.parquet`. One model per cutoff (1 Dec/1 Feb/1 Apr) because a full-winter model collapses to p≈0 before April. Test 2024 at 1 Apr: wheat AUROC 0.86 but recall 0.54 (late sowing after wet autumn 2023), winter cereal AUROC 0.92; 2025: 0.92/0.94. Model bundles are joblib files in `/models/` (ignored), published as release asset `cropmap-v1`; Pages workflow downloads them and passes `--cropmap models`. No guess before 1 Dec. S1 winter extraction ≈1 h per district-season.
- US-19 weather forecast (Issue #38, ADR 0019, [weather_forecast.md](weather_forecast.md)): DWD ICON via Open-Meteo (CC BY 4.0, CORS, non-commercial free tier). Archived runs with lead time only from Feb 2024. Perfect-forecast features add nothing on 2022, so the risk model is unchanged; the forecast is display context only (`forecast[district]` in `latest.json`). Archive cached in `data/interim/forecast/icon_<district>_<year>.parquet`.
- US-20 forecast log (Issue #39, ADR 0020, [forecast_log.md](forecast_log.md)): append-only `forecasts.csv` on orphan branch `forecast-log` (never `main`), written by scheduled/manual Pages runs (`contents: write`). Scored only after `date + horizon` with outcomes from `outcomes.parquet` on the same branch. 2025 replay = offline AUROC exactly. Filling it needs live spring scoring, US-22 (Issue #46).
- US-22 live spring risk (Issue #46, ADR 0021): `risk_live.joblib` (no AMBAV features, since AMBAV is monthly) from `scripts/export_live_model.py`, release `risk-v1`. From 5 Apr to 31 Jul, `live_update.py --risk-model` scores `spring_monitoring` parcels and writes `risk` + `forecasts` to `latest.json`.
- US-21 alerts (Issue #40, ADR 0022): ntfy topic per field `cropews-nrw-<field_id>`, write-protected with `NTFY_TOKEN` since ADR 0073. No personal data. Scheduled runs alert only fields that newly turned red.
- Review fixes after US-21: push deploys reuse the deployed `live/latest.json` (only scheduled/manual runs publish new lights and send alerts, so no red change is skipped); release model files must match `models.sha256` before they are unpickled (update it when republishing `cropmap-v1`/`risk-v1`); live risk drops horizons ending after the 30 June senescence cutoff and stops on 23 June, like the replay export; scoreboard adds `no_outcome` (due, but no label).
- S1/S2 extractors retry a scene read 3 times (`READ_ATTEMPTS`) and then skip the scene: the first Pages run after the live-season merges (run 40716638280) lost all Live data to one truncated Sentinel-1 COG tile (`TIFFReadEncodedTile() failed`).
- US-14 six-district rerun (Issue #31; Sentinel-1 42/42 done): test 2024, 190 fields. Served logistic AUROC 0.74 / 0.80 / 0.77 (7/14/21 d) vs persistence 0.72 / 0.72 / 0.70; best research model GRU-D 30-day window 0.83 / 0.81 / 0.80. CIs still overlap persistence (ADR 0008 gate not met). Red alarms before 21/29 onsets, median 15 d. Sentinel-1 ablation no longer shows an effect on validation (test −0.03 only), so the earlier "Sentinel-1 matters most" Soest claim is withdrawn. Düren had no 2024 onsets; Coesfeld has many false alarms. Per-district calibration was tested cross-fit on 2022 and rejected (ADR 0037): it moves false alarms between districts instead of reducing them — the Coesfeld signal is less separable, not miscalibrated.
- Label sanity check done (US-07, [week 3](milestones/week-03-label-sanity.md)); next: revised label ADR chosen on 2022, then US-09.
- US-13 README rewritten (results table, architecture diagram, UI screenshot `docs/img/ui.png`, full pipeline). Live demo decided and built (see below); 2-minute video still open.
- US-12 error analysis + model card ([error_analysis.md](error_analysis.md), [model_card.md](model_card.md)): Soest 2024 red alarms preceded 6/9 onsets (median 17.5 d); sensitivity drops with long S2 cloud gaps. Superseded by US-14 six-district numbers.
- US-11 UI done ([ui.md](ui.md)): `web/` React + Vite + MapLibre; CI job `web` runs tsc, eslint, vitest, Playwright. Node 20 via nvm locally.
- US-10 API done ([api.md](api.md)): FastAPI + PostGIS + Alembic, `docker compose up`; API tests run against a PostGIS service in CI. Next: US-11 UI.
- US-09 sequence models ([results](sequence_models.md)): on Soest on par with LightGBM (validation-selected LSTM, test 7 d AUROC 0.77; GRU-D 0.82), Sentinel-1 is the most useful input group; CIs overlap. Next: six-district rerun, then US-10.
- US-08b revised label (peer reference): Soest test 2024 LightGBM 0.80 vs persistence 0.66 AUROC at 7 d, logistic best at 14/21 d; CIs still overlap (40 test fields). Next: rerun on all six districts once Sentinel-1 is extracted, then US-09.
- US-08 baselines ([docs/baselines.md](baselines.md), ADR 0008): on Soest (40 fields/season) LightGBM does not beat persistence (test AUROC 0.71–0.76 vs 0.75–0.79, CIs overlap); the gate says revisit the label before US-09. Weather-only rule ≈ chance.
- Sentinel-1, DWD weather and 5-day grid done ([week 2](milestones/week-02-extractors-and-grid.md)); stress label implemented (US-06).
- User stories are GitHub Issues (label `user-story`, milestones W1–W8), each linked to its branch and PR.
- District yields: Landesdatenbank NRW table 41241-03i (open CSV, dl-de/by-2-0), no account needed.
- YieldSAT access, licence and whether its German wheat fields are in NRW.

## US-17 check my field (ADR 0017)

- Browser-only: Planetary Computer STAC search, SAS token and S2/S1 COG blobs allow CORS `*`
  (checked 2026-10-28); DWD opendata does not, so weather comes from the nearest monitored field
  within 15 km of `live/latest.json`.
- `web/src/checkField.ts` mirrors `cropews.live`: S2 SCL 4/5 ≥ 0.8 clear, NDVI on a 20 m grid with
  the baseline-04.00 offset, change against a clear view ≥ 20 days earlier; S1 VV dB change vs
  earlier same-orbit views. `geotiff` 2.1.3 (MIT) for range reads; own UTM projection tested
  against pyproj.
- Drawn fields: NRW extent of the LWK parcels, 0.5–500 ha; a real check took about 10 s.

## US-23 pipeline health (ADR 0023, Issue #52)
- `latest.json` has a `health` block (parcels, with_data, skipped S1/S2 scenes, minutes).
- Scheduled/manual runs: `scripts/check_live_health.py` + live step outcome decide `healthy`. Unhealthy runs open or comment on a `pipeline-health` issue, redeploy the previous `latest.json` and skip the forecast log and alerts; the next healthy run closes the issue.
- The UI shows a stale-data notice (EN/DE, read aloud) when `as_of` is more than `STALE_DAYS` = 7 days old.

## US-16 winter cards on Live (ADR 0016, Issue #35)
- `live_winter` runs Nov–Mar on crop-map parcels with wheat_p ≥ 0.5 (so from 1 December), writes `latest.json` → `winter[field_id] = {emergence: behind|ok|null, z_ndvi, n_clear, radar_dates, wet_date}`.
- Live peers: same-district crop-map parcels, `LIVE_MIN_PEERS` = 5; scale `WINTER_NDVI_PEER_STD` = pooled training-winter SD per district (recompute with `emergence_scores`' pooling if training winters change).
- UI lines: ⚠ behind / ✓ emerged, 💧 standing water on <date> / ✓ none in 30 days (EN/DE, read aloud).

## US-24 installable/offline (ADR 0024, Issue #55)
- `web/public/manifest.webmanifest` + `web/public/sw.js` (registered in `main.tsx`, PROD only). Same-origin only: navigations/JSON network-first with cache fallback, `/assets/` cache-first; OSM tiles never cached.
- Bump `CACHE` in `sw.js` when changing caching rules. Playwright config sets `serviceWorkers: 'block'`; `e2e/offline.spec.ts` allows them.

## US-28 yearly retraining (ADR 0026, Issue #63)
- `scripts/retrain.py --holdout Y --add ...`; `cropews.retrain.fit_bundle` is shared with `export_live_model.py` (reproduces risk-v1 exactly). Gate: `decide()` = mean AUROC gain and no horizon < −0.01.
- Backtest holdout 2025 + add 2024: −0.011 mean, not promoted. Harvest-2026 labels already in the LWK file (`VALIDFROM` 2026), see docs/retraining.md.

## US-27 incremental live extraction (ADR 0025, Issue #61)
- `live_update.py --cache data/live_cache`: S2/S1 Parquet + meta.json, via actions/cache (restore on non-push runs, save only when health is ok). Districts whose fields are all cached re-read from `through − 10 d` (`cache_since`/`merge_cached` in `cropews.live`).
- Default `--n 60`; the stable hash sample keeps the earlier 30 as a subset.
- To force a full re-read (e.g. after changing scene selection), change the `live-obs-` cache key prefix.


## US-26 stable Live sample (ADR 0015 amended, Issue #59)
- Live parcels: `stable_sample(parcels, n, "<season>/<season+1>")` (hash of season + field_id), not `sample_fields`, so weekly LWK edits don't swap the monitored fields; forecast log and ntfy topics depend on stable field_ids.
- The 28 Oct 2026 deploy used the old sample; the next live run switches once to the new one.

## US-30 season chart (ADR 0027, Issue #67)
- `latest.json` has `season` = {fields: id -> [[date, ndvi]], peers: district -> [[date, median]], peer_kind}; built by `cropews.live.season_series` (clear ≥ 0.8, since 1 Oct, ≥ 5 peers per date).
- Web: `components/SeasonChart.tsx`; `chartSummary`/`compareToPeers` in `live.ts` give the accessible name and read-aloud sentence.
- Research list for next stories (Oct 2026): satellite photo of the field, DWD phenology growth stage, GD NRW BK50 soil (dl-de/by-2.0) as a tested feature, Open-Meteo soil moisture as a tested feature, "I checked it" feedback, axe/Lighthouse in CI. Not doing: disease models (ISIP/ProgPuc exist, no labels), spray advice.

## US-31 field photo (ADR 0028, Issue #69)
- Live card button loads the Sentinel-2 TCI (`visual`, 10 m) of the card's `s2_date` from Planetary Computer in the browser, clipped to the field (`web/src/fieldPhoto.ts`, `components/FieldPhoto.tsx`). On request only; not cached offline.

## US-32 nearby growth stage (ADR 0029, Issue #71)
- `cropews.data.phenology` reads DWD immediate-reporter winter-wheat phases (10 sown, 12 emerged, 15 stem, 18 heading, 21 yellow, 22 ripe, 24 harvest) and the observer list; stage = most advanced reached by ≥ half of observers within 40 km since 1 Sep of the sowing year. `latest.json.phenology[district]`; not a model input.
- 28 Oct 2026: 24 NRW observers reported this autumn; 2–4 per core district within 40 km, all "emerged".

## US-33 soil (ADR 0030, Issue #73)
- `cropews.data.soil` reads GD NRW BK50 per field via WMS GetFeatureInfo (`www.wms.nrw.de/gd/bk050`, layer `Bodentyp`, geo+json): soil type, texture, nFK mm, GW_STUFE, SW_STUFE. Live caches it in `data/live_cache/soil.parquet`; `latest.json.soil[field_id]`.
- Model-input test `scripts/soil_eval.py`: no gain on 2022 validation for the logistic model (±0.004), +0.02–0.03 on 2025 within CIs, so not adopted. Candidate for the yearly challenger (ADR 0026).

## US-34 soil-moisture forecast (ADR 0031, Issue #75)
- `cropews.data.forecast.live_soil_moisture` / `archived_soil_moisture` (Open-Meteo forecast / ERA5 archive, daily 0–7 and 7–28 cm, m³/m³); `soil_moisture_features` gives `sm_root_change_5d` = mean of the next 5 days minus today. Live adds `fc_sm_change_5d` to `latest.json.forecast[district]`; the card notes "soil drying out/getting wetter" at ±0.02.
- Model test `scripts/soil_moisture_eval.py`: no gain on 2022 (±0.001), worse on 2024 (−0.01 to −0.04), so not adopted. ERA5 in training ≠ forecast model live, so the Live model stays as in ADR 0021.

## US-35 "I checked it" (ADR 0032, Issue #77)
- Live cards: 👍/👎 saved in `localStorage["cropews.checks.v1"]` (date, ok, worst light at the time); undo; agreement count over checks made while a light was shown. Nothing is sent; no central collection (needs privacy design + backend).
- Code: `web/src/fieldChecks.ts`, `web/src/components/CheckedIt.tsx`.

## US-36 accessibility CI (ADR 0033, Issue #79)
- `web/e2e/a11y.spec.ts`: axe WCAG 2.1 A/AA on replay + Live cards, EN/DE, in the CI Playwright step; map canvas excluded. New dev dependency `@axe-core/playwright` (installed by `npm ci`). Fixed: map container `role="region"`, underlined map credit links. Manual user testing is still needed.

## US-37 field deep link (ADR 0034, Issue #81)
- `?field=<id>` → Live mode + selected; `web/src/fieldLink.ts`; copy button on each Live card (clipboard, prompt fallback); unknown id shows a pick-hint. Playwright lang buttons must be scoped to the `Language|Sprache` group — button names ending in "EN" collide.

## US-38 winter frost card (ADR 0035, Issue #83)
- `live_forecast` fetches `snowfall_sum` too; `forecast_summary` adds `fc_snow_5d_cm` (0 when the column is absent, e.g. archived data). Card: frost under snow / on bare ground / "hard frost on bare ground" at `fc_tmin_5d_c <= -8` (`HARD_FROST_C`, `SNOW_CM = 1` in `web/src/live.ts`). Display context only.

## US-39 health line (ADR 0036, Issue #85)
- `healthLine(live.health, lang)` in `web/src/live.ts` → footer of Live view: "Data check: W of N watched fields have data", ⚠ when < 50 % (`MIN_DATA_SHARE`) or scenes skipped. `health` block already existed in `latest.json` (ADR 0023).

## kNDVI label test (ADR 0038, rejected)
- `scripts/kndvi_label_eval.py` rebuilds labels with `kndvi = tanh(ndvi**2)` + ndmi; loses ~0.005 AUROC on 2022 at all horizons → NDVI labels kept. Peer-departure labels don't suffer NDVI saturation the same way absolute indices do.

## YieldSAT outcome check (ADR 0039, blocked)
- YieldSAT (CVPR 2026): 299 German fields (~188 wheat, 2018–2022) with combine-harvester yield maps. Access only via a gated request form on yieldsat.github.io; no public mirror; field locations anonymized so NRW coverage is unverifiable. Needs a human to request access.

## Frost low-spot map (ADR 0040, blocked)
- Terrain spread exists (Höxter fields 108–326 m, Soest 71–390 m) but no open dataset resolves 10–100 m cold-air pools (ICON ~6.5 km, DWD ~20 stations/NRW). Not validatable → not built.

## US-44 overview strip (ADR 0041, Issue #95)
- `overviewCounts(live.risk)` / `worstFieldId` / `worstLevel` in `web/src/live.ts`; strip renders only when `live.risk` non-empty, counts fields by worst horizon light; button selects worst field.

## US-45 weather strip (ADR 0042, Issue #97)
- `forecast_summary` writes `fc_days` (5 daily date/pr/tmin/tmax). `web/src/components/WeatherStrip.tsx` renders rain bars + lo/hi temps on the Live card; display only, never a model input.

## US-46 field navigation (ADR 0043, Issue #99)
- ◀/▶ under the field `<select>` step through `options` order (worst light first); Live only, no wrap-around.

## US-47 printable report (ADR 0044, Issue #101)
- `window.print()` button + `@media print` hides chrome; `.print-only` block carries site/district/field id/as-of/deep link. No QR (dependency/service avoided).

## US-48 intro overlay (ADR 0045, Issue #103)
- One-shot dialog (localStorage `cropews-intro-seen`): lights legend + pick-a-field + read-aloud hint, EN/DE; "?" chip reopens.

## US-49 field notes (ADR 0046, Issue #105)
- `FieldCheck.note` (≤280 chars) via `setNote` in `web/src/fieldChecks.ts`; textarea on the card; read aloud; device-local only.

## US-50 season rain (ADR 0047, Issue #107)
- `season_rain()` in `src/cropews/data/forecast.py` → `payload["season_rain"]` per district; `seasonRainLine` in `web/src/live.ts`; display only.

## US-51 basemap toggle (ADR 0048, Issue #109) — REMOVED 2026-11-03
- Owner judged the Map/Light/Dark chips unnecessary; single OSM streets base.

## Saved fields (#175, ADR 0078)
- web/src/savedFields.ts and MyFields.tsx: cropews.saved-fields.v1 stores stable Live ids,
  personal names and districts. No account/upload; failures visible. Replay ids not saved.

## Backup (#176, ADR 0079)
- backup.ts / BackupTools: versioned local JSON download of names, checks/notes, observations.
  Files/images/caches/reports excluded and explained. No upload; unreadable data fails visibly.

## Restore (#177, ADR 0080)
- restore.ts validates the whole file before preview. Merge preserves names/deduplicates records;
  replace requires acknowledgement. localStore.ts wraps all browser work access; one atomic
  cropews.local-data.v1 snapshot supersedes legacy keys after restore. New writes update it.

## Keyboard access (#178, ADR 0081)
- IntroDialog contains focus, supports Escape and restores opener focus; skip link goes to
  field controls. Native select test waits for options and uses type-ahead, avoiding macOS popup.

## Phone access (#179, ADR 0082)
- 48 px app buttons, wrapping controls, scrolling help and document scrolling on small screens.
  Timeline retains slider plus previous/next date buttons. EN/DE phone/doubled-text tests.
- Help legend now stacks each light and meaning vertically in EN/DE (owner follow-up, 27 Nov).
## Satellite clarity (ADR 0083)
- #203: subfield assessment requires >=10 finite clear pixels and >=80% interior coverage.
  Legacy assessment is unknown; UI/read-aloud share patchSummary. No model change.
- #204: patch map has symbols/legend and explains within-field comparison and 20 m analysis;
  displayed cells may aggregate. Absent patch entries get an unavailable message.
- #198: season chart labels dates and −1..1 NDVI scale; accessible observation table and
  explanation of dots/lines are shared with read-aloud. No daily measurements invented.
- #199: season.peer_support adds unique counts and retained/previous membership per district/date;
  chart/speech identifies group and district and explicitly labels unknown legacy metadata.
- #200: descriptive chart comparisons require same date, known crop kind and >=5 known peers.
  Coverage changes exposed in summary/table. Published 26 Nov data has changing membership in
  most adjacent eligible dates; specific screenshot jump is not diagnosed (ADR 0083).
- #201: photos report actual acquisition date and effective extraction spacing; shared EN/DE
  explanation/readout distinguishes source detail, cloud clarity and transparent no-data.
- #202: on-demand photo has overview/pixel modes over the same unchanged raster; no sharpening,
  new fetch or extra detail. Both modes retain date/source and resolution explanation.
- #205: ReadFieldButton in upper controls combines selected forecast/guidance and Live summary;
  duplicate selected-card speakers hidden; drawn-field playback remains separately labelled.
  Stop/cancel on identity, language or text change. Phone control stays at upper right.

## Field visit view (#180, ADR 0084)
- LiveCard offers an EN/DE visit mode with saved name/id, data date, evidence freshness,
  existing warning above, checklist and expanded ObservationLog. Full Live remains available;
  charts/conditions stay in expandable details. Shared read-aloud includes checklist and limits.
- One stable ObservationLog survives mode changes; writes fail visibly, retaining the form.
  No new warning calculation, account, upload, automatic visit or treatment advice.
- CI206 failure was an ambiguous getByRole(status) test after adding speaker status; scope the
  checked-field assertion to its message. Missing forecasts remain distinct from low risk.

## Offline visit packs (#181, ADR 0085)
- OfflineVisits remains reachable even when Live data is unavailable. Save selected field
  boundaries, names, warning/evidence text+dates and checklist as a frozen bilingual snapshot.
- cropews.visit-packs.v1: maximum 5 packs / 4 MiB, separate from backup and local-work restore.
  Download/write failures are explicit; removal retains observation records. No new forecasts.
- SW cache v2 acknowledges explicit root/loaded JS/CSS preparation before a pack is persisted.
  No OSM tiles, remote images or alerts are cached. Saved visits use a local boundary outline.
- Saved ages are as of the recorded Live date. The saved reader has a distinct label and stays
  in the card; starting it stops the other reader's queue. Browser eviction is still possible.

## Readable visit CSV (#182, ADR 0086)
- ObservationLog retains JSON and adds an all-visits CSV download using current saved names.
  Shared observationText labels provide EN/DE columns/categories and explicit unknown/review state.
- visitCsv validates visits/names with the backup contract, reads fresh storage, never writes.
  UTF-8 BOM, quoted cells/embedded quotes/CRLF preserve accents and multiline notes. Leading
  formula characters, including after Unicode control/format characters, get an apostrophe.
- CSV is explicitly for reading/analysis; backup remains the restore path. Stored text is unchanged.

## Optional visit position (#183, ADR 0087)
- VisitLocation requests one fix only after a click; coordinates/accuracy/time stay in memory.
  Clear/unmount invalidates late callbacks. Decline/timeout/unsupported/poor accuracy are explicit.
- Subfield georef includes native SCL-window affine/EPSG and downsampling strides. Northern UTM
  positions project onto the actual grid, with accuracy ellipse. Legacy grids explicitly cannot
  place a marker until a new extraction. No route, field access or damage diagnosis is inferred.
- Integrate completed #181/#182 branches because their merges did not reach main.

## Stable replay field navigation (ADR 0088)
- Selector labels use permanent field_id, never current risk rank. Replay order is field_id;
  Live retains worst-first order. Date changes retain selected identity and update warnings.
- Map focuses only when selected identity changes, preserving pan/zoom during replay. Stale
  field-list requests are ignored. Regression tests cover reversed risks and camera fitting.

## Visit attachments (#184, ADR 0089)
- ObservationLog supports one resized embedded JPEG photo and optional click-requested location.
  Preview/removal and preparation/permission/storage failures are visible. No diagnosis/upload.
- Observation.photo_data/location are additive schema-1 fields. Atomic save retains form on quota
  failure; unreadable visit data is not overwritten. 700k encoded photo / 3 MiB visits limits.
- Embedded photo bytes and coordinates now round-trip through JSON and backup/restore, superseding
  earlier photo exclusion policy. Original/referenced external files remain excluded. CSV omits
  attachments. Backup generation enforces the same 5 MiB limit as restore.

## Selected adviser report (#185, ADR 0090)
- FieldReport opens in selected Live field's More section. Default no visits/private details;
  choose observations and separately opt into notes/photo bytes/precise coordinates.
- Sandboxed preview and download/native share use identical escaped standalone HTML. No scripts,
  remote resources or automatic sharing. Native share unsupported/error -> explicit download.
- Public summary deliberately excludes private field-check/read-aloud notes. Ordinary field
  links do not include local records. Existing print and links remain available.

## Boundary import (#186, ADR 0091)
- ImportFields supports cropews-fields v1 GeoJSON, explicit EPSG:4326; <=1 MiB/100 features.
  Preview outlines/names and invalid/duplicate counts before atomic approval. No GIS topology repair.
- Imported saved fields retain source/boundary/crop/imported_id; namespaced field_id prevents
  collisions with monitored forecasts. My fields shows unmonitored outlines and visit logs.
- Existing backup/restore includes and validates imported boundaries; no new storage key/upload.

## Local groups (#187, ADR 0092)
- cropews.groups.v1 stores id/name/member field_ids; group filter applies only to My fields.
  Create/rename/remove/membership writes are local, bounded and errors preserve existing data.
- groups optional in schema-1 backups; old backups restore empty/merge preserves current groups.
  Same-name/id merges union membership and retain local names. Snapshot has fourth work key;
  old three-key snapshots remain readable. Replacement/count previews mention groups.
- Removing a group retains fields and visits; grouping never grants other people access.

## Usability sessions (#188, ADR 0093)
- docs/research/usability-session-kit.md prepares EN/DE consent/tasks/results/follow-up workflow.
  No outreach, participants, sessions or findings occurred. Real execution remains open.

## Optional sync decision (#189, ADR 0094)
- docs/optional-sync-plan.md defines opt-in data transfer, owner permissions, account-bound queue,
  revision conflicts, retention/export/deletion, separate adviser reviews and operating costs.
- Future managed Supabase/Frankfurt architecture is a plan, not a provisioned service. Prices and
  region/RLS assumptions checked against official sources 2026-11-29.
- Current NO-GO: missing supported project/operator/budget and real isolation/backup evidence.
  #190/#191 remain open; no sync UI/mock, upload, credentials or automatic invitations added.

- Sync implementation GO (supported staging + operator/budget/design) is separate from release
  GO (real isolation/conflict/backup evidence produced by implementation). Neither exists today.

## Field-trial execution preparation (#192, ADR 0095)
- docs/research/field-trial-execution-kit.md operationalises #171 with unmet prerequisites,
  current visit/export steps, study-sheet requirements and a blank results table.
- No partners, consent, real visits or measured results. #192 remains open; no automatic outreach.

## Owner scope clarification and local sync (#190, ADR 0096)
- Owner chose local-in-repo learning and has no real users/partners. #188/#192 are deferred/out of
  current scope, not completed experiments. Hosted-production NO-GO remains; local implementation GO.
- Local FastAPI/SQLite workspace supports explicitly created accounts, owner-isolated revisioned
  backup snapshots, visible conflicts, exports/sign-out/deletion and account-free local app use.
- UI requires VITE_LOCAL_WORKSPACE=1; Docker publishes only 127.0.0.1:8001. Tokens are memory-only,
  hashed sessions expire; server API is no-store and SW v3 bypasses workspace routes. No paid hosting.
- Real API + two-profile browser test verifies offline conflict preservation. Not real user testing.

## Local adviser learning workspace (#191, ADR 0097)
- Existing local accounts receive explicit per-field view/edit invitations and must accept.
  Every shared read/write/status action checks server permissions; revoke/downgrade is enforced.
- Owners assign due-dated visits; planned/completed/cancelled states are manual. New adviser
  findings append to owner snapshots and advance revision, triggering normal sync conflict handling.
- Reviews store author/decision/note and immutable original source separately, without changing
  original observations or model predictions. Role is self-reported, not professional verification.
- Collaboration tables persist in local SQLite. Separate JSON report is available; normal app
  backups do not restore grants/tasks/reviews. No external invitation or real field study.

- fixtures/local-learning-fields.geojson supplies explicitly synthetic unmonitored rectangles for
  trying local visits/sync/adviser access without real farm data, GPS or recruited participants.

- Repository scope reconciliation: #188/#192 are closed as not_planned/deferred based on the
  owner's learning-only clarification, not as completed experiments. #190/#191 local variants
  are implemented in PR #219/#220 and await merge. README links the self-guided local walkthrough.
