/** Deliberately no basemap or remote image requests in a saved visit. */
export function Boundary({ geometry, label }: { geometry: GeoJSON.Geometry; label: string }) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
  const points = polygons.flat(2);
  if (!points.length || points.some((p) => p.length < 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) return null;
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const x0 = xs.reduce((a, b) => Math.min(a, b), Infinity), y0 = ys.reduce((a, b) => Math.min(a, b), Infinity);
  const xmax = xs.reduce((a, b) => Math.max(a, b), -Infinity), ymax = ys.reduce((a, b) => Math.max(a, b), -Infinity);
  const aspect = Math.cos((y0 + ymax) * Math.PI / 360);
  const scale = Math.max((xmax - x0) * aspect, ymax - y0);
  if (!scale) return null;
  const path = polygons.map((polygon) => polygon.map((ring) => ring.map(([x, y], i) => `${i ? 'L' : 'M'}${10 + (x - x0) * aspect / scale * 180},${190 - (y - y0) / scale * 180}`).join(' ') + ' Z').join(' '));
  return <svg viewBox="0 0 200 200" role="img" aria-label={label} className="pack-boundary">
    {path.map((d, i) => <path key={i} d={d} fill="#e8f2e8" stroke="#166020" strokeWidth="2" fillRule="evenodd" />)}
  </svg>;
}
