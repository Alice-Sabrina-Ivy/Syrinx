// export-import-test.js — serialize/parse logic of the JSON data export
// (src/utils/exportFormat.js). Plain Node script: prints pass/fail per
// check, exits non-zero on failure.
//
//   node tests/data/export-import-test.js
//
// Covers the line layout (one frame record per line) written since
// 2026-10, the legacy single-line layout written before it, round-trip
// equality through a Blob assembled from parts (what DataManagement
// downloads), and malformed input.

import { deepStrictEqual } from "node:assert";
import {
  EXPORT_VERSION,
  exportHeader,
  createFrameSerializer,
  EXPORT_FOOTER,
  serializeExport,
  stripSessionForExport,
  isLineLayout,
  iterateExportRecords,
  parseExport,
  classifyImportSession,
  isImportableSettingsRow,
  mergeImportedSettings,
  importExport,
  classifyImportResult,
  exerciseResultKey,
} from "../../src/utils/exportFormat.js";
import { computeSummaryStats } from "../../src/utils/sessionStats.js";

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}
function deepEq(a, b) {
  try { deepStrictEqual(a, b); return true; } catch { return false; }
}
function throwsMatching(fn, re) {
  try { fn(); } catch (err) { return re.test(err.message) ? true : `wrong error: ${err.message}`; }
  return "did not throw";
}
const enc = new TextEncoder();
const bytesOf = (parts) => enc.encode(parts.join(""));

// --- Fixture -------------------------------------------------------------
const settings = [{ id: "default", recordAudio: true, targetF0Low: 165, createdAt: 1, updatedAt: 2 }];
const sessionsRaw = [
  {
    id: 1, startedAt: 1700000000000, endedAt: 1700000060000, durationSeconds: 60,
    sessionType: "freeform", avgF0: 201.5, pitchRangeLow: null, detector: "net", figuresFrom: "shown",
    // Newlines, quotes, backslashes, non-ASCII and a lone "]}" line inside
    // a string must not confuse the line layout.
    notes: 'line one\nline two "quoted" \\ back\r\n]}\n{"frames":[\n— ünïcödé ✓',
    audioBlob: { fake: "blob" },
  },
  { id: 7, startedAt: 1700000100000, sessionType: "freeform", notes: "" },
];
const frames = [];
for (let i = 0; i < 250; i++) {
  frames.push({
    id: i + 1, sessionId: i < 200 ? 1 : 7, timestampMs: i * 25,
    voiced: i % 3 !== 0, f0: i % 3 !== 0 ? 180 + (i % 40) / 3 : null,
    f1: 512.25, f2: i % 5 ? 1810.5 : null, f3: 2700, intensity: -31.5, spectralTilt: 4.2, hnr: 14.75,
    ...(i >= 100 ? { detector: "net" } : {}), // the pitch reader changed on the way
    ...(i >= 60 ? { voiceGate: i % 7 ? "voice" : "hidden" } : {}), // the voice detector was still loading before
  });
}
const exportedAt = "2026-10-03T12:00:00.000Z";
const sessions = sessionsRaw.map(stripSessionForExport);
const expected = { version: EXPORT_VERSION, exportedAt, settings, sessions, frames };

// --- 1. Line layout: shape -------------------------------------------------
{
  const parts = serializeExport({ exportedAt, settings, sessions, frames });
  const text = parts.join("");
  const lines = text.split("\n");
  check("stripSessionForExport drops audioBlob", !("audioBlob" in sessions[0]) && sessions[0].notes === sessionsRaw[0].notes);
  check("line layout is valid JSON with the v1 top-level schema", deepEq(JSON.parse(text), expected));
  check("line 1 is the header ending in \"frames\":[", lines[0].endsWith('"frames":[') && lines[0].startsWith('{"version":1,'));
  check("one frame record per line", lines.length === 1 + frames.length + 2 && lines.slice(1, 1 + frames.length).every((l) => l.startsWith("{")),
    `${lines.length} lines`);
  check("closing ]} on its own line", lines[lines.length - 2] === "]}" && lines[lines.length - 1] === "");
  check("isLineLayout detects it", isLineLayout(bytesOf(parts)));
}

// --- 2. Round trips ------------------------------------------------------------
{
  const parts = serializeExport({ exportedAt, settings, sessions, frames });
  check("line layout round-trips (parseExport)", deepEq(parseExport(bytesOf(parts)), expected));

  // Streaming writer pieces, as DataManagement uses them (frames emitted
  // per session, header/footer separate).
  const streamed = [exportHeader({ exportedAt, settings, sessions })];
  const line = createFrameSerializer();
  for (const s of sessions) for (const f of frames) if (f.sessionId === s.id) streamed.push(line(f));
  streamed.push(EXPORT_FOOTER);
  check("per-session streamed parts == serializeExport output", streamed.join("") === parts.join(""));

  // Header yields before any frame; frames arrive in order.
  const recs = [...iterateExportRecords(bytesOf(parts))];
  check("iterator yields header first, then every frame in order",
    recs[0].type === "header" && !("frames" in recs[0].header) && recs.length === frames.length + 1 &&
    recs.slice(1).every((r, i) => r.type === "frame" && r.frame.id === frames[i].id));

  // Zero frames.
  const empty = serializeExport({ exportedAt, settings: [], sessions: [], frames: [] });
  check("zero-frame export is valid JSON and round-trips",
    deepEq(JSON.parse(empty.join("")), { version: 1, exportedAt, settings: [], sessions: [], frames: [] }) &&
    deepEq(parseExport(bytesOf(empty)), { version: 1, exportedAt, settings: [], sessions: [], frames: [] }));

  // CRLF line endings (file re-saved on Windows).
  const crlf = enc.encode(parts.join("").replace(/\n/g, "\r\n"));
  check("CRLF line endings still parse", deepEq(parseExport(crlf), expected));
}

// --- 3. Legacy single-line exports --------------------------------------------
{
  const legacy = enc.encode(JSON.stringify(expected));
  check("legacy single-line export is not detected as line layout", !isLineLayout(legacy));
  check("legacy single-line export parses (JSON.parse fallback)", deepEq(parseExport(legacy), expected));
  const pretty = enc.encode(JSON.stringify(expected, null, 2));
  check("pretty-printed export parses (fallback)", !isLineLayout(pretty) && deepEq(parseExport(pretty), expected));
  const legacyNoSettings = enc.encode(JSON.stringify({ version: 1, sessions, frames }));
  check("legacy export without settings parses", deepEq(parseExport(legacyNoSettings), { version: 1, sessions, frames }));
}

// --- 4. Through a Blob built from parts (what the browser downloads) ----------
{
  const parts = serializeExport({ exportedAt, settings, sessions, frames });
  // Mimic DataManagement: some parts already folded into an inner Blob.
  const blob = new Blob([new Blob(parts.slice(0, 100)), ...parts.slice(100)], { type: "application/json" });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  check("Blob-from-parts round-trips byte-exactly", new TextDecoder().decode(bytes) === parts.join("") && deepEq(parseExport(bytes), expected));
}

// --- 5. Malformed input --------------------------------------------------------------
{
  const good = serializeExport({ exportedAt, settings, sessions, frames }).join("");
  const lines = good.split("\n");
  const cases = [
    ["truncated (no closing ]})", lines.slice(0, 120).join("\n") + "\n", /truncated/i],
    ["truncated mid-record", good.slice(0, Math.floor(good.length / 2)), /Invalid frame record|truncated/i],
    ["garbage frame line", [...lines.slice(0, 5), "{not json},", ...lines.slice(5)].join("\n"), /line 6/],
    ["frame record that is not an object", [...lines.slice(0, 3), "42,", ...lines.slice(3)].join("\n"), /Invalid frame record on line 4/],
    ["missing comma between frames", [...lines.slice(0, 2), lines[2].slice(0, -1), ...lines.slice(3)].join("\n"), /Missing ","/],
    ["trailing comma before ]}", [...lines.slice(0, -3), lines[lines.length - 3] + ",", ...lines.slice(-2)].join("\n"), /Trailing ","/],
    ["content after the closing ]}", good + "{\"extra\":1}\n", /after end of export/],
    ["bad header line", "{\"version\":1,\"sessions\":[oops],\"frames\":[\n]}\n", /Invalid export header/],
    ["header missing sessions (line layout)", "{\"version\":1,\"settings\":[],\"frames\":[\n]}\n", /Invalid export file format/],
    ["not JSON at all", "hello world", /Not a valid JSON export/],
    ["empty file", "", /Not a valid JSON export/],
    ["legacy JSON missing frames", JSON.stringify({ version: 1, sessions: [] }), /Invalid export file format/],
    ["legacy JSON missing version", JSON.stringify({ sessions: [], frames: [] }), /Invalid export file format/],
    ["legacy JSON with non-object frame", JSON.stringify({ version: 1, sessions: [], frames: [null] }), /Invalid frame record at index 0/],
    ["settings not an array", JSON.stringify({ version: 1, settings: {}, sessions: [], frames: [] }), /Invalid export file format/],
  ];
  for (const [name, text, re] of cases) {
    const r = throwsMatching(() => parseExport(enc.encode(text)), re);
    check(`rejects: ${name}`, r === true, r === true ? "" : r);
  }
}

// --- 7. Import policy: dedupe, settings merge, rejects ------------------------------
{
  // classifyImportSession
  const known = new Set([100]);
  check("session with existing startedAt → skipped", classifyImportSession({ startedAt: 100 }, known) === "skipped");
  check("new session → accepted (and remembered)", classifyImportSession({ startedAt: 200 }, known) === "accepted" && known.has(200));
  check("same startedAt twice in one file → second skipped", classifyImportSession({ startedAt: 200 }, known) === "skipped");
  check("missing / non-numeric / NaN startedAt → rejected",
    ["x", null, undefined, NaN, Infinity].every((v) => classifyImportSession({ startedAt: v }, known) === "rejected") &&
    classifyImportSession({}, known) === "rejected" && classifyImportSession(null, known) === "rejected");

  // mergeImportedSettings
  const local = { id: "default", recordAudio: false, targetF0Low: 150, createdAt: 5 };
  const imported = { id: "default", recordAudio: true, targetF0Low: 165, displayName: "Ivy", createdAt: 1 };
  const merged = mergeImportedSettings(local, imported);
  check("settings merge keeps every local value", merged.targetF0Low === 150 && merged.createdAt === 5 && merged.recordAudio === false);
  check("settings merge fills fields the local row lacks", merged.displayName === "Ivy");
  check("settings merge never imports recordAudio (no local row)", !("recordAudio" in mergeImportedSettings(undefined, imported)));
  check("settings merge never turns recordAudio on (local row lacks it)",
    !("recordAudio" in mergeImportedSettings({ id: "default", targetF0Low: 150 }, imported)));
  check("settings merge with nothing new → null (no write)", mergeImportedSettings({ ...local, displayName: "x" }, imported) === null);
  // The experimental "Likely heard as" switch is never imported: an imported
  // file must never switch an experiment on (or off).
  const withHeardAs = { id: "default", heardAsEnabled: true, targetF0Low: 165 };
  check("settings merge never imports heardAsEnabled (no local row)", !("heardAsEnabled" in mergeImportedSettings(undefined, withHeardAs)));
  check("settings merge never turns heardAsEnabled on (local row lacks it)",
    mergeImportedSettings({ id: "default", targetF0Low: 150 }, withHeardAs) === null);
  check("settings merge keeps a local heardAsEnabled off",
    mergeImportedSettings({ id: "default", heardAsEnabled: false }, withHeardAs).heardAsEnabled === false);
  // The "Show the Resonance lab" switch (2026-10-21): same rule. An export
  // carries it (the settings row is written whole); an import never sets it.
  const withLab = { id: "default", labEnabled: true, targetF0Low: 165 };
  check("export carries labEnabled with the settings row", JSON.parse(serializeExport({ exportedAt, settings: [withLab], sessions: [], frames: [] }).join("")).settings[0].labEnabled === true);
  check("settings merge never imports labEnabled (no local row)", !("labEnabled" in mergeImportedSettings(undefined, withLab)));
  check("settings merge never turns labEnabled on (local row lacks it)",
    mergeImportedSettings({ id: "default", targetF0Low: 150 }, withLab) === null);
  check("settings merge keeps a local labEnabled off",
    mergeImportedSettings({ id: "default", labEnabled: false }, withLab).labEnabled === false);
  check("settings row validity", isImportableSettingsRow({ id: "default" }) && !isImportableSettingsRow({}) && !isImportableSettingsRow(null) && !isImportableSettingsRow({ id: {} }));
}

// In-memory store with the same surface DataManagement backs with Dexie.
function memoryStore() {
  const settings = new Map(), sessions = new Map(), frames = [];
  let nextId = 1;
  return {
    settings, sessions, frames,
    getSettings: async (id) => settings.get(id),
    putSettings: async (row) => { settings.set(row.id, row); },
    sessionStartTimes: async () => [...sessions.values()].map((s) => s.startedAt).sort((a, b) => a - b),
    addSession: async (row) => { const id = nextId++ * 10; sessions.set(id, { ...row, id }); return id; },
    addFrames: async (rows) => { frames.push(...rows); },
  };
}

{
  const file = bytesOf(serializeExport({ exportedAt, settings, sessions, frames }));
  const store = memoryStore();
  const c1 = await importExport(file, store, { batchSize: 64 });
  check("fresh import: every session accepted", c1.accepted === 2 && c1.skipped === 0 && c1.rejected === 0, JSON.stringify(c1));
  check("fresh import: every frame imported, ids stripped, sessionIds remapped",
    store.frames.length === frames.length && store.frames.every((f) => !("id" in f) && store.sessions.has(f.sessionId)) &&
    store.frames.filter((f) => f.sessionId === 10).length === 200 && store.frames.filter((f) => f.sessionId === 20).length === 50);
  check("fresh import: session rows keep their fields under fresh ids",
    store.sessions.get(10).startedAt === sessions[0].startedAt && store.sessions.get(10).notes === sessions[0].notes);
  check("fresh import: imported recordAudio is NOT applied", !store.settings.get("default").recordAudio && store.settings.get("default").targetF0Low === 165);

  const figures = (list, id) => JSON.stringify(computeSummaryStats(list.filter((f) => f.sessionId === id)));
  check("fresh import: the frames give the figures they gave before, and a row says what its own are from",
    figures(store.frames, 10) === figures(frames, 1) && figures(store.frames, 20) === figures(frames, 7) && store.sessions.get(10).figuresFrom === "shown" && !("figuresFrom" in store.sessions.get(20)));

  // Importing your own backup again changes nothing.
  const c2 = await importExport(file, store);
  check("re-import of the same backup: all skipped, no new sessions/frames",
    c2.accepted === 0 && c2.skipped === 2 && store.sessions.size === 2 && store.frames.length === frames.length, JSON.stringify(c2));

  // Local recordAudio=true is never turned off or on by import either.
  store.settings.set("default", { id: "default", recordAudio: true });
  await importExport(file, store);
  check("local recordAudio=true survives import", store.settings.get("default").recordAudio === true);
}

{
  // Rejected and duplicate sessions drop their frames; valid ones import.
  const mixedSessions = [
    { id: 1, startedAt: 5000 },
    { id: 2 },                       // no startedAt → rejected
    { id: 3, startedAt: "yesterday" },// non-numeric → rejected
    { id: 4, startedAt: 5000 },      // duplicate within file → skipped
    { id: 5, startedAt: 9000 },
  ];
  const mixedFrames = [1, 2, 3, 4, 5, 6].map((sid, i) => ({ id: i + 1, sessionId: sid, timestampMs: i, voiced: false, f0: null }));
  const store = memoryStore();
  const c = await importExport(bytesOf(serializeExport({ exportedAt, settings: [], sessions: mixedSessions, frames: mixedFrames })), store);
  check("mixed file: counts", c.accepted === 2 && c.skipped === 1 && c.rejected === 2, JSON.stringify(c));
  check("mixed file: only accepted sessions' frames imported (orphan session 6 dropped too)",
    store.frames.length === 2 && store.frames.every((f) => store.sessions.has(f.sessionId)));

  // Malformed file: throws before any write for a bad header.
  const store2 = memoryStore();
  let threw = false;
  try { await importExport(enc.encode("{\"version\":1,\"frames\":[\n]}\n"), store2); } catch { threw = true; }
  check("malformed header: import throws, nothing written", threw && store2.sessions.size === 0 && store2.settings.size === 0);
}

// --- 5b. Guided exercise results (2026-10-26) -------------------------------------------
{
  const results = [
    { id: 3, exerciseId: "P6", startedAt: 1700000200000, endedAt: 1700000260000, direction: "feminine", sessionId: 1, feel: "easy", results: { levelHz: 172.5, inBandPct: 64, voicedS: 21.3 } },
    { id: 4, exerciseId: "R3", startedAt: 1700000300000, endedAt: 1700000360000, direction: "masculine", sessionId: 99, feel: null, results: {} },
    { id: 5, exerciseId: "P6", startedAt: 1700000200000, endedAt: 1700000260001, direction: "feminine", sessionId: null, feel: null, results: {} }, // same run twice
    { id: 6, exerciseId: "", startedAt: 1 },        // no exerciseId
    { id: 7, exerciseId: "W2", startedAt: "soon" }, // no numeric startedAt
  ];
  const parts = serializeExport({ exportedAt, settings, sessions, exerciseResults: results, frames });
  const parsed = parseExport(bytesOf(parts));
  check("exercise results ride in the header after sessions", deepEq(parsed.exerciseResults, results)
    && parts[0].indexOf('"sessions"') < parts[0].indexOf('"exerciseResults"') && parts[0].indexOf('"exerciseResults"') < parts[0].indexOf('"frames"'));
  check("no exerciseResults given: the header is exactly as before", !exportHeader({ exportedAt, settings, sessions }).includes("exerciseResults"));
  check("a non-array exerciseResults is an invalid file",
    throwsMatching(() => parseExport(enc.encode(JSON.stringify({ version: 1, sessions: [], frames: [], exerciseResults: {} }))), /Invalid export/) === true);

  const store = memoryStore();
  store.results = [];
  store.exerciseResultKeys = async () => store.results.map(exerciseResultKey);
  store.addExerciseResult = async (row) => { store.results.push(row); };
  const c = await importExport(bytesOf(parts), store);
  check("exercise results: accepted / skipped (same run) / rejected counted", deepEq(c.exercises, { accepted: 2, skipped: 1, rejected: 2 }), JSON.stringify(c.exercises));
  check("…ids stripped, sessionId remapped to the imported session or null",
    store.results.length === 2 && store.results.every((r) => !("id" in r))
    && store.results[0].sessionId === 10 && store.results[1].sessionId === null
    && deepEq(store.results[0].results, results[0].results) && store.results[0].feel === "easy");
  const c2 = await importExport(bytesOf(parts), store);
  check("re-import: every exercise result skipped", c2.exercises.accepted === 0 && c2.exercises.skipped === 3 && store.results.length === 2, JSON.stringify(c2.exercises));
  const old = memoryStore();
  const c3 = await importExport(bytesOf(parts), old);
  check("a store without the exercise calls imports sessions as before and no results", c3.accepted === 2 && c3.exercises.accepted === 0);
  const plain = memoryStore();
  plain.results = [];
  plain.exerciseResultKeys = async () => [];
  plain.addExerciseResult = async (row) => { plain.results.push(row); };
  const c4 = await importExport(bytesOf(serializeExport({ exportedAt, settings, sessions, frames })), plain);
  check("an older file without exercise results imports as before", c4.accepted === 2 && plain.results.length === 0 && deepEq(c4.exercises, { accepted: 0, skipped: 0, rejected: 0 }));
  // review 2026-10-27: a result whose session is skipped as already here points at the local twin
  {
    const twin = memoryStore();
    twin.results = [];
    twin.exerciseResultKeys = async () => [];
    twin.addExerciseResult = async (row) => { twin.results.push(row); };
    twin.localSessionId = async (t) => [...twin.sessions.values()].find((x) => x.startedAt === t)?.id ?? null;
    await importExport(bytesOf(serializeExport({ exportedAt, settings, sessions, frames })), twin); // sessions first, no results
    const before = twin.frames.length;
    const c5 = await importExport(bytesOf(parts), twin);
    check("re-import with results: a skipped session's result points at the local session",
      c5.accepted === 0 && twin.results[0]?.sessionId === 10 && twin.results[1]?.sessionId === null && twin.frames.length === before,
      JSON.stringify(twin.results.map((r) => r.sessionId)));
  }
  // malformed fields are dropped to their defaults; only the saved fields are kept
  {
    const odd = memoryStore();
    odd.results = [];
    odd.exerciseResultKeys = async () => [];
    odd.addExerciseResult = async (row) => { odd.results.push(row); };
    const file = { version: 1, sessions: [{ startedAt: 5, endedAt: 6 }], frames: [],
      exerciseResults: [{ exerciseId: "P6", startedAt: 7, endedAt: "later", direction: "sideways", feel: "great", extra: 1,
        results: { levelHz: "abc", inBandPct: 50, nested: { a: 1 } } }] };
    await importExport(enc.encode(JSON.stringify(file)), odd);
    check("imported results are cleaned (feel, direction, endedAt, non-numeric results, extra fields)",
      deepEq(odd.results[0], { exerciseId: "P6", startedAt: 7, endedAt: null, direction: null, sessionId: null, feel: null, results: { inBandPct: 50 } }),
      JSON.stringify(odd.results[0]));
    check("a session without an id in the file owns no result", odd.sessions.size === 1 && odd.results[0].sessionId === null);
  }
  check("classifyImportResult", classifyImportResult({ exerciseId: "S1", startedAt: 5 }, new Set()) === "accepted"
    && classifyImportResult({ exerciseId: "S1", startedAt: 5 }, new Set(["S1@5"])) === "skipped"
    && classifyImportResult(null, new Set()) === "rejected");
}

// --- 6. Scale: no giant string, linear time ---------------------------------------------
{
  const N = 300000;
  const big = new Array(N);
  for (let i = 0; i < N; i++) big[i] = { ...frames[i % frames.length], id: i + 1 };
  const t0 = Date.now();
  const lines = serializeExport({ exportedAt, settings, sessions, frames: big });
  // ~1 MB string chunks into the Blob, as DataManagement assembles it.
  const parts = [];
  let chunk = "";
  for (const l of lines) { chunk += l; if (chunk.length >= 1 << 20) { parts.push(chunk); chunk = ""; } }
  parts.push(chunk);
  const blob = new Blob(parts);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let count = 0, lastId = 0, ordered = true;
  for (const rec of iterateExportRecords(bytes)) {
    if (rec.type !== "frame") continue;
    count++;
    if (rec.frame.id !== lastId + 1) ordered = false;
    lastId = rec.frame.id;
  }
  check(`${N} frames: serialize → Blob → iterate`, count === N && ordered, `${Date.now() - t0} ms, ${(bytes.length / 1e6).toFixed(1)} MB`);
}

console.log(failures === 0 ? "\nAll export/import checks passed." : `\n${failures} check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
