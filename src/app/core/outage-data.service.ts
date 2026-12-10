import { Injectable, signal } from '@angular/core';

import { OUTAGES_DATA_URL } from '../config';
import type { Outage, OutageFeature, OutageKind } from './outage.model';

/** Result of parsing `outages.json`: the valid outages and the ids of skipped features. */
export interface ParsedOutages {
  outages: Outage[];
  skipped: string[];
}

const KINDS: readonly OutageKind[] = ['unplanned', 'planned'];

/** AD-2: `properties` hold exactly these fields (`sourceText` optional). */
const PROPERTY_KEYS: readonly string[] = ['id', 'kind', 'area', 'reason', 'start', 'end', 'sourceText'];

/** ISO 8601 date-time with an explicit offset (or `Z`), e.g. `2026-12-10T08:30:00+02:00`. */
const ISO_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isNullableString = (v: unknown): v is string | null => v === null || typeof v === 'string';

const isIsoTime = (v: unknown): v is string =>
  typeof v === 'string' && ISO_WITH_OFFSET.test(v) && !Number.isNaN(Date.parse(v));

const isPosition = (v: unknown): boolean =>
  Array.isArray(v) && v.length >= 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n));

/** A linear ring: at least 4 positions, first equals last. */
const isRing = (v: unknown): boolean => {
  if (!Array.isArray(v) || v.length < 4 || !v.every(isPosition)) return false;
  const first = v[0] as number[];
  const last = v[v.length - 1] as number[];
  return first[0] === last[0] && first[1] === last[1];
};

const isPolygonCoords = (v: unknown): boolean => Array.isArray(v) && v.length > 0 && v.every(isRing);

const isZoneGeometry = (v: unknown): v is OutageFeature['geometry'] => {
  if (!isObject(v)) return false;
  if (v['type'] === 'Polygon') return isPolygonCoords(v['coordinates']);
  if (v['type'] === 'MultiPolygon') {
    const c = v['coordinates'];
    return Array.isArray(c) && c.length > 0 && c.every(isPolygonCoords);
  }
  return false;
};

/** Hand-written type guard for one feature against the AD-2 contract. */
export function isOutageFeature(v: unknown): v is OutageFeature {
  if (!isObject(v) || v['type'] !== 'Feature' || !isZoneGeometry(v['geometry'])) return false;
  const p = v['properties'];
  if (!isObject(p) || !Object.keys(p).every((k) => PROPERTY_KEYS.includes(k))) return false;
  return (
    typeof p['id'] === 'string' &&
    p['id'].length > 0 &&
    KINDS.includes(p['kind'] as OutageKind) &&
    typeof p['area'] === 'string' &&
    isNullableString(p['reason']) &&
    isIsoTime(p['start']) &&
    (p['end'] === null || isIsoTime(p['end'])) &&
    (p['sourceText'] === undefined || isNullableString(p['sourceText']))
  );
}

const featureId = (v: unknown): string => {
  const id = isObject(v) && isObject(v['properties']) ? v['properties']['id'] : undefined;
  return typeof id === 'string' && id ? id : '(no id)';
};

/**
 * Validates a parsed `outages.json`. Throws if the file itself is not a usable
 * FeatureCollection; skips (and warns about) individual invalid features.
 */
export function parseOutageFile(json: unknown): ParsedOutages {
  if (!isObject(json) || json['type'] !== 'FeatureCollection' || !Array.isArray(json['features'])) {
    throw new Error('outages.json is not a GeoJSON FeatureCollection');
  }
  if (json['schemaVersion'] !== 1) {
    throw new Error(`Unsupported outages.json schemaVersion: ${String(json['schemaVersion'])}`);
  }
  if (!isIsoTime(json['generatedAt'])) {
    throw new Error(`Invalid outages.json generatedAt: ${String(json['generatedAt'])}`);
  }

  const outages: Outage[] = [];
  const skipped: string[] = [];
  const seen = new Set<string>();

  for (const raw of json['features']) {
    const id = featureId(raw);
    if (!isOutageFeature(raw)) {
      console.warn(`Skipping invalid outage feature: ${id}`);
      skipped.push(id);
      continue;
    }
    if (seen.has(id)) {
      console.warn(`Skipping outage feature with duplicate id: ${id}`);
      skipped.push(id);
      continue;
    }
    seen.add(id);
    const { start, end } = raw.properties;
    outages.push({ feature: raw, startMs: Date.parse(start), endMs: end === null ? null : Date.parse(end) });
  }

  return { outages, skipped };
}

/** Fetches and validates `outages.json` once at startup. */
@Injectable({ providedIn: 'root' })
export class OutageDataService {
  readonly outages = signal<Outage[]>([]);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const res = await fetch(OUTAGES_DATA_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { outages } = parseOutageFile(await res.json());
      this.outages.set(outages);
    } catch (err) {
      console.error('Failed to load outage data', err);
      this.loadError.set('Outage data could not be loaded. The map still works, but no zones are shown.');
    } finally {
      this.loaded.set(true);
    }
  }
}
