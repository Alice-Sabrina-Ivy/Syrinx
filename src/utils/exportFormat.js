// exportFormat.js — Pure serialize/parse logic for the JSON data export,
// plus the import merge policy (importExport, bottom of file). Kept free
// of Dexie / DOM so tests/data/export-import-test.js can run it in plain
// Node.
//
// Line layout (written since 2026-10). Still ONE valid JSON document with
// the version-1 top-level schema — any JSON.parse reads it — but laid out
// so neither side ever needs the whole file as one string:
//
//   {"version":1,"exportedAt":"…","settings":[…],"sessions":[…],"frames":[
//   {frame},
//   {frame}
//   ]}
//
// Line 1 is the header (everything before the frames array's first
// element), then exactly one frame record per line, then the closing
// "]}". JSON.stringify escapes every newline inside string values, so the
// only literal newlines in the file are the separators written here. The
// old single-string export hit V8's max string length (RangeError at
// ~2.58 M frames, ~18 h recorded) on both export (JSON.stringify) and
// import (file.text()).
//
// Older exports are a single JSON.stringify line; the parser detects the
// layout from line 1 and falls back to a whole-document JSON.parse.
//
// Since 2026-10-26 the header also carries `exerciseResults` (the guided
// exercises' saved rows, src/exercises/results.js) after `sessions`: an
// optional array — files without it import as before, and older Syrinx
// versions ignore it.

export const EXPORT_VERSION = 1;

const FRAMES_OPEN = '"frames":[';
const FOOTER_LINE = "]}";
export const EXPORT_FOOTER = "\n" + FOOTER_LINE + "\n";

// Sessions carry an optional audioBlob, which JSON can't represent — the
// export has always dropped it.
export function stripSessionForExport(session) {
  // eslint-disable-next-line no-unused-vars
  const { audioBlob, ...rest } = session;
  return rest;
}

// Line 1: the top-level object up to and including the frames array's
// opening bracket. Key order matches the legacy export.
export function exportHeader({ exportedAt, settings, sessions, exerciseResults }) {
  const head = JSON.stringify({
    version: EXPORT_VERSION,
    exportedAt,
    settings,
    sessions,
    ...(Array.isArray(exerciseResults) ? { exerciseResults } : {}),
  });
  // head ends with "}" — reopen the object to append the frames array.
  return head.slice(0, -1) + "," + FRAMES_OPEN;
}

// Returns a function mapping each frame to its serialized line, including
// the separator owed to the previous record (so callers can stream frames
// without knowing which one is last).
export function createFrameSerializer() {
  let first = true;
  return (frame) => {
    const prefix = first ? "\n" : ",\n";
    first = false;
    return prefix + JSON.stringify(frame);
  };
}

// Whole export as an array of string parts (Blob-ready). For tests and
// small data; DataManagement streams the same pieces per session.
export function serializeExport({ exportedAt, settings, sessions, exerciseResults, frames }) {
  const parts = [exportHeader({ exportedAt, settings, sessions, exerciseResults })];
  const line = createFrameSerializer();
  for (const f of frames) parts.push(line(f));
  parts.push(EXPORT_FOOTER);
  return parts;
}

function assertHeader(data) {
  if (
    !data || typeof data !== "object" ||
    !data.version ||
    !Array.isArray(data.sessions) ||
    !Array.isArray(data.frames) ||
    (data.settings != null && !Array.isArray(data.settings)) ||
    (data.exerciseResults != null && !Array.isArray(data.exerciseResults))
  ) {
    throw new Error("Invalid export file format");
  }
}

function assertFrame(frame, where) {
  if (!frame || typeof frame !== "object" || Array.isArray(frame)) {
    throw new Error(`Invalid frame record ${where}`);
  }
}

const NL = 0x0a;
const CR = 0x0d;
const DECODE_CHUNK_BYTES = 1 << 20;

// Lines of bytes[start..] as strings. Decodes ~1 MB at a time, cut at a
// newline (UTF-8 never has 0x0a inside a multi-byte sequence, so the cuts
// are always on character boundaries), then splits — a decode call per
// line is several times slower on multi-million-line files.
function* linesAfter(bytes, start, decoder) {
  let pos = start;
  while (pos < bytes.length) {
    let end = Math.min(bytes.length, pos + DECODE_CHUNK_BYTES);
    if (end < bytes.length) {
      const lastNl = bytes.lastIndexOf(NL, end - 1);
      if (lastNl >= pos) {
        end = lastNl + 1;
      } else {
        // One line longer than the chunk: extend to its end.
        const next = bytes.indexOf(NL, end);
        end = next < 0 ? bytes.length : next + 1;
      }
    }
    const lines = decoder.decode(bytes.subarray(pos, end)).split("\n");
    // A chunk cut after a newline ends with "" — not a line of its own.
    if (end < bytes.length || lines[lines.length - 1] === "") lines.pop();
    yield* lines;
    pos = end;
  }
}

// Byte offset of the first "\n" (or -1), and whether the line before it
// ends with '"frames":[' — i.e. the file uses the line layout. Compared
// on bytes so a multi-hundred-MB legacy single-line file isn't decoded
// just to sniff it.
function sniffLineLayout(bytes) {
  const nl = bytes.indexOf(NL);
  if (nl < 0) return { lineLayout: false, nl };
  let end = nl;
  if (end > 0 && bytes[end - 1] === CR) end--;
  if (end < FRAMES_OPEN.length) return { lineLayout: false, nl };
  for (let i = 0; i < FRAMES_OPEN.length; i++) {
    if (bytes[end - FRAMES_OPEN.length + i] !== FRAMES_OPEN.charCodeAt(i)) {
      return { lineLayout: false, nl };
    }
  }
  return { lineLayout: true, nl };
}

export function isLineLayout(bytes) {
  return sniffLineLayout(bytes).lineLayout;
}

// Synchronous record iterator over the raw file bytes. Yields
//   { type: "header", header: { version, exportedAt, settings, sessions } }
// once, then { type: "frame", frame } per frame record, and throws on any
// malformed input (bad JSON, wrong schema, truncated file, trailing
// garbage). Synchronous on purpose: the importer runs it INSIDE an
// IndexedDB transaction, which auto-commits at the first await on
// anything that isn't an IndexedDB request — so the file is read up front
// as bytes and parsed here line by line, never as one giant string or one
// giant frames array.
export function* iterateExportRecords(bytes) {
  const decoder = new TextDecoder();
  const { lineLayout, nl } = sniffLineLayout(bytes);

  if (!lineLayout) {
    // Legacy single-line (or hand-reformatted) export: whole-document parse.
    let data;
    try {
      data = JSON.parse(decoder.decode(bytes));
    } catch (err) {
      throw new Error(`Not a valid JSON export (${err.message})`);
    }
    assertHeader(data);
    const { frames, ...header } = data;
    yield { type: "header", header };
    for (let i = 0; i < frames.length; i++) {
      assertFrame(frames[i], `at index ${i}`);
      yield { type: "frame", frame: frames[i] };
    }
    return;
  }

  let header;
  try {
    header = JSON.parse(decoder.decode(bytes.subarray(0, nl)) + FOOTER_LINE);
  } catch (err) {
    throw new Error(`Invalid export header (${err.message})`);
  }
  assertHeader(header);
  delete header.frames;
  yield { type: "header", header };

  let lineNo = 1;
  let closed = false;
  let sawFrame = false;
  let expectMore = true; // a frame line ending in "," promises another frame
  for (let line of linesAfter(bytes, nl + 1, decoder)) {
    lineNo++;
    line = line.trim();
    if (line === "") continue;
    if (closed) throw new Error(`Unexpected content after end of export (line ${lineNo})`);
    if (line === FOOTER_LINE) {
      if (sawFrame && expectMore) throw new Error(`Trailing "," before end of frames (line ${lineNo})`);
      closed = true;
      continue;
    }
    if (!expectMore) throw new Error(`Missing "," before line ${lineNo}`);
    sawFrame = true;
    expectMore = line.endsWith(",");
    if (expectMore) line = line.slice(0, -1);
    let frame;
    try {
      frame = JSON.parse(line);
    } catch (err) {
      throw new Error(`Invalid frame record on line ${lineNo} (${err.message})`);
    }
    assertFrame(frame, `on line ${lineNo}`);
    yield { type: "frame", frame };
  }
  if (!closed) throw new Error("Export file is truncated (missing closing \"]}\")");
}

// Convenience: fully materialized parse (tests, small files).
export function parseExport(bytes) {
  let header = null;
  const frames = [];
  for (const rec of iterateExportRecords(bytes)) {
    if (rec.type === "header") header = rec.header;
    else frames.push(rec.frame);
  }
  return { ...header, frames };
}

// ---------------------------------------------------------------------------
// Import policy. Importing used to add every session under a fresh id
// (re-importing your own backup doubled everything), put settings rows
// verbatim (overwriting the local "default" row — including the
// privacy-relevant recordAudio flag), and accept sessions without a
// numeric startedAt, which History can't order or label (invisible).

// "accepted" | "skipped" (its startedAt already exists locally or earlier
// in this file — startedAt is the session's identity across devices and
// backups) | "rejected" (no numeric startedAt). Accepted startedAt values
// are added to `knownStartedAt`.
export function classifyImportSession(session, knownStartedAt) {
  if (!session || typeof session !== "object" || !Number.isFinite(session.startedAt)) {
    return "rejected";
  }
  if (knownStartedAt.has(session.startedAt)) return "skipped";
  knownStartedAt.add(session.startedAt);
  return "accepted";
}

// Guided exercise results: "accepted" | "skipped" (the same lesson run —
// exerciseId and startedAt — is already here or earlier in this file) |
// "rejected" (no string exerciseId or no numeric startedAt). Accepted keys
// are added to `knownKeys`.
export const exerciseResultKey = (row) => `${row.exerciseId}@${row.startedAt}`;
export function classifyImportResult(row, knownKeys) {
  if (!row || typeof row !== "object" || typeof row.exerciseId !== "string" || !row.exerciseId ||
      !Number.isFinite(row.startedAt)) {
    return "rejected";
  }
  const key = exerciseResultKey(row);
  if (knownKeys.has(key)) return "skipped";
  knownKeys.add(key);
  return "accepted";
}

// An accepted exercise result as stored: only the fields a lesson saves
// (exercises/results.js resultRow), with anything malformed dropped to its
// default (a hand-edited or newer file can't store odd values that would
// show as "NaN Hz" in a later lesson's "Last time" line).
const RESULT_FEELS = new Set(["easy", "effort", "strained"]);
const RESULT_DIRECTIONS = new Set(["feminine", "masculine", "androgynous", "exploring"]);
export function cleanImportedResult(row, sessionId) {
  const results = {};
  if (row.results && typeof row.results === "object" && !Array.isArray(row.results)) {
    for (const [k, v] of Object.entries(row.results)) if (Number.isFinite(v)) results[k] = v;
  }
  return {
    exerciseId: row.exerciseId,
    startedAt: row.startedAt,
    endedAt: Number.isFinite(row.endedAt) ? row.endedAt : null,
    direction: RESULT_DIRECTIONS.has(row.direction) ? row.direction : null,
    sessionId: Number.isFinite(sessionId) ? sessionId : null,
    feel: RESULT_FEELS.has(row.feel) ? row.feel : null,
    results,
  };
}

export function isImportableSettingsRow(row) {
  return !!row && typeof row === "object" &&
    (typeof row.id === "string" || typeof row.id === "number");
}

// Field-wise merge of an imported settings row into the local one: only
// fills fields the local row doesn't have — never overwrites a local
// value — and never imports recordAudio (whether THIS device records mic
// audio is decided on this device) or heardAsEnabled (an imported file never
// switches the experimental "Likely heard as" panel on) or voiceGateEnabled
// (nor the voice gate) or labEnabled (nor the Resonance lab tab) or
// extendedPitchRange (nor the charts' range). Returns the
// row to write, or null when there is nothing new.
const NEVER_IMPORTED_SETTINGS = new Set(["recordAudio", "heardAsEnabled", "voiceGateEnabled", "labEnabled", "extendedPitchRange"]);
export function mergeImportedSettings(local, imported) {
  const merged = { ...(local ?? {}) };
  let changed = !local;
  for (const [key, value] of Object.entries(imported)) {
    if (NEVER_IMPORTED_SETTINGS.has(key)) continue;
    if (merged[key] === undefined) {
      merged[key] = value;
      changed = true;
    }
  }
  return changed ? merged : null;
}

// The import itself, against a minimal async `store`:
//   getSettings(id) / putSettings(row) / sessionStartTimes() /
//   addSession(row) -> new id / addFrames(rows) /
//   exerciseResultKeys() / addExerciseResult(row) (optional: a store
//   without them imports no exercise results) / localSessionId(startedAt)
//   -> the id of the session already here with that start (optional)
// DataManagement backs it with Dexie inside ONE rw transaction (every
// store call returns an IndexedDB request promise, so the transaction
// stays alive and a throw anywhere rolls the whole import back); the
// tests back it with Maps. Returns { accepted, skipped, rejected }
// session counts, plus `exercises`: the same counts for exercise results.
// An exercise result's sessionId is remapped to the imported session's new
// id, or to the local twin of a session skipped as already here (same
// startedAt), or null otherwise (never left pointing at an unrelated local
// session). Accepted results are stored through cleanImportedResult.
export async function importExport(bytes, store, { batchSize = 5000 } = {}) {
  const counts = { accepted: 0, skipped: 0, rejected: 0, exercises: { accepted: 0, skipped: 0, rejected: 0 } };
  const idMap = {};
  const resultIdMap = {}; // file session id -> local id, for exercise results
  let batch = [];
  for (const rec of iterateExportRecords(bytes)) {
    if (rec.type === "header") {
      const { settings, sessions } = rec.header;
      // Settings: field-wise merge that never overwrites a local value
      // and never imports recordAudio (mergeImportedSettings).
      for (const s of settings ?? []) {
        if (!isImportableSettingsRow(s)) continue;
        const merged = mergeImportedSettings(await store.getSettings(s.id), s);
        if (merged) await store.putSettings(merged);
      }
      // Sessions: skip ones already here (same startedAt — e.g.
      // re-importing your own backup), reject ones without a numeric
      // startedAt; the rest get fresh ids from the store.
      const results = rec.header.exerciseResults;
      const withResults = Array.isArray(results) && results.length > 0 && !!store.addExerciseResult;
      const knownStartedAt = new Set(await store.sessionStartTimes());
      for (const session of sessions) {
        const verdict = classifyImportSession(session, knownStartedAt);
        counts[verdict]++;
        const oldId = session?.id;
        if (verdict === "skipped" && withResults && oldId != null && store.localSessionId) {
          const localId = await store.localSessionId(session.startedAt);
          if (localId != null) resultIdMap[oldId] = localId;
        }
        if (verdict !== "accepted") continue;
        // eslint-disable-next-line no-unused-vars
        const { id, ...rest } = session;
        const newId = await store.addSession(rest);
        // a session without an id in the file can't own frames or results
        if (oldId != null) idMap[oldId] = resultIdMap[oldId] = newId;
      }
      if (withResults) {
        const knownKeys = new Set(await store.exerciseResultKeys());
        for (const row of results) {
          const verdict = classifyImportResult(row, knownKeys);
          counts.exercises[verdict]++;
          if (verdict !== "accepted") continue;
          const sessionId = row.sessionId != null ? resultIdMap[row.sessionId] : null;
          await store.addExerciseResult(cleanImportedResult(row, sessionId));
        }
      }
      continue;
    }
    // Frames with remapped sessionIds. Frames referencing a session that
    // isn't in the export, or was skipped/rejected, are dropped — falling
    // back to the original id would attach them to whatever unrelated
    // local session happens to own that id.
    // eslint-disable-next-line no-unused-vars
    const { id, sessionId, ...rest } = rec.frame;
    const newSessionId = sessionId != null ? idMap[sessionId] : undefined;
    if (newSessionId === undefined) continue;
    batch.push({ ...rest, sessionId: newSessionId });
    if (batch.length >= batchSize) {
      await store.addFrames(batch);
      batch = [];
    }
  }
  if (batch.length > 0) await store.addFrames(batch);
  return counts;
}
