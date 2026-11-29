# ADR 0089: Local visit photo and optional recorded location

Status: accepted, 2026-11-29. Story #184.

Extend schema-1 visits with optional photo_data (embedded JPEG/PNG) and location (latitude,
longitude, accuracy_m, recorded_at). Existing records and photo_ref remain supported, but a
reference alone is explicitly not a stored image. This is additive; no diagnosis or automatic
finding is inferred from images. No upload or account.

A browser file chooser accepts JPEG/PNG/WebP up to 10 MiB; its mobile chooser can offer the
camera. Decode at most 40 million pixels, resize longest edge to at most 1024 px and encode
JPEG at 0.8 quality, dropping original metadata. Encoded data URLs are limited to 700,000 chars.
Preview/remove before saving; preparation failures remain visible. One image per record.
Optional location uses a click-triggered getCurrentPosition with timeout, explicit permission
and accuracy display. Requests are invalidated on removal/unmount; no background tracking.
Save is disabled during attachment preparation/location acquisition; a visit can omit both.

Photos and coordinates are committed with the record in a single local-storage write, through
the existing atomic-work wrapper. Quota failure retains form and preview, with no success claim.
Unreadable existing visit JSON is never silently overwritten. Visits have a 3 MiB total cap.

Unlike the earlier excluded-photo policy (ADRs 0079/0080), embedded visit photo bytes and recorded
coordinates are now included in observation JSON and backup/restore. Validate photo MIME/data
size and location bounds/timestamp before restore; reject remote/SVG photo content. External
referenced files/original full-size photos remain excluded. CSV is unchanged and excludes these
attachments. Reject backup generation above the existing 5 MiB restore limit rather than make
an unrestorable file. Explain limits, private coordinates and browser eviction in EN/DE.
