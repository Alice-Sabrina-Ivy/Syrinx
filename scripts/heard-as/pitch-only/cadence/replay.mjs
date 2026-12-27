// replay.mjs — stage 3 of D1 (measurements/resonance-post-200ms-prereg-2026-12-14.md):
// the hook + panel emulation over the cached chain (cadence/chain.mjs), driving
// the REAL heard-as aggregator (src/ml/heard-as.js) and the REAL pitch-only
// warning (src/ml/pitch-only-warning.js) in two arms that differ ONLY in the
// times of the resonance posts: "225" = the legacy float-sum schedule (a post on
// every 9th chunk, scripts/resonance/legacy-post-clock.mjs), "200" = the new
// clock (src/resonance/postClock.js, every 8th chunk). Each arm's post at chunk
// k is the REAL head resonance worker's every-chunk snapshot at k (the res stage
// checks that the shipped head / base workers post exactly those snapshots).
//
//   node scripts/heard-as/pitch-only/cadence/replay.mjs --jobs=<jobs_natL.json,jobs_hcsL.json> \
//        --cache=<dir> --out=<rows.jsonl> [--only=<key,...>]
//
// Emulated as useAudioPipeline.js + HeardAsPanel.jsx run them, on the audio
// clock, chunk by chunk (25 ms), within a chunk pitch -> ML -> resonance, then
// the panel's timers due at or before the chunk's end:
//   pitch   every posted frame of the chunk: warning.addPitch({ audioMs:
//           contextTime x 1000, f0: voiced && pitch > 0 ? pitch : null })
//           (every warning instance, from the start of listening); while the
//           gender worker exists, aggregator.addPitch({ audioMs, f0: pitch });
//           audioClock = max(audioClock, audioMs).
//   ML      the worker's decisions at the chunk's end: the voice state
//           (genderStateRef), scored windows -> aggregator.addWindow (classified
//           ones with their logit, the others classified: false); audioClock =
//           max(audioClock, window end).
//   res     per arm, a post at this chunk: resonanceRef = the snapshot;
//           warning.noteResonance(snapshot, audioClock).
//   panel   per panel phase its own timers: the 2 s interval (T updates, the
//           scored ones) at phase + 2000 k, the 250 ms check at phase + 250 k
//           (quickCheck: shown + held note -> compute, an update; not shown ->
//           first(), which shows a reading but never updates the warning);
//           compute() = HeardAsPanel's: model not ready -> hide("loading");
//           audioClock null -> "listening"; estimate(audioClock, voiceState)
//           hidden -> warn(null), else warn(lnF0, heardAsShares(...).s). At a
//           tie the 2 s timer fires before the 250 ms one.
// Conditions:
//   on0     panel on and model ready before listening; phases 0 / 500 / 1000 /
//           1500 ms; one gender worker (the ml stage's on0), one aggregator.
//   late60  (ml stage --late=60) panel switched on at A = 60 s (after the
//           chunk ending at A): a new gender worker and aggregator from then,
//           compute() at once (model loading: hidden), timers from A, the
//           model ready at A + 4.05 s (compute() then, as the modelStatus
//           effect); phase 0 only. The warning got every pitch frame and
//           resonance post from the start.
// Rows (one JSON line per session): per condition and phase, every update
//   [kind (T | F = 250 ms check | S = switch-on | R = model ready), timer ms,
//    shown (0/1), share s | null, on225, elig225, on200, elig200, audioMs]
//   elig = pitchOnlyEligible({ lnF0, p0: pitchStart(), resonance }) of that arm
//   (the "S0 eligibility" of the warning note's outcome code).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const imp = (p) => import(pathToFileURL(path.join(repo, p)).href);
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const CACHE = arg("cache", ""), OUT = arg("out", "");
const JOBS = arg("jobs", "").split(",").filter(Boolean);
if (!CACHE || !OUT || !JOBS.length) { console.error("--jobs, --cache and --out are required"); process.exit(2); }
const ONLY = new Set(arg("only", "").split(",").filter(Boolean));
const { createHeardAsAggregator, heardAsShares } = await imp("src/ml/heard-as.js");
const { createPitchOnlyWarning, pitchOnlyEligible } = await imp("src/ml/pitch-only-warning.js");
const { quickCheck } = await imp("src/components/heardAsAxisModel.js");
const { HEARD_AS_CALIBRATION } = await imp("src/ml/heardAsCalibration.js");
const UPDATE_MS = HEARD_AS_CALIBRATION.updateMs; // 2000
const HIDE_CHECK_MS = 250;                       // HeardAsPanel.jsx
const SR = 48000, CH = 1200;
const ARMS = ["225", "200"];
const ON0_PHASES = [0, 500, 1000, 1500];
const LATE_LOAD_MS = 4050;

const jobs = JOBS.flatMap((f) => JSON.parse(readFileSync(f, "utf8"))).filter((j) => !ONLY.size || ONLY.has(j.key));
const rd = (st, key) => JSON.parse(readFileSync(path.join(CACHE, st, `${key}.json`), "utf8"));

function runCondition({ P, M, Rz, phases, startMs, readyMs, switchOnMs }) {
  const N = P.nChunks, len = Math.round(P.durS * SR);
  const endMs = (k) => (Math.min(len, (k + 1) * CH) / SR) * 1000; // = chain.mjs's audioNowMs
  const snapAt = (k) => { const e = Rz.every[k]; return { u: e[0], uPlain: e[1], startU: e[2], fill: e[3], verdict: e[4], sinceResumeS: e[5] }; };
  const postAt = { 225: new Set(Rz.c225), 200: new Set(Rz.c200) };
  const agg = createHeardAsAggregator();
  let voiceState = null, audioClock = null;
  const res = { 225: null, 200: null };
  // per phase: warnings per arm, panel state, timer queue, rows
  const panels = phases.map((ph) => {
    const t0 = switchOnMs ?? 0;
    return { ph, w: { 225: createPitchOnlyWarning(), 200: createPitchOnlyWarning() }, shown: false, rows: [],
      nextT: t0 + ph + UPDATE_MS * (switchOnMs != null ? 1 : (ph > 0 ? 0 : 1)),
      nextF: switchOnMs != null ? t0 + ph + HIDE_CHECK_MS : (ph % HIDE_CHECK_MS) || HIDE_CHECK_MS, // the first tick after the start
      switchOn: switchOnMs != null ? t0 + ph : null, ready: switchOnMs != null ? readyMs : null };
  });
  // ML messages by chunk end
  let wi = 0, ti = 0;
  const W = M.windows, T = M.ticks;
  const exists = (k) => endMs(k) > startMs;

  function upd(p, kind, tau, lnF0, share) {
    const row = [kind, tau, lnF0 != null ? 1 : 0, share];
    for (const a of ARMS) {
      const on = p.w[a].update({ lnF0, resonance: res[a] ?? null, share, audioMs: audioClock ?? null }) === true;
      const elig = lnF0 != null && pitchOnlyEligible({ lnF0, p0: p.w[a].pitchStart(), resonance: res[a] }) ? 1 : 0;
      row.push(on ? 1 : 0, elig);
    }
    row.push(audioClock);
    p.rows.push(row);
  }
  function estimate() { return audioClock == null ? { hidden: "listening" } : agg.estimate(audioClock, voiceState); }
  function compute(p, kind, tau) {
    if (tau < readyMs) { upd(p, kind, tau, null, null); p.shown = false; return; } // hide("loading")
    const e = estimate();
    if (e.hidden) { upd(p, kind, tau, null, null); p.shown = false; return; }
    upd(p, kind, tau, e.lnF0, heardAsShares(e.meterLogit, e.lnF0).s);
    p.shown = true;
  }
  function first(p, tau) {
    if (tau < readyMs || audioClock == null) return;
    const e = estimate();
    if (!e.hidden) p.shown = true;
  }

  for (let k = 0; k < N; k++) {
    const eMs = endMs(k);
    // pitch
    for (const q of P.byChunk[k]) {
      const audioMs = q[2] * 1000;
      for (const p of panels) for (const a of ARMS) p.w[a].addPitch({ audioMs, f0: q[0] && q[1] > 0 ? q[1] : null });
      if (exists(k)) agg.addPitch({ audioMs, f0: q[1] });
      audioClock = Math.max(audioClock ?? -Infinity, audioMs);
    }
    // ML (the decision at this chunk's end: voice state first, then its window)
    while (ti < T.length && T[ti][0] <= eMs) { if (T[ti][0] !== eMs) throw new Error(`decision at ${T[ti][0]} off the chunk grid`); voiceState = T[ti][1]; ti++; }
    while (wi < W.length && W[wi][0] <= eMs) {
      const w = W[wi++];
      agg.addWindow(w[3] ? { audioMs: w[0], logit: w[4], mode: w[1] } : { audioMs: w[0], logit: null, mode: w[1], classified: false });
      audioClock = Math.max(audioClock ?? -Infinity, w[0]);
    }
    // resonance
    for (const a of ARMS) if (postAt[a].has(k)) {
      res[a] = snapAt(k);
      for (const p of panels) p.w[a].noteResonance(res[a], audioClock);
    }
    // panel timers due by the end of this chunk
    for (const p of panels) {
      for (;;) {
        const cand = [];
        if (p.switchOn != null && p.switchOn <= eMs) cand.push([p.switchOn, 0, "S"]);
        if (p.switchOn == null && p.nextT <= eMs) cand.push([p.nextT, 1, "T"]);
        if (p.switchOn == null && p.nextF <= eMs) cand.push([p.nextF, 2, "F"]);
        if (p.switchOn == null && p.ready != null && p.ready <= eMs) cand.push([p.ready, 3, "R"]);
        if (!cand.length) break;
        cand.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
        const [tau, , kind] = cand[0];
        if (kind === "S") { compute(p, "S", tau); p.switchOn = null; }
        else if (kind === "T") { compute(p, "T", tau); p.nextT += UPDATE_MS; }
        else if (kind === "R") { compute(p, "R", tau); p.ready = null; }
        else {
          const q = quickCheck(p.shown, voiceState);
          if (q === "update") compute(p, "F", tau);
          else if (q === "first") first(p, tau);
          p.nextF += HIDE_CHECK_MS;
        }
      }
    }
  }
  if (ti !== T.length || wi !== W.length) throw new Error("ML messages left over");
  return Object.fromEntries(panels.map((p) => [p.ph, p.rows]));
}

mkdirSync(path.dirname(OUT), { recursive: true });
const lines = [];
let n = 0;
const t0 = Date.now();
for (const job of jobs) {
  for (const st of ["pitch", "ml", "res"]) if (!existsSync(path.join(CACHE, st, `${job.key}.json`))) throw new Error(`${job.key}: ${st} cache missing`);
  const P = rd("pitch", job.key), M = rd("ml", job.key), Rz = rd("res", job.key);
  if (Rz.checks.invalid) throw new Error(`${job.key}: resonance run invalid (status)`);
  const conds = {
    on0: runCondition({ P, M: M.on0, Rz, phases: ON0_PHASES, startMs: -Infinity, readyMs: -Infinity, switchOnMs: null }),
  };
  for (const [name, L] of Object.entries(M.late ?? {})) {
    if (L.readyMs - L.startMs !== LATE_LOAD_MS) throw new Error(`${job.key} ${name}: unexpected load delay`);
    conds[`late${name.slice(1)}`] = runCondition({ P, M: L, Rz, phases: [0], startMs: L.startMs, readyMs: L.readyMs, switchOnMs: L.startMs });
  }
  lines.push(JSON.stringify({ key: job.key, set: job.meta.set, sex: job.meta.sex, spk: job.meta.spk, tShiftS: job.meta.tShiftS ?? null, durS: P.durS, conds }));
  n++;
}
writeFileSync(OUT, lines.join("\n") + "\n");
console.log(`replay: ${n} sessions -> ${OUT} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
