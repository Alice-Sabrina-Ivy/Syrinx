// channelGuard.js — comes before Dexie (db.js). Firefox with all cookies blocked throws at every BroadcastChannel a page opens. Dexie opens one while it
// loads and does not expect that: nothing after it ran, and the page stayed empty. Where the browser has none, Dexie goes without.

try { new BroadcastChannel("syrinx:probe").close(); } catch { globalThis.BroadcastChannel = undefined; }
