import type { SubfieldEntry } from './api';
import { toUtm } from './geo';
/** Use the actual raster affine transform, never the field's approximate bounding box. */
export function patchPosition(entry: SubfieldEntry, lon: number, lat: number, accuracy: number) {
  const g = entry.georef;
  if (!g || !Number.isInteger(g.epsg) || ![g.step_c, g.step_r].every(Number.isFinite) || g.epsg < 32601 || g.epsg > 32660 || g.transform.length !== 6 ||
    !g.transform.every(Number.isFinite) || g.step_c <= 0 || g.step_r <= 0) return null;
  const [a, b, c, d, e, f] = g.transform;
  const det = a * e - b * d;
  if (!det || !Number.isFinite(det)) return null;
  const [x, y] = toUtm(lon, lat, g.epsg - 32600);
  const col = (e * (x - c) - b * (y - f)) / det / g.step_c;
  const row = (-d * (x - c) + a * (y - f)) / det / g.step_r;
  return { x: col / entry.grid.w * 100, y: row / entry.grid.h * 100,
    rx: accuracy * Math.hypot(e, b) / Math.abs(det) / g.step_c / entry.grid.w * 100,
    ry: accuracy * Math.hypot(d, a) / Math.abs(det) / g.step_r / entry.grid.h * 100 };
}
