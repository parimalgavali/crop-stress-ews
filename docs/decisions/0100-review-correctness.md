# ADR 0100: Correctness fixes from the detailed code review

Status: accepted, 2026-11-29.

Checks and notes only update visible state after persistence succeeds. Report storage failure
in English/German and retain the previous view/draft. Use a controlled note draft scoped to the
field; saving an unchanged note is disabled. Replacement restoration validates the incoming
backup independently of damaged current records; merging still requires readable current data.
Old raw storage keys remain available for recovery, with a single atomic snapshot write.

Local visit writes and restoration use validObservation, including real timestamps, supported
enums, attachment/location rules and a 10,000-character note limit enforced by the form.

Ignore obsolete year-date responses and clear old dates while loading. Map load becomes React
state so existing field data, selected highlight/focus and draft render after asynchronous load.
Date-only updates continue to preserve map position.

Import fields only for exact EPSG:4326 or its documented URN, with finite closed geographic
Polygon/MultiPolygon coordinates and valid geometry. Invalid/duplicate IDs and nonpositive
areas fail with ContractError. The CLI requires --kind rather than crashing on omitted input.

Scouting persistence must attach shifted values to the same sorted rows' field/date keys.
Seeded random comparison also uses a stable field pool. The original held-season comparison
is withdrawn until rerun; historical predictions/labels are absent here. No model is changed.

A factual no-clear-image explanation requires s2_days_since > 15; stale radar or unrelated
missingness only supports neutral attribution wording. No new model training is required.
