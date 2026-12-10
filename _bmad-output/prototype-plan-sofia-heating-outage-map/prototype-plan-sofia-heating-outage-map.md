---
title: "Sofia Heating Outage Map"
template: prototype-plan
version: 1.3.0
status: final
created: "2026-12-10"
updated: "2026-12-10"
view: offer
mode: fast
sources:
  - ../brief-sofia-heating-outage-map/brief-sofia-heating-outage-map.md
---

# Sofia Heating Outage Map

## Ask and goal
**What to build:** a web map of district-heating outages in Sofia. It shows unplanned outages (breakdowns) and planned outages (scheduled maintenance) as zones. Click any point, or open the app at your saved home, to see whether that spot has an outage now or coming up, with its details. The data comes from a hand-written `outages.json`. Background is in the [product brief](../brief-sofia-heating-outage-map/brief-sofia-heating-outage-map.md).

**Who it's for:** just you.

**The one question:** can you build a polished map front end that answers "does my home have heating, and is an outage coming up?" in a few seconds?

**Drop it if:** you are stuck after a couple of weeks.

## Timebox
A couple of weeks. If you're stuck when the time runs out, drop it and write the Outcome.

## Where to build
At the root of the `live-signal` folder, next to the BMad setup, on `main`. `live-signal` is not a git repo yet: run `git init` and commit before the build.

## Platform and technology
- Static web app for desktop and mobile browsers, built with **Angular**, with no backend.
- Map: **MapLibre GL JS**, called directly from an Angular component, with free OpenStreetMap-based tiles.
- Outage zones stored as GeoJSON polygons inside `outages.json`.
- Saved home kept in the browser's `localStorage`.
- Hosting: GitHub Pages, ready for a later GitHub Actions scraper to write the same file.

## Look and feel
- Map is the main view, and it works on a phone.
- Unplanned and planned outages look clearly different: red solid fill for breakdowns, amber hatched fill for maintenance.
- Clicking a point shows a panel with: status (outage now, coming up, or clear), type, affected area, reason, start, and expected end.
- On open, the map centres on your saved home and shows its status.

## Decisions
- Prototype Plan rather than an Initiative PRD: it's a personal learning project, just for you.
- Angular for the front end and MapLibre GL for the map: your preferences.
- Build in `live-signal`: your choice.
- Drop the idea if you're stuck after a couple of weeks. This was set before building, so the result can't move the bar.
- Hardcoded `outages.json` modelled on real Toplofikatsia listings. This keeps the work on the map, and a later scraper can fill the same file without front-end changes.
- Heating and Sofia only. Scraper, water, electricity, alerts and history wait until after the prototype.

## Build
This is a prototype. Build it autonomously with `bmad-build-auto`, stopping as little as possible.

- **May fake:** all outage data. Use 8–15 hand-written outages across a few neighbourhoods, covering both types, some current and some upcoming, with hand-drawn polygons.
- **Skip:** scraper, address-to-area geocoding, accounts, alerts, and tests beyond a quick check that the data loads.
- **Review depth:** quick.

## Assumptions
You accepted these defaults without discussing them one by one. Change any of them freely:
- The main thing to prove is the learning goal from the brief (Ask and goal).
- The app sits at the root of `live-signal` (Where to build).
- OpenStreetMap-based tiles, GeoJSON zones, `localStorage` for home, GitHub Pages hosting (Platform and technology).
- Red solid and amber hatched fills (Look and feel).
- 8–15 fake outages and a quick review (Build).
