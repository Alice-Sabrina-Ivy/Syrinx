// page.mjs — what a version of the app shows, from what replay.mjs kept. The pitch line as it is stroked, and the resonance row: where its marker stood at every moment, and how strongly it was drawn. The version's own rules
// (useShownVoice.js and cueStripModel.js; before the networks: cueStripModel.js with its hold) on a clock of its own.
//   node scripts/closed-check/page.mjs --src=<src tree> --weights=<dir with the weight files> --in=<out of replay.mjs> [--redo]
// -> <in>/<id>.row.json { per: percent of formant change in one u, t: [ms], u: [u or null], a: [0-1], s: [state] }: every change; a = 1 is a value of this moment, less a held or unsettled
//    one that the page dims, or one that it calls rough (s: "rough"), 0 no marker
//    <in>/<id>.line.f32: the pitch line every 10 ms of the sound (Hz; 0 nothing, under 0 drawn grey: not taken for the user's), its usual lateness (line-truth/meter.mjs) made good
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { deserialize } from "node:v8";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { clock, render, unmount } from "../../tests/audio/small-react.js";
import { lineOf, STYLES } from "../line-truth/lib.mjs";
import { LATE } from "../line-truth/meter.mjs";

const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const SRC = resolve(arg.src), imp = (p) => import(pathToFileURL(join(SRC, p)).href), TICK_MS = 250, FRAME_MS = 8;
const { cueRowStates, createVoiceHoldRef, dotOpacity, shownResonance } = await imp("components/cueStripModel.js");
const NEW = existsSync(join(SRC, "resonance-net/readout.js")), useShownVoice = NEW ? (await imp("components/useShownVoice.js")).useShownVoice : null;
/** the value that goes with a state (since 2026-12-26 a version may show a rough one) */
const valueOf = (NEW && (await imp("resonance-net/rowState.js")).valueOf) || ((snap) => snap.u);
/** The live reading's u in percent: its own response to exact changes of 12 % on the study's 40 development readers (the study's S0 const.json) */
const LIVE_UNIT = 0.07521666666666667;
let netPer = null;
if (NEW) {
  const { RESONANCE_NET } = await imp("resonance-net/model.js"), { readNet } = await imp("net-kernel/net-kernel.js"), { scaleOf } = await imp("resonance-net/readout.js");
  const s = scaleOf(readNet(readFileSync(join(arg.weights, RESONANCE_NET.name))).head); netPer = 100 * (s.womenMedian - s.menMedian);
}

function rows({ states, shown, earlier }) {
  clock.reset();
  const out = { per: NEW ? netPer : 1 / LIVE_UNIT, t: [], u: [], a: [], s: [] }, put = (state, snap) => {
    const a = dotOpacity(state) ?? 0, v = snap ? valueOf(snap, state) : null, u = a > 0 && Number.isFinite(v) ? Math.round(1e4 * v) / 1e4 : null, i = out.t.length - 1;
    if (i >= 0 && out.u[i] === u && out.a[i] === a && out.s[i] === state) return;
    out.t.push(Math.round(clock.now())); out.u.push(u); out.a.push(u === null ? 0 : a); out.s.push(state);
  };
  const begin = Math.min(0, states[0]?.[0] ?? 0, shown[0]?.[0] ?? 0), events = [...states.map(([t, state]) => ({ t, state })), ...earlier.map(([t, warp]) => ({ t, warp })), ...shown.map(([t, snap]) => ({ t: t + FRAME_MS, snap }))].map((e) => ({ ...e, t: e.t - begin })).sort((a, b) => a.t - b.t);
  let state = null, snap = null; const warpRef = { current: null };
  if (NEW) {
    const Page = () => {
      const v = useShownVoice({ ...state, resonanceRef: warpRef, resonanceStatus: state.resonanceStatus }), flags = { pitchVoiced: state.pitchVoiced, pitchHolding: v.hold, quiet: v.quiet, noPitch: v.noPitch };
      const net = snap?.reader === "net"; if (!net && snap) throw new Error("the earlier reading draws");
      put(shownResonance(cueRowStates({ ...flags, pitchLevel: state.pitchLevel, snap, workerStatus: "ready" }).resonance, { ...flags, snap }), snap);
    };
    for (const e of events) {
      if (state) clock.run(e.t, () => render(Page)); else if (!e.state) { if ("warp" in e) warpRef.current = e.warp; if ("snap" in e) snap = e.snap; continue; }
      if (e.state) state = e.state; if ("warp" in e) warpRef.current = e.warp; if ("snap" in e && (e.snap?.reader === "net" || !snap)) snap = e.snap?.reader === "net" ? e.snap : null;
      render(Page);
    }
    unmount();
  } else {
    const hold = createVoiceHoldRef(); let resonanceHold = false;
    const show = () => put(cueRowStates({ ...state, snap, workerStatus: state.resonanceStatus, resonanceHold }).resonance, snap);
    setInterval(() => { if (state) resonanceHold = hold.tick({ ...state, snap, workerStatus: state.resonanceStatus, hasRef: true }, clock.now()); }, TICK_MS);
    for (const e of events) { clock.run(e.t, () => { if (state) show(); }); if (e.state) state = e.state; if ("snap" in e) snap = e.snap; if (state) show(); }
  }
  return { ...out, t: out.t.map((t) => t + begin) };
}
let n = 0; const style = NEW ? "new" : "live", keep = (to, data) => { writeFileSync(`${to}.part`, data); renameSync(`${to}.part`, to); };
for (const f of readdirSync(arg.in).filter((v) => /^(?!.*\.row\.json$).*\.json$/.test(v))) {
  const to = join(arg.in, f.replace(/\.json$/, ".line.f32")); if (existsSync(to) && !("redo" in arg)) continue;
  const { points, seconds } = JSON.parse(readFileSync(join(arg.in, f), "utf8")), line = lineOf(points, STYLES[style]), out = new Float32Array(Math.round(100 * seconds)); out.forEach((_, i) => { const v = line.at(10 * i + LATE[style]); out[i] = !v ? 0 : v.grey ? -v.hz : v.hz; });
  keep(to, Buffer.from(out.buffer));
}
for (const f of readdirSync(arg.in).filter((v) => v.endsWith(".page"))) {
  const to = join(arg.in, f.replace(/\.page$/, ".row.json")); if (existsSync(to) && !("redo" in arg)) continue;
  keep(to, JSON.stringify(rows(deserialize(readFileSync(join(arg.in, f)))))); n++;
}
console.log(`${n} rows`); process.exit(0);
