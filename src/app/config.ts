/** App-wide constants. No environment files: everything configurable lives here. */

/** Key-less OpenFreeMap style (AD-9). Swapping tile providers is a one-line change. */
export const TILE_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

/** Sofia centre as `[lng, lat]`. */
export const SOFIA_CENTER: [number, number] = [23.3219, 42.6977];

/** Zoom used when no home is saved. */
export const DEFAULT_ZOOM = 12;

/** Zoom used when opening on a saved home. */
export const HOME_ZOOM = 15;

/** localStorage key for the saved home (AD-7). Bump the suffix if the value format changes. */
export const HOME_STORAGE_KEY = 'live-signal.home.v1';

/** Relative on purpose (no leading `/`) so a subpath deploy needs no code change (AD-8). */
export const OUTAGES_DATA_URL = 'data/outages.json';

/** Time zone used for every displayed time. */
export const DISPLAY_TIME_ZONE = 'Europe/Sofia';

/** How often the shell refreshes `now`, so statuses do not go stale. */
export const NOW_REFRESH_MS = 60_000;
