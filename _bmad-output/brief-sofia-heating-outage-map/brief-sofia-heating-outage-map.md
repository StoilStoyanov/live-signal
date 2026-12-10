---
title: "Sofia Heating Outage Map"
template: brief
label: "Product Brief"
version: 1.4.0
status: final
created: "2026-12-10"
updated: "2026-12-10"
mode: freeform
sources: []
---

# Sofia Heating Outage Map

## Executive summary
A web map of district-heating outages in Sofia. It shows both unplanned outages (breakdowns) and planned outages (scheduled maintenance) of the kind Toplofikatsia Sofia publishes, as zones on a map, the single at-a-glance view that doesn't exist today. Click any point, or open the app at your saved home location, and it tells you whether that spot has an outage now or one coming up, and what is known about it.

It is a personal learning project, built first for friends and possibly opened to the public later. The goal is hands-on experience building a polished map front end. v1 runs on hardcoded outage data in a static `outages.json` file, so the work focuses on the map and the user experience. A scheduled scraper that fills the same file with live data comes in a later stage.

v1 covers heating only, with hardcoded data. Live scraping, water, electricity, alerts and outage history come later.

## Problem
There is no single place to see heating outages in Sofia on a map. Toplofikatsia Sofia publishes them as text listings of streets, blocks and neighbourhoods. To find out whether your own building is affected, you have to read through those listings.

The project is also a deliberate learning exercise: building a small product end to end.

## Solution
- **Form factor:** a web app for desktop and mobile browsers. The map is the main view.
- **How it works:** heating outages appear as highlighted zones over Sofia. Unplanned outages (breakdowns) and planned outages (scheduled maintenance) look visibly different. Clicking a point tells you whether it falls inside a current or upcoming outage and shows the details (type, affected area, reason, start and expected end).
- **Default location:** you save a home location once, and the app opens there showing its status.
- **Data (v1):** a hand-written static `outages.json` with heating outages, modelled on real Toplofikatsia Sofia listings, with areas already placed on the map. The front end reads only that file. No scraper and no backend.
- **Data (later):** a scheduled job (for example GitHub Actions) scrapes Toplofikatsia Sofia and writes the same `outages.json`. The front end does not change.

## What makes it different
The alternative is reading Toplofikatsia's text listings. This app turns those listings into something you can see and check at a glance: is my spot affected, and where are the outages? As far as you know, no unified map of outages exists today.

## Who it serves
- **Primary:** you and your friends in Sofia, who want to see at a glance whether home has heating and where the outages are.
- **Later, maybe:** the general public, if and when you decide to open it up. v1 does not need to scale or be promoted for them.

## Success criteria
- The map shows the hardcoded outages as zones in the right places, and planned and unplanned outages are easy to tell apart.
- Opening the app answers "does my home have heating, and is an outage coming up?" in a few seconds.
- The `outages.json` format is simple enough that a scraper can produce it later without front-end changes.
- You come away comfortable with building a map front end.

## Scope
**v1 includes**
- Sofia only, heating outages only.
- Hardcoded outage data in a static `outages.json`; no scraper, no backend.
- Both unplanned outages (breakdowns) and planned outages (scheduled maintenance), told apart on the map.
- Map view with outage zones, a click-a-point status check, and a saved default location.

**Outside v1**
- **Next stage:** a scheduled scraper of Toplofikatsia Sofia that writes live data to `outages.json`.
- Water (Sofiyska Voda) and electricity (Electrohold) sources.
- Alerts and notifications, accounts, outage history and statistics, other cities, native mobile apps.

**Known risks**
- **Data format fit:** the hand-written `outages.json` may not match what the real source can provide. Base it on real Toplofikatsia listings to avoid a rewrite later.
- **Deferred to the scraper stage:** turning free-text Bulgarian addresses into map areas, scraper breakage when the source site changes, and source reliability (assumed fine based on your experience; not verified).

## Vision
Live data first: a scheduled scraper replaces the hardcoded file. Then one map for all utility outages in Sofia: heating, water and electricity. Alerts for saved locations, plus outage history and statistics by neighbourhood. Possibly other Bulgarian cities, and a real backend once the static pipeline runs out of room.
