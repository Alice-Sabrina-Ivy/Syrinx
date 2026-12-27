// why.mjs — a light voice without a value of now: why, and would the value have been right? Nothing is chosen from it (measurements/resonance-p1-2026-12-22.md). Women and men apart.
//   node scripts/resonance-line/why.mjs --what=scenes --out=<rows of the exam's scenes with parts and truth> --raws=<answers> --own=<answers of voice-rules' reading> --rules=<dir of sets.py>
//   ... --what=bench --bench=<net-bench> --raws=<steady.mjs's --raws for switches and light> --steady=<its --raws for steady>
//   ... --what=quiet --rules=<dir of sets.py> --own=<answers>
//   --limit=1.25: with the network's limit so many times as wide
// A moment's cause is the first of: "detector" (the voice detector hears no voice), "softer" (the loudness rule takes it for somebody else's), "unsure" (the network's stated error is over its
// limit), "little" (sure, but the last 1.5 s alone say too little: RETURN.says), "first" (heard and sure, but the first .5 s after a pause). Beside it what each rule costs in all: the share with a value when only that rule is off.
import { closeSync, openSync, readFileSync, readSync } from "node:fs";
import path from "node:path";
import { args, CHUNK_S, constants, hintsOf, median, RETURN, SEXES, sound, STEP_S, streams, U_PERCENT, WIDE } from "./lib.mjs";
import { isOfNow } from "../../src/resonance-net/asOfNow.js";
import { createOwnVoice, OWN_VOICE } from "../../src/resonance-net/ownVoice.js";
import { createStanding } from "../../src/resonance-net/standing.js";

const f0 = (x) => (Number.isFinite(x) ? x.toFixed(0) : "-"), f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "-"), pct = (a, b) => (100 * a) / b, CAUSES = ["detector", "softer", "unsure", "little", "first"], RULES = CAUSES.slice(0, 4);
const ANY = { ...OWN_VOICE, belowDb: Infinity }, LIMIT = Number(args.limit ?? 1), PAGE = { ...constants, show: LIMIT * constants.show, hide: LIMIT * constants.hide }, SURE = { ...constants, show: Infinity, hide: Infinity, minVoiceS: 0 };
/** voice: per step, is somebody speaking? off: the rules left out. -> per step now, u (%), error, why (index of CAUSES + 1; 0: a value of now) */
function read(raw, posts, voice, off = []) {
  const own = createOwnVoice(off.includes("softer") ? ANY : OWN_VOICE), all = createOwnVoice(ANY), back = off.includes("little") ? { ...RETURN, says: null } : RETURN, stand = createStanding(off.includes("unsure") ? SURE : PAGE, back), free = createStanding(off.includes("unsure") ? SURE : PAGE, { ...back, says: null }), hints = hintsOf(posts), T = Math.min(raw.length / WIDE, voice.length), o = { now: new Uint8Array(T), u: new Float32Array(T), why: new Uint8Array(T), error: new Float32Array(T), level: new Float32Array(T) }; let sent = 0, why = 1;
  for (let k = 0; k < T; k++) {
    const c = raw[WIDE * k], ahead = k + 1 < T && raw[WIDE * (k + 1)] === c ? 1 : 0, t = (c + 1) * CHUNK_S - ahead * STEP_S, L = raw[WIDE * k + 4];
    for (; sent < c; sent++) { const h = hints[sent]; if (!h) continue; const m = { voiced: (h.voice ?? h.voiced) || (off.includes("detector") && !!voice[Math.min(T - 1, Math.round(h.contextTime / STEP_S))]), heard: !!h.heard || h.voiced, contextTime: h.contextTime }; own.hint({ ...m, voiced: m.voiced && (h.own !== false || off.includes("softer")) }); all.hint(m); }
    const heard = all.decide(t, L, STEP_S, k);
    for (const [j, { what: i, counts, heard: there }] of own.decide(t, L, STEP_S, k).entries()) {
      const ci = raw[WIDE * i], at = (ci + 1) * CHUNK_S - (raw[WIDE * (i + 1)] === ci ? STEP_S : 0); for (const q of [stand, free]) q.step(at, [raw[WIDE * i + 1], raw[WIDE * i + 2], raw[WIDE * i + 3]], counts, there);
      why = !heard[j].counts ? 1 : !counts ? 2 : !stand.reading.sure ? 3 : !stand.at().sure && free.at().sure ? 4 : 5;
    }
    const s = stand.at(t); o.now[k] = isOfNow(s) ? 1 : 0; o.u[k] = s.value === null ? NaN : 100 * s.value; o.why[k] = o.now[k] ? 0 : why; o.error[k] = stand.reading.error === null ? NaN : 100 * stand.reading.error; o.level[k] = L;
  }
  return o;
}
/** rows: [{ sex, raw, posts, voice, place (%: where its voice belongs; null: unknown), parts: [{ a, b, percent, from (s: truth counts from there on) }] }] */
function tell(name, rows) {
  const S = { n: 0, live: 0, why: CAUSES.map(() => 0), off: Object.fromEntries(RULES.map((q) => [q, 0])), none: 0, shown: [], kept: CAUSES.map(() => []) };
  for (const r of rows) {
    const V = { page: read(r.raw, r.posts, r.voice) }; for (const q in S.off) V[q] = read(r.raw, r.posts, r.voice, [q]); V.none = read(r.raw, r.posts, r.voice, RULES);
    for (const p of r.parts) for (let k = Math.round(p.a / STEP_S); k < Math.min(V.page.now.length, Math.round(p.b / STEP_S)); k++) {
      if (!r.voice[k]) continue; S.n++; S.none += V.none.now[k]; for (const q in S.off) S.off[q] += V[q].now[k]; const w = V.page.why[k], is = r.place === null || k * STEP_S < p.from ? null : r.place + p.percent; if (!w) S.live++; else S.why[w - 1]++;
      if (is === null) continue; if (!w) S.shown.push(V.page.u[k] - is); else { const q = V[CAUSES[w - 1]]; if (q?.now[k]) S.kept[w - 1].push(q.u[k] - is); }
    }
  }
  const off = (v) => { const a = v.map(Math.abs); return v.length ? `${f1(median(a))} % off in the middle (${f1(median(v))}), over 5 % in ${f0(pct(a.filter((q) => q > 5).length, a.length))} %, over 10 % in ${f0(pct(a.filter((q) => q > 10).length, a.length))} (${f0(v.length * STEP_S)} s)` : "-"; };
  console.log(`${name.padEnd(34)} n ${rows.length}, ${f0(S.n * STEP_S)} s of voice | of now ${f1(pct(S.live, S.n))} % | missing: ${CAUSES.map((c, i) => `${c} ${f1(pct(S.why[i], S.n))}`).join(", ")} | of now without ${Object.entries(S.off).map(([q, n]) => `"${q}" ${f1(pct(n, S.n))}`).join(", ")}, without all four ${f1(pct(S.none, S.n))} %`);
  if (S.shown.length + S.kept.flat().length) console.log(`${"".padEnd(34)} shown: ${off(S.shown)}${RULES.map((c, i) => (S.kept[i].length * STEP_S >= 5 ? ` | withheld, ${c}: ${off(S.kept[i])}` : "")).join("")}`);
}
const place = (raw, posts, from) => { const o = read(raw, posts, new Uint8Array(raw.length / WIDE).fill(1)); return median([...o.u].filter((_, k) => o.now[k] && k * STEP_S >= from)); };
console.log(`one step = ${f1(U_PERCENT)} %; the network's limit: shown under ${f1(100 * PAGE.show)} %, gone over ${f1(100 * PAGE.hide)} % of stated error; loudness ${OWN_VOICE.belowDb} dB, relearned after ${OWN_VOICE.relearnS} s`);
const files = (dir, id) => path.join(dir, `${id}.f32`);

if (args.what === "scenes") {
  const R = streams(args.rules, "reading"), rows = JSON.parse(readFileSync(path.join(args.out, "scene.0.json"), "utf8")).map((r) => ({ ...r, posts: JSON.parse(readFileSync(path.join(args.out, "posts", `${r.id}.json`), "utf8")), raw: sound(files(args.raws, r.id)) }));
  const voiced = (t) => { const v = Uint8Array.from(t); let last = -99; for (let k = 0; k < t.length; k++) { if (t[k]) { if (k - last <= 10) v.fill(1, last, k); last = k; } } return v; }; // (gaps under .2 s are speech)
  for (const r of rows) r.voice = voiced(r.truth);
  for (const voice of ["deep", "light"]) for (const r of rows.filter((q) => q.id !== "soft-light")) tell(`${r.id}, ${voice}`, [{ ...r, place: null, parts: r.parts.filter((p) => p.voice === voice).map((p) => ({ ...p, from: 0 })) }]);
  for (const r of rows.filter((q) => q.id !== "soft-light")) for (const who of new Set(r.parts.map((p) => p.person))) tell(`  ${who}, light`, [{ ...r, place: null, parts: r.parts.filter((p) => p.voice === "light" && p.person === who) }]);
  const soft = rows.find((r) => r.id === "soft-light"); for (const p of soft.parts) { const q = R.find((o) => String(o.speaker).replace("dev", "") === p.name.replace("light-", "")); tell(`${p.name} (${p.sex})`, [{ ...soft, place: q ? place(sound(files(args.own, q.id)), q.posts, 2) : null, parts: [{ ...p, percent: 0, from: p.a + 2 }] }]); }
}
if (args.what === "quiet") { const R = streams(args.rules, "reading,quiet"); for (const down of [10, 14, 18]) for (const [w, x] of SEXES) tell(`${w}, ${down} dB softer`, R.filter((r) => r.set === "quiet" && r.down === down && r.sex === x).map((r) => { const own = R.find((o) => o.set === "reading" && o.speaker === r.speaker), a = sound(files(args.own, own.id)), b = sound(files(args.own, r.id)), n = own.posts.net.length, raw = new Float32Array(a.length + b.length); raw.set(a); raw.set(b, a.length); for (let i = a.length; i < raw.length; i += WIDE) raw[i] += n; const posts = {}; for (const k of ["vad", "p", "net"]) if (own.posts[k] && r.posts[k]) posts[k] = [...own.posts[k], ...r.posts[k]]; const T = raw.length / WIDE, voice = Uint8Array.from({ length: T }, (_, k) => (posts.p[raw[WIDE * k]] >= 0.55 ? 1 : 0)), at = n * CHUNK_S; return { sex: x, raw, posts, voice, place: place(a, own.posts, 2), parts: [{ a: at, b: at + r.sec, percent: 0, from: at + 2 }] }; })); }
if (args.what === "bench") {
  const get = (dir, id) => { const { row, ...posts } = JSON.parse(readFileSync(path.join(dir, `${id.replaceAll("~", "_")}.posts.json`), "utf8")); return { posts, raw: sound(files(dir, id.replaceAll("~", "_"))) }; }, places = new Map();
  const ref = (r) => { if (!places.has(r.ref)) { const [set, id] = r.ref.split("/"), q = get(set === "steady" ? args.steady : args.raws, id); places.set(r.ref, place(q.raw, q.posts, r.ref_from_s)); } return places.get(r.ref); };
  for (const set of ["switches", "light"]) {
    const fd = openSync(path.join(args.bench, `${set}.voice.u8`), "r"), rows = JSON.parse(readFileSync(path.join(args.bench, `${set}.json`), "utf8")).map((r) => { const n = Math.floor(r.n / 320), voice = new Uint8Array(n); readSync(fd, voice, 0, n, r.gstart); const end = (n * 320) / 16000; return { ...r, ...get(args.raws, r.id), voice, place: ref(r), parts: r.steps.map(([a, percent], i) => ({ a, b: r.steps[i + 1]?.[0] ?? end, percent, from: a + 2 })) }; }); closeSync(fd);
    if (set === "switches") for (const kind of ["same", "opposite", "light"]) for (const [w, x] of SEXES) for (const [part, q] of [["low", 0], ["high", 1]]) tell(`${kind}, ${w}, ${part} turns`, rows.filter((r) => r.kind === kind && r.sex === x).map((r) => ({ ...r, parts: r.parts.filter((_, i) => i % 2 === q) })));
    else for (const kind of ["A", "A+air", "B"]) for (const cond of ["plain", "light12", "light6", "light0", "light-6"]) for (const [w, x] of SEXES) { const Q = rows.filter((r) => r.kind === kind && r.cond === cond && r.sex === x); if (Q.length) tell(`${kind}, ${cond}, ${w}`, Q); }
  }
}
