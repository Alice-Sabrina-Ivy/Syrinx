// cue-strip-wiring-test.js — the cues' hook (useCueRows.js, which both of
// the Dashboard's layouts draw from) passes the pitch display's own
// voiced flag (what the voice gate leaves) and the page's one hold
// (useShownVoice.js, behind the gate too) to cueRowStates, for both rows and
// the caption (2026-10-21, measurements/voice-gate-resonance-row-2026-10-21.md;
// one hold for pitch and resonance since 2026-12-22, its behaviour:
// shown-voice-test.js).
//
// cue-strip-model-test.js checks cueRowStates itself; this checks that the
// hook uses it with the gated flags. A source check, not a render (the
// strip needs a DOM): if it went back to the raw voiced / holding, or
// back to calling pitchRowState / resonanceRowState directly, test:unit
// fails here instead of only the browser smokes, which CI does not run.
// Review finding 2026-10-21.
//
//   node tests/audio/cue-strip-wiring-test.js

import { readFileSync } from "node:fs";

// comments out: only code counts
const code = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n").replace(/\/\/[^\n]*/g, "");
const src = code("components/useCueRows.js"), layouts = ["CueStrip", "LineMeterRows"].map((n) => [n, code(`components/${n}.jsx`)]);

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}
// The keys of an object literal written as { a, b, c: x, ...y }.
const keysOf = (body) => body.split(",").map((k) => k.trim().split(":")[0].trim()).filter(Boolean);

console.log("cue wiring");
for (const [name, s] of layouts) {
  check(`${name} takes both cues from useCueRows and computes no state of its own`,
    /\buseCueRows\(\{/.test(s) && !/\b(cueRowStates|pitchRowState|resonanceRowState|createVoiceHoldRef|resonanceHeader|pitchCueWord)\b/.test(s));
  const args = keysOf(s.match(/useCueRows\(\{([^}]*)\}\)/)?.[1] ?? "");
  check(`${name} passes the gated flags, the page's hold and the pitch line's own of them`,
    ["pitchVoiced", "pitchHolding", "quiet", "noPitch", "line", "resonanceRef", "subscribeResonance", "resonanceStatus", "direction"].every((k) => args.includes(k))
    && !args.includes("voiced") && !args.includes("holding"), args.join(","));
}
const calls = src.match(/cueRowStates\(/g) ?? [];
check("cueRowStates is called for the live rows and the 4 Hz tick (2 calls)", calls.length === 2, `${calls.length} calls`);
const args = [...src.matchAll(/cueRowStates\(\{([^}]*)\}\)/g)].map((m) => keysOf(m[1]));
check("each cueRowStates call passes only its inputs and hasRef (no flag overridden there)",
  args.length === 2 && args.every((k) => k.length === 2 && k[0] === "...inputs" && k[1] === "hasRef"),
  args.map((k) => k.join(",")).join(" | "));
check("no direct pitchRowState / resonanceRowState call (both rows go through cueRowStates)",
  !/\b(pitchRowState|resonanceRowState)\(/.test(src));

const latest = src.match(/latest\.current = \{([^}]*)\}/);
const lk = latest ? keysOf(latest[1]) : [];
check("the tick's inputs (latest.current) carry pitchVoiced / pitchHolding, quiet and noPitch",
  ["pitchVoiced", "pitchHolding", "quiet", "noPitch", "line"].every((k) => lk.includes(k)), lk.join(","));
check("the tick's inputs carry no raw voiced / holding", !lk.includes("voiced") && !lk.includes("holding"), lk.join(","));

const inputs = src.match(/const inputs = \{ (pitchVoiced[^}]*)\}/);
const ik = inputs ? keysOf(inputs[1]) : [];
check("the render's inputs carry the same", ["pitchVoiced", "pitchHolding", "quiet", "noPitch", "line"].every((k) => ik.includes(k)), ik.join(","));
check("the render's inputs carry no raw voiced / holding", inputs && !ik.includes("voiced") && !ik.includes("holding"), ik.join(","));

// The hold (K4, createVoiceHoldRef, confirmed 2026-11-01:
// measurements/resonance-row-hold-narrow-2026-11-01.md; it replaced C1's
// createResonanceHold of 2026-10-28): useShownVoice.js, in App, runs it at the
// 4 Hz of the round's harness on the gated flags, the pitch level, the hook's
// throttled intensity, the resonance snapshot, the worker status and the
// clock, for both cues and every tab. Never the raw voiced flag.
{
  const shown = code("components/useShownVoice.js"), given = keysOf(shown.match(/latest\.current = \{([^}]*)\}/)?.[1] ?? "");
  check("the page's hold is the picked one (createVoiceHoldRef), not C1's, once and on the 4 Hz clock",
    (shown.match(/createVoiceHoldRef\(\)/g) ?? []).length === 1 && !/createResonanceHold/.test(shown) && /setInterval\([^\n]*hold\.tick\([^\n]*TRAIL_EVERY_MS\)/.test(shown) && !/createVoiceHoldRef|createResonanceHold/.test(src));
  check("it is fed the gated flags, the level, intensity, the snapshot, the worker status and the clock",
    given.join(",") === "pitchVoiced,pitchHolding,pitchLevel,intensity,workerStatus" && /hold\.tick\(\{ \.\.\.latest\.current, snap: resonanceRef\.current, hasRef: true \}, performance\.now\(\)\)/.test(shown), given.join(","));
}
{
  const app = readFileSync(new URL("../../src/App.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n").replace(/\/\/[^\n]*/g, "");
  const dash = readFileSync(new URL("../../src/components/CombinedDashboard.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n").replace(/\/\/[^\n]*/g, "");
  const block = (s, tag) => s.match(new RegExp(`<${tag}\\b[^]*?\\/>`))?.[0] ?? "";
  const said = app.match(/const shown = useShownVoice\(\{([^}]*)\}\)/)?.[1] ?? "";
  check("App runs the hold with the hook's flags, the voice detector's answer and intensity",
    /\n\s*intensity,\n[^]*?\} = useAudioPipeline\(\);/.test(app) && (app.match(/useShownVoice\(/g) ?? []).length === 2
    && ["voiced", "holding", "pitchVoiced", "pitchHolding", "voiceHeard", "pitch", "pitchLevel", "intensity", "resonanceRef", "resonanceStatus"].every((k) => keysOf(said).includes(k)), said);
  const line = app.match(/const stood = useShownVoice\(\{([^}]*)\}\)/)?.[1] ?? "";
  check("...and once more for the pitch line, which goes on in held notes: all the same, but for what the line has of its own", ["pitchVoiced: ofLine.voiced", "pitchHolding: ofLine.holding", "otherVoice: ofLine.other", "pitch: ofLine.pitch", "pitchLevel: ofLine.pitchLevel"].every((k) => line.includes(k))
    && ["voiced", "holding", "voiceHeard", "intensity", "resonanceRef", "resonanceStatus"].every((k) => keysOf(line).includes(k)) && /const line = \{ voiced: ofLine\.voiced, holding: stood\.hold, quiet: stood\.quiet, noPitch: stood\.noPitch, pitch: stood\.pitch, pitchLevel: stood\.pitchLevel \};/.test(app), line);
  const FROM = { CombinedDashboard: ["pitchHolding", "hold"], PitchResonanceView: ["holding", "hold"] };
  for (const [name, [holding, from]] of Object.entries(FROM)) {
    const b = block(app, name);
    check(`${name} gets what is held from it, never the hook's own`, [[holding, from], ["quiet", "quiet"], ["noPitch", "noPitch"]].every(([prop, k]) => b.includes(`${prop}={shown.${k}}`)) && b.includes("line={line}"));
  }
  check("... and so does the resonance line, which runs while there is a voice, with a pitch or without",
    /useResonanceTraceFeed\(\{[^}]*pitchHolding: shown\.hold, voice: shown\.voice, quiet: shown\.quiet, noPitch: shown\.noPitch,/.test(app)
    && /trace\.push\(\{ time: now, voiced: p\.voice, state,/.test(code("components/useResonanceTraceFeed.js")));
  for (const name of ["CueStrip", "LineMeterRows"]) {
    const b = block(dash, name);
    check(`CombinedDashboard passes it all on to ${name}`, ["pitchVoiced", "pitchHolding", "quiet", "noPitch", "line"].every((k) => b.includes(`${k}={${k}}`)));
  }
  check("App hands what is still of another voice to the resonance line and to the Dashboard, which hands it to the rows and the panel", /const catchingUp = useCatchingUp\(/.test(app) && block(app, "CombinedDashboard").includes("catchingUp={catchingUp}")
    && /useResonanceTraceFeed\(\{[^}]*following: catchingUp\.resonance,/.test(app) && (dash.match(/following=\{catchingUp\?\.resonance\}/g) ?? []).length === 2 && /catchingUp=\{catchingUp\?\.heardAs\}/.test(dash));
  // The stylesheet's lg is in rem: with a larger browser font a script that asked for 1024 px put the panel beside the graphs where the page was still
  // stacked, and the resonance graph had no height left.
  const media = ["CombinedDashboard", "LineMeterRows", "CueStrip"].map((f) => code(`components/${f}.jsx`)), lg = /LG = "([^"]+)"/.exec(code("components/useMedia.js"))?.[1];
  check("the scripts' wide windows are the stylesheet's (Tailwind's lg, 64rem)", lg === "(min-width: 64rem)" && media.every((s) => /useMedia\((LG\)|`\$\{LG\} )/.test(s) && !/useMedia\([^)]*1024px/.test(s)), lg);
  // What the hold reads from the hook (the hook itself is not changed by the
  // hold: the round's harness checked it bit for bit, narrow-freeze.json /
  // pause-row.mjs; a whole-file hash here would fail on any later, unrelated
  // hook change — review fix 2026-11-01): the throttled state's `intensity`
  // is the latest DSP frame's own level in every updater, null at start and
  // after stop(), and the hook returns the state.
  const hook = readFileSync(new URL("../../src/audio/useAudioPipeline.js", import.meta.url), "utf8").replace(/\r\n/g, "\n").replace(/\/\/[^\n]*/g, "");
  check("the hook's analysis handler takes intensity from the DSP frame", /const \{ intensity,[^}]*\} = data;/.test(hook));
  const updaters = [...hook.matchAll(/throttledSetState\(\(s\) => \(\{([^]*?)\}\)\);/g)].map((m) => m[1]);
  check("every throttled state update sets intensity from that frame (3 updaters)",
    updaters.length === 3 && updaters.every((b) => /\n\s*intensity,\n/.test(b)), `${updaters.length} updaters`);
  check("intensity is null in the initial state and after stop()",
    /useState\(\{\s*status: "idle",[^]*?\n\s*intensity: null,/.test(hook) && /setState\(\(s\) => \(\{\s*\.\.\.s,\s*status: "idle",[^]*?\n\s*intensity: null,/.test(hook));
  check("the hook returns its state (so intensity reaches App)", /return \{\s*\.\.\.state,/.test(hook));
}

// This moment's pitch reaches everything the row says of the level, so that no
// part of it judges the voice before a change (trainingDirection.js pitchReadoutStatus).
check("number, word, colour, marker and the read-aloud line judge the level beside the moment",
  /\.\.\.pitchReadout\(\{ \.\.\.line, direction \}\)/.test(src)
  && /cueSummary\("pitch", \{[^}]*pitchLevel: p\.line\.pitchLevel, pitch: p\.line\.pitch \}/.test(src) && lk.includes("line"));

check("the caption's \"ever spoke\" flag follows pitchVoiced", /everVoiced: v\.everVoiced \|\| !!p\.pitchVoiced,/.test(src) && !/p\.voiced\b/.test(src));
check("... and starts from what is already there (another tab or layout before)", /useState\(\(\) => \(\{[^\n]*everVoiced: line\.pitchLevel != null \|\| resonanceRef\?\.current\?\.u != null,/.test(src));
check("the caption text follows pitchVoiced", /everVoiced: view\.everVoiced \|\| pitchVoiced,/.test(src) && layouts.every(([, s]) => /<CaptionText everVoiced=\{everVoiced\} \/>/.test(s)));

// The screen-reader summaries (cueSummary; their words are checked in
// cue-strip-model-test.js) take each row's shown state from the tick's own
// cueRowStates call, hold included, so a held row is read as the last
// reading (2026-11-02 decision).
check("the 1 Hz summaries take each row's state from the tick's cueRowStates (hold included)",
  /const states = cueRowStates\(\{ \.\.\.inputs, hasRef: !!ref \}\);/.test(src)
  && /pitch: cueSummary\("pitch", \{ state: shownState\(states\.pitch, p\.line\.quiet\),/.test(src)
  && /resonance: cueSummary\("resonance", \{ state, snap,/.test(src) && /seen = shownResonance\(states\.resonance, inputs\);\s*const state = reader === "net" \? seen : steady\.take\(seen, p\.quiet, now\);/.test(src));

// The resonance info popover (2026-11-02 decision): the microphone point is
// ONE sentence (it was two in a row: "Your microphone, room and distance
// shift the whole scale, so trust …" then "Readings depend on the microphone
// and how you hold or wear it, so compare yourself on one device, held or
// worn the same way.").
{
  const text = (name) => { const part = src.slice(src.indexOf(`const ${name} =`)); return new Function("SET_START", `return (${part.slice(part.indexOf("=") + 1, part.indexOf(";\n")).replace("${MIC_INFO}", name === "MIC_INFO" ? "" : text("MIC_INFO"))})`)("Set start"); };
  const net = text("netInfo")({ men: 120, women: 120 }), info = text("RESONANCE_INFO");
  const MIC = "Your microphone, how you hold or wear it, the room and distance all shift the whole scale, so compare yourself " +
    "on one device used the same way, and trust how the marker moves more than where it sits.";
  check("the resonance info text is found, and short", info.length > 300 && info.length < 650, `${info.length} chars`);
  check("... the network's too: its own words and bands, the microphone sentence once", net.length > 300 && net.length < 1000 && net.split(MIC).length === 2 && /8 in 10 readings of 120 men and 120 women/.test(net) && /creaky voice too/.test(net) && /one held or sung vowel can mislead it/.test(net) && /looks smaller than it is/.test(net) && /Whispering reads a little brighter/.test(net) &&  /whose voice/.test(net) && /headphones/.test(net) && !/pitch/.test(net), `${net.length} chars`);
  check("... what a rough value is, in both layouts, and nothing in its favour: neither its place nor its way from the start", /A pale marker or line with "rough reading" beside it is a value the page is less sure of/.test(net) && /can be well off/.test(net) && /near the voice before for about 10 s/.test(net) && /Don't compare it with your start; "Set start" needs a clear reading\./.test(net) && !/says more than/.test(net), net);
  check("the resonance info says the microphone point once, in one sentence", info.split(MIC).length === 2, info);
  check("the two old microphone sentences are gone",
    !/Readings depend on/.test(info) && !/held or worn/.test(info) && (info.match(/whole scale/g) ?? []).length === 1
    && (info.match(/hold or wear/g) ?? []).length === 1);
}

// The start is the user's own choice (2026-12-22): the worker takes whoever is heard first.
check("the start is set by its button alone, from a reading of the voice heard now",
  /const \{ u = null, reader = "earlier", t = 0 \} = resonanceRef\.current \?\? \{\};\s*startMark\.set\(u, reader, 1000 \* t\);/.test(src) && (src.match(/startMark\.set\(/g) ?? []).length === 1 && /const canStart = snap\?\.u != null && \(net \? same && view\.canStart && !rough : \["live", "settling"\]\.includes\(rState\)\);/.test(src) && /canStart: reader === "net" && startMark\.ready\(1000 \* snap\.t\)/.test(src) && !/startU/.test(src + code("components/useResonanceTraceFeed.js")));
check("... which stands beside the words in both layouts, and the info says what it is for",
  layouts.every(([, s]) => /setStart && <SetStart \{\.\.\./.test(s)) && /texts: \[[^\]]*RESONANCE_START\]/.test(src));
check("... and both cues that look back say that they need a while after a change",
  /it needs about 5 to 7 s to follow/.test(src) && /data-heard-as-lag="">\{LAG_TEXT\}/.test(code("components/HeardAsPanel.jsx")));

// A new resonance reading shows at once (2026-12-15, measurements/live-timing-2026-12-15.md).
const hook = readFileSync(new URL("../../src/audio/useAudioPipeline.js", import.meta.url), "utf8").replace(/\/\/[^\n]*/g, "");
check("the hook changes resonanceRef in one place, which tells the subscribers (a post of either reader, stop, overload, error)",
  (hook.match(/resonanceRef\.current = /g) ?? []).length === 1
  && /const setResonance = \(snap\) => \{[^}]*resonanceWarpRef\.current = snap;/.test(hook)
  && /createResonanceReader\(\(\) => \{[^]{0,300}resonanceRef\.current = reader\.snapshot\(\);[^]{0,300}for \(const fn of resonanceListenersRef\.current\) fn\(\);\s*\}\);/.test(hook)
  && (hook.match(/setResonance\(null\)/g) ?? []).length === 3 && /setResonance\(msg\)/.test(hook));
check("the network's marker, words and button are of one state, never of two",
  /const rState = !net && steadyChange\(view\.state, newest, quiet\) \? view\.state : newest;/.test(src) && /state: rState,/.test(src) && /words: resonanceHeader\(rState,/.test(src));
check("between ticks the strip replaces only the snapshot, with the words that belong to it, at most once per animation frame",
  /subscribeResonance\(\(\) => \{ frame \?\?= requestAnimationFrame\(show\); \}\)/.test(src)
  && /setView\(\(v\) => \(v\.snap === snap \? v : \{ \.\.\.v, snap, said: startMark\.said\(\) \}\)\)/.test(src));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
