import booleanPointInPolygon from '@turf/boolean-point-in-polygon';

import type { LngLatPoint, Outage, OutageStatus, Status } from './outage.model';

/**
 * Pure status derivation (AD-3) and point-in-zone lookup (AD-4).
 * Time is always a parameter; nothing here reads the clock, the DOM or storage.
 */

/** Status of one outage at `now`. */
export function statusOf(outage: Outage, now: Date): OutageStatus {
  const t = now.getTime();
  if (outage.endMs !== null && outage.endMs <= t) return 'ended';
  if (t < outage.startMs) return 'upcoming';
  return 'now';
}

/** Outages that have not ended at `now` (the ones shown on the map and in the panel). */
export function activeOutages(outages: readonly Outage[], now: Date): Outage[] {
  return outages.filter((o) => statusOf(o, now) !== 'ended');
}

const URGENCY: Record<OutageStatus, number> = { now: 0, upcoming: 1, ended: 2 };

/**
 * Non-ended outages whose zone contains `point`, most urgent first
 * (`now` before `upcoming`, then by start time). Tested against source geometry, not rendered tiles.
 */
export function outagesAt(point: LngLatPoint, outages: readonly Outage[], now: Date): Outage[] {
  return outages
    .map((outage) => ({ outage, status: statusOf(outage, now) }))
    .filter(({ outage, status }) => status !== 'ended' && booleanPointInPolygon(point, outage.feature.geometry))
    .sort((a, b) => URGENCY[a.status] - URGENCY[b.status] || a.outage.startMs - b.outage.startMs)
    .map(({ outage }) => outage);
}

export interface PointStatus {
  status: Status;
  /** Matching non-ended outages, most urgent first. */
  outages: Outage[];
}

/** A point's status: the most urgent among the zones containing it, or `clear`. */
export function pointStatus(point: LngLatPoint, outages: readonly Outage[], now: Date): PointStatus {
  const matches = outagesAt(point, outages, now);
  const first = matches[0];
  const status: Status = first ? (statusOf(first, now) === 'now' ? 'now' : 'upcoming') : 'clear';
  return { status, outages: matches };
}
