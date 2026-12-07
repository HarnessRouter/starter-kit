// The kit's own name, in one place: the route the console serves this app at, the `base` vite
// writes into every asset URL, and the kit id the API launches. vite.config.js imports this
// file too, which is why it is plain data with no browser in it.
export const KIT_ID = 'memory-demo';
export const KIT_BASE = `/kits/${KIT_ID}/`;
/** The console's relay to the API: same origin, the console session rides along. */
export const API = '/api/harness/v1';
