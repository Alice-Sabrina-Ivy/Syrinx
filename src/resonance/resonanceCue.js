// resonanceCue.js — the Dashboard's resonance cue: the resonance lab's
// spectral-warp (vtln) readout, gated so held vowels and notes don't count.
// Pure; runs in src/resonance/resonance-worker.js and in Node tests.
//
// The lab engine (src/resonance-lab/lab-engine.js, pitchSource "frames")
// emits one vtln value per 150 ms bin and stamps it with the stream's
// cumulative voiced time; onStamped() here adds it to this cue's own
// sliding 5 s-voiced median readout (readout.js, the lab's readout) unless
// the utterance gate's latest verdict is "sustained" (held phonation) or
// "warming" (an utterance onset still being watched for a held note).
// Every other verdict admits the bin: "score", "pause", "silent" (bins
// resolve ~90 ms after their audio, so an utterance's tail lands after it
// closes) and "stale" — except that after a "sustained" verdict the drop is
// latched until the gate next says "score" or "pause" (a new utterance), so
// the late-resolving tail of a held note never enters.
//
// The gate is the SAME module the gender worker ("Likely heard as") uses
// (src/ml/utterance-gate.js, its defaults), fed the same pitch hints on the
// audio clock; decide(nowMs) runs once per capture chunk and its verdict
// applies to the bins stamped while that chunk (or a pitch frame relayed
// after it) is processed.
//
// Voiced time spent in dropped bins is taken out of the readout's voiced
// clock, so a held note neither enters the readout nor pushes the running
// speech before it out of the 5 s horizon.
//
// Known limit: up to ~1 s of a held note that follows running speech inside
// one utterance can enter before the gate fires (about 7 of ~33 bins in a
// 5 s readout; the median absorbs it).
//
// Where you started (startU): the MEDIAN of the readouts over the first
// START_COLLECT_S of admitted voiced speech after the readout first fills
// (2026-10-07 review: a single first readout sat up to 0.65 u off an
// expressive reader's typical level, so an unchanged voice read "brighter
// than your start" the whole session; with a ~20 s reference an unchanged
// voice reads "about where you started" in 96 % of live samples, ±10 %
// formants still move 0.7–0.9 u — measurements/cue-strip-review-fixes-
// 2026-10-07.md §3). startU stays null until then.
//
// Shown start (shownStartU; 2026-10-26, measurements/resonance-start-
// reference-2026-10-26.md): 12 s of admitted voiced speech is ~22 s of
// reading after the readout fills (reading is ~45 % voiced), so the row said
// "finding your start…" until a median 31 / 34 s after listening began
// (LibriSpeech, women / men). The header and the start ring now use the
// median of the readouts collected so far while startU is still null — the
// same samples startU will be the median of, so it becomes startU exactly
// when startU is set. startU itself (the pitch-only warning's reference) is
// unchanged. Pre-registered pick P0
// (measurements/resonance-start-prereg-2026-10-26.md): the first word with
// the dot (median 9–11 s), false "brighter / darker than your start" on an
// unchanged voice not more often than before.
//
// Silence is not evidence (2026-12-15, measurements/live-timing-2026-12-15.md):
// vtln sends a bin every 150 ms in silence too, an empty one, and the gate
// admits it. Only a bin whose value entered the readout (EVIDENCE) adds a
// sample to the start and restarts the clock below. Until then every admitted
// bin did: a pause while the start was collected pulled it towards the last
// reading before the pause, and the clock never ran out.
//
// Resume after a long idle (2026-10-07 review): the readout itself freezes
// through silence (it is a window of voiced time), so after ≥ IDLE_RESET_S
// of audio without evidence the snapshot's sinceResumeS is 0 (already during
// the pause) and counts the admitted voiced time since; the cue strip shows
// "settling" until it reaches 2 s, so a voice coming back after a break
// (or a different speaker) never gets the old value as a confident live
// dot. The readout's values are not reset.
//
// Phone-quality audio (noteNarrowband, from the worker's narrowband
// detector, src/resonance/narrowband.js; 2026-10-19): when the detector turns
// on, the readout and any unfinished start collection are cleared (a phone
// link reads 0.6–2.5 G darker — measurements/resonance-narrowband-2026-10-19.md),
// and while it is on every bin is dropped, its voiced time taken out like a
// held note's. When it turns off the readout refills from wideband speech
// only (the strip goes warming → settling → live). A start already found is
// kept. On wideband audio the detector never turns on (0.0 % of voiced time
// measured), so nothing here changes there.
//
// Shown value, recent bins weighted (2026-10-26,
// measurements/resonance-faster-2026-10-26.md §6): u / raw / clamp are the
// weighted median of the admitted bins of the last 5 s of voiced time, each
// weighted 2^(−age / SHOWN_HALF_LIFE_S) with its age in voiced seconds (the
// same clock as the window), so a change shows halfway sooner than with the
// plain median. Every value shown is one of the admitted bins. uPlain, fill,
// voicedS, n, sinceResumeS and the start come from the plain 5 s readout, so a
// position exists exactly when that one does. halfLifeS: null = the plain median.
//
// No restart (user decision 2026-12-14,
// measurements/resonance-restart-removal-2026-12-14.md): from 2026-10-21 the
// window was cut to its last 1.5 s when the 5 s and 1.5 s medians differed by
// ≥ 0.6 u on 4 bins in a row. With the weighting above it gained little
// (halfway 0.5–1.2 s sooner on a 12 % formant change, ~0 on 6 %) and caused
// most of the big jumps on an unchanged voice (48 → 6 without it). A 12 %
// change now shows halfway after ~4–5 s and 90 % after ~7 s. The rule lives on
// in scripts/resonance/restart-readout.mjs for the study harnesses.
//
// Bins at the end of the search range (edge rule; 2026-12-14,
// measurements/resonance-edge-drop-2026-12-14.md): when the band spectrum has
// deep valleys (noise suppression, some microphones) vtln's best match can
// slide to an end of its ±0.24 range on an unchanged voice. Such a bin says
// "no match inside the range", not "this dark / bright". Taken as a value it
// dropped the line to the bottom of the scale within ~1.5 s of voiced speech
// (with the restart rule of that time). A bin at an end now counts as no value unless
// ≥ EDGE_RULE.share of the valued admitted bins of the last EDGE_RULE.windowS
// of voiced time (at least EDGE_RULE.minBins of them, this one included) sit
// at the same end, so a voice that really is beyond the scale still gets
// there, ~4 s of voiced time later. It applies to every readout here (u and
// uPlain, so the start and the pitch-only warning's input too). User decision
// 2026-12-14, after a try on their own microphone, despite two missed bars (the
// note's §6). edgeRule: null = every bin counts (before 2026-12-14).
//
// Flat speech is not a held note (2026-12-15,
// measurements/resonance-flat-speech-2026-12-15.md): the gate's held-note test
// looks at pitch only, so connected speech on a level pitch was ignored and the
// line stood still. Here the gate also asks whether the sound changes
// (spectralMovement.js, fed by noteBand with vtln's own envelopes); held vowels
// and notes are ignored as before. The "Likely heard as" gate keeps pitch alone.
//
// Units: u = (readout − LibriSpeech men's median) / (women's − men's
// median) (reference.json "vtln"): 0 = typical adult man in that corpus,
// 1 = typical adult woman. The vtln estimator clamps ln α at ±0.24; a
// readout within 0.0005 of it is reported as clamped (beyond the scale).
// measurements/resonance-cue-production-path-2026-10-07.md

import { createReadout } from "../resonance-lab/readout.js";
import { createUtteranceGate } from "../ml/utterance-gate.js";
import { createSpectralMovement, MOVING_DB } from "./spectralMovement.js";

export const VTLN_CLAMP_EDGE = 0.2395;
export const IDLE_RESET_S = 10;
export const START_COLLECT_S = 12;
export const SHOWN_HALF_LIFE_S = 2.5;
export const EVIDENCE = "kept";
export const EDGE_RULE = Object.freeze({ windowS: 5, share: 0.8, minBins: 20 });
const DROP_VERDICTS = new Set(["sustained", "warming"]);

function median(vals) {
  if (!vals.length) return null;
  const a = Float64Array.from(vals).sort();
  const h = a.length >> 1;
  return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2;
}

/**
 * The weighted median of vals: the smallest value (in sorted order; equal
 * values keep their input order) whose cumulative weight reaches half the
 * total. Not averaged between two values, so it is always one of vals.
 */
export function weightedMedian(vals, ws) {
  const idx = vals.map((_, i) => i).sort((a, b) => vals[a] - vals[b]);
  const tot = ws.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (const i of idx) { acc += ws[i]; if (acc >= tot / 2) return vals[i]; }
  return vals[idx[idx.length - 1]];
}

/**
 * The shown readout: the recency-weighted median over the trailing horizonS
 * of voiced time (see the header). halfLifeS: null = the plain median, value
 * for value equal to readout.js's median readout.
 */
export function createShownReadout({ ref, horizonS = 5, halfLifeS = SHOWN_HALF_LIFE_S }) {
  const gap = ref.womenMedian - ref.menMedian;
  let items = [];
  let raw = null;
  return {
    add(stampS, s) {
      if (s === null || !Number.isFinite(s)) return false;
      items.push({ v: stampS, s });
      const lo = stampS - horizonS;
      let cut = 0;
      while (cut < items.length && items[cut].v <= lo) cut++;
      if (cut) items = items.slice(cut);
      const vals = items.map((x) => x.s);
      raw = halfLifeS ? weightedMedian(vals, items.map((x) => 2 ** (-(stampS - x.v) / halfLifeS))) : median(vals);
      return true;
    },
    snapshot() {
      return { raw, u: raw === null ? null : (raw - ref.menMedian) / gap, n: items.length };
    },
    reset() { items = []; raw = null; },
  };
}

/**
 * reference: reference.json (needs .vtln {menMedian, womenMedian})
 * gate:      false = admit every bin (tests: equals the engine's own readout
 *            when halfLifeS and edgeRule are null)
 * halfLifeS: SHOWN_HALF_LIFE_S (default) or null = the plain 5 s median shown
 * edgeRule:  EDGE_RULE (default) or null = bins at an end of vtln's search
 *            range count like any other (before 2026-12-14)
 * evidence:  which bins count as speech for the resume clock and the start's
 *            samples (EVIDENCE, default): "kept" = the value entered the
 *            readout, "finite" = the bin has a value, "voiced" = it added
 *            voiced time; null = every admitted bin, the empty ones of a
 *            silence too (before 2026-12-15)
 * movingDb:  MOVING_DB (default) or null = a level pitch alone makes a held
 *            note (before 2026-12-15; also without noteBand)
 */
export function createResonanceCue({ reference, horizonS = 5, gate = true, halfLifeS = SHOWN_HALF_LIFE_S, edgeRule = EDGE_RULE, evidence = EVIDENCE, movingDb = MOVING_DB } = {}) {
  const ref = reference.vtln;
  const readout = createReadout({ agg: "median", horizonS, ref });
  const shown = createShownReadout({ ref, horizonS, halfLifeS });
  const movement = gate && movingDb !== null ? createSpectralMovement({ thresholdDb: movingDb }) : null;
  const g = gate ? createUtteranceGate(movement ? { moving: (ms) => movement.moving(ms / 1000) } : {}) : null;
  let verdict = gate ? "silent" : "score";
  let startU = null;
  let startSamples = [];
  let startVoicedS = 0;
  let startOpen = false; // the 5 s readout has filled: voiced time counts
  let lastStampSeen = null;
  let droppedVoicedS = 0;
  let binsAdmitted = 0;
  let binsDropped = 0;
  let afterSustained = false;
  let lastSpeechTe = null; // the last bin with evidence of speech
  let lastTe = null; // the last bin, admitted or not
  let sinceResumeS = 0;
  let resumes = 0;
  let narrowband = false;
  let edgeItems = []; // { v: voiced stamp, side: -1 | 0 | 1 } of the valued admitted bins
  /** The value, or null for a bin at an end of the range the edge rule does not believe. */
  function edgeFilter(v, value) {
    if (!edgeRule || value === null || !Number.isFinite(value)) return value;
    const side = value >= VTLN_CLAMP_EDGE ? 1 : value <= -VTLN_CLAMP_EDGE ? -1 : 0;
    edgeItems.push({ v, side });
    while (edgeItems[0].v <= v - edgeRule.windowS) edgeItems.shift();
    if (side === 0) return value;
    const same = edgeItems.reduce((n, x) => n + (x.side === side ? 1 : 0), 0);
    return edgeItems.length >= edgeRule.minBins && same >= edgeRule.share * edgeItems.length ? value : null;
  }

  return {
    /** One relayed pitch frame (the hook's pitch-hint message). */
    notePitchHint({ voiced, pitch, contextTime }) {
      if (!g || typeof contextTime !== "number" || !Number.isFinite(contextTime)) return;
      g.notePitchHint({ voiced, pitch, ts: contextTime * 1000 });
    },
    /**
     * Once per capture chunk, before the chunk is pushed into the engine.
     * audioS: seconds of audio given to the engine, this chunk included (the
     * clock of noteBand's times).
     */
    noteChunk(contextTime, audioS = null) {
      if (movement && audioS !== null) movement.now(audioS);
      if (!g || typeof contextTime !== "number" || !Number.isFinite(contextTime)) return verdict;
      verdict = g.decide(contextTime * 1000).verdict;
      if (verdict === "sustained") afterSustained = true;
      else if (verdict === "score" || verdict === "pause") afterSustained = false;
      return verdict;
    },
    /** One voiced frame's band envelope (vtln.js onBand), on the engine's clock. */
    noteBand(tS, X) { if (movement) movement.frame(tS, X); },
    /** The narrowband detector's decision after each voiced grid frame. */
    noteNarrowband(on) {
      if (on && !narrowband) {
        readout.reset();
        shown.reset();
        edgeItems = [];
        if (startU === null) { startSamples = []; startVoicedS = 0; startOpen = false; }
      }
      narrowband = !!on;
    },
    /** lab-engine onStamped for the vtln finalist. */
    onStamped(te, stampS, value) {
      const delta = lastStampSeen === null ? 0 : Math.max(0, stampS - lastStampSeen);
      lastStampSeen = stampS;
      if (typeof te === "number") lastTe = te;
      if (narrowband || DROP_VERDICTS.has(verdict) || afterSustained) {
        droppedVoicedS += delta;
        binsDropped++;
        return false;
      }
      binsAdmitted++;
      const kept = edgeFilter(stampS - droppedVoicedS, value);
      const speech = evidence === "kept" ? Number.isFinite(kept) : evidence === "finite" ? Number.isFinite(value)
        : evidence === "voiced" ? delta > 0 : true;
      if (speech && typeof te === "number") {
        if (lastSpeechTe !== null && te - lastSpeechTe >= IDLE_RESET_S) { sinceResumeS = 0; resumes++; }
        lastSpeechTe = te;
      }
      sinceResumeS += delta;
      readout.add(stampS - droppedVoicedS, kept);
      shown.add(stampS - droppedVoicedS, kept);
      if (startU === null) {
        const s = readout.snapshot();
        if (s.fill >= 1 && s.u !== null) {
          if (startOpen) startVoicedS += delta;
          startOpen = true;
          if (speech) startSamples.push(s.u);
          if (startVoicedS >= START_COLLECT_S && startSamples.length) {
            const q = [...startSamples].sort((a, b) => a - b), h = q.length >> 1;
            startU = q.length % 2 ? q[h] : (q[h - 1] + q[h]) / 2;
            startSamples = [];
          }
        }
      }
      return true;
    },
    snapshot() {
      const s = readout.snapshot();
      const d = shown.snapshot();
      const clamp = d.raw === null ? 0 : d.raw >= VTLN_CLAMP_EDGE ? 1 : d.raw <= -VTLN_CLAMP_EDGE ? -1 : 0;
      return {
        u: d.u,
        raw: d.raw,
        uPlain: s.u, // the plain 5 s median, never restarted: the pitch-only warning's input
        n: s.n,
        fill: s.fill,
        voicedS: s.voicedS,
        clamp,
        verdict,
        startU,
        // the header's and the start ring's start (see the header)
        shownStartU: startU !== null ? startU : median(startSamples),
        startProgress: startU !== null ? 1 : Math.min(1, startVoicedS / START_COLLECT_S),
        binsAdmitted,
        binsDropped,
        // 0 as soon as 10 s have gone without speech, not only once it is back:
        // the first voiced tick after a pause must not show the old value as live
        sinceResumeS: evidence && lastSpeechTe !== null && lastTe - lastSpeechTe >= IDLE_RESET_S ? 0 : sinceResumeS,
        resumes,
      };
    },
  };
}
