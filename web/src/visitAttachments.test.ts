import { expect, it } from 'vitest';
import { createBackup } from './backup';
import { parseBackup, restoreBackup } from './restore';
import { loadObservations, addObservation, type Observation } from './observations';
import { localDataStore } from './localStore';
import { validPhoto } from './visitAttachments';
const record: Observation = { schema_version: 1, field_id: 'a', observed_at: '2026-11-29', observer_type: 'farmer', symptom: 'standing_water', severity: null, suspected_cause: 'unknown', review_status: 'unreviewed', photo_data: 'data:image/jpeg;base64,/9j/2Q==', location: { latitude: 51, longitude: 8, accuracy_m: 40, recorded_at: '2026-11-29T00:00:00Z' } };
const memory = () => { const data = new Map<string,string>(); return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string,v: string) => { data.set(k,v); } }; };
it('backs up and atomically restores actual attachment bytes and optional location', () => {
  const store = memory(); addObservation(store, record);
  const backup = parseBackup(JSON.stringify(createBackup(store)));
  const restored = memory(); restoreBackup(restored, backup, 'replace');
  expect(loadObservations(localDataStore(restored))).toEqual([record]);
  const unsafe = JSON.parse(JSON.stringify(backup)); unsafe.observations[0].photo_data = 'https://example.com/private.jpg';
  expect(() => parseBackup(JSON.stringify(unsafe))).toThrow();
  unsafe.observations[0] = { ...record, location: { ...record.location, latitude: 100 } };
  expect(() => parseBackup(JSON.stringify(unsafe))).toThrow();
});
it('rejects remote/SVG/oversized photos and never claims success after quota failure', () => {
  expect(validPhoto('data:image/svg+xml;base64,AAAA')).toBe(false);
  expect(validPhoto('data:image/jpeg;base64,' + 'A'.repeat(700001))).toBe(false);
  const store = memory(); addObservation(store, record);
  const before = loadObservations(store);
  expect(() => addObservation({ ...store, setItem() { throw Error('Quota'); } }, record)).toThrow();
  expect(loadObservations(store)).toEqual(before);
  store.setItem('cropews.observations.v1', 'broken');
  expect(() => addObservation(store, record)).toThrow();
});
