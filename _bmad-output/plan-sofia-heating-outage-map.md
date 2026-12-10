---
title: 'Sofia Heating Outage Map prototype'
type: feature
ticket: ''
created: '2026-12-10'
status: built
baseline_revision: 'f708917fac64bb18377b9d4750c8ab7ae4148d20'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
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
- [x] repo root -- scaffold with `ng new` (standalone, zoneless, SCSS, no SSR, no routing) into a temp dir and move the files to the root. Merge `.gitignore`. Install `maplibre-gl` and turf. Add maplibre CSS to `angular.json` styles -- the open question on scaffolding into a non-empty folder
- [x] `src/app/config.ts` -- tile style URL, Sofia centre, zooms (12/15), storage key, data URL -- one place for constants
- [x] `src/app/core/outage.model.ts` -- AD-2 types plus a `Status` union -- shared contract
- [x] `public/data/outages.json` -- 8–15 outages whose polygons trace real Sofia neighbourhoods with real `[lng, lat]` coordinates and Bulgarian `area` text matching them, both kinds, current, upcoming and ended relative to 2026-12-10, `schemaVersion: 1`, `generatedAt` -- fake data
- [x] `src/app/core/outage-data.service.ts` -- fetch, validate each feature against AD-2, skip and warn on invalid ones, expose `outages` and `loadError` signals -- S5, S6
- [x] `src/app/core/outage-data.spec.ts` -- the one test: the sample file parses and every feature validates -- the spine's test
- [x] `src/app/core/outage-status.ts` -- `statusOf(outage, now)`, `outagesAt(point, outages, now)` sorted by urgency, `pointStatus(...)` -- AD-3, AD-4
- [x] `src/app/core/home-location.service.ts` -- signal-backed get, set and parse guard -- AD-7, S7
- [x] `src/app/map/map-layers.ts`, `map.component.ts` -- map lifecycle, canvas hatch image, two filtered layers, home marker, selected-point marker, click output, setData on input change with ended features removed -- AD-5, AD-6, S4
- [x] `src/app/panel/status-panel.component.ts` -- status label, list of matching outages (kind, area, reason, start, end in Europe/Sofia), "Save as home" -- look and feel
- [x] `src/app/app.ts` (+ html/scss) -- shell signals (`selectedPoint`, `now`), opening behaviour, error banner, responsive bottom sheet below 768 px -- AD-7, conventions

**Acceptance Criteria:**
- WHEN the user clicks the map, the system shall show the clicked point's status and every non-ended outage containing it, the most urgent first.
- WHEN a home is saved and the app reopens, the system shall centre at zoom 15 on the home and show its status without a click.
- WHEN no home is saved, the system shall open on Sofia centre at zoom 12 and prompt the user to click.
- The system shall render planned zones as amber hatched fill below unplanned zones in red solid fill.
- WHILE the viewport is narrower than 768 px, the system shall show the panel as a bottom sheet.

## Implementation Notes

- Scaffold: `ng new` (Angular CLI 22.3.1, zoneless, SCSS, no SSR/routing) into a temp dir, then copied to the root. The generated `app.spec.ts` was dropped (one-test rule). `.gitignore` keeps its original entries, with Angular's appended. TypeScript is pinned `~6.0.3`. `@types/geojson` was added as a dev dependency because the model types import from it.
- MapLibre 6 finds its worker via `import.meta.url`, and the Angular bundler cannot follow that. `angular.json` copies `maplibre-gl-worker.mjs` to the output root, and `MapComponent` calls `setWorkerUrl` with a URL relative to `document.baseURI`, so it still works under a subpath.
- MapLibre alone exceeds the default 1 MB initial budget, so the production budget is raised to warn at 1.5 MB and fail at 2 MB (about 300 kB transferred).
- Zone geometry comes from real OpenStreetMap neighbourhood boundaries (Nominatim, ODbL), simplified with Douglas-Peucker at about 20 m. `Овча купел 1` has no OSM outline, so `ж.к. Обеля 2` replaces it. `ж.к. Дружба 1` resolves only to the whole `ж.к. Дружба`, so the area text says `ж.к. Дружба`. The `area` text is the neighbourhood name without invented block numbers. S3 overlap: `0001` (now) and `0002` (upcoming) both cover Младост 1.
- `OutageDataService` also exposes a `loaded` signal, so the panel shows "Loading outages…" instead of a wrong "No outage" for a saved home before the data arrives.
- Ended outages are removed by `activeOutages()` in `outage-status` (pure), and the shell passes the result to the map and to the status lookup.
- Mobile: below 768 px the attribution moves to the top and the zoom control shifts down, so the bottom sheet does not cover them. When the home itself is selected, the selection pin is hidden so it does not cover the home marker.

## Plan Change Log

- 2026-12-10: User decision: the one-test rule is lifted so that every I/O matrix row has a passing automated test. Added `core/outage-status.spec.ts` (S1–S4), `core/home-location.service.spec.ts` (S7), and S5/S6 cases in `core/outage-data.spec.ts`. The frozen "No extra tests" line is superseded by this decision.

## Review Triage Log

| # | Finding | Verdict | Route | Evidence |
|---|---------|---------|-------|----------|
| 1 | Panel shows "No outage" when the data failed to load | medium | patch | `loaded` is set in `finally`, so on a failure `outages` stays `[]` and `pointStatus` returns `clear`. The panel has no error input. |
| 2 | Error banner overlaps the mobile attribution and the desktop panel | medium | patch | The banner is centred at the top with z-index 3 and up to 90vw/32rem wide. The mobile attribution is moved to `top:0`, and the desktop panel's right edge is ~364px. |
| 3 | Clicked longitude not wrapped, so the saved home is rejected on reload | low | patch | The click emits raw `e.lngLat.lng`, and `parseHome` rejects \|lng\|>180. The fix is a direct `.wrap()`. |
| 4a | `generatedAt` not validated | low | patch | AD-2 requires `generatedAt` (ISO 8601), but `parseOutageFile` never checks it. The fix is a one-line check. |
| 4b | Extra `properties` keys accepted | low | patch | AD-2 says "exactly these fields", but `isOutageFeature` does not check for unknown keys. The fix is a one-line key check. |
| 4c | Swapped `[lat, lng]` positions validate | false | reject | AD-2 has no range rule, and a range check would not catch a swap around Sofia: (42.7, 23.3) is in range either way. |
| 5 | Extra spec files go against the frozen one-test rule | false | reject | The user chose to add the tests in this session (see Plan Change Log, 2026-12-10). |
| 6 | `MOBILE_BREAKPOINT_PX` is unused, and the breakpoint is hard-coded in SCSS | low | patch | The constant is never referenced, so changing it changes nothing. The fix is to delete it and repoint the SCSS comment. |
| 7 | Whitespace-only line in `app.config.ts` providers | low | patch | Cosmetic. The fix is a direct deletion. |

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
