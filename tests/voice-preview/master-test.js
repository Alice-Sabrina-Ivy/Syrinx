// master-test.js — the big slider of Voice Shaper (src/voice-preview/master.js), for every own pitch from 70 to 330 Hz and voices from very dark to very bright: from wherever pitch and resonance stand a press
// takes both into that side's target range together, evenly, and on inside, also on the way back over "You"; none of the two ever leaves it at the far end; the big thumb never leaps; whole ways as fixed values (worked out a second time by another program, from the rule's words
// and not from the JavaScript); an answer about where the voice lies that comes late; what was set by hand; dragging, which is pressing; and the Pitch slider, which has to reach as far as the big one goes.
// How often, for whom and against which limits: scripts/voice-preview/both-targets.mjs.
//
// Run: node tests/voice-preview/master-test.js
import { FAR, LARGEST, LEAP, SMALL, START, goalsOf, letGo, little, pressed, setTo, soundAt } from "../../src/voice-preview/master.js";
import { PITCH_BY, SOUND_BY, STEPS, endsOf, goalOn, pitchScale, soundGoalOn, stOf } from "../../src/voice-preview/sliders.js";

let bad = 0, n = 0;
/** miss: every case in which it is not so. */
const check = (name, miss, more = "") => { n++; if (miss.length) bad++; console.log(`  ${miss.length ? "FAIL" : "ok  "} ${name}${more ? ` (${more})` : ""}${miss.length ? `: ${miss.length} times, first ${JSON.stringify(miss[0])}` : ""}`); };
/** Where a voice lies by itself, as the worker says it (engine/place.js): 0 the typical man, 1 the typical woman; the scale is the network's, rounded. */
const SCALE = { menMedian: -0.0512, womenMedian: 0.0943, men: { q10: -0.1151, q90: 0.0045 }, women: { q10: 0.0316, q90: 0.1643 } }, STEP = Math.log(1.26) / 10, homeAt = (u) => (u === null ? null : { u, step: STEP / (SCALE.womenMedian - SCALE.menMedian), scale: SCALE });
/** A voice of that middle pitch, nothing changed; by: how far its 5th percentile lies below (rangeOf in sliders.js). */
const voiceAt = (own, u = null, by = 1.16) => { const hz = Math.round(own), { low, high } = endsOf(hz); return { own, hz, lowest: Math.max(low, Math.min(hz, Math.ceil(75 * by))), highest: high, home: homeAt(u), to: hz, k: 0, ...START }; };
const voices = []; for (let own = 70, i = 0; own <= 330; own *= 1.027, i++) for (const j of [0, 1 + (i % 8), 1 + ((i + 3) % 8), 1 + ((i + 5) % 8)]) voices.push(voiceAt(own, [null, -1.2, -0.45, -0.05, 0.3, 0.7, 1.05, 1.45, 2.3][j], [1.05, 1.16, 1.4][i % 3]));

const alike = (a, b) => a.to === b.to && a.k === b.k, spent = (x, side) => !Object.keys(pressed(x, side)).length, let1 = (x, which, held) => ({ ...x, ...letGo(x, which, held) }), drag = (x, m) => ({ ...x, ...setTo(x, "m", m) });
/** A press on a button, let go; x itself when there is no more. */
const press = (x, side, which = "m") => (spent(x, side) && which === "m" ? x : let1({ ...x, ...pressed(x, side, which) }, which, false)), times = (x, side, c, which) => { let y = x; for (let i = 0; i < c; i++) y = press(y, side, which); return y; };
/** All the presses to the end of that side: the voice before the first, and after each. */
const wayTo = (x, side) => { const way = [x]; while (way.length < 60 && !spent(way.at(-1), side)) way.push(press(way.at(-1), side)); return way; }, tell = (way) => way.map((x) => `${x.to}/${x.k}/${x.m}`).join(" ");
/** How different two settings are, in steps that people just hear (Gaudrain and Baskent 2018). */
const heard = (a, b) => Math.hypot((stOf(a) - stOf(b)) / 1.95, ((a.k - b.k) * STEP * 12) / Math.LN2 / 1.73);
/** Where a value stands in the green frame that the screen draws for that side: under 0 it is short of it, over 1 past its far end; null: there is no frame. */
const placeIn = (x, side) => { const dir = side > 0 ? "feminine" : "masculine", hz = goalOn(dir, x), k = soundGoalOn(dir, x.home), at = (g, v, f) => { if (!g) return null; const [near, far] = side > 0 ? [g.low, g.high] : [g.high, g.low]; return (f(v) - f(near)) / (f(far) - f(near)); }; return [at(hz, x.to, Math.log2), at(k, x.k, (v) => v)]; };
const own = (v) => ({ ...v, to: v.hz, k: 0, ...START }), id = (x) => [+x.own.toFixed(1), x.home?.u ?? null];

console.log("whole ways");
{
  // own Hz, where it lies, side: Hz/steps of the resonance/place of the thumb, press by press; the last three numbers: where it began, if something was set by hand. The lowest pitch at 87 Hz, or half the own one.
  const WAYS = [
    [118, -0.05, 1, "118/0/0 125/0/1 132/1/2 139/1/3 147/2/4 155/3/5 164/3/6 173/4/7 182/5/8 192/6/9 202/7/10"], [118, -0.05, -1, "118/0/0 115/0/-1 113/0/-2 110/0/-3 108/0/-4 105/0/-5 103/0/-6 100/0/-7 98/0/-8 96/0/-9 94/-1/-10"],
    [200, 1.05, -1, "200/0/0 189/-1/-1 178/-2/-2 169/-3/-3 159/-4/-4 150/-5/-5 141/-5/-6 132/-6/-7 124/-6/-8 117/-7/-9 110/-8/-10"], [200, 1.05, 1, "200/0/0 203/0/1 207/0/2 210/0/3 214/0/4 218/0/5 221/0/6 225/0/7 229/0/8 233/0/9 237/1/10"],
    [118, null, 1, "118/0/0 125/0/1 131/1/2 139/1/3 146/2/4 155/3/5 163/3/6 172/4/7 182/4/8 192/5/9 202/6/10"], [210, null, -1, "210/0/0 197/0/-1 185/-1/-2 174/-1/-3 163/-2/-4 153/-3/-5 144/-3/-6 135/-4/-7 127/-4/-8 119/-5/-9 111/-6/-10"],
    [185, 0, 1, "185/0/0 185/1/1 185/2/2 185/3/3 191/4/4 197/4/5 204/5/6 210/5/7 217/6/8 224/6/9 232/7/10"], [140, 0.95, 1, "140/0/0 146/0/1 152/0/2 159/0/3 166/0/4 173/0/5 180/0/6 188/1/7 196/1/8 204/1/9 213/2/10"],
    [150, 0.5, 1, "150/0/0 156/0/1 162/0/2 168/1/3 174/1/4 181/2/5 187/2/6 195/2/7 202/3/8 210/3/9 217/4/10"], [150, 0.5, -1, "150/0/0 148/-1/-1 141/-1/-2 136/-1/-3 130/-2/-4 125/-2/-5 119/-2/-6 114/-3/-7 110/-3/-8 105/-3/-9 101/-4/-10"],
    [240, 1.3, 1, "240/0/0 241/0/1 242/0/2 243/0/3 244/0/4 245/0/5 246/0/6 247/0/7 248/0/8 249/0/9 250/1/10"], [90, -0.4, -1, "90/0/0 89/0/-2 88/0/-5 87/0/-10"],
    [80, 0, 1, "80/0/0 87/0/1 95/0/2 103/1/3 112/1/4 122/2/5 132/2/6 144/3/7 157/3/8 169/4/9 180/7/10"],
  ], HAND = [
    // Brighter three times, then More feminine (the case reported on 2026-12-31): the resonance waits for the pitch
    [118, -0.05, 1, "118/3/0 125/3/1 132/3/2 139/3/3 147/3/4 155/3/5 164/3/6 173/4/7 182/5/8 192/6/9 202/7/10"],
    [118, -0.05, 1, "158/0/0 161/2/1 165/3/2 173/4/4 182/5/6 192/6/8 202/7/10"], [118, -0.05, 1, "125/3/5 133/3/5 141/3/5 150/3/5 160/3/6 170/4/7 180/5/8 191/6/9 202/7/10"],
    [118, -0.05, 1, "118/-3/0 124/-2/1 131/-1/2 138/0/3 146/1/4 154/2/5 162/3/6 171/4/7 181/5/8 191/6/9 202/7/10"], [118, -0.05, 1, "146/2/4 154/2/5 163/3/6 172/4/7 182/5/8 192/6/9 202/7/10"],
    [200, 1.05, -1, "200/-4/0 188/-4/-1 177/-4/-2 167/-4/-3 157/-4/-4 148/-5/-5 139/-5/-6 131/-6/-7 124/-7/-8 117/-7/-9 110/-8/-10"], [118, -0.05, -1, "147/9/4 147/7/4 147/5/4 147/3/4 140/2/3 132/1/2 125/0/1 118/0/0 115/0/-1 113/0/-2 110/0/-3 108/0/-4 105/0/-5 103/0/-6 100/0/-7 98/0/-8 96/0/-9 94/-1/-10"],
    [118, -0.05, 1, "230/9/3"], [118, -0.05, 1, "230/0/0 230/1/2 230/3/4 230/5/7 230/7/10"],
  ], is = ([hz, u, side, words]) => { const [to, k, m] = words.split(" ")[0].split("/").map(Number), way = tell(wayTo({ ...voiceAt(hz, u), lowest: Math.max(Math.round(hz / 2), Math.min(hz, 87)), to, k, m }, side)); return way === words ? [] : [[hz, u, side, way]]; };
  check("only the big buttons, thirteen ways", WAYS.flatMap(is)); check("from where a small slider or an earlier answer had left it, nine ways", HAND.flatMap(is));
}

console.log("into the range together, and on inside");
{
  const past = [], ahead = [], short = [], apart = [], against = [], silent = [], big = [], endless = [], wrong = [], still = [], stuck = [], leap = []; let all = 0, both = 0, same = 0, waits = 0;
  /** Everything that has to hold for the presses of a way, wherever it began. limit: just heard steps */
  function look(way, side, limit, name) {
    const v = way[0], start = placeIn(v, side), said = placeIn(own(v), side), [near] = goalsOf(v, side), far = side * v.m >= 0 && near.p - (side * stOf(v)) / 1.95 >= 0.5 && near.k - (side * v.k * STEP * 12) / Math.LN2 / 1.73 >= 0.5; let came = [null, null]; if (way.length >= 60) endless.push([...id(v), side, name]);
    for (let i = 1; i < way.length; i++) {
      const a = way[i - 1], b = way[i], p = placeIn(a, side), q = placeIn(b, side); all++; if (b.m === a.m) waits++;
      if (side * (b.to - a.to) < 0 || side * (b.k - a.k) < 0) against.push([...id(v), side, name, i]); if (alike(a, b)) silent.push([...id(v), side, name, i]); if (side * (b.m - a.m) < 0 || Math.abs(b.m) > FAR) wrong.push([...id(v), side, name, i, a.m, b.m]);
      if (heard(a, b) > limit) big.push([...id(v), side, name, i, +heard(a, b).toFixed(2)]);
      if (Math.abs(b.m - a.m) > LEAP && !alike(a, soundAt(a, a.m)) && !(alike(b, own(v)) && b.m === 0)) leap.push([...id(v), side, name, i, a.m, b.m]);
      for (const j of [0, 1]) if (q[j] !== null && q[j] > p[j] + 1e-9) {
        if (q[j] > Math.max(1, said[j]) + 1e-9) past.push([...id(v), side, name, i, j]); // (no press puts it there; a small slider may have)
        if (v.home && q[1 - j] !== null && q[1 - j] < -1e-9 && q[j] > Math.max(0.5, said[j]) + 1e-9 && (j === 0 ? Math.abs(b.k) < STEPS : b.to !== (side > 0 ? b.highest : b.lowest))) ahead.push([...id(v), side, name, i, j]);
      }
      for (const j of [0, 1]) if (came[j] === null && start[j] < -1e-9 && q[j] >= -1e-9) came[j] = i;
    }
    // does the resonance wait for longer than for one step's share of the presses until both are in, and one more? (.5: it may have come upon the line of nothing set by hand, and gone on along that)
    if (v.home && far && came[0] !== null && came[1] !== null) { const share = Math.max(...came) / Math.abs(way[came[1]].k - v.k); let run = 0; for (let i = 1; i <= came[1]; i++) { run = way[i].k === way[i - 1].k ? run + 1 : 0; if (run >= share + 1.5) { stuck.push([...id(v), side, name, tell(way.slice(0, i + 1))]); break; } } }
    const end = placeIn(way.at(-1), side); if (v.home && end.some((f, j) => f !== null && f < -1e-9 && (j === 0 || Math.abs(way.at(-1).k) < STEPS))) short.push([...id(v), side, name, end]);
    if (v.home && far && came[0] !== null && came[1] !== null) { both++; if (came[0] === came[1]) same++; if (Math.abs(came[0] - came[1]) > 1) apart.push([...id(v), side, name, came]); }
  }
  for (const v of voices) for (const side of [1, -1]) {
    const way = wayTo(v, side), usual = Math.max(0.6, ...way.slice(1).map((x, i) => heard(way[i], x)), ...wayTo(v, -side).slice(1).map((x, i, w) => heard(i ? w[i - 1] : v, x))) + 0.2; // (.2: whole steps and whole Hz; a step is .23)
    look(way, side, 1, "alone"); if (way.length > 1 && Math.abs(way.at(-1).m) !== FAR) still.push([...id(v), side, way.at(-1).m]);
    for (const m of [0, 3, 8, FAR, -6]) for (const [which, by] of [["to", -7], ["to", -2], ["to", 5], ["k", -6], ["k", -1], ["k", 4]]) look(wayTo(times(drag(v, side * m), Math.sign(by), Math.abs(by), which), side), side, usual, `${m} ${which}${by}`);
    for (const [which, by] of [["to", -1], ["to", 1], ["k", -1], ["k", 1]]) look(wayTo(press(v, by, which), side), side, usual, `one tap, ${which}${by}`); if (v.home) for (const c of [1, 2, 4]) look(wayTo({ ...times({ ...v, home: null }, side, c), home: v.home }, side), side, usual, `known after ${c}`);
  }
  check("no press takes pitch or resonance past the far end of its range", past, `${all} presses`); check("the one that is ahead waits: none goes on from the middle of its range while the other one is still short", ahead);
  check("both have a way to go that can be heard: they come in with the same press, or one apart", apart, `the very same in ${((100 * same) / both).toFixed(0)} % of ${both}`); check("there is no more of a side only when neither is short of a range that it can reach", short);
  check("never against its name", against); check("every press changes the Hz or the resonance", silent); check("none is a large one, wherever the two had been set to", big); check("every side has an end", endless);
  check("the resonance does not stand still for longer than its share, after one tap on a small slider or a late answer either", stuck); check("the big thumb goes three places at the most, but to You where that is what sounds; with nothing set by hand it stands where the sound is", leap);
  check("the thumb never goes the wrong way", wrong, `it stays with ${((100 * waits) / all).toFixed(0)} % of the presses`); check("... and is at its end when nothing was set by hand", still);
}

console.log("and back");
{
  const mid = [], back = [], other = [], home = [], turned = []; let turns = 0;
  for (const v of voices) for (const side of [1, -1]) {
    if (!alike(soundAt(v, 0), v) || Object.is(soundAt(v, 0).k, -0)) mid.push(id(v)); const way = wayTo(v, side); let x = way.at(-1);
    for (let i = way.length - 2; i >= 0; i--) { x = press(x, -side); if (!alike(x, way[i]) || x.m !== way[i].m) { back.push([...id(v), side, i, tell([x, way[i]])]); break; } }
    // ... and brings both into the range of the side that is pressed together, where the own voice lies in it
    if (v.home && placeIn(v, side).every((q) => q >= 0)) for (const [which, c] of [["to", 4], ["to", -4], ["k", 4], ["k", -4]]) {
      const s = times(times(v, -side, 7), Math.sign(c), Math.abs(c), which), way = wayTo(s, side), came = [0, 1].map((j) => way.findIndex((x) => placeIn(x, side)[j] >= -1e-9)); if (s.m === 0 || came.includes(0) || alike(s, soundAt(s, s.m))) continue;
      turns++; if (Math.abs(came[0] - came[1]) > 1) turned.push([...id(v), side, which, c, came, tell(way.slice(0, 14))]);
    }
    // after a small slider it leads over by the voice as it was said, too
    for (const [which, c] of [["to", 3], ["to", -3], ["k", 4], ["k", -4]]) { const s = times(times(v, side, 6), Math.sign(c), Math.abs(c), which), all = wayTo(s, -side), i = all.findIndex((y) => y.m * side <= 0); if (i < 0 || s.m === 0) continue; if (all.some((y) => y.m * side > LEAP && (side * (y.to - v.hz) < 0 || side * y.k < 0) && side * (s.to - v.hz) >= 0 && side * s.k >= 0)) home.push([...id(v), side, which, c, tell(all)]); if (all[i].m === 0 && side * (s.to - v.hz) >= 0 && side * s.k >= 0 && !alike(all[i], v)) other.push([...id(v), side, which, c, tell(all.slice(0, i + 1))]); }
  }
  check("the middle is exactly the voice as it was said", mid); check("as many presses back lead over the same places to it", back); check("after a small slider it brings both into that side's range with the same press or one apart, if the own voice lies there", turned.length > 0.05 * turns ? turned : turned.filter((x) => Math.abs(x[4][0] - x[4][1]) > 2), `all but ${turned.length} of ${turns} ways`); check("after a small slider: when one of the two goes over to the other side, the thumb is there, too, or only a press behind", home); check("... and in the middle it is the voice as it was said, if the small one had gone the same way", other);
}

console.log("an answer that comes late");
{
  const other = [], end = []; // (that nothing moves when it comes: session-test.js and the smoke script, on the page itself)
  for (const v of voices.filter((x) => x.home)) for (const side of [1, -1]) for (const c of [1, 4, 40]) {
    const x = { ...times({ ...v, home: null }, side, c), home: v.home };
    const last = wayTo(x, side).at(-1), aim = wayTo(v, side).at(-1), out = (a, b) => (side > 0 ? Math.max(a, b) : Math.min(a, b)); if (last.to !== out(aim.to, x.to) || last.k !== out(aim.k, x.k)) end.push([...id(v), side, c, tell([last, aim, x])]);
    const back = wayTo(x, -side); if (!alike(back.at(-1), wayTo(v, -side).at(-1)) && !(side * x.to < side * v.hz)) other.push([...id(v), side, c]);
  }
  check("the next presses lead to the same end as if it had been known from the start, but nothing goes back for it", end); check("... and so does the other side", other);
}

console.log("dragged");
{
  const place = [], jump = [], line = [], back = [], you = [], half = [], short = [];
  for (const v of voices) for (const side of [1, -1]) {
    let x = v; for (let m = side; Math.abs(m) <= FAR; m += side) { x = drag(x, m); if (x.m !== m || !alike(x, soundAt(v, m)) || !alike(drag(v, m), x)) place.push([...id(v), side, m]); } if (!wayTo(v, side).every((y) => alike(y, drag(v, y.m)))) line.push([...id(v), side]); if (!alike(drag(drag(x, -side * 7), side * 4), drag(v, side * 4))) back.push([...id(v), side]);
    for (const m of [0, 4, 9]) for (const [which, c] of [["to", -6], ["to", 5], ["k", 5], ["k", -5]]) {
      const s = times(drag(v, side * m), Math.sign(c), Math.abs(c), which), usual = Math.max(0.9, heard(v, wayTo(v, side).at(-1)) / FAR, heard(v, wayTo(v, -side).at(-1)) / FAR) + 0.2; let y = s;
      for (let i = s.m + side; Math.abs(i) <= FAR; i += side) { const z = drag(y, i); if (heard(y, z) > usual) jump.push([...id(v), side, m, which, c, i, tell([y, z])]); if (side * (z.to - y.to) < 0 || side * (z.k - y.k) < 0) half.push([...id(v), side, m, which, c, i]); y = z; }
      if (s.m === 0) { const all = drag(s, side * FAR), is = placeIn(all, side), last = wayTo(all, side).at(-1), end = placeIn(last, side); if (heard(s, last) < FAR * LARGEST - 0.3 && is.some((f, j) => f !== null && f < -1e-9 && end[j] >= -1e-9)) short.push([...id(v), side, which, c]); } const z = let1(drag(s, 0), "m", true); if (!alike(z, v) || z.m !== 0) you.push([...id(v), side, m, which, c]);
    }
  }
  check("place by place or at once: every place has its sound", place); check("... those of the presses", line); check("... away and back: the same", back); check("after a small slider: one place on is no jump", jump); check("... and from the middle to the end both come into their ranges, unless that is further than ten such places", short); check("... and never back", half); check("a finger lets go on You: the voice as it was said", you);
}

console.log("beside it");
{
  const x = { ...voiceAt(118, -0.05), to: 150, k: 3, m: 4 }; check("a press that comes by You takes nothing else with it", Object.keys(letGo({ ...x, m: 0 }, "m", false))); check("a small slider is let go: the big one stays", Object.keys(letGo(x, "to", true)).concat(Object.keys(letGo({ ...x, to: 118 }, "to", true))));
  check("... both back at the own voice, by finger or button: it is there, too", [true, false].filter((held) => letGo({ ...x, to: 118, k: 0 }, "k", held).m !== 0));
  // one function says where a button of each slider leads to, for the page and for what is made ahead
  check("a button of Pitch goes 10 Hz, one of Resonance a step, and neither moves another one", voices.flatMap((v) => [1, -1].filter((side) => JSON.stringify([pressed(v, side, "to"), pressed(v, side, "k"), setTo(v, "to", 99), setTo(v, "k", 2), setTo({ ...v, k: 2, part: 0.5 }, "k", 2)]) !== JSON.stringify([side > 0 || v.lowest < v.hz ? { to: Math.min(v.highest, Math.max(v.lowest, v.hz + side * PITCH_BY)) } : {}, { k: side * SOUND_BY, part: 0 }, { to: 99 }, { k: 2, part: 0 }, { k: 2 }]))));
  check("... at the ends there is no more", voices.filter((v) => !spentAt(v)).map(id)); function spentAt(v) { return [[{ to: v.highest }, 1, "to"], [{ to: v.lowest }, -1, "to"], [{ k: STEPS }, 1, "k"], [{ k: -STEPS }, -1, "k"]].every(([at, side, which]) => !Object.keys(pressed({ ...v, ...at }, side, which)).length); }
  const word = [[250, 0.95, 1, true], [90, -0.3, -1, true], [235, 1.3, 1, true], [250, 0.15, 1, false], [200, 0.95, 1, false], [118, -0.05, -1, false], [90, -0.3, 1, false], [250, 0.95, -1, false], [250, null, 1, true], [205, null, 1, false]]; check("a voice that is there already: the page says that all of it is only a small change", word.filter(([hz, u, side, is]) => little(voiceAt(hz, u), side) !== is).map((w) => w.slice(0, 3)));
  check("... of every way under 1.1 just heard steps, and of no other", voices.flatMap((v) => [1, -1].filter((side) => { const h = heard(v, wayTo(v, side).at(-1)); return Math.abs(h - SMALL) > 0.12 && little(v, side) !== h < SMALL; }).map((side) => [...id(v), side]))); check("... not when somebody has gone further by hand", little({ ...voiceAt(250, 0.95), to: 400 }, 1) ? [1] : []);
  const miss = [];
  for (let hz = 60; hz <= 330; hz++) { const s = pitchScale(hz), { low, high } = endsOf(hz), tick = (v) => Math.round((2 * s.at(v) - 1) * s.ticks), all = Array.from({ length: high - low + 1 }, (_, i) => low + i); if (s.at(hz) !== 0.5 || s.from(0) !== low || s.from(1) !== high || high !== Math.max(255, 2 * hz) || !Number.isInteger(s.ticks) || new Set(all.map(tick)).size !== all.length || !all.every((v) => v === all[0] || s.from((tick(v) / s.ticks + 1) / 2) === v)) miss.push(hz); }
  check("the Pitch slider goes to double, or to 255 Hz: the own pitch in the middle, every whole Hz has its place", miss);
  // voices that nobody has
  let a = 7; const rnd = () => (a = (a * 48271) % 2147483647) / 2147483647, odd = []; for (let i = 0; i < 3000; i++) { const v = voiceAt(45 + 500 * rnd(), rnd() < 0.2 ? null : -4 + 9 * rnd(), 0.8 + rnd()), f = { ...v, to: Math.round(v.lowest + rnd() * (v.highest - v.lowest)), k: Math.round(20 * rnd()) - 10, m: Math.round(20 * rnd()) - 10 }, side = rnd() < 0.5 ? 1 : -1, way = [...wayTo(f, side), drag(f, Math.round(20 * rnd()) - 10)]; if (way.length > 45 || way.some((y) => ![y.to, y.k, y.m].every(Number.isInteger) || y.to < v.lowest || y.to > v.highest || Math.abs(y.k) > STEPS || Math.abs(y.m) > FAR)) odd.push([...id(f), f.to, f.k, f.m, side]); } check("any numbers at all: whole values within the sliders, and an end", odd);
}
console.log(`\n${n - bad} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
