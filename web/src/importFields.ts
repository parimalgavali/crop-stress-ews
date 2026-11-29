import type { SavedField } from './savedFields';
export const MAX_FIELDS_FILE = 1024 * 1024;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export function validBoundary(v: unknown): v is GeoJSON.Polygon | GeoJSON.MultiPolygon {
  if (!object(v)) return false;
  const polygons = v.type === 'Polygon' ? [v.coordinates] : v.type === 'MultiPolygon' ? v.coordinates : null;
  return Array.isArray(polygons) && polygons.length > 0 && polygons.length <= 100 && polygons.every((polygon: unknown) => Array.isArray(polygon) && polygon.length > 0 && polygon.length <= 100 && polygon.every((ring: unknown) => {
    if (!Array.isArray(ring) || ring.length < 4 || ring.length > 1000 || !ring.every((p: unknown) => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number' && Number.isFinite(n)) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90)) return false;
    const points = ring as number[][];
    const first = points[0], last = points[points.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) return false;
    const area = points.slice(1).reduce((sum, p, i) => sum + points[i][0] * p[1] - p[0] * points[i][1], 0);
    return Math.abs(area) > 1e-12;
  }));
}
export function parseFieldsFile(text: string, existing: SavedField[]): { fields: SavedField[]; rejected: number; duplicates: number } {
  if (new TextEncoder().encode(text).length > MAX_FIELDS_FILE) throw Error('File too large');
  const doc: unknown = JSON.parse(text);
  if (!object(doc) || doc.type !== 'FeatureCollection' || doc.contract !== 'cropews-fields' || doc.contract_version !== 1 || !object(doc.crs) || !object(doc.crs.properties) || !['EPSG:4326', 'urn:ogc:def:crs:EPSG:4326'].includes(String(doc.crs.properties.name)) || !Array.isArray(doc.features) || doc.features.length > 100) throw Error('Unsupported field file');
  const seen = new Set(existing.map((f) => f.field_id));
  const fields: SavedField[] = []; let rejected = 0, duplicates = 0;
  for (const item of doc.features) {
    if (!object(item) || item.type !== 'Feature' || !object(item.properties) || !validBoundary(item.geometry)) { rejected++; continue; }
    const p = item.properties;
    if (typeof p.field_id !== 'string' || !p.field_id.trim() || p.field_id.length > 180 || (p.area_ha !== undefined && (typeof p.area_ha !== 'number' || !Number.isFinite(p.area_ha) || p.area_ha <= 0)) || (p.name !== undefined && (typeof p.name !== 'string' || p.name.length > 80)) || (p.district !== undefined && (typeof p.district !== 'string' || p.district.length > 200)) || (p.crop !== undefined && (typeof p.crop !== 'string' || p.crop.length > 200))) { rejected++; continue; }
    const id = `imported:${p.field_id}`;
    if (seen.has(id)) { duplicates++; continue; }
    seen.add(id);
    fields.push({ field_id: id, imported_id: p.field_id, name: typeof p.name === 'string' && p.name.trim() ? p.name.trim() : p.field_id.slice(0, 80), district: typeof p.district === 'string' ? p.district : '', crop: typeof p.crop === 'string' ? p.crop : undefined, source: 'imported', boundary: item.geometry });
  }
  return { fields, rejected, duplicates };
}
export const IMPORT_TEXT = {
  en: { title: 'Import field boundaries', file: 'Choose GeoJSON field file', format: 'Use cropews-fields version 1: GeoJSON FeatureCollection, Polygon/MultiPolygon, explicit EPSG:4326 longitude/latitude coordinates, and properties.field_id. Optional name, district, crop and area_ha in hectares. Maximum 1 MB / 100 fields.', warning: 'Imported boundary only — not a monitored field. Importing creates no crop forecast and does not extend the supported region or crop. Saved locally and included in backup.', approve: 'Add previewed fields', invalid: 'File is unreadable or unsupported. Existing work was kept.', failed: 'Could not save. Existing work was kept.', saved: 'Fields added on this device.', rejected: 'Invalid fields skipped', duplicates: 'Duplicate fields skipped', preview: 'Boundary preview' },
  de: { title: 'Feldgrenzen importieren', file: 'GeoJSON-Felddatei auswählen', format: 'cropews-fields Version 1: GeoJSON FeatureCollection, Polygon/MultiPolygon, explizite EPSG:4326-Koordinaten (Länge/Breite) und properties.field_id. Optional name, district, crop und area_ha in Hektar. Höchstens 1 MB / 100 Felder.', warning: 'Nur importierte Grenze — kein beobachtetes Feld. Import erstellt keine Vorhersage und erweitert weder Region noch Kultur. Lokal gespeichert und in der Sicherung enthalten.', approve: 'Vorgezeigte Felder hinzufügen', invalid: 'Datei unlesbar oder nicht unterstützt. Bisherige Einträge bleiben erhalten.', failed: 'Speichern fehlgeschlagen. Bisherige Einträge bleiben erhalten.', saved: 'Felder auf diesem Gerät hinzugefügt.', rejected: 'Ungültige Felder übersprungen', duplicates: 'Doppelte Felder übersprungen', preview: 'Grenzvorschau' },
};
