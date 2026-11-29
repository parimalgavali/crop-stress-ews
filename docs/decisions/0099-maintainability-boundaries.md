# ADR 0099: Small frontend boundaries and explicit validation

Status: accepted, 2026-11-29.

Extract replay-control rendering into SeasonTimeline and browser online/offline subscriptions
into useOnline. Keep playback state in App so field/year/mode changes retain the same stopping
rules. Use a single typed LEVEL_RANK constant for Live summaries, static predictions and sorting;
its import of API types is erased at runtime, avoiding a runtime dependency cycle.

Validate each unknown group before checking uniqueness, using sets for IDs and case-insensitive
names. Keep the existing storage schema, bounds, whitespace rules and failure behaviour of the
read/write interfaces. Invalid values now return false from the predicate rather than throwing
while accessing a later malformed record.

Use ordinary Shapely imports and an explicit absent-cache branch in the live-update script.
The cache fallback on unreadable external files remains intentional. Models, thresholds,
scientific experiments, dataset policy, endpoint contracts and dependencies are unchanged.
