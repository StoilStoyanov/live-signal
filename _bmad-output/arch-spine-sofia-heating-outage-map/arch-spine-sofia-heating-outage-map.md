---
title: "Sofia Heating Outage Map — Architecture"
template: arch-spine
version: 1.0.0
status: final
created: "2026-12-10"
updated: "2026-12-10"
view: offer
mode: fast
sources:
  - ../prototype-plan-sofia-heating-outage-map/prototype-plan-sofia-heating-outage-map.md
  - ../brief-sofia-heating-outage-map/brief-sofia-heating-outage-map.md
---

# Sofia Heating Outage Map — Architecture

A lean build spec for a one-person prototype, written for `bmad-build-auto`. It fixes only what an autonomous builder could get wrong or what the later scraper depends on. Everything else is the builder's call.

## Table of Contents

- [Context and inherited invariants](#context-and-inherited-invariants): goal, bar, settled decisions
- [Design paradigm and boundaries](#design-paradigm-and-boundaries): static SPA, modules, dependency direction
- [Invariants and decisions](#invariants-and-decisions): AD-1 to AD-9, including the `outages.json` contract
- [Consistency conventions](#consistency-conventions): naming, coordinates, time, errors
- [Stack](#stack): pinned versions
- [Structural seed and operations](#structural-seed-and-operations): scaffold, deploy, build order
- [Explicitly deferred decisions](#explicitly-deferred-decisions)
- [Open questions](#open-questions)
- [Assumptions](#assumptions): defaults accepted without discussion

## Context and inherited invariants

- **Driving document:** [prototype plan](../prototype-plan-sofia-heating-outage-map/prototype-plan-sofia-heating-outage-map.md), with background in the [product brief](../brief-sofia-heating-outage-map/brief-sofia-heating-outage-map.md). Its Decisions are settled and are marked `[ADOPTED]` below.
- **The one question:** can the app answer "does my home have heating, and is an outage coming up?" in a few seconds?
- **Bar for every decision:** on a phone, the status of the saved home is visible within 3 s of opening the app on mobile 4G (see A-1).
- **Hard invariant from the brief:** a scraper can later write `outages.json` without front-end changes. AD-2 and AD-3 exist to protect it.
- **Greenfield:** `live-signal` has no app code and no git repo. Only the `_bmad` setup exists.
- **Stakes:** a personal learning project. Single user, no scale target, no cost beyond free hosting and free tiles.

## Design paradigm and boundaries

A **static single-page app** with no backend. One JSON file is the only data seam between the "data side" (hand-written now, scraper later) and the "app side" (Angular). All logic runs in the browser.

| Module | Owns | Must not |
|---|---|---|
| `core/outage-data` | Fetch and validate `outages.json`. Exposes `outages` as a signal. | Know about MapLibre. |
| `core/outage-status` | Pure functions: point-in-zone lookup and status derivation (now / upcoming / clear). | Touch the DOM, the clock directly (time is a parameter), or storage. |
| `core/home-location` | Read and write the saved home in `localStorage`. | Know about the map. |
| `map/` | The only place that imports `maplibre-gl`. Renders zones and the home marker, and emits clicked points. | Compute status. |
| `panel/` | Shows status details for the selected point, plus the "Save as home" action. | Import `maplibre-gl`. |
| `app` (shell) | Holds `selectedPoint` and connects the modules with signals. | Hold business logic. |

```mermaid
flowchart LR
  JSON[(public/data/outages.json)] --> DATA[core/outage-data]
  LS[(localStorage)] <--> HOME[core/home-location]
  DATA --> SHELL[app shell<br/>signals]
  HOME --> SHELL
  STATUS[core/outage-status<br/>pure] --> SHELL
  SHELL --> MAP[map/ MapLibre]
  SHELL --> PANEL[panel/]
  MAP -- clicked point --> SHELL
  PANEL -- save as home --> SHELL
```

Dependencies point toward `core`, and `core` depends on nothing in the app. No auth, tenancy, audit or telemetry: one user, no server. Checking the bar is manual: open the app on a phone and time it.

## Invariants and decisions

### AD-1 — Static SPA on GitHub Pages, no backend [ADOPTED]
- **Binds:** all
- **Prevents:** a server, API or database creeping in.
- **Rule:** The app is a static Angular build served by GitHub Pages. The only runtime inputs are `outages.json`, map tiles and `localStorage`.

### AD-2 — `outages.json` is a GeoJSON FeatureCollection
- **Binds:** all, and the future scraper
- **Prevents:** a wrapper format that MapLibre cannot use directly, and a format the scraper cannot produce.
- **Rule:** The file is a valid RFC 7946 `FeatureCollection`. It has two extra top-level members: `schemaVersion: 1` and `generatedAt` (ISO 8601). Each feature has geometry `Polygon` or `MultiPolygon`. Each feature's `properties` hold exactly these fields:

| Field | Type | Required | Meaning |
|---|---|---|---|
| `id` | string | yes | Stable ID, unique in the file (for example `tpl-2026-12-0001`). |
| `kind` | `"unplanned"` \| `"planned"` | yes | Breakdown or scheduled maintenance. |
| `area` | string | yes | Affected area as published (Bulgarian text, for example the neighbourhood plus block numbers). |
| `reason` | string \| null | yes | Published reason, or `null` if none was given. |
| `start` | string | yes | ISO 8601 with offset, for example `2026-12-10T08:30:00+02:00`. |
| `end` | string \| null | yes | Expected end in the same format, or `null` when unknown. |
| `sourceText` | string \| null | no | Raw listing text, kept for the later scraper's debugging. |

- **Why:** MapLibre takes the file directly as a `geojson` source, and the scraper only has to emit standard GeoJSON.

### AD-3 — Status is derived in the browser and never stored
- **Binds:** all, and the future scraper
- **Prevents:** a scheduled file that goes stale and claims "outage now" after the outage has ended.
- **Rule:** `outage-status` computes status from `start`, `end` and the current time, which the caller passes in:
  - `now` when `start ≤ now` and (`end` is `null` or `now < end`).
  - `upcoming` when `now < start`.
  - `ended` when `end ≤ now`. The app hides ended outages from the map and the panel.
- **Rule:** A point's status is the most urgent one among the zones that contain it: `now`, then `upcoming`, then `clear`. The panel lists every matching outage, the most urgent first.

### AD-4 — Point-in-zone uses geometry, not rendered features
- **Binds:** all
- **Prevents:** a wrong "clear" for the home when its zone is off screen or not yet rendered (`queryRenderedFeatures` only sees what is drawn).
- **Rule:** `outage-status` tests the point against the polygons from `outages.json` with `@turf/boolean-point-in-polygon`. The map's click handler passes only `[lng, lat]`.

### AD-5 — One map component owns MapLibre
- **Binds:** all
- **Prevents:** map instances leaking across components, and MapLibre types spreading through the app.
- **Rule:** `MapComponent` creates the `maplibregl.Map` once after the view initializes. It calls `map.remove()` on destroy. It talks to the rest of the app only through signal inputs (`outages`, `home`, `selectedPoint`) and an output (`pointClicked`). The app runs zoneless (the Angular 22 default) and state lives in signals.

### AD-6 — Two layers, styled per outage kind
- **Binds:** map
- **Prevents:** the two kinds looking alike, and a hatch pattern that fails to load.
- **Rule:** One `geojson` source. Layer `outages-planned`: amber `#F59E0B` hatched fill (`fill-pattern`) and a solid amber outline. Layer `outages-unplanned`: red `#DC2626` solid fill at 0.45 opacity and a red outline. Planned sits below unplanned. Each layer filters on `kind`.
- **Rule:** The builder draws the hatch pattern on a `<canvas>` at runtime and registers it with `map.addImage('hatch-amber', …)` before adding layers. No image file is needed.

### AD-7 — Saved home in `localStorage`, versioned key
- **Binds:** all
- **Prevents:** a later format change that breaks old saved values.
- **Rule:** Key `live-signal.home.v1`, value `{"lng": number, "lat": number}`. IF the value is missing or does not parse, THEN the app treats the home as unset.
- **Rule:** With a home set, the app opens centred on the home at zoom 15, selects that point and shows its status. With no home set, it opens on Sofia centre `[23.3219, 42.6977]` at zoom 12 and invites a click. "Save as home" in the panel saves the selected point.

### AD-8 — Paths that work under the GitHub Pages subpath
- **Binds:** all, and the future scraper
- **Prevents:** a 404 for the data on Pages, where the app is served at `/<repo>/`, not at `/`.
- **Rule:** The file lives at `public/data/outages.json`, so the app serves it at `data/outages.json`. The app fetches it by a relative URL (no leading `/`) with `cache: 'no-cache'`. The build sets `--base-href /<repo>/`.
- **Rule:** The future scraper commits `public/data/outages.json`, and the deploy workflow runs on that push.

### AD-9 — Free, key-less OpenStreetMap tiles [ADOPTED]
- **Binds:** map
- **Prevents:** API keys in a public repo, and paid tile bills.
- **Rule:** The base map style is OpenFreeMap `https://tiles.openfreemap.org/styles/liberty`. The URL sits in one config constant. Attribution stays visible.
- **Why:** No key, no signup, no request limits. The public instance is offered as-is, so swapping providers is a one-line change.

## Consistency conventions

| Concern | Convention |
|---|---|
| Coordinates | `[lng, lat]` WGS84 everywhere, as in GeoJSON. Never `[lat, lng]`. |
| Time | Store ISO 8601 with offset. Display in `Europe/Sofia` with `Intl.DateTimeFormat`, whatever the device's time zone. |
| Status words | Exactly `now`, `upcoming`, `ended`, `clear` in code. UI labels: "Outage now", "Coming up", "No outage". |
| UI language | English UI. Area and reason text are shown as published, in Bulgarian (A-2). |
| Files | Angular CLI defaults: kebab-case files, standalone components, one component per file. |
| Bad data | The loader checks each feature against AD-2. IF a feature is invalid, THEN the loader skips it and logs `console.warn` with its `id`. IF the file fails to load or parse, THEN the app shows a banner and still shows the map. |
| Config | Constants in `src/app/config.ts` (tile style URL, Sofia centre, zoom levels, storage key). No environment files. |
| Styling | Plain SCSS. No UI component library. Narrower than 768 px: the panel is a bottom sheet. 768 px and wider: a side panel. |

## Stack

Versions checked on npm on 2026-12-10.

| Name | Version | Note |
|---|---|---|
| Node.js | 24 LTS (local has 26.14) | Angular 22 accepts `^22.22.3 \|\| ^24.15.0 \|\| >=26`. CI uses 24. |
| Angular (`@angular/core`, `@angular/cli`) | 22.3.x | Standalone, zoneless, signals. |
| TypeScript | 6.0.x | **Pin it.** Angular 22.3 requires `>=6.0 <6.1`. Do not take npm's latest (7.0). |
| `maplibre-gl` | 6.22.x | Imported only in `map/`. Include its CSS in `angular.json` styles. |
| `@turf/boolean-point-in-polygon` | 7.5.x | The only geometry dependency. |
| Test runner | Angular CLI default | One test only: the sample file loads and validates. |
| Package manager | npm | |

## Structural seed and operations

**Scaffold** (Angular app at the repo root, next to `_bmad/`):

```
live-signal/
├─ _bmad/ _bmad-output/          (existing; untouched)
├─ public/data/outages.json      (8–15 hand-written outages, AD-2)
├─ src/app/
│  ├─ config.ts
│  ├─ core/
│  │  ├─ outage.model.ts         (types for AD-2)
│  │  ├─ outage-data.service.ts  (fetch + validate)
│  │  ├─ outage-status.ts        (pure: AD-3, AD-4)
│  │  └─ home-location.service.ts (AD-7)
│  ├─ map/map.component.ts, map-layers.ts (AD-5, AD-6)
│  ├─ panel/status-panel.component.ts
│  └─ app.ts                     (shell)
└─ .github/workflows/deploy.yml
```

**Core entities** (names and relations only):

```mermaid
erDiagram
  OUTAGE_FILE ||--o{ OUTAGE : contains
  OUTAGE ||--|| ZONE : "covers (Polygon/MultiPolygon)"
  SELECTED_POINT }o--o{ OUTAGE : "falls inside"
  HOME_LOCATION ||--o| SELECTED_POINT : "is selected on open"
```

**Deploy:** a GitHub Actions workflow runs on push to `main`. Steps: `npm ci`, the test, `ng build --base-href /<repo>/`, then `actions/upload-pages-artifact` and `actions/deploy-pages`. Plain `ng build` works locally.

**Operations:** none beyond Pages. No backups (the data is in git), no scaling, no metered cost.

**Pre-ship check:** the data test passes. Manually on a phone: both kinds look different, clicking inside, near and outside a zone gives the right status, and a saved home survives a reload.

**Build order for `bmad-build-auto`:**
1. `git init` with an initial commit of the BMad files, then scaffold the Angular app into the existing folder.
2. Model, sample `outages.json` and loader, with the one test.
3. Map with two styled layers.
4. Click → status panel.
5. Saved home and opening behaviour.
6. Mobile layout and deploy workflow.

## Explicitly deferred decisions

| Deferred | Owner | Revisit when |
|---|---|---|
| Scraper design: turning Bulgarian street and block text into polygons, schedule, and failure handling | Scraper stage | The prototype answers its one question. |
| Water and electricity sources (extend `kind`, or add a `utility` field) | Post-prototype | A second utility is added. Bump `schemaVersion`. |
| Address search and "use my location" (geolocation) | Post-prototype | Clicking to set home proves too slow. |
| Several saved places, alerts, history | Vision | After live data. |
| Offline/PWA and data caching beyond `no-cache` | Post-prototype | Friends use it on poor connections. |
| Tile provider fallback | Post-prototype | OpenFreeMap is slow or down. |

## Open questions

- **GitHub repo name and visibility** (sets `--base-href`): you decide before the deploy step. The default is in A-3.
- **Does `ng new` scaffold cleanly into a folder that already holds `_bmad/`?** The builder finds out at step 1. Fallback: scaffold into a temp folder and move the files.

## Assumptions

You accepted these defaults when you finished the document without discussing them. Change any of them freely before the build.

- **A-1 — Speed bar:** "a few seconds" means the saved home's status is visible within 3 s on a phone over 4G. It affects [Context](#context-and-inherited-invariants) and the pre-ship check.
- **A-2 — UI language:** English UI. Area and reason text stay in Bulgarian. It affects [Consistency conventions](#consistency-conventions).
- **A-3 — Repo:** a public GitHub repo named `live-signal`, served at `/live-signal/`, so the build uses `--base-href /live-signal/`. It affects AD-8 and the deploy workflow.
