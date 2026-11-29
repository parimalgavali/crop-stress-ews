# Selected field report — #185

Implemented 2026-11-29 after local attachments. Farmers can select visits, opt into private notes,
photos or precise coordinates, preview the report and download it or invoke supported device
file sharing themselves. Default selections disclose no private visits or attachments. An HTML
download can be opened/printed when native sharing is unavailable. Basic links remain public.

Validation: production build/typecheck, lint and 110 unit tests; browser coverage includes exact
preview/private-note opt-in/removal and actual HTML download alongside existing regression flows.
No backend or model changes. Python checks already passed for the preceding story.
