# Local adviser workspace — #191

Implemented explicit local-account field access with recipient acceptance, view/edit permissions,
server-enforced revocation, due-dated visit assignments and manual statuses. New observations
append without altering originals; separate review rows retain original evidence and reviewer
identity. Collaboration has a separate export and documented persistence/deletion limits.

Validation includes real two-profile workflows with view-only/edit access, acceptance, assignment
completion, separate review, new finding and revocation; English/German accessibility and phone
reflow; API attempts from unauthorized/view-only/downgraded/revoked accounts; preserved original
records and changed owner-snapshot revisions. No real participants or agronomic validation.

Final local validation: 114 web unit tests, 29 public browser regressions, 3 real-server local
browser scenarios and 186 Python tests pass (5 local PostGIS skips). Docker image build and
container invitation/accept/revoke check pass. #188/#192 are deferred as not planned, not completed.
