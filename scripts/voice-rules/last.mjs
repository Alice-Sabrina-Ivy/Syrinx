// last.mjs — the rules of measurements/last-fixes-prereg-2026-12-22.md on the pitch network's posts (sets.py, posts.mjs). Women and men apart.
//
//   node scripts/voice-rules/last.mjs --out=<dir> --rule=catching|colour|low [--only=shipped]
import { createPitchLevel } from "../../src/utils/pitchLevel.js";
import { createCatchingUp, READING_WINDOWS, CATCHING_UP } from "../../src/utils/catchingUp.js";
import { createOwnVoice, OWN_VOICE } from "../../src/audio/ownVoice.js";
import { args, hopLine, median, points, quantile, st, streams, truthAt } from "./lib.mjs";

const SEXES = [["women", "F"], ["men", "M"]], n1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "-"), n2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "-"), pct = (a, b) => 100 * a / b;
const load = (sets) => streams(args.out, sets).map((r) => ({ ...r, points: points(r, "net") }));

function catching() {
  const still = load("reading,styles,creak").filter((r) => r.group !== "made creak"), moving = load("same,two,teacher"), LIMIT = { reading: 2, styles: 3, creak: 10, said: 80 };
  // which of the line's values the earlier detector had a pitch for too, in the same message
  for (const r of [...still, ...moving]) { r.read = r.points.map((p) => r.posts.ac[Math.round(p.at / 25) - 1] > 0); const lv = createPitchLevel(); let l = null; r.level = r.points.map((p) => (l = lv.push(p.t, p.hz) ?? l)); }
  const voiced = (r, a, z) => { const v = []; for (let t = Math.ceil(a / 10) * 10; t < z; t += 10) { const hz = truthAt(r, t); if (hz) v.push(hz); } return v; };
  const switches = moving.flatMap((r) => r.turns.slice(1).map((t, i) => ({ r, at: 1000 * t.start, end: 1000 * t.end, group: r.group ?? r.set, sex: r.sex, size: st(median(voiced(r, 1000 * t.start, 1000 * t.end).slice(0, 150)), median(voiced(r, 1000 * r.turns[i].start, 1000 * r.turns[i].end).slice(-150))) }))).filter((s) => Number.isFinite(s.size));
  const rules = args.only === "shipped" ? [CATCHING_UP] : [5, 6, 7, 8].flatMap((semitones) => [0.5, 0.35, 0.25].map((share) => ({ semitones, share })));
  const scored = [];
  for (const [name, window] of Object.entries(READING_WINDOWS)) for (const rule of rules) {
    const run = (r) => { const c = createCatchingUp(window, rule); let was = false; return r.points.map((p, i) => (was = p.hz ? c.push(p.t, p.hz, r.level[i], r.read[i]) : was)); }, f = {};
    for (const set of ["reading", "styles", "creak"]) f[set] = SEXES.map(([, sex]) => { let n = 0, on = 0; for (const r of still.filter((r) => r.set === set && r.sex === sex)) run(r).forEach((x, i) => { if (r.points[i].hz) { n++; on += x; } }); return pct(on, n); });
    const runs = new Map(moving.map((r) => [r, run(r)]));
    const said = (S) => { const took = [], ms = []; for (const s of S) { const x = runs.get(s.r), P = s.r.points; let first = null, on = 0; for (let i = 1; i < P.length && P[i].at <= s.end; i++) if (P[i].at > s.at && x[i]) { first ??= P[i].at - s.at; on += P[i].at - P[i - 1].at; } took.push(first ?? Infinity); if (first !== null) ms.push(on); } return { n: S.length, share: pct(took.filter((t) => t <= 2000).length, S.length), first: median(took), on: median(ms), upper: quantile(ms, 0.75) }; };
    const pick = (group, sex, big = true) => switches.filter((s) => s.group === group && (!sex || s.sex === sex) && (big ? Math.abs(s.size) >= 9 : Math.abs(s.size) >= 5 && Math.abs(s.size) < 9));
    f.said = SEXES.map(([, sex]) => said(pick("same person", sex))); const ok = ["reading", "styles", "creak"].every((k) => Math.max(...f[k]) <= LIMIT[k]) && f.said.every((x) => x.share >= LIMIT.said);
    scored.push({ name, rule, ok, f, value: Math.min(...f.said.map((x) => x.share)) });
    console.log(`${ok ? "*" : " "} ${name.padEnd(9)} ${rule.semitones} st, share ${rule.share} | on in ${["reading", "styles", "creak"].map((k) => `${k} ${f[k].map(n1).join(" / ")}`).join(", ")} % | said within 2 s ${f.said.map((x) => `${n1(x.share)} (n ${x.n}, median ${n2(x.first / 1000)} s, on for ${n1(x.on / 1000)} s, upper quartile ${n1(x.upper / 1000)})`).join(" / ")}`);
    if (args.only) for (const g of [...new Set(switches.map((s) => s.group))]) for (const big of [true, false]) { const x = said(pick(g, null, big)); if (x.n) console.log(`      ${g}, ${big ? "9 semitones or more" : "5 to 9"}: ${n1(x.share)} % of ${x.n}, median ${n2(x.first / 1000)} s, on for ${n1(x.on / 1000)} s`); }
  }
  for (const [label, rows] of [["both windows", rules.map((rule) => { const x = scored.filter((s) => s.rule === rule); return { rule, ok: x.every((s) => s.ok), value: Math.min(...x.map((s) => s.value)) }; })], ...Object.keys(READING_WINDOWS).map((n) => [n, scored.filter((s) => s.name === n)])]) {
    const able = rows.filter((x) => x.ok), best = Math.max(...able.map((x) => x.value)), c = able.filter((x) => x.value >= best - 2).sort((a, b) => a.rule.share - b.rule.share || b.rule.semitones - a.rule.semitones)[0];
    console.log(`${label}: ${c ? JSON.stringify(c.rule) : "no rule keeps every limit"}`);
  }
}

/** The candidates of rule 3 (failed, never in the page): after `moments` answers "the user's" in a row the utterance stays the user's until a pause of gapS. */
function createKept(moments, gapS) {
  const v = createOwnVoice(OWN_VOICE); let kept = false, run = 0, heard = -Infinity;
  return { push(t, db, voice) { const a = v.push(t, db, voice); if (!voice) return a; if (t - heard > gapS + 1e-6) { kept = false; run = 0; } heard = t; run = a ? run + 1 : 0; kept ||= run >= moments; return kept || a; } };
}

function colour() {
  const hops = (r, db = 0) => { const pitch = hopLine(r.posts); return r.posts.level.map((_, k) => ({ db: r.posts.level[Math.max(0, k - 3)] + db, voice: pitch[k] > 0 && r.posts.vad[k] !== 0 })); }, readers = streams(args.out, "reading"), others = streams(args.out, "quiet");
  const today = () => createOwnVoice(OWN_VOICE), rules = args.only === "shipped" ? { today } : { today, ...Object.fromEntries([6, 12, 20].flatMap((k) => [0.25, 0.4].map((g) => [`${k} moments, ${g} s`, () => createKept(k, g)]))) };
  for (const [name, rule] of Object.entries(rules)) {
    const out = [];
    for (const [who, sex] of SEXES) {
      const R = readers.filter((r) => r.sex === sex), flips = [10, 12, 14, 16].map((d) => {
        let n = 0, voice = 0; for (const r of R) { const v = rule(); let t = 0, heard = -Infinity, was = null; [...hops(r).slice(0, 800), ...hops(r, -d).slice(800)].forEach((h, k) => { t += 0.025; const a = v.push(t, h.db, h.voice); if (k < 800 || !h.voice) return; voice++; if (t - heard <= 0.25 && was !== null && a !== was) n++; heard = t; was = a; }); }
        return n / (voice / 2400); });
      const through = [14, 18].map((d) => { const v = []; for (const r of R) for (const lag of [7, 23]) { const q = others.find((o) => o.down === d && o.speaker === readers[(readers.indexOf(r) + lag) % readers.length].speaker), o = rule(); let t = 0, n = 0, let_ = 0; for (const h of hops(r).slice(0, 800)) o.push(t += 0.025, h.db, h.voice); t += 0.5; for (const h of hops(q).slice(0, 480)) { const a = o.push(t += 0.025, h.db, h.voice); if (h.voice) { n++; let_ += a !== false; } } v.push(pct(let_, n)); } return `${n1(median(v))} (worst tenth ${n1(quantile(v, 0.9))})`; });
      out.push(`${who} changes of colour a minute of voice at -10, -12, -14, -16 dB: ${flips.map(n1).join(", ")}; another voice let through at -14, -18 dB: ${through.join(", ")} %`);
    }
    console.log(`${name.padEnd(20)} ${out.join(" | ")}`);
  }
}

/** How much of real speech lies near the lower end of the pitch charts. */
function low() {
  for (const set of ["reading", "styles", "creak", "talk", "practice"]) for (const [who, sex] of SEXES) {
    const V = load(set).filter((r) => r.sex === sex && r.group !== "made creak").flatMap((r) => r.points).filter((p) => p.hz);
    if (V.length) console.log(`${set.padEnd(8)} ${who.padEnd(6)} ${V.length} values | ${[50, 40, 35].map((hz) => `under ${hz} Hz ${n2(pct(V.filter((p) => p.hz < hz).length, V.length))} %`).join(", ")}`);
  }
}
({ catching, colour, low })[args.rule]();
