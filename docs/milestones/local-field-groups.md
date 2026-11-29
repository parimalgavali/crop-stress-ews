# Local field groups — #187

Implemented 2026-11-29. Create, rename or remove device-local groups, add/remove member fields,
and filter My fields. Groups are explicitly organisational, not sharing permissions. Backup and
atomic restore retain group names/membership, including compatibility with older files/snapshots.

Validation: build/typecheck, ESLint, 114 unit tests, browser group create/rename/filter/remove
and regression coverage. Restore tests include merging memberships and older snapshot/file
compatibility. Existing Python checks passed unchanged (179 tests, 5 local PostGIS skips).
