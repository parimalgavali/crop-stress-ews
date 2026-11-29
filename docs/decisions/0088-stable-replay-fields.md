# ADR 0088: Stable fields during historical replay

Status: accepted, 2026-11-29. Owner-reported replay navigation bug.

The selector formerly labelled fields by their position in a list sorted by current risk.
Date changes could turn the same parcel's label from Field 40 into another number. Replace
that label with the permanent field_id already used in selection, forecasts and read-aloud.
Keep historical replay sorted by field_id so both identity and list order remain steady.
Live retains its existing worst-risk-first ordering, with permanent identifiers in its labels.
This supersedes ADR 0013's worst-first selector rule for historical replay only.

Fit the selected field on an actual selection change, not every replacement of the dated
field collection. Retain user pan/zoom during date stepping, slider changes and playback.
Selecting another field still focuses it. Ignore late field-list responses after changing
the requested year/date. Warning colours, reasons and forecast values still update normally.
No dataset, geometry, forecast or storage changes.
