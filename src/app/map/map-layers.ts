import type { FeatureCollection } from 'geojson';
import type { AddLayerObject, Map as MapLibreMap } from 'maplibre-gl';

import type { Outage, OutageFeature } from '../core/outage.model';

export const OUTAGES_SOURCE_ID = 'outages';
export const HATCH_IMAGE_ID = 'hatch-amber';

export const PLANNED_COLOR = '#F59E0B';
export const UNPLANNED_COLOR = '#DC2626';

/** Converts outages back to the GeoJSON the map source expects. */
export function toFeatureCollection(outages: readonly Outage[]): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: outages.map((o): OutageFeature => o.feature),
  };
}

/**
 * Draws a diagonal amber hatch on a canvas and registers it as a map image (AD-6).
 * Drawn at 2x for crisp lines on high-DPI screens. No image file needed.
 */
export function addHatchImage(map: MapLibreMap): void {
  if (map.hasImage(HATCH_IMAGE_ID)) return;
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.9)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'square';
  // Three strokes so the pattern tiles seamlessly at 45 degrees.
  for (const offset of [-size, 0, size]) {
    ctx.beginPath();
    ctx.moveTo(offset, size);
    ctx.lineTo(offset + size, 0);
    ctx.stroke();
  }

  map.addImage(HATCH_IMAGE_ID, ctx.getImageData(0, 0, size, size), { pixelRatio: 2 });
}

/** Planned below unplanned; each layer filters on `kind` (AD-6). */
export const OUTAGE_LAYERS: AddLayerObject[] = [
  {
    id: 'outages-planned',
    type: 'fill',
    source: OUTAGES_SOURCE_ID,
    filter: ['==', ['get', 'kind'], 'planned'],
    paint: { 'fill-pattern': HATCH_IMAGE_ID },
  },
  {
    id: 'outages-planned-outline',
    type: 'line',
    source: OUTAGES_SOURCE_ID,
    filter: ['==', ['get', 'kind'], 'planned'],
    paint: { 'line-color': PLANNED_COLOR, 'line-width': 2 },
  },
  {
    id: 'outages-unplanned',
    type: 'fill',
    source: OUTAGES_SOURCE_ID,
    filter: ['==', ['get', 'kind'], 'unplanned'],
    paint: { 'fill-color': UNPLANNED_COLOR, 'fill-opacity': 0.45 },
  },
  {
    id: 'outages-unplanned-outline',
    type: 'line',
    source: OUTAGES_SOURCE_ID,
    filter: ['==', ['get', 'kind'], 'unplanned'],
    paint: { 'line-color': UNPLANNED_COLOR, 'line-width': 2 },
  },
];

/** Adds the source and layers, below the base style's labels so street names stay readable. */
export function addOutageLayers(map: MapLibreMap, outages: readonly Outage[]): void {
  addHatchImage(map);
  map.addSource(OUTAGES_SOURCE_ID, { type: 'geojson', data: toFeatureCollection(outages) });
  const firstSymbol = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
  for (const layer of OUTAGE_LAYERS) map.addLayer(layer, firstSymbol);
}
