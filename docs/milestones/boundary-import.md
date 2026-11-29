# Local boundary import — #186

Supported contract files can be previewed and explicitly added to My fields. Invalid/duplicate
features are reported; changed/unreadable local data is preserved. Imported parcels are visibly
unmonitored and never gain model forecasts. Outline, local visits, removal and backup restore
work without accounts. Limits: 1 MiB, 100 features; structural validation, not GIS topology repair.

Validation: build/typecheck, lint, 112 unit tests; browser regression and import approval/reload/
removal coverage. Python checks remain clean (179 passed, 5 local PostGIS skips).
