# Repository maintainability pass

Reviewed the repository structure, project decisions, web entry point and persistence/API
helpers, Python API/local-workspace boundaries, and live-update script. Static searches covered
source and scripts for suppression markers, placeholders and broad exception handling.

Implemented:
- Split replay presentation and connectivity subscriptions out of App.
- Consolidated three warning-severity maps into one typed constant.
- Replaced one dense group-validation expression with named bounds, a per-record guard and
  linear duplicate checks. Added malformed-input/storage-preservation regression coverage.
- Replaced dynamic Shapely import and assertion-based absent-cache control flow.
- Removed exact duplicate project-memory sections.

Preserved intentional broad cache fallback: unreadable satellite caches trigger full extraction.
Kept distinct scientific experiments instead of unifying them merely for visual similarity.
No new framework, dependencies, storage migration or model changes.

This is a focused maintainability pass, not a line-by-line certification of every research
script. Larger LiveCard/ObservationLog and live-update orchestration remain candidates for
future extraction when a concrete change requires it. The production bundle still produces
Vite's existing size warning; loading satellite/map libraries lazily is a separate performance
change requiring offline-pack checks.

Validation: web production build, ESLint, 115 Vitest tests and 31 Playwright tests passed.
Python Ruff, format and mypy passed; pytest: 186 passed, 5 optional PostGIS tests skipped.
