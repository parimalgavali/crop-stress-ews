# ADR 0087: Optional one-time position beside satellite patches

Status: accepted, 2026-11-28. Story #183.

The patch view requests geolocation only when the farmer presses its button, with a 15-second
timeout and no cached fixes requested. No watchPosition or background tracker is used. Display
coordinates, reported accuracy radius and measurement timestamp. Clear invalidates pending
callbacks; leaving/changing the field discards the reading. Permission refusal, unsupported
browsers, timeout and poor accuracy have explicit messages. Above 50 m is a usability warning,
not a validated navigation threshold. Nothing is uploaded or persisted in records or backups.

The extractor publishes the SCL-window affine transform, EPSG and actual downsampling strides.
The browser uses the existing northern UTM projection and inverse affine transform to position
the dot and accuracy ellipse on the grid. It does not assume the field bounds equal the raster
bounds. Out-of-view positions are reported without clamping. Legacy or unsupported coordinate
metadata shows the coordinates but explicitly declines to overlay a marker. A new Live extraction
is required before old published grids gain this metadata. No satellite values or risks change.

Show the patch acquisition date and candidate-area limitation beside the control. No route,
land-access permission or confirmed damage is implied. Accuracy and satellite detail may limit
inspection. The position is a snapshot and must be refreshed manually while moving.

Integration: include the completed #181/#182 branches, previously merged into predecessor
branches rather than main, so offline packs and CSV reach main with this PR.
