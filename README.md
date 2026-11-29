# crop-stress-ews

Satellite-and-weather forecasting of **relative winter-wheat canopy anomalies in North
Rhine-Westphalia (NRW)**. For any field and date, it predicts the risk that the field starts
falling behind its district peers within **7, 14 and 21 days** — a satellite-observable proxy
event. It is investigated as a *crop-stress early warning*, but the prediction target is the
canopy anomaly, not a diagnosed stress cause; agronomic interpretation needs independent
field observation. Inputs are Sentinel-2 optical data, Sentinel-1 radar and DWD weather. The
reasons are written in plain language, and a one-screen web app can read them aloud.

**Web app:** <https://parimalgavali.github.io/crop-stress-ews/> — static build with historical
2024/2025 replay ([ADR 0014](docs/decisions/0014-static-pages-demo.md)) and a separate Live view
for periodically refreshed 2026/27 observations; spring forecasts from 5 April 2027
([ADR 0015](docs/decisions/0015-live-season.md)).

**Personal learning workspace:** run account sync, local adviser permissions and visit assignments
on your own computer using separate browser profiles. No paid hosting, real users or email
invitations are required. Start with the [local setup and walkthrough](docs/local-workspace.md)
and [synthetic sample fields](fixtures/local-learning-fields.geojson). Public/default builds
remain account-free. Real usability sessions and partner field trials are deferred, not completed.

**Reproduce the environment:** `pip install -r requirements-lock.txt` (pinned).

**Try it offline:** `python -m cropews.demo_evaluation` runs the causal chain on a synthetic fixture (no network).

**In two minutes:** [one-page case study](docs/case_study.md) · [demo script](docs/demo_script.md).

![One-screen UI: field map, 7/14/21-day traffic lights with reasons, read-aloud and season replay](docs/img/ui.png)

## Results (test season 2024, held out; six districts, 190 fields)

| Horizon | Served model (logistic, calibrated) AUROC [95% CI] | Persistence baseline | Red alarm: sensitivity / false alarms per 100 fields |
|---|---|---|---|
| 7 d | 0.74 [0.65–0.83] | 0.72 | 0.32 / 35 |
| 14 d | 0.80 [0.72–0.86] | 0.72 | 0.31 / 39 |
| 21 d | 0.77 [0.68–0.85] | 0.70 | 0.36 / 71 |

- **Early warning:** red alarms covered 21 of 31 events (68%) — counted only when the alarm's own
  horizon contained the onset ([ADR 0050](docs/decisions/0050-horizon-aware-lead-time.md)) — with a
  median **13 days** of lead time and ~3.7 repeated alerts per warned event; the older
  "21 of 29, median 15 days" figures (any-alarm-in-21-days rule) are superseded.
- **Best research model:** after the input-decay fix ([ADR 0067](docs/decisions/0067-grud-corrective-rerun.md)),
  the validation-selected GRU-D (30-day window) reaches 0.83 / 0.80 / 0.79 on the 2022 gate —
  below the LightGBM baseline (0.88 / 0.83 / 0.82) at every horizon, so sequence models are
  not adopted and stay a research comparison ([sequence models](docs/sequence_models.md)).
- **Model choice:** the demo serves the simple logistic model, whose reasons are its own
  coefficient contributions
  ([ADR 0012](docs/decisions/0012-api-and-demo-model.md)). Future challenger comparisons use
  paired field-bootstrap differences ([ADR 0054](docs/decisions/0054-paired-comparison.md)).
- **Honest caveats:** the label is relative to neighbouring fields, Düren had no test-season
  onsets, and false alarms rise at 21 days. See the [model card](docs/model_card.md) for limitations.

## Why it is built this way

- **No leakage.** Splits are by season: train 2019–21 and 2023, validation 2022, test 2024 (a
  wet, poor season). Label baselines, scalers, calibration and alarm thresholds are all fitted
  without the test season.
- **An honest label.** The first label (below the multi-year norm) tracked dry springs, not yield
  loss. The revised label compares each field with same-date district peers
  ([ADR 0010](docs/decisions/0010-peer-reference-label.md), [label sanity](docs/label_sanity.md)).
- **Missing data stays visible.** Satellite values are never forward-filled. Every input has an
  observed mask and a days-since value.
- **Built for non-experts.** Colour is never the only signal (each light also has a symbol and a
  word), the result can be read aloud in EN/DE, there is a keyboard path, and the season can be
  replayed ([ADR 0013](docs/decisions/0013-one-screen-ui.md)).

## Architecture

```mermaid
flowchart LR
  A[Europe-LAND IACS fields] --> E[Per-field extraction]
  B[Sentinel-2 L2A] --> E
  C[Sentinel-1 RTC] --> E
  D[DWD HYRAS / AMBAV] --> E
  E --> G[5-day grid + masks] --> L[Peer-relative labels]
  G --> M[Models: baselines, LightGBM, GRU-D/LSTM]
  L --> M
  M --> X[export_predictions: calibrated risk, levels, reasons]
  X --> P[(PostGIS)] --> F[FastAPI] --> U[React + MapLibre UI]
```

## Scope at a glance

| | |
|---|---|
| Region | NRW, core districts Soest, Warendorf, Höxter, Coesfeld, Düren, Rhein-Erft-Kreis |
| Crop | Winter wheat (`winter_common_soft_wheat`, NRW code 115) |
| Seasons | 2019–2025; prediction window 1 April – 31 July |
| Splits | train 2019–2021 + 2023, validate 2022, **test 2024 (wet year)**, extra check 2025 |
| Fields | ~54k–71k winter-wheat parcels per year (Europe-LAND IACS, CC BY 4.0) |

## Run the demo locally

```bash
python scripts/export_predictions.py          # needs processed data (pipeline below)
docker compose up -d --build && docker compose exec api python scripts/load_db.py
cd web && npm install && npm run dev          # http://localhost:5173
```

Static version, as deployed to GitHub Pages (no API or database):

```bash
python scripts/export_static.py               # writes web/public/demo/<year>.json
cd web && VITE_STATIC_DEMO=1 npm run build && npx vite preview
```

API: [docs/api.md](docs/api.md) · UI: [docs/ui.md](docs/ui.md)

## Data pipeline

```bash
pip install -e ".[dev,extract,model,seq,api]"   # seq needs PyTorch (CPU wheel is fine)
pre-commit install

# 1. Field parcels (≈350 MB per year, extracted from the Zenodo zip by range requests)
python scripts/download_nrw_fields.py --years 2022 2024

# 2. District boundaries: BKG VG2500 (dl-de/by-2-0)
curl -L -o data/raw/vg2500.zip https://daten.gdz.bkg.bund.de/produkte/vg/vg2500/aktuell/vg2500_12-31.utm32s.shape.zip
unzip data/raw/vg2500.zip -d data/raw/vg2500

# 3. Per-field extraction for one district-season (same --n everywhere so the tables join)
K=data/raw/vg2500/vg2500/VG2500_KRS.shp
for x in s2 s1 weather; do python scripts/extract_$x.py --year 2024 --district Soest --n 30 --districts $K; done

# 4. 5-day grid, peer-relative labels, label sanity against IT.NRW yields
python scripts/build_grid.py --year 2024 --district Soest
python scripts/build_labels.py --district Soest
python scripts/download_yields.py && python scripts/label_sanity.py --districts $K

# 5. Models (needs all seasons 2019–2025) and error analysis
python scripts/train_baselines.py && python scripts/train_sequence.py
python scripts/export_predictions.py && python scripts/error_analysis.py
python scripts/export_static.py   # demo JSON for GitHub Pages
```

## Layout

```
src/cropews/        data loaders, extraction, grid, labels, features, models, evaluation, API
scripts/            command-line entry points (extract_*, build_grid, build_labels, train_*, export, load_db)
web/                React + TypeScript + Vite UI (Vitest, Playwright)
migrations/         Alembic migrations for PostGIS
tests/              offline unit tests + API tests against PostGIS
docs/               project memory, decisions (ADRs), results, model card, milestones
```

## Data sources and licences

Europe-LAND Harmonized IACS inventory (CC BY 4.0, cite original sources), Copernicus Sentinel-1/2
via Microsoft Planetary Computer, BKG administrative boundaries (dl-de/by-2-0), DWD Climate Data
Center (CC BY 4.0), IT.NRW harvest statistics. Details: `docs/decisions/0002-data-sources.md`.

## Licence

Code: [MIT](LICENSE). The datasets are not included in this repository and keep their own licences
(see above).
