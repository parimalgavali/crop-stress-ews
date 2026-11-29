import { expect, it } from 'vitest';
import { parseFieldsFile } from './importFields';
import { createBackup } from './backup';
import { parseBackup, restoreBackup } from './restore';
import { loadSavedFields } from './savedFields';
import { localDataStore } from './localStore';
const feature = { type: 'Feature', properties: { field_id: 'north', name: 'North field', crop: 'wheat' }, geometry: { type: 'Polygon', coordinates: [[[8,51],[8.1,51],[8.1,51.1],[8,51]]] } };
const file = (features: unknown[]) => JSON.stringify({ type: 'FeatureCollection', contract: 'cropews-fields', contract_version: 1, crs: { properties: { name: 'urn:ogc:def:crs:EPSG:4326' } }, features });
it('previews accepted fields and reports duplicates/invalid boundaries without altering existing work', () => {
  const first = parseFieldsFile(file([feature]), []);
  expect(first.fields[0]).toMatchObject({ field_id: 'imported:north', imported_id: 'north', source: 'imported', name: 'North field' });
  const result = parseFieldsFile(file([feature, feature, { ...feature, geometry: { type: 'Point', coordinates: [8,51] } }]), []);
  expect(result.fields).toHaveLength(1); expect(result.duplicates).toBe(1); expect(result.rejected).toBe(1);
  expect(parseFieldsFile(file([feature]), first.fields).duplicates).toBe(1);
  expect(() => parseFieldsFile(file([feature]).replace('EPSG:4326', 'EPSG:3857'), [])).toThrow();
});
it('restores imported geometry through the existing atomic backup', () => {
  const data = new Map<string,string>(); const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string,v: string) => { data.set(k,v); } };
  const fields = parseFieldsFile(file([feature]), []).fields; store.setItem('cropews.saved-fields.v1', JSON.stringify(fields));
  const backup = parseBackup(JSON.stringify(createBackup(store)));
  const restored = new Map<string,string>(); const target = { getItem: (k: string) => restored.get(k) ?? null, setItem: (k: string,v: string) => { restored.set(k,v); } };
  restoreBackup(target, backup, 'replace'); expect(loadSavedFields(localDataStore(target))).toEqual(fields);
});
