# Visit attachments — #184

Implemented 2026-11-29: local photo chooser/camera support, reduced preview, removal and one-time
optional location with explicit permission. Save remains possible without either attachment.
Photo bytes and coordinates are saved atomically with the observation and survive backup/restore.
Storage/preparation failure is explicit and retains the form. No disease inference or upload.

Validation: build/typecheck, lint, 108 web unit tests, 26 browser scenarios (including actual PNG
selection, JPEG preparation, removal, re-selection and saving), plus Python ruff/format/mypy and
179 tests pass; 5 PostGIS-dependent tests skipped locally. Tests cover restore validation, quota
failure, stale photo callbacks, optional/declined location and existing local workflows.
