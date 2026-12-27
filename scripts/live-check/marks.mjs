// marks.mjs — the exam's table: one run of a scene -> its scores (mark), all runs -> the lines of "Done means" with goal, women, men, pass or fail (table).
// Where a goal comes from is written beside it: PLAN = the build plan's "Done means" and "Final verification", P1-P4 = its pre-registrations, OWN = set
// here because the plan has no number (README.md lists them). Nothing in the app reads these numbers.
import { add, afterSwitch, afterVoice, drawnLine, falseLine, firstDrawn, median, offChart, quantile, range, runs, scorePart, share, shiftOf, st, swings, tally, together, warpAt, whenHeard } from "./score.mjs";

export const STEP_PERCENT = 14.6; // one unit of the resonance scale (typical man to typical woman) in percent of formant change (Hillenbrand); a page with another reader: run.mjs --step
export const MODEL_HOSTS = [/(^|\.)huggingface\.co$/, /(^|\.)hf\.co$/];
const OWN_HOSTS = [/(^|\.)(google|googleapis|gstatic|gvt1|google-analytics|googleusercontent|mozilla|firefox|mozaws)\.(com|net|org)$/]; // the browser's own errands; what the page itself asked is told apart
const LOCAL = /^(localhost|127\.0\.0\.1|)$/;

/** How late this page draws, from the scene with known glides. null: no glide was drawn. */
export function lateness(scene, data, wav) {
  const line = drawnLine(data.full.pitch, data.colors); if (!line) return null;
  return shiftOf(scene, line, whenHeard(data, wav, scene.rate).heard, scene.parts.filter((p) => p.tag === "glide"));
}
export const MOST_LATE_MS = 150; // a line may lie this much late and still be read as right in its shape; more is not made good

export function mark(scene, run, wav, late, step = STEP_PERCENT) {
  const { data } = run, H = whenHeard(data, wav, scene.rate), shift = Math.max(0, Math.min(MOST_LATE_MS, late ?? 0)), page = (i) => H.heard(i / 100) + shift;
  let line = drawnLine(data.full.pitch, data.colors); const none = !line; line ??= { at: () => null, nodes: [], low: 50, high: 400 }; const L = together(data, none ? null : line);
  const out = { id: scene.id, sex: scene.sex, lostMs: H.lostMs, pieces: H.pieces, parts: [], switches: [], turns: [], after: [], video: [] };
  const inPart = (p, wait = 0) => L.filter((l) => l.t >= H.heard(p.a + wait) && l.t < H.heard(p.b));
  scene.parts.forEach((p, k) => {
    const prev = scene.parts.slice(0, k).findLast((q) => q.voice), next = scene.parts[k + 1], r = { ...p };
    if (p.voice) {
      r.all = scorePart(scene, line, page, p); r.plain = scorePart(scene, line, page, p, (kind) => kind === 0); r.slow = scorePart(scene, line, page, p, (kind) => kind >= 1 && kind <= 3); r.doubled = scorePart(scene, line, page, p, (kind) => kind === 4);
      const talk = (l) => { const i = Math.round((l.t - H.heard(p.a)) / 10 + p.a * 100); for (let j = i - 30; j <= i + 30; j++) if (scene.truth[j] > 0) return true; return false; }, S = inPart(p).filter(talk), live = S.filter((l) => l.u !== null), late3 = live.filter((l) => l.t > H.heard(p.a) + 3000).map((l) => l.u);
      r.looks = S.length; r.live = live.length; r.waiting = S.filter((l) => l.status === "waiting" && l.t > H.heard(p.a) + 1000).length;
      r.wobble = late3.length >= 40 ? step * Math.sqrt(late3.reduce((s, u) => s + (u - late3.reduce((a, b) => a + b, 0) / late3.length) ** 2, 0) / late3.length) : null; r.swings = swings(late3); r.u = median(late3);
      r.apart = runs(inPart(p), (l) => { const v = [l.end, l.number, l.marker].filter((x) => x !== null); return v.length > 1 && st(Math.max(...v), Math.min(...v)) > 1; }); r.apartOf = inPart(p).filter((l) => [l.end, l.number, l.marker].filter((x) => x !== null).length > 1).length / 20;
      r.first = p.voice === "held" ? null : !none ? firstDrawn(scene, line, H.heard, shift, data, p) : Infinity;
      if (prev && prev.person === p.person && prev.voice !== p.voice && ["switch", "turn"].includes(p.tag)) (p.tag === "turn" ? out.turns : out.switches).push({ name: p.name, to: p.voice, sex: p.sex, person: p.person, ...afterSwitch(scene, line, H.heard, page, L, prev, p) });
      if (next && !next.voice && next.name === "silence") out.after.push({ name: p.name, sex: p.sex, ...afterVoice(scene, H.heard, L, data, line, p, next.b) });
      if (p.tag?.startsWith("over")) { // while both speak: the video's pitch instead of the user's
        const I = range(p).filter((i) => scene.truth[i] > 0 && scene.other[i] > 0 && Math.abs(st(scene.truth[i], scene.other[i])) > 3.4 && Math.abs(Math.abs(st(scene.truth[i], scene.other[i])) - 12) > 1.7); r.both = I.length; r.theirs = I.filter((i) => { const v = line.at(page(i)); return v && !v.grey && Math.abs(st(v.hz, scene.other[i])) < 1.65; }).length;
      }
    } else {
      r.false = falseLine(scene, line, page, p); const S = inPart(p, 1.5); r.looks = S.length; r.number = S.filter((l) => l.number !== null).length; r.live = S.filter((l) => l.u !== null).length;
      if (p.sound === "video") { const v = falseLine(scene, line, page, p, { which: (i) => scene.other[i] > 0 }); const T = inPart(p, 5.2); out.video.push({ level: +p.tag, sex: scene.sex, voicedS: v.s, on: v.on, grey: v.grey, looks: T.length, number: T.filter((l) => l.number !== null).length, live: T.filter((l) => l.u !== null).length, dome: T.filter((l) => l.dome !== null).length }); }
    }
    out.parts.push(r);
  });
  // the start mark of the resonance scale: how often it moves once it is there (its place in u, from the marker's own places)
  const warp = warpAt(data.dom), U = warp ? data.dom.map((d) => d.resonance?.start).filter((y) => y != null).map(warp.u) : []; out.start = U.length ? { moved: Math.max(...U) - Math.min(...U) } : null; out.markerOff = warp?.off ?? null;
  out.lines = Math.max(0, ...data.full.resonance.map((F) => new Set(F.lines.map((l) => data.colors[l.c])).size)); out.said = data.says[0]?.[1] ?? null; out.model = data.dom.at(-1)?.model ?? null; out.dome = data.dom.filter((d) => d.dome).length;
  out.errors = [...new Set([...data.errors, ...run.notes])]; out.left = run.left; out.load = run.load; out.bad = bad(scene, line, page, H, L);
  return out;
}

/** stretches of 3 s, worst first: wrong or missing where the voice is, drawn where it is not. */
function bad(scene, line, page, H, L) {
  const w = []; const B = scene.truth.map((t, i) => { const v = line.at(page(i)); return t > 0 ? (v && !v.grey ? (Math.abs(st(v.hz, t)) <= (scene.kind[i] ? 3.2 : 1.7) ? 0 : 1.3) : offChart(t, line) ? 0 : 1) : t === 0 ? (v && !v.grey ? 0.8 : 0) : 0; });
  for (let i = 0; i + 300 <= B.length; i += 100) w.push([B.slice(i, i + 300).reduce((s, x) => s + x, 0) / 300, i / 100]);
  w.sort((p, q) => q[0] - p[0]); const out = []; for (const [v, s] of w) if (v > 0.05 && out.every((o) => Math.abs(o.s - s) >= 8)) { out.push({ v, s, at: H.heard(s + 3) }); if (out.length === 3) break; } return out;
}

// ---------------------------------------------------------------- the table
const fmt = (v, unit) => (v === null || v === undefined || Number.isNaN(v) ? "–" : v === Infinity ? "never" : typeof v === "string" ? v : `${Math.abs(v) >= 100 || Number.isInteger(v) ? Math.round(v) : v.toFixed(unit === "s" ? 2 : 1)}${unit === "%" ? " %" : unit ? ` ${unit}` : ""}`);
export function table(marks, { late = null, cpu = null, hosts = {}, asked = {}, base = null } = {}) {
  const rows = [], parts = marks.flatMap((m) => m.parts.map((p) => ({ ...p, scene: m.id }))), voice = parts.filter((p) => p.voice), web = (p) => p.tag?.startsWith("webcam"), over = (p) => p.tag?.startsWith("over"), turn = (p) => p.tag === "turn", dry = voice.filter((p) => !web(p) && !over(p) && !turn(p) && p.voice !== "held" && !p.tag.startsWith("hum"));
  const each = (P, f) => ({ women: f(P.filter((p) => p.sex === "F")), men: f(P.filter((p) => p.sex === "M")), teachers: f(P.filter((p) => p.sex === "T")), all: f(P.filter((p) => p.sex === "-")) }), sum = (P, k) => P.reduce((t, p) => add(t, p[k]), tally());
  // v: { women, men, ... } of { v, n }; ok(v): does a value pass? Without a goal a line only reports.
  const line = (done, what, unit, goal, from, v, ok = null) => { const V = Object.values(v).filter((x) => x && x.v !== null && x.v !== undefined && !Number.isNaN(x.v)); rows.push({ done, what, unit, goal, from, ...v, pass: !ok || !V.length ? null : V.every((x) => ok(x.v)) }); };
  const pct = (P, k, which) => each(P, (Q) => { const t = sum(Q, k); return { v: t.n >= 50 ? share(t, which) : null, n: t.n }; }), rate = (P, k, which, most = 0.1) => each(P, (Q) => { const t = sum(Q, k); return { v: t.minutes > most ? t[which] / t.minutes : null, n: t.n }; });
  const at = (q, cut) => ({ ok: (v) => (cut > 0 ? v >= q : v <= q) }), least = (q) => at(q, 1).ok, most = (q) => at(q, -1).ok;

  const real = dry.filter((p) => p.tag === "real"), sim = dry.filter((p) => ["doubled", "fry"].includes(p.tag)), creaky = [...real, ...sim], plain = dry.filter((p) => ["plain", "clean", "switch", "then silence"].includes(p.tag)), D = "1 Deep and creaky voice";
  line(D, "right, real creak, doubled pulses", "%", "at least 60", "P1", pct(real, "doubled", "right"), least(60));
  line(D, "right, real creak, slow and irregular", "%", "at least 55", "P1", pct(real, "slow", "right"), least(55));
  line(D, "right, simulated creak, doubled", "%", "at least 75", "P1", pct(sim, "doubled", "right"), least(75));
  line(D, "right, simulated creak, slow fry", "%", "at least 65", "P1", pct(sim, "slow", "right"), least(65));
  line(D, "right, ordinary deep voice", "%", "at least 90", "PLAN", pct(plain.filter((p) => p.voice === "deep"), "all", "right"), least(90));
  line(D, "right, ordinary light voice", "%", "at least 90", "PLAN", pct(plain.filter((p) => p.voice === "light"), "all", "right"), least(90));
  line(D, "right, thin and soft light voice", "%", "at least 90", "PLAN", pct(dry.filter((p) => p.tag === "flute"), "all", "right"), least(90));
  const creak = (P, which, f = (t) => share(t, which)) => each(P, (Q) => { const t = add(sum(Q, "slow"), sum(Q, "doubled")); return { v: t.n >= 50 ? f(t) : null, n: t.n }; });
  line(D, "an octave low, creaky moments", "%", "at most 5", "PLAN", creak(creaky, "half"), most(5));
  line(D, "an octave low, ordinary voice", "%", "at most 5", "PLAN", pct(plain, "all", "half"), most(5));
  line(D, "an octave high, creaky moments", "%", null, "", creak(creaky, "double"));
  line(D, "elsewhere, creaky moments", "%", null, "", creak(creaky, "other"));
  const none = pct(plain, "all", "none"), noneC = creak(creaky, "none"); for (const k in noneC) if (noneC[k]) noneC[k].plain = none[k]?.v ?? null;
  line(D, "nothing drawn, ordinary voice", "%", null, "", none);
  line(D, "nothing drawn, creaky moments", "%", "at most 5 more than in ordinary voice", "OWN", noneC); { const V = Object.values(noneC).filter((x) => x.v !== null && x.plain !== null); rows.at(-1).pass = V.length ? V.every((x) => x.v <= x.plain + 5) : null; }
  line(D, "over 150 Hz while the voice is under 130", "s/min", "0", "PLAN", each([...creaky, ...plain], (Q) => { const t = sum(Q, "all"); return { v: t.overN > 300 ? (60 * t.over) / t.overN : null, n: t.overN }; }), most(0.1));
  line(D, "sudden drops and back, creaky voice", "/min", "at most 2", "P1", rate(creaky, "all", "drops"), most(2));
  line(D, "sudden drops and back, ordinary voice", "/min", "at most 2", "P1", rate(plain, "all", "drops"), most(2));
  line(D, "jumps the voice did not make, creaky / ordinary", "/min", null, "", mixText(rate(creaky, "all", "jumps"), rate(plain, "all", "jumps")));
  line(D, "holes, creaky / ordinary", "/min", null, "", mixText(rate(creaky, "all", "holes"), rate(plain, "all", "holes")));
  line(D, "right, cheap webcam: ordinary / creaky", "%", null, "", mixText(pct(voice.filter((p) => p.tag === "webcam plain"), "all", "right"), pct(voice.filter((p) => web(p) && p.voice === "creak"), "all", "right")));
  line(D, "right, held notes, steps and slides", "%", "at least 90", "PLAN", pct(voice.filter((p) => p.voice === "held"), "all", "right"), least(90));
  line(D, "right, hum under the voice", "%", null, "", pct(voice.filter((p) => p.tag?.startsWith("hum")), "all", "right"));
  line(D, "\"Waiting for voice\" while somebody speaks", "%", "0", "OWN", each(dry, (Q) => { const n = Q.reduce((s, p) => s + p.looks, 0); return { v: n ? (100 * Q.reduce((s, p) => s + p.waiting, 0)) / n : null, n }; }), most(1));

  const S = "2 Change of voice", W = marks.flatMap((m) => m.switches), sw = (f, g) => each(W, (Q) => { const v = Q.map(f).filter((x) => x !== null); return { v: v.length ? g(v) : null, n: v.length }; }), within = (s) => (v) => (100 * v.filter((x) => x <= s).length) / v.length, mid = (v) => { const s = [...v].sort((a, b) => a - b); return s[(s.length - 1) >> 1]; };
  line(S, "number right within 0.5 s", "%", "at least 90", "P4", sw((w) => w.number, within(0.5)), least(90));
  line(S, "number right after (middle / slowest)", "s", null, "", mixText(sw((w) => w.number, mid), sw((w) => w.number, (v) => Math.max(...v)), "s"));
  line(S, "line right after (middle / slowest)", "s", null, "", mixText(sw((w) => w.line, mid), sw((w) => w.line, (v) => Math.max(...v)), "s"));
  line(S, "resonance halfway after (middle)", "s", "at most 1.5", "PLAN", sw((w) => w.half, mid), most(1.5));
  line(S, "resonance halfway (slowest)", "s", null, "", sw((w) => w.half, (v) => Math.max(...v)));
  line(S, "guess no longer tells the old voice within 1.5 s", "%", "at least 80", "P4", sw((w) => w.dome, within(1.5)), least(80));
  line(S, "guess tells the old voice for (middle / longest)", "s", null, "", mixText(sw((w) => w.dome, mid), sw((w) => w.dome, (v) => Math.max(...v)), "s"));
  const F = dry.filter((p) => p.first !== null); line(S, "first point of the line after a pause (middle)", "s", "at most 0.2", "PLAN", each(F, (Q) => ({ v: Q.length ? mid(Q.map((p) => p.first)) : null, n: Q.length })), most(0.2));

  const TU = marks.flatMap((m) => m.turns), tv = voice.filter(turn);
  if (tv.length) {
    const X = "2b A deep doubled voice turns light and back", deep = tv.filter((p) => p.voice === "creak"), up = tv.filter((p) => p.voice === "light"), tu = (to, f, g) => each(TU.filter((w) => to === null || w.to === to), (Q) => { const v = Q.map(f); return { v: v.length ? g(v) : null, n: v.length }; }), far = (v) => Math.max(...v);
    line(X, "right, deep and doubled", "%", "at least 75", "P1", pct(deep, "doubled", "right"), least(75)); line(X, "an octave low, deep and doubled", "%", "at most 5", "PLAN", pct(deep, "doubled", "half"), most(5)); line(X, "an octave high, deep and doubled", "%", null, "", pct(deep, "doubled", "double"));
    line(X, "right, light voice", "%", "at least 90", "PLAN", pct(up, "all", "right"), least(90)); line(X, "sudden drops and back, deep and doubled", "/min", "at most 2", "P1", rate(deep, "all", "drops", 0.05), most(2)); line(X, "jumps the voice did not make, deep / light", "/min", null, "", mixText(rate(deep, "all", "jumps", 0.05), rate(up, "all", "jumps", 0.05)));
    line(X, "number right within 0.5 s of a turn", "%", "at least 90", "P4", tu(null, (w) => w.number, within(0.5)), least(90)); line(X, "number right after a turn (middle / slowest)", "s", null, "", mixText(tu(null, (w) => w.number, mid), tu(null, (w) => w.number, far), "s"));
    for (const [to, w] of [["creak", "deep"], ["light", "light"]]) line(X, `the line's tip right after a turn to ${w} (middle / slowest)`, "s", null, "", mixText(tu(to, (t) => t.tip, mid), tu(to, (t) => t.tip, far), "s"));
    line(X, "the line, 2 s later, right from (middle / slowest)", "s", null, "", mixText(tu(null, (w) => w.line, mid), tu(null, (w) => w.line, far), "s"));
  }

  const R = "3 Resonance", live = (P) => each(P, (Q) => { const n = Q.reduce((s, p) => s + p.looks, 0); return { v: n ? (100 * Q.reduce((s, p) => s + p.live, 0)) / n : null, n }; }), said = marks.map((m) => m.said).find(Boolean);
  const light = live(dry.filter((p) => p.voice === "light")); line(R, "live in the light voice", "%", "at least 50, or the page says why not", "PLAN", light, (v) => v >= 50 || !!said);
  line(R, "live in the deep voice", "%", null, "", live(dry.filter((p) => p.voice === "deep"))); line(R, "live in the creaky voice", "%", null, "", live(dry.filter((p) => p.voice === "creak")));
  const steady = dry.filter((p) => p.wobble !== null), wob = (P) => each(P, (Q) => ({ v: median(Q.map((p) => p.wobble)), n: Q.length }));
  line(R, "wobble in one light voice", "%", "at most 3", "PLAN", wob(steady.filter((p) => p.voice === "light")), most(3)); line(R, "wobble in one deep or creaky voice", "%", "at most 3", "PLAN", wob(steady.filter((p) => p.voice !== "light")), most(3));
  line(R, "swings there and back (over half of man to woman), light voice", "", "0", "PLAN", each(steady.filter((p) => p.voice === "light"), (Q) => ({ v: Q.length ? Q.reduce((s, p) => s + p.swings, 0) : null, n: Q.length })), most(0));
  const starts = marks.filter((m) => m.start && m.switches.length); line(R, "the start mark moves (most, of man to woman = 100)", "%", "0", "OWN", { all: { v: starts.length ? 100 * Math.max(...starts.map((m) => m.start.moved)) : null, n: starts.length } }, most(5));

  const O = "4 One line, one number"; line(O, "resonance lines in one graph", "", "1", "PLAN", { all: { v: Math.max(0, ...marks.map((m) => m.lines)), n: marks.length } }, (v) => v <= 1);
  const ap = (P) => each(P, (Q) => { const n = Q.reduce((s, p) => s + p.apartOf, 0); return { v: n > 5 ? (100 * Q.reduce((s, p) => s + p.apart.s, 0)) / n : null, n: Math.round(n) }; });
  line(O, "line end, number, marker over 1 semitone apart for over 0.5 s", "%", "0", "PLAN", ap(dry), most(1)); line(O, "the longest such time", "s", null, "", each(dry, (Q) => ({ v: Q.length ? Math.max(...Q.map((p) => p.apart.longest[1])) / 1000 : null, n: Q.length })));

  const Q5 = "5 Silence and other sounds", not = parts.filter((p) => !p.voice), quiet = (test) => { const P = not.filter(test), s = P.reduce((a, p) => a + p.false.s, 0); return { all: { v: s ? (60 * P.reduce((a, p) => a + p.false.on, 0)) / s : null, n: Math.round(s) } }; };
  line(Q5, "line drawn in a silent room", "s/min", "0", "PLAN", quiet((p) => p.sound === "room"), most(0.3)); for (const [k, w] of [["noise", "in noise (typing, knocks, cleaner, storm, dog)"], ["hum", "in hum"], ["music", "in music without singing"], ["whisper", "in whisper"]]) line(Q5, `line drawn ${w}`, "s/min", "0", "PLAN", quiet((p) => p.sound === k), most(1));
  const af = marks.flatMap((m) => m.after), a5 = (k) => { const v = af.map((a) => a[k]).filter((x) => x !== null); return { all: { v: v.length ? Math.max(...v) : null, n: v.length } }; };
  line(Q5, "after the voice: number at full strength", "s", "at most 1", "OWN", a5("number"), most(1)); line(Q5, "after the voice: its judging word", "s", "at most 1", "OWN", a5("word"), most(1)); line(Q5, "after the voice: resonance line goes on", "s", "at most 1", "OWN", a5("resonanceLine"), most(1));
  line(Q5, "after the voice: dimmed number / dimmed resonance marker", "s", null, "", { all: { v: af.length ? `${fmt(a5("numberAny").all.v, "s")} / ${fmt(a5("markerAny").all.v, "s")}` : null, n: af.length } }); line(Q5, "after the voice: the guess stays", "s", null, "", a5("dome"));
  const vid = marks.flatMap((m) => m.video), vs = (lv, f) => ({ women: f(vid.filter((v) => v.sex === "F" && v.level === lv)), men: f(vid.filter((v) => v.sex === "M" && v.level === lv)) }), sh = (k) => (V) => { const n = V.reduce((s, v) => s + v.voicedS, 0); return { v: n ? (100 * V.reduce((s, v) => s + v[k], 0)) / n : null, n: Math.round(n) }; }, lk = (k) => (V) => { const n = V.reduce((s, v) => s + v.looks, 0); return { v: n ? (100 * V.reduce((s, v) => s + v[k], 0)) / n : null, n }; };
  for (const lv of [-18, -14, -10]) line(Q5, `a video's voice drawn as the user's, ${lv} dB`, "%", lv === -18 ? "at most 10" : null, lv === -18 ? "P3" : "", vs(lv, sh("on")), lv === -18 ? most(10) : null);
  line(Q5, "a video alone, all levels: a number / resonance / a guess stands", "%", null, "", { women: join3(vid.filter((v) => v.sex === "F"), lk), men: join3(vid.filter((v) => v.sex === "M"), lk) });
  const ov = voice.filter(over); line(Q5, "speaking over a video: right", "%", null, "", pct(ov, "all", "right")); line(Q5, "speaking over a video: the video's pitch", "%", null, "", each(ov, (Q) => { const n = Q.reduce((s, p) => s + p.both, 0); return { v: n ? (100 * Q.reduce((s, p) => s + p.theirs, 0)) / n : null, n }; }));

  rows.push({ done: "6 The user says yes", what: "a live try with their own voice", unit: "", goal: "yes", from: "PLAN", all: { v: "only the user can tell", n: 0 }, pass: null });

  const Z = "7 The page itself", errors = [...new Set(marks.flatMap((m) => m.errors))], left = marks.flatMap((m) => m.left?.workers ?? []), foreign = [...new Set([...Object.keys(asked).filter((h) => !LOCAL.test(h) && !MODEL_HOSTS.some((r) => r.test(h))), ...Object.keys(hosts).filter((h) => !LOCAL.test(h) && ![...MODEL_HOSTS, ...OWN_HOSTS].some((r) => r.test(h)))])];
  const one = (v, n = marks.length) => ({ all: { v, n } }); line(Z, "errors", "", "0", "OWN", one(errors.length), most(0)); if (errors.length) rows.at(-1).list = errors.slice(0, 8);
  line(Z, "workers, microphone, sound still on after Mic off", "", "0", "OWN", one(left.length + marks.reduce((s, m) => s + (m.left?.tracks ?? 0) + (m.left?.contexts ?? 0), 0)), most(0)); line(Z, "other hosts than the models' asked", "", "0", "OWN", one(foreign.length), most(0)); if (foreign.length) rows.at(-1).list = foreign;
  line(Z, "the line lies late by", "ms", null, "", one(late, late === null ? 0 : 1));
  if (cpu) { const b = base?.cpu?.main; line(Z, "main thread, per second of sound", "ms", b ? `at most ${Math.round(1.15 * b)} (15 % over ${base.name})` : null, b ? "PLAN" : "", one(cpu.main, 1), b ? most(1.15 * b) : null); for (const [k, v] of Object.entries(cpu)) if (k !== "main" && k !== "busy") line(Z, `${k}, per second of sound`, "ms", null, "", one(v, 1)); }
  return rows;
}
function join3(V, lk) { const a = ["number", "live", "dome"].map((k) => lk(k)(V)); return { v: a[0].v === null ? null : a.map((x) => fmt(x.v, "")).join(" / "), n: a[0].n }; }
function mixText(a, b, unit = "") { const o = {}; for (const k in a) o[k] = a[k].v === null && b[k].v === null ? { v: null, n: a[k].n } : { v: `${fmt(a[k].v, unit)} / ${fmt(b[k].v, unit)}`.replaceAll(` ${unit} /`, " /"), n: a[k].n }; return o; }

export function markdown(rows, head) {
  const o = [...head, "", "| | what | goal | women | men | teachers | all | |", "|---|---|---|---|---|---|---|---|"]; let d = null; const c = (r, k) => (r[k] && r[k].v !== null && r[k].v !== undefined ? `${fmt(r[k].v, r.unit)} (${r[k].n})` : "");
  for (const r of rows) { o.push(`| ${r.done === d ? "" : `**${r.done}**`} | ${r.what} | ${r.goal ? `${r.goal}${r.from ? ` · ${r.from}` : ""}` : ""} | ${c(r, "women")} | ${c(r, "men")} | ${c(r, "teachers")} | ${c(r, "all")} | ${r.pass === null ? "" : r.pass ? "pass" : "**FAIL**"} |`); d = r.done; if (r.list) o.push(...r.list.map((l) => `| | ↳ ${l.replaceAll("|", "/").slice(0, 160)} | | | | | | |`)); }
  const P = rows.filter((r) => r.pass !== null); return [...o, "", `${P.filter((r) => r.pass).length} of ${P.length} goals met.`].join("\n");
}
export { fmt, quantile };
