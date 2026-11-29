# ADR 0090: Explicit preview and sharing of a selected field report

Status: accepted, 2026-11-29. Story #185, after #184.

Offer Prepare adviser report in the selected monitored field's More section. Snapshot local
observations after validating the existing schema. No visits are selected by default. Separate
unchecked options control notes, embedded visit photos and precise recorded coordinates.
Field warning/date, Live date, existing evidence quality and current conditions are included.
The summary is built explicitly without private field-check notes or read-aloud's private text.
Changing fields/language resets report choices. No local record changes or automatic upload.

Preview the exact standalone HTML report in a sandboxed iframe. Escape all supplied text,
accept only validated embedded JPEG/PNG photos, include no scripts, remote resources or tracking.
Download this same HTML from an explicit button; it can be opened or printed independently.
Where file sharing is supported, an explicit Share button invokes the native share sheet with
the same file. Cancellation sends nothing further. Unsupported/failed sharing directs the user
to download rather than silently sharing a different report. No recipient is chosen by the app.

The report explains that an ordinary field link does not carry local records, notes, photos or
locations. Selected observations retain unknown severity/cause and unreviewed status. Photos
remain observations, never diagnoses. Existing printing and basic field-link actions remain.
