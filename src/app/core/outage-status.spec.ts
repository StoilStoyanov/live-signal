import type { LngLatPoint, Outage, OutageKind } from './outage.model';
import { activeOutages, pointStatus } from './outage-status';

/** A square zone around [23.30, 42.70], ~1 km a side. */
function zone(id: string, kind: OutageKind, start: string, end: string | null): Outage {
  const ring = [
    [23.295, 42.695],
    [23.305, 42.695],
    [23.305, 42.705],
    [23.295, 42.705],
    [23.295, 42.695],
  ];
  return {
    feature: {
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [ring] },
      properties: { id, kind, area: 'ж.к. Тест', reason: null, start, end },
    },
    startMs: Date.parse(start),
    endMs: end === null ? null : Date.parse(end),
  };
}

const NOW = new Date('2026-12-10T12:00:00+02:00');
const INSIDE: LngLatPoint = [23.3, 42.7];
const OUTSIDE: LngLatPoint = [23.4, 42.7];

const current = zone('now', 'unplanned', '2026-12-10T06:00:00+02:00', '2026-12-11T18:00:00+02:00');
const currentOpenEnded = zone('now-open', 'unplanned', '2026-12-10T06:00:00+02:00', null);
const upcoming = zone('upcoming', 'planned', '2026-12-14T08:00:00+02:00', '2026-12-15T17:00:00+02:00');
const ended = zone('ended', 'unplanned', '2026-12-08T08:00:00+02:00', '2026-12-09T15:00:00+02:00');

const ids = (os: readonly Outage[]) => os.map((o) => o.feature.properties.id);

describe('pointStatus', () => {
  it('S1: a point inside a current zone is "now", with the zone listed', () => {
    expect(pointStatus(INSIDE, [current], NOW)).toEqual({ status: 'now', outages: [current] });
    expect(pointStatus(INSIDE, [currentOpenEnded], NOW).status).toBe('now');
  });

  it('S2: a point inside an upcoming zone only is "upcoming"', () => {
    expect(pointStatus(INSIDE, [upcoming], NOW)).toEqual({ status: 'upcoming', outages: [upcoming] });
  });

  it('S3: overlapping now + upcoming zones give "now", both listed, now first', () => {
    const result = pointStatus(INSIDE, [upcoming, current], NOW);
    expect(result.status).toBe('now');
    expect(ids(result.outages)).toEqual(['now', 'upcoming']);
  });

  it('S4: a point inside an ended zone only is "clear", and the zone is not shown', () => {
    expect(pointStatus(INSIDE, [ended], NOW)).toEqual({ status: 'clear', outages: [] });
    expect(ids(activeOutages([current, upcoming, ended], NOW))).toEqual(['now', 'upcoming']);
  });

  it('a point outside every zone is "clear"', () => {
    expect(pointStatus(OUTSIDE, [current, upcoming], NOW)).toEqual({ status: 'clear', outages: [] });
  });
});
