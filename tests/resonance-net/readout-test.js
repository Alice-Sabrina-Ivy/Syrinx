// The learned resonance line's plain parts: which moments count (ownVoice.js), the reading against the study's readout.py, the features against the
// study's front end (fixtures: scripts/resonance-line/).
import { readFileSync } from "node:fs";
import { createOwnVoice, OWN_VOICE } from "../../src/resonance-net/ownVoice.js";
import { createReadout, readoutOf, STEP_S } from "../../src/resonance-net/readout.js";
import { createStanding, PLAIN, RETURN } from "../../src/resonance-net/standing.js";
import { isOfNow } from "../../src/resonance-net/asOfNow.js";
import { createFeatures, BINS } from "../../src/resonance-net/features.js";
import { CALIBRATION, wav16 } from "../net-kernel/net-test-lib.js";
const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8"));
let bad = 0; const ok = (c, m) => { console.log(`${c ? "PASS" : "FAIL"}  ${m}`); if (!c) bad++; };
{ // speech at -26 dB, then the computer at -44 dB (a voice too), then speech again
  const g = createOwnVoice(); let t = 0; const run = (s, db, voiced) => { let n = 0, k = 0; for (; k < s / STEP_S; k++) { t += STEP_S; if (k % 2 === 0) g.hint({ voiced, contextTime: t - 0.09 }); n += g.step(t, db + 4 * Math.sin(k), STEP_S).length; } return n / k; };
  ok(run(2, -60, false) === 0, "a quiet room does not count");
  ok(run(6, -26, true) > 0.95, "the user's voice counts");
  ok(run(10, -44, true) < 0.05, "a voice 18 dB quieter does not count");
  ok(run(4, -27, true) > 0.95, "the user's voice counts again at once");
  ok(run(5, -34, true) > 0.9, "speaking 8 dB softer still counts");
  ok(run(OWN_VOICE.relearnS + 5, -46, true) > 0.05, `a voice that stays quiet counts after ${OWN_VOICE.relearnS} s`);
}
{ // Pitch messages that come late (a busy computer), all at once now and then, or before the audio they are about (this worker is late). Speech in
  // stretches of 0.6 s with pauses of 0.4 s, 25 ms messages, 0.06 s behind the audio when on time; which moments count?
  const talk = (at) => at % 1 <= 0.6, S = 20, count = (due) => {
    const g = createOwnVoice(), got = []; let sent = 1;
    for (let k = 1; k <= S / STEP_S; k++) { const t = k * STEP_S; for (; sent * 0.025 <= S && due(sent * 0.025) <= t; sent++) g.hint({ voiced: talk(sent * 0.025), contextTime: sent * 0.025 }); got.push(...g.step(t, -26 + 4 * Math.sin(k), STEP_S, k)); }
    return got.filter((k) => k * STEP_S < S - 1); // the messages for the last moments may not come any more
  };
  const right = count((at) => at + 0.06), set = new Set(right), share = (due) => { const c = count(due); return [c.filter((k) => set.has(k)).length / right.length, c.length / right.length, c.every((k, i) => !i || k > c[i - 1])]; };
  ok(Math.abs(right.length * STEP_S / (S - 1) - 0.76) < 0.02, `on time: each stretch from 0.07 s after its start to 0.21 s after its end (${(100 * right.length * STEP_S / (S - 1)).toFixed(0)} % of the time)`);
  for (const [name, due] of [...[0.1, 0.2, 0.3, 0.5, 0.8].map((d) => [`${d} s late`, (at) => at + 0.06 + d]), ["all at once every 0.4 s", (at) => Math.ceil((at + 0.06) / 0.4) * 0.4], ...[0.25, 0.5, 0.9, 4].map((d) => [`this worker ${d} s behind`, (at) => at + 0.06 - d])]) {
    const [same, all, order] = share(due); ok(same === 1 && all === 1 && order, `${name}: the same moments count, in order (${(100 * same).toFixed(1)} % of them, ${(100 * all).toFixed(1)} % in all)`);
  }
  ok(count((at) => at + 2).length === 0, `messages 2 s late: too late, nothing is added after ${OWN_VOICE.lateS} s`);
}
{ // 3 s of voice, then 3 s without, then no messages at all
  const after = [0.06, 0.2, 0.3, 0.4, 0.6].map((late) => {
    const g = createOwnVoice(), n = [0, 0, 0]; let sent = 0;
    for (let k = 1; k <= 450; k++) { const t = k * STEP_S; for (; (sent + 1) * 0.025 <= t - late && sent < 240; sent++) g.hint({ voiced: (sent + 1) * 0.025 <= 3, contextTime: (sent + 1) * 0.025 }); for (const at of g.step(t, -26 + 4 * Math.sin(k), STEP_S, t)) n[at <= 3 ? 0 : at <= 6 ? 1 : 2] += STEP_S; }
    return [late, ...n];
  });
  ok(after.every(([, voice]) => voice > 2.9), `the whole voice counts, however late they come (${after.map((s) => s[1].toFixed(2)).join(", ")} of 3 s)`);
  ok(after.every(([, , more, never]) => more > 0.18 && more <= OWN_VOICE.fromS + 0.01 && never === 0), `after it, ${OWN_VOICE.fromS} s at most, late or not (${after.map((s) => s[2].toFixed(2)).join(", ")} s)`);
  const g = createOwnVoice(); ok(!g.step(0.02, -26, STEP_S).length, "no message yet: nothing counts"); g.hint({ voiced: true, contextTime: 0 }); let last = 0; for (let k = 1; k < 200; k++) for (const at of g.step(k * STEP_S, -26, STEP_S, k * STEP_S)) last = at;
  ok(Math.abs(last - OWN_VOICE.fromS) < 0.021, `messages stop while speaking: nothing counts after ${OWN_VOICE.fromS} s (${last.toFixed(2)})`);
  const c = createOwnVoice(), run = (from, voiced) => { let n = 0; for (let k = 1; k <= 100; k++) { const t = from + k * STEP_S; c.hint({ voiced, contextTime: t - 0.06 }); n += c.step(t, -26, STEP_S).length; } return n; };
  run(100, true); const quiet = run(5, false); ok(quiet < 10 && run(7, true) > 90, `the audio clock is set back: judged by the new messages (${quiet} of 100 quiet steps count)`);
}
{ // every step of 26 made-up seconds: a voice, a jump, a long pause, unsure moments, answers beyond their ranges
  const F = fixture("readout"), r = createReadout(readoutOf({ calibration: F.calibration, outputs: F.ranges.map((range) => ({ range })) })); let worst = 0, other = 0;
  F.v.forEach((v, i) => { r.step(v, F.la[i], F.lb[i], F.counts[i] === 1); if (r.sure !== (F.sure[i] === 1) || (r.value === null) !== (F.value[i] === null)) other++; else if (r.value !== null) worst = Math.max(worst, Math.abs(r.value - F.value[i])); if (F.error[i] !== null) worst = Math.max(worst, Math.abs(r.error - F.error[i])); });
  ok(worst < 1e-9 && other === 0 && F.sure.includes(1) && F.sure.lastIndexOf(0) > F.sure.indexOf(1), `the study's readout.py, ${F.v.length} steps: largest difference ${worst.toExponential(1)}, shown at other moments ${other}`);
}
{ const C = readoutOf({ calibration: CALIBRATION, outputs: [[-0.6, 0.6], [-12, 12], [-11, -2]].map((range) => ({ range })) }), r = createReadout(C), run = (s, v, counts = true) => { for (let i = 0; i < s / STEP_S; i++) r.step(v, 6, -9, counts); };
  ok(r.value === null && !r.sure, "nothing heard: no value"); run(2, 0.1, false); ok(r.value === null && !r.sure, "...nor from moments that do not count");
  run(3, 0.1); ok(r.sure && Math.abs(r.value - 0.1) < 1e-9, "a voice: its value"); run(60, -0.3, false); ok(!r.sure && Math.abs(r.value - 0.1) < 1e-9, "a minute without it: the last value, not of now");
  run(3600, -0.3, false); ok(!r.sure && Math.abs(r.value - 0.1) < 1e-9 && r.error > 0, "...after an hour too"); run(0.3, -0.05); ok(r.sure && Math.abs(r.value + 0.05) < 1e-9, "the next voice starts afresh");
  run(4, -0.05); let t = 0; while (r.value < 0.025 && t < 5) { r.step(0.1, 6, -9, true); t += STEP_S; } ok(t < 1.1, `a change is followed by the fast average: half of it after ${t.toFixed(2)} s`);
  run(4, 0.1); r.pause(600); const kept = r.value; ok(!r.sure && kept === r.value, "a hole in the audio: not of now"); run(0.3, -0.2); ok(r.sure && Math.abs(r.value + 0.2) < 1e-6, "...and nothing of what was before it is mixed in"); }
{ // what the worker posts of it (standing.js): in a pause, after one, and while a voice is heard that does not count
  const C = readoutOf({ calibration: CALIBRATION, outputs: [[-0.6, 0.6], [-12, 12], [-11, -2]].map((range) => ({ range })) }), begin = (rule) => { let t = 0; const g = createStanding(C, rule), run = (s, v, counts = true, heard = counts) => { const seen = []; for (let i = 0; i < Math.round(s / STEP_S); i++) { g.step((t += STEP_S), [v, 6, -9], counts, heard); seen.push(g.at()); } return seen; }; return { g, run }; };
  const near = (a, b, e = 1e-9) => Math.abs(a - b) < e, { awayS, backS } = RETURN;
  { const { g, run } = begin(); const first = run(2, 0.1).findIndex(isOfNow) * STEP_S; ok(near(first, backS, 0.041) && near(g.at().value, 0.1) && near(g.at().voicedS, 2), `the first value after ${first.toFixed(2)} s of voice`);
    run(1, 0.1); run(4, 0.2); const v = g.at().value, P = run(awayS + 3, -0.3, false); ok(P.every((s) => s.value === v), "in a pause the value stands still"); ok(!isOfNow(P.at(-1)) && near(P.at(-1).goneS, awayS + 3 - 0.65, 0.021) && P.at(-1).heardS === 0, "...no longer of now, and nobody was heard meanwhile");
    const B = run(2, -0.2), at = B.findIndex(isOfNow); ok(near(at * STEP_S, backS, 0.041) && B.slice(0, at).every((s) => s.value === v) && B[at].value < 0.05 && B.at(-1).value < -0.15, `another voice after it: shown when it is on its way there (${B[at].value.toFixed(2)}, then ${B.at(-1).value.toFixed(2)} of -0.20)`); }
  { const { run } = begin({ ...RETURN, afresh: true }); run(5, 0.2); run(awayS + 3, 0, false); const B = run(2, -0.2), at = B.findIndex(isOfNow); ok(B.slice(at).every((s) => near(s.value, -0.2)), "...with the rule that starts afresh: at its own place from the first value on"); }
  { const { g, run } = begin(); run(5, 0.1); run(awayS - 0.1, 0, false); const B = run(0.2, 0.1), at = B.findIndex(isOfNow) * STEP_S; ok(at >= 0 && at <= 0.12, `after a short pause it goes on with the first word (${at.toFixed(2)} s)`); run(5, 0.1); g.pause(600, false); ok(!isOfNow(g.at()), "a hole in the audio: not of now"); }
  { const { run } = begin(); run(5, 0.1); const S = run(3, -0.2, false, true).at(-1); ok(!isOfNow(S) && near(S.heardS, 2.5, 0.05) && S.softS === S.heardS && near(S.missedS, 3, 1e-6), "a voice that does not count: how much of it was heard since the last value of now, and that it is the voice, not the network");
    const G = begin(); G.run(5, 0.1); let k = 0; const back = []; for (; k < 40; k++) back.push(...G.run(0.1, -0.2, k % 2 === 0, true)); ok(back.some(isOfNow), "...and one that counts now and then is read"); }
  { // the averages are still sure of the speech before, the sound now says next to nothing (measurements/resonance-now-prereg-2026-12-23.md, B)
    const thin = (rule) => { const g = createStanding(C, rule), seen = []; let t = 0; while (t < 8) g.step((t += STEP_S), [0.2, 10, -9], true, true); for (let i = 0; i < 3 / STEP_S; i++) { g.step((t += STEP_S), [-0.2, -2, -9], true, true); seen.push(g.at()); } return { g, seen, t }; }, { says } = RETURN;
    const old = thin({ ...RETURN, says: null }), now = thin(RETURN), from = now.seen.findIndex((s) => !isOfNow(s)) * STEP_S;
    ok(old.seen.every((s) => isOfNow(s) && near(s.value, 0.2, 0.01)) && from > 0.5 && from <= says.lastS && now.seen.slice(Math.ceil(from / STEP_S)).every((s) => !isOfNow(s) && near(s.value, 0.2, 0.01)) && now.g.reading.sure, `a sound that says nothing after speech: the old value is of now for 3 s and more without the rule, with it for ${from.toFixed(2)} s, then it stands, not of now`);
    let k = 0, { t } = now; while (!isOfNow(now.g.at()) && k < 100) { now.g.step((t += STEP_S), [0.2, 6, -9], true, true); k++; } ok(k * STEP_S < 0.5, `...speech again: of now after ${(k * STEP_S).toFixed(2)} s`);
  }
  { // seconds without a value belong to the sound that is heard now
    const { g, run } = begin(RETURN), dull = (s) => run(s, 0, false, true); run(5, 0.2); dull(3); const a = g.at().heardS; run(awayS - 0.1, 0, false); const b = g.at().heardS; run(0.2, 0, false); const c = g.at(); dull(0.3);
    ok(near(a, 2.5, 0.05) && near(b, a) && c.heardS === 0 && c.softS === 0 && near(g.at().heardS, 0.3, 0.03), `heard without a value: ${a.toFixed(1)} s, the same in a short pause, none after ${awayS} s without a voice, then from the start again`);
    dull(3); g.pause(awayS + 1); ok(g.at().heardS === 0, "...nor after a hole in the audio");
  }
  { const a = begin(PLAIN), r = createReadout(C); let worst = 0; for (const [s, v, c] of [[3, 0.1, true], [5, 0, false], [2, -0.2, true], [0.5, 0, false], [2, 0.3, true]]) for (let i = 0; i < s / STEP_S; i++) { const [p] = a.run(STEP_S, v, c); r.step(v, 6, -9, c); if (p.sure !== r.sure || p.value !== r.value) worst++; } ok(worst === 0, "without the rules: the reading as the network was judged with it"); }
}
{ // the study's own front end
  const F = fixture("features"), C = []; createFeatures((v) => C.push(v.slice()))(wav16(F.audio)); let worst = 0;
  F.columns.forEach((k, i) => { F.shape[i].forEach((v, b) => { worst = Math.max(worst, Math.abs(C[k][b] - v)); }); worst = Math.max(worst, Math.abs(C[k][BINS] - F.level[i]), Math.abs(C[k][2 * BINS - 1] - F.level[i])); });
  ok(worst < 2e-3 && F.columns.length === 8, `features: ${F.columns.length} columns of a public clip like the study's front end (largest difference ${worst.toExponential(1)})`);
}
{ let n = 0, lvl = 0; const f = createFeatures((v, p) => { n++; lvl = p; if (v.length !== 2 * BINS || !v.every(Number.isFinite)) bad++; }); f(Float32Array.from({ length: 16000 }, (_, i) => 0.1 * Math.sin(i * 0.3))); ok(n === 100 && Math.abs(lvl - 0.005) < 2e-4, "one column per 10 ms, level right"); }
process.exit(bad ? 1 : 0);
