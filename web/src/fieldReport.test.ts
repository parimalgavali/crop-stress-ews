import { expect, it } from 'vitest';
import { fieldReportHtml } from './fieldReport';
import type { Observation } from './observations';
const visit: Observation = { schema_version: 1, field_id: 'a', observed_at: '2026-11-29', observer_type: 'farmer', symptom: 'standing_water', severity: null, suspected_cause: 'unknown', review_status: 'unreviewed', note: '<script>private</script>', photo_data: 'data:image/jpeg;base64,/9j/2Q==', location: { latitude: 51.123456, longitude: 8.987654, accuracy_m: 4, recorded_at: '2026-11-29T01:00:00Z' } };
const base = { field: 'a', district: 'Soest', summary: 'No forecast available. Evidence: unknown.', asOf: '2026-11-28', issuedAt: '2026-11-27', link: 'https://example.com/?field=a', visits: [visit], lang: 'en' as const };
it('excludes all sensitive attachments by default while keeping warning dates and uncertainty', () => {
  const html = fieldReportHtml({ ...base, options: { notes: false, photos: false, locations: false } });
  expect(html).toContain('2026-11-27'); expect(html).toContain('Evidence: unknown');
  expect(html).toContain('standing water'); expect(html).toContain('not sure');
  expect(html).not.toContain('private'); expect(html).not.toContain('data:image'); expect(html).not.toContain('51.123456');
});
it('includes only opted-in details and escapes user text instead of executing it', () => {
  const html = fieldReportHtml({ ...base, options: { notes: true, photos: true, locations: true } });
  expect(html).toContain('&lt;script&gt;private&lt;/script&gt;'); expect(html).not.toContain('<script>');
  expect(html).toContain(visit.photo_data); expect(html).toContain('51.123456');
  expect(fieldReportHtml({ ...base, visits: [], options: { notes: true, photos: true, locations: true } })).not.toContain('private');
});
