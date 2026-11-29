# ADR 0091: Previewed local boundary import

Status: accepted, 2026-11-29. Story #186.

Accept the existing cropews-fields v1 GeoJSON contract, with explicit EPSG:4326, Polygon or
MultiPolygon and properties.field_id. Limit files to 1 MiB/100 features and validate finite,
bounded coordinates, closed nondegenerate rings and optional property types. This is structural
validation, not a survey or full GIS topology repair. Preview each accepted boundary/name and
counts of invalid and duplicate features before one explicit add action.

Imported identities use imported:<original id>, retaining imported_id and source=imported.
This prevents collisions with monitored IDs from granting forecasts or mixing visit records.
My fields labels imported boundaries as unmonitored, shows a local outline and supports local
visit records/removal. No remote request, crop/region expansion or prediction is triggered.

Store boundary/source/crop as additive saved-field attributes, so existing atomic backup/restore
includes them without a new storage key. Restore validates these attributes. Reads/writes at
approval must match the preview's current field list, preserving unreadable or changed work.
Existing name editing preserves metadata. Remove retains visit records.
