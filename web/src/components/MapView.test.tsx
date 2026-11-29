import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { FieldCollection } from '../api';
const state = vi.hoisted(() => ({ fit: vi.fn(), paint: vi.fn(), load: null as null | (() => void) }));
vi.mock('maplibre-gl', () => ({ default: {
  Map: class {
    on(name: string, callback: unknown) { if (name === 'load') state.load = callback as () => void; }
    addSource() {} addLayer() {} fire() {} remove() {} setPaintProperty = state.paint;
    getSource() { return { setData() {} }; }
    getCanvas() { return { style: {} }; }
    fitBounds = state.fit;
  },
  LngLatBounds: class { extend() { return this; } },
} }));
import { MapView } from './MapView';
afterEach(() => { cleanup(); vi.useRealTimers(); state.fit.mockClear(); state.paint.mockClear(); });
it('keeps a panned map steady on date updates but focuses a newly selected field', () => {
  vi.useFakeTimers();
  const field = (id: string) => ({ type: 'Feature' as const, id, geometry: { type: 'Polygon' as const, coordinates: [[[8, 51], [8.1, 51], [8, 51]]] }, properties: { field_id: id, district: 'Soest', area_ha: 2, level: 'green' as const } });
  const fields: FieldCollection = { type: 'FeatureCollection', features: [field('a'), field('b')] };
  const view = render(<MapView fields={fields} selected="a" onSelect={() => {}} />);
  act(() => { state.load?.(); vi.advanceTimersByTime(200); });
  view.rerender(<MapView fields={{ ...fields }} selected="a" onSelect={() => {}} />);
  state.fit.mockClear();
  view.rerender(<MapView fields={{ ...fields, features: fields.features.map((f) => ({ ...f, properties: { ...f.properties, level: 'red' } })) }} selected="a" onSelect={() => {}} />);
  expect(state.fit).not.toHaveBeenCalled();
  view.rerender(<MapView fields={fields} selected="b" onSelect={() => {}} />);
  expect(state.fit).toHaveBeenCalledOnce();
});

it('applies selection and focus when the map becomes ready after the field data', () => {
  const fields: FieldCollection = { type: 'FeatureCollection', features: [{ type: 'Feature', id: 'a', geometry: { type: 'Polygon', coordinates: [[[8,51],[8.1,51],[8.1,51.1],[8,51]]] }, properties: { field_id: 'a', district: 'Soest', area_ha: 2, level: 'green' } }] };
  render(<MapView fields={fields} selected="a" onSelect={() => {}} />);
  expect(state.paint).not.toHaveBeenCalled();
  act(() => { state.load?.(); });
  expect(state.paint).toHaveBeenCalledWith('fields-line', 'line-width', ['case', ['==', ['get', 'field_id'], 'a'], 4, 1]);
  expect(state.fit).toHaveBeenLastCalledWith(expect.anything(), { padding: 80, maxZoom: 14 });
});
