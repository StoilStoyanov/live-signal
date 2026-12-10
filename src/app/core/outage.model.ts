import type { MultiPolygon, Polygon } from 'geojson';

/** `[lng, lat]` in WGS84, as in GeoJSON. Never `[lat, lng]`. */
export type LngLatPoint = [number, number];

export type OutageKind = 'unplanned' | 'planned';

/** Status of a single outage relative to a moment in time (AD-3). */
export type OutageStatus = 'now' | 'upcoming' | 'ended';

/** Status of a point: the most urgent status among the zones containing it. */
export type Status = 'now' | 'upcoming' | 'clear';

/** Feature `properties`, exactly as defined by AD-2. */
export interface OutageProperties {
  id: string;
  kind: OutageKind;
  /** Affected area as published (Bulgarian). */
  area: string;
  reason: string | null;
  /** ISO 8601 with offset. */
  start: string;
  /** ISO 8601 with offset, or `null` when unknown. */
  end: string | null;
  sourceText?: string | null;
}

export interface OutageFeature {
  type: 'Feature';
  geometry: Polygon | MultiPolygon;
  properties: OutageProperties;
}

/** The `outages.json` file: an RFC 7946 FeatureCollection plus two members. */
export interface OutageFile {
  type: 'FeatureCollection';
  schemaVersion: 1;
  /** ISO 8601. */
  generatedAt: string;
  features: OutageFeature[];
}

/** A validated outage with its times parsed once. */
export interface Outage {
  feature: OutageFeature;
  startMs: number;
  /** `null` when the end is unknown. */
  endMs: number | null;
}
