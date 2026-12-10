---
title: 'Sofia Heating Outage Map prototype'
type: feature
ticket: ''
created: '2026-12-10'
status: ready-for-dev
baseline_revision: ''
route: full
route_source: auto
risk: low
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/arch-spine-sofia-heating-outage-map/arch-spine-sofia-heating-outage-map.md
  - _bmad-output/prototype-plan-sofia-heating-outage-map/prototype-plan-sofia-heating-outage-map.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The project has no app code yet. The prototype has to answer one question: can a polished map front end tell you within a few seconds whether your home has heating and whether an outage is coming up?

**Approach:** Build a static Angular 22 SPA at the repo root. It renders hand-written outage zones from `public/data/outages.json` with MapLibre GL, derives each point's status in the browser, and remembers a saved home in `localStorage`. The architecture spine (AD-1 to AD-9) is binding.

**Success signal:** `ng build` and the data test pass, and the app runs locally with `ng serve`. Opening the app with a saved home centres on it and shows its status in the panel without a click.

## Boundaries & Constraints

**Always:** Every outage polygon uses real Sofia coordinates (WGS84 `[lng, lat]`). Each zone outlines the real neighbourhood named in its `area` (for example Mladost 1, Lyulin 5, Nadezhda, Studentski grad, Lozenets), within roughly lng 23.20–23.45 and lat 42.62–42.76 (user decision 2026-12-10). Follow AD-1 to AD-9 and the spine's conventions, except the deploy parts of AD-8 (see Never). Coordinates are `[lng, lat]`. Status words are `now`/`upcoming`/`ended`/`clear`. Times display in `Europe/Sofia`. Only `map/` imports `maplibre-gl`. `outage-status` is pure and takes time as a parameter. Point-in-zone uses turf on the source geometry. The storage key is `live-signal.home.v1`. Data is fetched by the relative URL `data/outages.json` with `cache: 'no-cache'`, so a later subpath deploy needs no code change. Pin TypeScript to `~6.0`.

**Never:** No GitHub Pages deploy, deploy workflow, or `--base-href` setup in this scope (user decision 2026-12-10). No backend, scraper, geocoding, geolocation, accounts, alerts, UI component library, environment files, or `queryRenderedFeatures` for status. No extra tests beyond the data-load test. Do not modify `_bmad/`, `_bmad-output/` (except this plan), or `.claude/`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| S1 | Point inside a current zone | start ≤ now, end null or later | "Outage now", details listed | No error expected |
| S2 | Point inside an upcoming zone only | now < start | "Coming up" | No error expected |
| S3 | Point in overlapping now + upcoming zones | both contain point | "Outage now"; both listed, now first | No error expected |
| S4 | Point inside an ended zone only | end ≤ now | "No outage"; ended zone hidden on map | No error expected |
| S5 | Invalid feature in file | missing/ill-typed field | Feature skipped | `console.warn` with id |
| S6 | File fails to load/parse | 404 or bad JSON | Banner shown, map still usable | Banner text |
| S7 | Corrupt saved home | unparsable `localStorage` value | Treated as unset; opens on Sofia centre z12 | Silent |

</frozen-after-approval>

## Code Map

- Greenfield: repo holds only `_bmad/`, `_bmad-output/`, `.claude/`, `skills-lock.json`, `.gitignore` (keep its entries and append Angular's). One commit `fad8e75` on `main`, with no remote.
- Toolchain: Node 26.14 and npm 11.21 locally. npm latest is `@angular/cli` 22.3.1, `typescript` 6.0.3, `maplibre-gl` 6.22.0, `@turf/boolean-point-in-polygon` 7.5.1.
- Target layout: the spine's "Structural seed", `src/app/{config.ts, core/*, map/*, panel/*, app.ts}`, `public/data/outages.json`. No `.github/` folder.

## Tasks & Acceptance

**Execution:**
- [ ] repo root -- scaffold with `ng new` (standalone, zoneless, SCSS, no SSR, no routing) into a temp dir and move the files to the root. Merge `.gitignore`. Install `maplibre-gl` and turf. Add maplibre CSS to `angular.json` styles -- the open question on scaffolding into a non-empty folder
- [ ] `src/app/config.ts` -- tile style URL, Sofia centre, zooms (12/15), storage key, data URL -- one place for constants
- [ ] `src/app/core/outage.model.ts` -- AD-2 types plus a `Status` union -- shared contract
- [ ] `public/data/outages.json` -- 8–15 outages whose polygons trace real Sofia neighbourhoods with real `[lng, lat]` coordinates and Bulgarian `area` text matching them, both kinds, current, upcoming and ended relative to 2026-12-10, `schemaVersion: 1`, `generatedAt` -- fake data
- [ ] `src/app/core/outage-data.service.ts` -- fetch, validate each feature against AD-2, skip and warn on invalid ones, expose `outages` and `loadError` signals -- S5, S6
- [ ] `src/app/core/outage-data.spec.ts` -- the one test: the sample file parses and every feature validates -- the spine's test
- [ ] `src/app/core/outage-status.ts` -- `statusOf(outage, now)`, `outagesAt(point, outages, now)` sorted by urgency, `pointStatus(...)` -- AD-3, AD-4
- [ ] `src/app/core/home-location.service.ts` -- signal-backed get, set and parse guard -- AD-7, S7
- [ ] `src/app/map/map-layers.ts`, `map.component.ts` -- map lifecycle, canvas hatch image, two filtered layers, home marker, selected-point marker, click output, setData on input change with ended features removed -- AD-5, AD-6, S4
- [ ] `src/app/panel/status-panel.component.ts` -- status label, list of matching outages (kind, area, reason, start, end in Europe/Sofia), "Save as home" -- look and feel
- [ ] `src/app/app.ts` (+ html/scss) -- shell signals (`selectedPoint`, `now`), opening behaviour, error banner, responsive bottom sheet below 768 px -- AD-7, conventions

**Acceptance Criteria:**
- WHEN the user clicks the map, the system shall show the clicked point's status and every non-ended outage containing it, the most urgent first.
- WHEN a home is saved and the app reopens, the system shall centre at zoom 15 on the home and show its status without a click.
- WHEN no home is saved, the system shall open on Sofia centre at zoom 12 and prompt the user to click.
- The system shall render planned zones as amber hatched fill below unplanned zones in red solid fill.
- WHILE the viewport is narrower than 768 px, the system shall show the panel as a bottom sheet.

## Implementation Notes

## Plan Change Log

## Review Triage Log

## Design Notes

- The shell holds `now = signal(new Date())`, refreshed every 60 s, so statuses don't go stale while the app is open. `outage-status` stays pure.
- Validation is a hand-written type guard. No schema library.
- The map gets `visibleOutages` (ended ones removed) as its input. Before `setData`, it converts them back to a FeatureCollection.

## Verification

**Commands:**
- `npx ng test --watch=false` -- expected: the data test passes
- `npx ng build` -- expected: build succeeds with no errors

**Manual checks (if no CLI):**
- Run `npx ng serve`. Zones sit over the real neighbourhoods they name. Both kinds look different. Clicks inside, near and outside zones give the right status. A saved home survives a reload.
