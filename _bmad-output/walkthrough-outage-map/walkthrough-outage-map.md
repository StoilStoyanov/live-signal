# Walkthrough: Sofia heating outage map prototype

Target: commit `26eaaff` ("feat: Sofia heating outage map prototype") on `main`, measured against baseline `f708917`.
Plan: [plan-sofia-heating-outage-map.md](../plan-sofia-heating-outage-map.md)

**Current block:** 1 — Intent

---

## [ ] 1. Intent (current, unvisited)

> **Problem:** The project has no app code yet. The prototype has to answer one question: can a polished map front end tell you within a few seconds whether your home has heating and whether an outage is coming up?
>
> **Approach:** Build a static Angular 22 SPA at the repo root. It renders hand-written outage zones from `public/data/outages.json` with MapLibre GL, derives each point's status in the browser, and remembers a saved home in `localStorage`. The architecture spine (AD-1 to AD-9) is binding.
>
> **Success signal:** `ng build` and the data test pass, and the app runs locally with `ng serve`. Opening the app with a saved home centres on it and shows its status in the panel without a click.

*Source: the Intent section of the plan, quoted word for word. Since then the plan has changed in two ways. The one-test rule was dropped so that every I/O matrix row (S1–S7) has a test. GitHub Pages deploy is out of scope.*

## [ ] 2. Broad strokes (unvisited)

This is a greenfield, zoneless Angular app with no backend. A static JSON file of outage polygons is fetched once and validated. Pure functions then decide the status of any point at a given time. A shell component wires a MapLibre map and a status panel together with signals.

Open these in order:

1. [app.ts](../../src/app/app.ts): the shell. It holds `now` and `selectedPoint`, and it derives `visibleOutages` and `selection`.
2. [outage-data.service.ts:114](../../src/app/core/outage-data.service.ts#L114): fetches `outages.json` and exposes the `outages`, `loaded` and `loadError` signals.
3. [outage-status.ts](../../src/app/core/outage-status.ts): pure status rules and the point-in-zone lookup.
4. [map.component.ts](../../src/app/map/map.component.ts): the only code that touches MapLibre. It draws zones and markers and emits clicks.
5. [status-panel.component.ts](../../src/app/panel/status-panel.component.ts): shows the status, the matching outages and "Save as home".

## [ ] 3. Data contract and validation (unvisited)

The model types follow AD-2: a GeoJSON FeatureCollection with `schemaVersion` and `generatedAt`. Each outage's times are parsed once into `startMs` and `endMs`. A hand-written type guard checks every feature. An invalid feature or a duplicate id is skipped with a warning. A bad file as a whole throws, and the service turns that into `loadError`.

- [outage.model.ts](../../src/app/core/outage.model.ts): `LngLatPoint`, the `OutageStatus` and `Status` unions, and `Outage`.
- [outage-data.service.ts:52](../../src/app/core/outage-data.service.ts#L52): `isOutageFeature`. It rejects unknown property keys, needs an ISO time with an offset, and needs closed rings.
- [outage-data.service.ts:77](../../src/app/core/outage-data.service.ts#L77): `parseOutageFile`. It checks the file-level fields and skips duplicate ids.
- [outage-data.service.ts:123](../../src/app/core/outage-data.service.ts#L123): `load()`. It uses `cache: 'no-cache'` and sets `loaded` in `finally`.
- [outages.json](../../public/data/outages.json): 12 sample outages traced from OSM boundaries. They mix now, upcoming and ended outages relative to 2026-12-10.

## [ ] 4. Status derivation (unvisited)

`statusOf` sorts one outage into ended, upcoming or now by comparing it with a `now` that is passed in. `outagesAt` keeps the non-ended zones that contain the point, using turf on the source geometry, and sorts them with now first, then by start time. `pointStatus` takes the status of the first match, or `clear` when nothing matches. `activeOutages` removes ended outages before they reach the map.

- [outage-status.ts:11](../../src/app/core/outage-status.ts#L11): `statusOf`. An outage ends exactly at `endMs`, and `null` means it has no end.
- [outage-status.ts:20](../../src/app/core/outage-status.ts#L20): `activeOutages`.
- [outage-status.ts:30](../../src/app/core/outage-status.ts#L30): `outagesAt`, with its urgency sort.
- [outage-status.ts:46](../../src/app/core/outage-status.ts#L46): `pointStatus`.

## [ ] 5. Shell wiring, opening behaviour and saved home (unvisited)

The shell refreshes `now` every 60 s. It reads the saved home once at construction, which decides the initial centre and zoom and the preselected point (AD-7). `selection` is recomputed whenever the point, the data or the clock changes. The selection pin is hidden while the selected point is the home.

- [app.ts:29](../../src/app/app.ts#L29): opening behaviour, taken from `openingHome`.
- [app.ts:35](../../src/app/app.ts#L35): the `visibleOutages` and `selection` computeds.
- [app.ts:46](../../src/app/app.ts#L46): `isHomeSelected`, an exact coordinate match.
- [app.html](../../src/app/app.html): the bindings, the error banner and the legend.
- [home-location.service.ts:7](../../src/app/core/home-location.service.ts#L7): `parseHome`, the S7 guard. It stores `{lng, lat}` under `live-signal.home.v1`.

## [ ] 6. Map rendering (unvisited)

The map is created after the first render. On `load` it adds a canvas-drawn amber hatch image, a GeoJSON source and four layers (planned below unplanned), all under the first symbol layer so street labels stay readable. Effects push new outages through `setData` and move the home and selection markers. Clicks emit wrapped `[lng, lat]`. MapLibre's worker is copied as an asset and found relative to `document.baseURI`.

- [map.component.ts:59](../../src/app/map/map.component.ts#L59): the effects for data and markers.
- [map.component.ts:89](../../src/app/map/map.component.ts#L89): `createMap`. It sets up the worker URL, the controls, the load and click handlers and a `ResizeObserver`.
- [map-layers.ts:24](../../src/app/map/map-layers.ts#L24): the hatch pattern.
- [map-layers.ts:50](../../src/app/map/map-layers.ts#L50): the layer stack and its `kind` filters.
- [angular.json:32](../../angular.json#L32): the worker asset copy.

## [ ] 7. Status panel and responsive layout (unvisited)

The panel has four states: loading, no point (the prompt to click), load failed ("Status unavailable"), and the normal status with its list of outages. Times are formatted in `Europe/Sofia`. Below 768 px the aside becomes a bottom sheet, and the map controls move out of its way.

- [status-panel.component.ts:26](../../src/app/panel/status-panel.component.ts#L26): the template and its branches.
- [status-panel.component.ts:6](../../src/app/panel/status-panel.component.ts#L6): the time format.
- [app.scss:37](../../src/app/app.scss#L37): the bottom sheet.
- [styles.scss:15](../../src/styles.scss#L15): moves the MapLibre controls on mobile.

## [ ] 8. Tests (unvisited)

There is one test, or more, for each I/O matrix row. The data test loads the real sample file.

- [outage-data.spec.ts](../../src/app/core/outage-data.spec.ts): the sample file validates (S5, S6).
- [outage-status.spec.ts](../../src/app/core/outage-status.spec.ts): S1–S4 and the outside-all-zones case.
- [home-location.service.spec.ts](../../src/app/core/home-location.service.spec.ts): S7.

## [ ] 9. Periphery (unvisited)

- [config.ts](../../src/app/config.ts): all constants (tile URL, centre, zooms, storage key, data URL).
- [angular.json:44](../../angular.json#L44): the raised initial budget, which warns at 1.5 MB and fails at 2 MB.
- [package.json](../../package.json): the dependencies, with TS pinned to `~6.0`.
- [README.md](../../README.md): how to run it.
- [app.config.ts](../../src/app/app.config.ts), [main.ts](../../src/main.ts), [index.html](../../src/index.html): bootstrap.
- [.gitignore](../../.gitignore), [.editorconfig](../../.editorconfig), [.prettierrc](../../.prettierrc), [.vscode/](../../.vscode/): scaffold leftovers.
- [plan-sofia-heating-outage-map.md](../plan-sofia-heating-outage-map.md): the plan, now updated to `built`, with review triage.
