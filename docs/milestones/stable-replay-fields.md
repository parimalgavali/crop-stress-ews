# Stable replay fields — 2026-11-29

Fixed misleading field renumbering during date navigation: permanent field ids replace risk-rank
labels, and replay list order is stable. The map retains the user's view across date updates;
choosing another field still focuses it. Late dated field-list responses cannot overwrite the
current list. Existing warnings and colours continue to update for the chosen parcel.

Validation: production build/typecheck, ESLint, unit and browser regression suites. A new browser
scenario reverses field risk rankings while stepping dates and verifies unchanged field id/order
and updated forecasts; a map unit test verifies no camera fit on dated data replacement.
