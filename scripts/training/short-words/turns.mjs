// turns.mjs — three short things in one go, answers, and the next question: the page's own microphone turn (sentence() of src/training/mic.js) over what
// ../first-visit/log.mjs wrote of the streams of make.py. Plan and limits: measurements/training-short-words-plan-2026-12-28.md.
//   node scripts/training/short-words/turns.mjs --set=<dir> --log=<dir> [--half=look|score|all] [--sets=words,short,..] [--rule=page|rest:2.5|count:1.1,.3,3|sentence] [--first=2] [--early] [--edge=.1] [--check] [--list] [--out=<rows.json>]
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const SAY = process.argv.slice(2); if (SAY.some((a) => !/^--\w+(=.*)?$/.test(a))) { console.error("what is that? --name=value only"); process.exit(2); }
const arg = Object.fromEntries(SAY.map((a) => { const [k, v] = a.slice(2).split(/=(.*)/s); return [k, v ?? "1"]; })), half = arg.half ?? "look", ORIGIN = 1.7e12;
let clock = 0; Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: ORIGIN }, configurable: true, writable: true }); Date.now = () => ORIGIN + clock;
const { setVoicePreviewCapture, voicePreviewPitchTap } = await import("../../../src/voice-preview/bridge.js");
const { createEar, LONG_PAUSE_S, sentence, sentenceOver, SEVERAL_PAUSE_S, takeOf } = await import("../../../src/training/mic.js");
const { read, hopsOf, soundOf } = await import("../first-visit/takes.mjs");

const RATE = 16000, N = 400, HOP = 0.025, LEAST_S = 0.5, AFTER_S = 5, restOf = (set) => (set === "answers" ? LONG_PAUSE_S : SEVERAL_PAUSE_S);
/** Other rules than the page's, as candidates: (what createEar tells, the ear) -> over? */
function ruleOf(name) {
  const [kind, v] = (name ?? "page").split(":"), p = (v ?? "").split(",").map(Number);
  if (kind === "page") return null;
  if (kind === "sentence") return () => sentenceOver;
  if (kind === "rest") return () => ({ pauseS }) => pauseS >= p[0];
  if (kind === "count") return (many) => { const [P, G, R] = p; return ({ pauseS }, ear) => pauseS >= (stretches(ear.hops, G) >= many ? P : R); };
  throw new Error(`no rule ${name}`);
}
/** how many stretches of voice, .1 s or longer, with rests of more than G s between them */
function stretches(hops, G) { let n = 0, from = null, last = null, counted = false; for (const h of hops) { if (!h.voice) continue; if (last === null || h.t - last > G + 1e-6) { from = h.t; counted = false; } last = h.t; if (!counted && h.t - from > 2.5 * HOP) { counted = true; n++; } } return n; }

/** One turn: the page listens from `from` on; until: nothing more to hear. -> { at: when it was over (null: never), take, begin, end: the kept sound on the stream's clock } */
async function listen(x, hops, from, until, { maxS, restS, rule, many }) {
  const k0 = Math.max(0, Math.round(from / HOP)), chunk = (k) => x.subarray(k * N, (k + 1) * N), by = hops.byTime ??= new Map(hops.map((h) => [Math.round(h.t / HOP), h])); let at = null, take = null;
  if (!rule) {
    const port = { onmessage: null, close() {} }; clock = 1000 * from; setVoicePreviewCapture({ sampleRate: RATE, connect: () => port, disconnect() {} });
    const turn = sentence({ voiceS: Infinity, restS, maxS });
    for (let k = k0; (k + 1) * HOP < until && (k + 1) * N <= x.length; k++) {
      clock = 1000 * (k + 1) * HOP; port.onmessage({ data: { buffer: chunk(k).slice().buffer, contextTime: (k + 1) * HOP, sentAt: ORIGIN + clock } });
      const h = by.get(k + 1); if (h) voicePreviewPitchTap({ triggerTime: h.t }, h.values, h.heard);
      if (turn.getState().phase === "over") { at = (k + 1) * HOP; break; }
    }
    if (at !== null) take = await turn.result; else turn.cancel();
  } else {
    let ear; const over = rule(many); ear = createEar({ maxS, over: (s) => over(s, ear) }); const chunks = []; let how = null;
    for (let k = k0; (k + 1) * HOP < until && (k + 1) * N <= x.length && !how; k++) { const t = (k + 1) * HOP; chunks.push({ x: chunk(k), from: k * HOP, to: t }); const h = by.get(k + 1); if (h) how = ear.hear({ ...h, values: h.values.filter((v) => v.t >= from) }); if (how) at = t; }
    if (at !== null) take = takeOf(chunks, ear, RATE, how);
  }
  if (!take || !take.voicedS) return { at, take, begin: null, end: null };
  const pcm = take.audio.pcm, same = (k) => { const c = chunk(k); for (let i = 0; i < N; i += 7) if (Math.abs(c[i] - pcm[i]) > 1e-7) return false; return true; }; let k = k0; while (k * HOP < at && !same(k)) k++;
  const more = Number(arg.edge ?? 0); // a candidate: so much more sound kept at both ends (EDGE_S; -.1: as it was when the plan was written)
  return { at, take, begin: Math.max(k0 * HOP, k * HOP - more), end: Math.min(at, k * HOP + take.seconds + more) };
}

const SETS = (arg.sets ?? "words,short,own,phrases,creaky,soft,hums,after,before,answers,talk").split(",").filter((s) => existsSync(`${arg.set}/${s}.json`)), R = [], left = [], soft = existsSync(`${arg.set}/level.json`) ? read(`${arg.set}/level.json`) : {}, rule = ruleOf(arg.rule), move = arg.check === "edges" ? 0.5 : 0, asked = arg.early ? 0.1 : 0.6;
for (const set of SETS.filter((s) => s !== "talk")) {
  const all = read(`${arg.set}/${set}.json`).filter((r) => half === "all" || r.half === half), rows = all.filter((r) => existsSync(`${arg.log}/${r.id}.json`)); if (rows.length < all.length) console.log(`ONLY ${rows.length} of ${all.length} streams of ${set} have a log`);
  for (const r of rows) {
    const x = soundOf({ ...r, set: arg.set }), hops = hopsOf({ log: arg.log }, r.id);
    for (const [i, p] of r.parts.entries()) {
      if (p.items.some((q) => q.word && soft[`${r.person}|${q.word}`] <= -12 || (r.person[0] === "n" && p.cell !== "own" && q.b - q.a > 5) || (q.f === null && p.cell !== "own"))) { left.push(r.id); continue; } // a noise in its recording, a clip with another text, no voice at all (amendments 3, 4)
      const items = arg.first ? p.items.slice(0, Number(arg.first)) : p.items, last = items.at(-1), next = r.parts[i + 1], until = Math.min(arg.first && p.items[items.length] ? p.items[items.length].a - 0.1 : Infinity, next ? (next.noise && set === "before" ? next.noise[0] : next.a) - 0.7 : Infinity, r.n / RATE), maxS = set === "answers" ? 20 : 15, restS = restOf(set);
      const heardHops = arg.check === "third" ? hops.map((h) => (h.t > last.a && h.t < last.b + 0.5 ? { ...h, heard: false, voice: false, values: [] } : h)) : hops;
      const from = set === "before" ? Math.max(0, p.noise[0] - 0.2) : p.a - asked, opt = { maxS, restS, rule, many: items.length }; let t = await listen(x, heardHops, from, until, opt), tries = 1;
      if (set === "before" && t.at !== null && t.at < p.a) { const more = await listen(x, heardHops, t.at, until, opt); more.kept = t.take.voicedS >= LEAST_S; t = { ...more, alone: true }; tries++; }
      const inside = (a, b) => heardHops.some((h) => (h.heard || h.values.length) && h.t > a && h.t <= b + 0.1);
      // how much longer than the silence itself the page counts a rest: a last "t" and a first "s" have no voice
      const more = items.slice(1).map((q, k) => { const a = heardHops.findLast((h) => h.voice && h.t < q.a), b = heardHops.find((h) => h.voice && h.t >= q.a); return a && b && b.t < q.b + 0.1 && a.t > items[k].a ? +(b.t - HOP - a.t - (q.a - items[k].b)).toFixed(3) : null; }).filter((v) => v !== null);
      R.push({ set, more, id: r.id, person: r.person, sex: r.sex, room: r.room, cell: p.cell, turn: i, items: items.length, seconds: +(last.b - p.a).toFixed(2), rests: p.rests, at: t.at, lag: t.at === null ? null : +(t.at - last.b).toFixed(3), noiseLag: p.noise && t.at !== null ? +(t.at - p.noise[1]).toFixed(3) : null, cut: t.at !== null && t.at < last.b, at2: tries, noiseVoiceS: p.noise ? +(heardHops.filter((h) => h.voice && h.t > p.noise[0] && h.t <= Math.min(p.noise[1] + 0.5, set === "before" ? p.a - 0.05 : Infinity)).length * HOP).toFixed(3) : null,
        alone: t.alone ?? false, kept: t.kept ?? false, front: t.begin === null ? null : +(t.begin - (items[0].a - move)).toFixed(3), back: t.end === null ? null : +(t.end - (last.b + move)).toFixed(3), heard: items.map((q) => inside(q.a, q.b)), first: t.take?.pts.length ? +(t.begin + t.take.from - items[0].a).toFixed(3) : null, // first: the first pitch after the first sound; a play button starts .15 s before it
        kept0: t.begin === null ? null : +(t.take.from).toFixed(3), voicedS: t.take ? +t.take.voicedS.toFixed(3) : 0, ended: t.take?.ended ?? null, how: t.take?.creak ?? null, lead: items.map((q) => (q.f === null || q.f === undefined ? null : +(q.f - q.a).toFixed(2))) });
    }
  }
}
if (left.length) console.log(`left out, a noise or a wrong clip among the words: ${left.length} turns`);
if (arg.out) writeFileSync(arg.out, JSON.stringify(R));

const pc = (rows, f) => { const n = rows.filter(f).length; return rows.length ? `${((100 * n) / rows.length).toFixed(1).padStart(5)} %` : "    -  "; }, q = (v, p) => { const s = v.toSorted((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2) : "-"; };
const group = (rows, key) => { const m = new Map(); for (const r of rows) { const k = key(r); (m.get(k) ?? m.set(k, []).get(k)).push(r); } return [...m]; };
console.log(`${half}, rule ${arg.rule ?? "page"}${arg.edge ? `, ${arg.edge} s more kept at both ends` : ""}${arg.early ? ", listening from .1 s before" : ""}${arg.first ? `, the first ${arg.first} only` : ""}; mic.js: ${SEVERAL_PAUSE_S} s, answers ${LONG_PAUSE_S} s`);
console.log("W1 cut, rests to 1.3 | W2 cut, 1.3-1.8 | W3 front | W4 back | W5 all heard | W6 .5 s of voice | W7 over in 3 s | W8 never | answer after 5, 50, 95 of 100 | voice");
const line = (name, rows) => { const u = rows.filter((r) => !r.cut), d = u.filter((r) => r.front !== null), l = u.filter((r) => r.lag !== null).map((r) => r.lag);
  console.log(name.padEnd(26), `n ${String(rows.length).padStart(4)} (${new Set(rows.map((r) => r.person)).size})`, "|", pc(rows.filter((r) => r.cell !== "long"), (r) => r.cut), "|", pc(rows.filter((r) => r.cell === "long"), (r) => r.cut), "|", pc(d, (r) => r.front > 0.02), "|", pc(d, (r) => r.back < 0), "|", pc(rows, (r) => r.heard.every(Boolean)), "|", pc(u, (r) => r.voicedS >= LEAST_S), "|", pc(u, (r) => r.lag !== null && r.lag <= 3), "|", pc(u, (r) => r.lag === null || r.lag > AFTER_S), "|", q(l, 0.05), q(l, 0.5), q(l, 0.95), "|", q(rows.map((r) => r.voicedS), 0.05), q(rows.map((r) => r.voicedS), 0.5)); };
for (const set of SETS.filter((s) => s !== "talk")) {
  const rows = R.filter((r) => r.set === set);
  if (set === "after") for (const [cell, L] of group(rows, (r) => r.cell)) console.log(`after ${cell}`.padEnd(26), `n ${L.length}`, "cut", pc(L, (r) => r.cut), "| over in 3 s of the last word", pc(L, (r) => r.lag !== null && r.lag <= 3), "| ... of the noise's end", pc(L, (r) => r.at !== null && r.noiseLag <= 3), "| never", pc(L, (r) => r.at === null), "| women / men in 3 s", pc(L.filter((r) => r.sex === "F"), (r) => r.lag !== null && r.lag <= 3), pc(L.filter((r) => r.sex === "M"), (r) => r.lag !== null && r.lag <= 3), "| after", q(L.filter((r) => r.lag !== null).map((r) => r.lag), 0.5), q(L.filter((r) => r.lag !== null).map((r) => r.lag), 0.95));
  else if (set === "before") for (const [cell, L] of group(rows, (r) => r.cell)) console.log(`before ${cell}`.padEnd(26), `n ${L.length}`, "| all words in one turn", pc(L, (r) => !r.cut && !r.kept && r.at !== null && r.front !== null && r.front <= 0.02 && r.heard.every(Boolean)), "| the noise was a turn of its own", pc(L, (r) => r.alone), "and counted as said", pc(L, (r) => r.kept), "| cut", pc(L, (r) => r.cut), "| front", pc(L, (r) => r.front > 0.02), "| the noise alone has so much voice:", [0.1, 0.2, 0.3, 0.5].map((s) => `${s} s ${pc(L, (r) => r.noiseVoiceS >= s - 1e-6).trim()}`).join(", "));
  else if (set === "answers") for (const [cell, L] of group(rows, (r) => r.cell)) for (const [sex, M] of group(L, (r) => r.sex).sort()) line(`${sex} ${cell}`, M);
  else { for (const [k, L] of group(rows, (r) => `${r.sex} ${set} ${r.room}`).sort()) line(k, L); const v = rows.filter((r) => (r.lead[0] ?? 0) >= 0.08); if (v.length) for (const [k, L] of group(v, (r) => r.sex).sort()) line(`${k} ${set} begins voiceless`, L);
    for (const [k, L] of group(rows, (r) => r.cell).sort()) line(`  ${set} rests ${k}`, L); }
  const M = rows.flatMap((r) => r.more); if (M.length && set !== "after" && set !== "before") console.log(`  ${set}: the page counts a rest longer than its silence by`, q(M, 0.05), q(M, 0.5), q(M, 0.95), "s (5, 50, 95 of 100); a rest of", [-0.4, -0.2, -0.1, 0, 0.2].map((d) => +(restOf(set) + d).toFixed(1)).map((s) => `${s} s would end the turn ${pc(M, (v) => v + s >= restOf(set) - 1e-6).trim()}`).join(", "));
  if (set !== "after" && set !== "before") { const F = rows.filter((r) => r.first !== null && !r.cut && r.heard[0]), miss = (lead) => pc(F, (r) => r.first - Math.min(lead, r.kept0) > 0.02).trim(); console.log(`  ${set}: the first pitch comes`, q(F.map((r) => r.first), 0.05), q(F.map((r) => r.first), 0.5), q(F.map((r) => r.first), 0.95), "s after the first sound; played from so much before it, the first sound is missing:", [0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.5].map((s) => `${s} s ${miss(s)}`).join(", ")); }
  if (arg.list) for (const r of rows.filter((r) => r.cut || r.at === null || r.front > 0.02 || r.back < 0 || !r.heard.every(Boolean) || r.lag > 3).slice(0, Number(arg.list) || 40)) console.log("  ", r.id, r.turn, r.cell, JSON.stringify({ rests: r.rests, lag: r.lag, front: r.front, back: r.back, heard: r.heard, voicedS: r.voicedS }));
}
if (SETS.includes("talk") || arg.sets === undefined) asks();
process.exit(0);

/** Free talk: the next question comes REST s into a rest, with SINCE s of voice since the last one. truth: where Praat hears a voice */
function asks() {
  const [REST, SINCE] = (arg.ask ?? "2,6").split(",").map(Number), Q = [], rests = [];
  for (const r of existsSync(`${arg.set}/talk.json`) ? read(`${arg.set}/talk.json`) : []) {
    if ((half !== "all" && r.half !== half) || !existsSync(`${arg.log}/${r.id}.json`)) continue;
    const ear = createEar({ maxS: 1e9, over: () => false }), V = r.parts[0].voice, mine = []; let asked = 0;
    for (const h of hopsOf({ log: arg.log }, r.id)) { ear.hear(h); if (ear.last !== null && h.t - ear.last >= REST - 1e-6 && ear.voicedS - asked >= SINCE) { mine.push({ t: h.t, since: ear.voicedS - asked }); asked = ear.voicedS; } }
    const hops = hopsOf({ log: arg.log }, r.id), at = new Map(); { const e2 = createEar({ maxS: 1e9, over: () => false }); for (const h of hops) { e2.hear(h); at.set(Math.round(h.t / HOP), e2.voicedS); } }
    for (const q of mine) { const before = V.findLast((v) => v[0] < q.t), next = V.find((v) => v[0] >= q.t); Q.push({ sex: r.sex, free: r.person[0] === "t", rest: before ? Math.max(0, q.t - before[1]) : Infinity, just: before && q.t - before[0] < 0.4 && before[0] - (V[V.indexOf(before) - 1]?.[1] ?? 0) >= 1.5, id: r.id, t: q.t, goes: next ? next[0] - q.t : Infinity }); }
    for (let i = 0; i + 1 < V.length; i++) { const [, end] = V[i]; if (V[i + 1][0] - end < 2.6) continue; const had = at.get(Math.round(end / HOP)) ?? 0, last = mine.findLast((q) => q.t <= end), since = had - (last ? at.get(Math.round(last.t / HOP)) : 0); if (since < SINCE + 0.5) continue; const q = mine.find((v) => v.t > end); rests.push({ sex: r.sex, free: r.person[0] === "t", lag: q && q.t < V[i + 1][0] ? q.t - end : null }); }
  }
  if (arg.list) for (const v of Q.filter((v) => v.rest < 1.5 && !v.just)) console.log("  ", v.id, v.t.toFixed(2), "last voice", v.rest.toFixed(2), "s before");
  for (const free of [false, true]) for (const sex of ["F", "M"]) { const L = Q.filter((v) => v.sex === sex && v.free === free), M = rests.filter((v) => v.sex === sex && v.free === free); console.log(`${sex} next question, ${free ? "conversation" : "reading"}`.padEnd(34), `questions ${L.length} | Q1 a voice less than 1.5 s before`, pc(L, (v) => v.rest < 1.5), "of them had just begun again (.4 s)", pc(L, (v) => v.rest < 1.5 && v.just), "| goes on within .7 s", pc(L, (v) => v.goes < 0.7), `| rests ${M.length}, Q2 asked within 2.6 s`, pc(M, (v) => v.lag !== null && v.lag <= 2.6), "| after", q(M.filter((v) => v.lag !== null).map((v) => v.lag), 0.5), q(M.filter((v) => v.lag !== null).map((v) => v.lag), 0.95), "never", pc(M, (v) => v.lag === null)); }
}
