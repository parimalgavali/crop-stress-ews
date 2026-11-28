# Optional visit position — #183

Implemented 2026-11-28. A farmer can request one position beside the satellite patch grid,
see accuracy and measurement time, clear it and continue without location permission.
Georeferenced grids show a position dot and accuracy ellipse. Legacy grids explicitly explain
why the marker cannot yet be placed. Candidate patch dates and inspection limits remain visible.
No background tracking, location persistence, upload or route generation.

Validation: build, lint, 103 unit tests, 25 browser scenarios and targeted EN/DE browser GPS
checks pass. Python ruff/format/mypy and 179 tests pass (5 PostGIS-dependent skips locally).
Tests cover affine mapping/downsampling, uncertain accuracy, declined permission, clearing and
late callbacks. New live extraction is required for published grids to gain georeferencing.

Also integrates #181/#182, previously merged into predecessor branches rather than main.
