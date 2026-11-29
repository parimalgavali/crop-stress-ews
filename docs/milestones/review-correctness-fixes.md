# Ten review findings fixed together

1. Check/note/undo storage failures reach the bilingual UI; unsuccessful writes do not update records.
2. Controlled note drafts start with the saved value and reset on field changes; unchanged saves are disabled.
3. Validated replacement backups restore despite damaged current work; merging still checks current records.
4. Visit writes/restores share one validator; the form enforces the same 10,000-character note limit.
5. Scouting persistence uses aligned sorted keys and values. Ties and random pools use stable field order.
6. Obsolete season-date responses are ignored; old dates clear while the requested year loads.
7. Map load triggers field data, selection highlighting/focus and draft synchronisation.
8. Python field imports require exact CRS and valid finite closed geographic polygons and IDs.
9. Missing CLI --kind produces an argparse usage error instead of a KeyError.
10. Factual optical-image explanations only use optical recency, not radar/weather missingness.

Validation: production build, ESLint and 121 web unit tests; 32 main browser/accessibility tests;
3 local-workspace browser tests. Ruff, formatting and mypy pass. Python: 196 passed, 5 optional PostGIS tests skipped. Existing optional PostGIS skips and Vite bundle warning remain.

The original historical scouting benchmark comparison is withdrawn in ADR 0058 and its old
milestone. The required historical predictions/labels are absent here, so revised seasonal
figures cannot be reported. Corrected calculations have regression tests for row permutations
and ties. No model training, historical forecast regeneration or deployment was performed.
