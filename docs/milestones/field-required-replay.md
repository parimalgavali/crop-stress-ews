# Field-required season playback

Play season stays disabled until a valid field is chosen, with an English/German explanation.
Selection changes stop playback; date stepping keeps the chosen parcel. Browser checks use
controlled time to verify no automatic date changes before selection, playback after selection,
and stopping when switching or clearing a field.

The active roadmap now focuses on personal learning. Participant studies (#188) and field
trials (#192) are out of scope; their preparation records remain historical, not evidence of
real sessions or outcomes. Optional sync/adviser work remains local in PRs #219 and #220.

Validation: production build, ESLint, 114 web unit tests and 31 browser tests passed.
Python Ruff, formatting and mypy passed; pytest: 179 passed, 5 optional PostGIS tests skipped.
