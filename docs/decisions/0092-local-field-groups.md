# ADR 0092: Device-local field groups

Status: accepted, 2026-11-29. Story #187.

Keep group definitions (stable id, name, field_ids) in cropews.groups.v1, separately from fields.
Allow at most 50 groups, unique case-insensitive names up to 80 characters, and 2000 unique member
ids per group. Create, rename, delete and toggle membership locally. A selector filters My fields;
management still exposes all saved fields. Removing a group never removes fields or visits.
A group grants no account permission and shares nothing. Membership of removed saved fields is
retained by id; it is inactive until that id is saved again.

Add groups as an optional schema-1 backup field. Missing groups in old backups means empty for
replace and unchanged for merge. Merge retains current group ids/names and unions members when
id or case-insensitive name matches. Conflicting/oversized structures fail validation before any
write. Preview/counts and replacement acknowledgement now mention groups.

Extend the existing atomic snapshot with a fourth work key. Original three keys stay required;
old snapshots read absent groups as empty and acquire the new key on a later write. Restore
writes fields, checks, visits and groups together. Group UI refuses to overwrite unreadable or
externally changed groups. No new dependency, model input or central sharing.
