// mic-test.js — the user's turn (src/training/mic.js) with a made-up capture and a made-up pitch line: when it is over, and what is kept of it.
//
//   node tests/training/mic-test.js
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { setVoicePreviewCapture } from "../../src/voice-preview/bridge.js";
import { setPageSpeaking } from "../../src/training/speaking.js";
import { BEGUN_S, createEar, creakOf, listening, LONG_PAUSE_S, missing, PART, PAUSE_S, read, sentence, sentenceOver, SEVERAL_PAUSE_S, takeOf, VOICE_S } from "../../src/training/mic.js";
import { wrongTake } from "./contract-lib.js";
import { LATER, RATE, room } from "./room-lib.js";

const { check, done } = makeChecker(), near = (a, b, d) => Math.abs(a - b) <= d, tick = () => new Promise((ok) => { setTimeout(ok, 0); });
const SAID = [[0.5, null, false], [2.5, 200, true], [9, null, false]];

{ // a sentence
  const r = room(), t = sentence(), seen = []; t.subscribe(() => seen.push(t.getState()));
  r.run(SAID, 2.5 + PAUSE_S + 0.3); const take = await t.result;
  check("a sentence is over by itself after the pause", take.ended === "pause" && t.getState().phase === "over" && r.ports[0].closed && r.ports[0].gone, take?.ended);
  check("...as the contract wants it", !wrongTake(take), wrongTake(take));
  check("...its sound begins a little before the voice and ends a little after it", near(take.from, 0.52, 0.06) && near(take.to - take.from, 2, 0.06) && near(take.seconds, 3, 0.15) && take.audio.pcm[Math.round(take.from * RATE) + 2400] > 0.04, [take.from, take.to, take.seconds].join());
  check("...level, length and middle", near(take.levelDb, 20 * Math.log10(0.05), 0.5) && near(take.voicedS, 2.05, 0.15) && take.pts.every((p) => p.hz === 200) && take.creak < 0.02, [take.levelDb, take.voicedS, take.creak].join());
  check("live: waiting, voice, pause, over; about 20 states a second; the voice only grows", ["waiting", "voice", "pause", "over"].every((p) => seen.some((s) => s.phase === p)) && near(seen.length / 3.7, 20, 2) && seen.every((s, i) => !i || s.voicedS >= seen[i - 1].voicedS) && seen.some((s) => s.point?.hz === 200) && seen.every((s) => s.level >= 0 && s.level <= 1), seen.length);
}
{ // rests and short ones
  const inside = [[0.5, null, false], [2, 200, true], [2 + PAUSE_S - 0.15, null, false], [4, 200, true], [9, null, false]];
  let r = room(), t = sentence(); r.run(inside, 6); check("a shorter rest does not end it", near((await t.result).to, 0.52 + 3.5, 0.1));
  r = room(); t = sentence(); r.run([[0.5, null, false], [0.5 + VOICE_S / 2, 200, true], [9, null, false]], 0.5 + VOICE_S / 2 + LONG_PAUSE_S - 0.1); check("very little voice: the page waits longer", t.getState().phase !== "over");
  r.run([[9, null, false]], 0.4); check("...but not for ever", (await t.result).ended === "pause");
  r = room(); t = sentence({ maxS: 3 }); r.run([[2, null, false], [9, 200, true]], 5.2); const long = await t.result; check("the limit counts from the first voice", long.ended === "limit" && near(long.voicedS, 3, 0.1), long.voicedS);
  r = room(); t = sentence({ maxS: 3 }); r.run([[9, null, false]], 3.2); const none = await t.result; check("nothing said: over at the limit, nothing in it", none.ended === "limit" && none.voicedS === 0 && !none.pts.length && !wrongTake(none), wrongTake(none));
}
{ // three short things in one go, a long rest between them, and a first sound without voice ("See.")
  const rest = (LONG_PAUSE_S + SEVERAL_PAUSE_S) / 2, last = 1.4 + 2 * (rest + 0.3), three = [[0.7, null, false], [1.1, null, false, 0.02], [1.4, 200, true], [1.4 + rest, null, false], [1.7 + rest, 200, true], [last - 0.3, null, false], [last, 200, true], [99, null, false]];
  let r = room(), t = sentence({ voiceS: Infinity, maxS: 15 }); r.run(three, last + 1); const first = await t.result; check("as one sentence a long rest ends it after the first", first.ended === "pause" && near(first.voicedS, 0.35, 0.1), first.voicedS);
  r = room(); t = sentence({ voiceS: Infinity, restS: SEVERAL_PAUSE_S, maxS: 15 }); r.run(three, last + SEVERAL_PAUSE_S - 0.1); const still = t.getState().phase; r.run([[9, null, false]], 0.4); const all = await t.result;
  check("...as several things all three are kept, and it is over after the longer rest", still !== "over" && all.ended === "pause" && near(all.to - all.from, last - 1.1, 0.1) && !wrongTake(all), [still, all.to - all.from, wrongTake(all)].join());
  const x = all.audio.pcm, begins = x.findIndex((v) => v > 0.01) / RATE; check("...with the whole first sound, which has no voice", near(all.from - begins, 0.4, 0.05) && begins > 0.05, [all.from, begins].join());
}
{ // fewer words are asked for: less voice is a whole one; and a pitch line that says nothing at all
  const few = [[0.5, null, false], [0.5 + 0.75 * VOICE_S, 200, true], [9, null, false]], upTo = 0.5 + 0.75 * VOICE_S + PAUSE_S + 0.2;
  let r = room(), t = sentence(); r.run(few, upTo); const whole = t.getState().phase; t.cancel(); r = room(); t = sentence({ voiceS: VOICE_S / 2 }); r.run(few, upTo); check("only the first words are asked for: over after the usual pause", whole !== "over" && (await t.result).ended === "pause", whole);
  r = room(); t = sentence({ maxS: 3 }); r.run(SAID, 4, { tap: false }); const still = t.getState().phase; r.run(SAID, 1.2, { tap: false }); check("no word from the pitch line: over a little after the limit all the same", still !== "over" && (await t.result).ended === "limit" && !wrongTake(await t.result), still);
}
{ // a cough before the sentence
  const over = 0.5 + 0.5 + LONG_PAUSE_S, cough = [[0.5, null, false], [1, 320, true], [over + 0.5, null, false]], after = [[0.3, null, false, 0.02], [2.3, 200, true], [9, null, false]], begunS = BEGUN_S;
  let r = room(), t = sentence(); r.run(cough, over + 0.5); check("a cough ends a turn that is not told to forgive one", (await t.result).ended === "pause");
  r = room(); t = sentence({ begunS }); const seen = []; t.subscribe(() => seen.push(t.getState())); r.run(cough, over + 0.5); const s = t.getState();
  check("a cough and a long rest: forgotten, and the page listens as at the beginning", s.phase === "waiting" && s.forgot && s.voicedS === 0 && !s.pts.length && !s.point && near(s.seconds, 0.4, 0.15) && !seen.some((x) => x.phase === "over") && !seen[0].forgot, JSON.stringify({ ...s, pts: s.pts.length }));
  r.run(after, 2.3 + PAUSE_S + 0.2); const take = await t.result, begins = take.audio.pcm.findIndex((v) => v > 0.01) / RATE;
  check("...the sentence after it is a whole take, without the cough, from its first sound without voice on", take.ended === "pause" && !wrongTake(take) && near(take.voicedS, 2, 0.15) && take.pts.every((p) => p.hz === 200) && near(take.seconds, 3, 0.2) && near(take.from - begins, 0.3, 0.06) && near(seen.at(-1).pts[0].t, s.seconds + 0.3, 0.05), [wrongTake(take), take.voicedS, take.seconds, take.from, begins, seen.at(-1).pts[0].t].join());
  r = room(); t = sentence({ begunS }); r.run(cough, over + 0.5); r.run(cough, over + 0.5); const second = await t.result; check("a second one in the same turn is answered: who is hardly heard has to be told", second.ended === "pause" && near(second.voicedS, 0.5, 0.1), second.voicedS);
  r = room(); t = sentence({ begunS }); r.run(cough, over + 0.5); t.done(); const back = await t.result;
  check("Done, with nothing after it: it was no noise, and comes back whole", back.ended === "done" && near(back.voicedS, 0.5, 0.1) && back.pts.length > 30 && back.pts.every((p) => p.hz === 320) && near(back.from, 0.52, 0.06) && !wrongTake(back), [wrongTake(back), back.voicedS, back.pts.length, back.from].join());
  r = room(); t = sentence({ begunS }); r.run(cough, over + 0.5); r.run(after, 1.8, { act: [[1.7, () => t.done()]] }); const cut = await t.result; check("...with something after it: that", cut.ended === "done" && near(cut.voicedS, 1.4, 0.15) && cut.pts.every((p) => p.hz === 200), cut.voicedS);
  const part = async (s) => { r = room(); t = sentence({ begunS }); r.run([[0.5, null, false], [0.5 + s, 200, true], [9, null, false]], 0.5 + s + LONG_PAUSE_S + 0.3); const { forgot, phase } = t.getState(); t.cancel(); return forgot ? "noise" : phase; };
  check("a noise has under .86 s of voice, a part of the sentence more: over, so that the page can ask", await part(0.75) === "noise" && await part(0.8) === "over", [await part(0.75), await part(0.8)].join()); // (.075 s more are heard: the pitch comes .09 s behind)
  r = room(); t = sentence({ begunS, maxS: 4 }); r.run(cough, over + 0.5); r.run([[9, null, false]], 3.4); const still = t.getState().phase; r.run([[9, null, false]], 0.5); const end = await t.result; check("...and nothing any more: over at the limit, counted from there", still === "waiting" && end.ended === "limit" && end.voicedS === 0, [still, end.ended].join());
  r = room(); t = sentence({ begunS }); r.run([[0.5, null, false], [0.8, 200, true]], 0.8, { act: [[0.75, () => t.done()]] }); check("Done is Done, however short", (await t.result).voicedS > 0.2);
}
{ // ...its edges: a late pitch line, a first sound without voice across the letting go, a little voice before Done, the longest time, and nothing kept afterwards
  const over = 0.5 + 0.5 + LONG_PAUSE_S + 0.1, begunS = BEGUN_S, then = (from, voice) => [[0.5, null, false], [1, 320, true], [from, null, false], [voice, null, false, 0.02], [voice + 2, 200, true], [99, null, false]];
  let r = room(), t = sentence({ begunS }); r.run(then(over + 0.05, over + 0.05), over + 4, { late: 10 }); const late = await t.result; check("the pitch line is .25 s behind: the sentence that begins as the noise is let go has all its voice", near(late.voicedS, 2.075, 0.03) && late.pts.every((p) => p.hz === 200), late.voicedS);
  r = room(); t = sentence({ begunS }); r.run(then(over - 0.25, over + 0.15), over + 4); const s = await t.result, begins = s.audio.pcm.findIndex((v) => v > 0.01) / RATE; check("...and its first sound without voice, which began before", near(s.from - begins, 0.4, 0.06) && near(s.voicedS, 2, 0.1), [s.from, begins].join());
  const few = async (first, second) => { r = room(); t = sentence({ begunS }); r.run([[0.5, null, false], [0.5 + first, 320, true], [4, null, false], [4 + second, 200, true], [99, null, false]], 4 + second + 0.3); t.done(); const take = await t.result; return [take.voicedS, take.pts[0]?.hz, take.seconds]; };
  const [a, b] = [await few(0.7, 0.2), await few(0.7, 0.75)]; check("Done after hardly anything more: what was let go; after more than that: this", near(a[0], 0.75, 0.1) && a[1] === 320 && a[2] < 2 && near(b[0], 0.8, 0.1) && b[1] === 200, JSON.stringify([a, b]));
  r = room(); t = sentence({ begunS }); r.run([[0.5, null, false], [1.2, 320, true], [4, null, false], [99, 200, true]], 4.1, { late: 12 }); t.done(); r.run([[99, null, false]], 0.1); const back = await t.result; check("...without the rest between them, however late the pitch line is", back.seconds < 2 && back.pts.every((p) => p.hz === 320), back.seconds);
  r = room(); t = sentence({ begunS, maxS: 4 }); r.run(Array.from({ length: 12 }, (_, i) => [0.5 * (i + 1) + 0.1 * (i % 2), i % 2 ? 200 : null, i % 2 === 1]).flatMap(([at, hz, heard]) => (heard ? [[at - 0.1, null, false], [at, hz, true]] : [])), 6); const long = await t.result; check("over at the longest time: nothing is let go", long.ended === "limit" && long.voicedS > 0.3 && long.voicedS < begunS, [long.ended, long.voicedS].join());
  setFlagsFromString("--expose_gc"); const gc = runInNewContext("gc"), sounds = []; r = room(); t = sentence({ begunS }); r.run(then(9, 9), over + 0.5, { sent: (x) => sounds.push(new globalThis.WeakRef(x)) }); const there = () => sounds.filter((w) => w.deref()).length; await tick(); gc(); const before = there(); t.cancel(); await tick(); gc();
  check("a turn that is over holds no sound, not even what was let go", before > 40 && there() <= 1 && t.getState().phase === "over", [sounds.length, before, there()].join());
}
{ // what a turn has brought, and how the next one listens
  const t = (voicedS, ended = "pause") => ({ voicedS, ended }), few = { least: 0.6, voiceS: VOICE_S / 2 }, soft = { least: PART * 1, voiceS: VOICE_S };
  check("too little voice, or the microphone went: unheard, Done or not", [t(0.4), t(0.4, "done"), t(0, "limit"), t(3, "lost")].every((x) => missing(x, null) === "unheard"));
  check("a part is asked for once, a whole one never", missing(t(1.5), null) === "part" && missing(t(1.5), "part") === null && missing(t(1.5), "unheard") === "part" && missing(t(1.95), null) === null && missing(t(1.5, "limit"), null) === null);
  check("...so little that it may be a noise is never the sentence, but for Done", ["pause", "limit"].every((how) => [null, "part", "unheard"].every((why) => missing(t(0.8, how), why) === "part")) && missing(t(0.8, "done"), "part") === null);
  check("...only the first words, or a voice of which little is heard: never more than is asked for", missing(t(0.61), null, few) === null && missing(t(0.55), null, few) === "part" && missing(t(0.55), "part", few) === null && missing(t(0.8), null, soft) === null);
  check("a noise is let go until the page has asked again", listening(null).begunS === BEGUN_S && !listening("part").begunS && !listening("unheard").begunS && near(listening(null, few).begunS, BEGUN_S / 2, 1e-9) && listening(null, soft).begunS === 0.75 && listening(null, few).voiceS === few.voiceS);
}
{ // somebody else, softer, goes on talking
  const hops = Array.from({ length: 240 }, (_, k) => { const t = (k + 1) / 40, me = t > 0.5 && t <= 2.5; return { t, voice: t > 0.5, db: me ? -30 - 8 * (k % 9 === 0) : -46, values: t > 0.5 ? [{ t: t - 0.0125, hz: me ? 200 : 110, regular: true }] : [] }; });
  const listen = (softer) => { const ear = createEar({ maxS: 30, over: sentenceOver, softer }), at = hops.find((h) => ear.hear(h))?.t ?? null; return { ear, at }; }, chunks = hops.map(({ t, db }) => ({ x: new Float32Array(400).fill(10 ** (db / 20)), from: t - 1 / 40, to: t }));
  const alone = listen(12), all = listen(Infinity); check("a softer voice behind the user's keeps no sentence open", near(alone.at, 2.5 + PAUSE_S, 0.1) && all.at === null && near(alone.ear.voicedS, 2, 0.1), [alone.at, all.at, alone.ear.voicedS].join());
  const kept = (softer) => { const { ear } = listen(Infinity), t = takeOf(chunks, ear, 16000, "done", { softer }); return [t, new Set(t.pts.filter((p) => !p.out).map((p) => p.hz))]; }, [mine, mineHz] = kept(12), [, both] = kept(Infinity);
  check("...and is in the line, but not in what the number is made of", mine.pts.filter((p) => p.hz === 110 && !p.out).length <= 3 && mineHz.has(200) && both.size === 2 && mine.pts.some((p) => p.hz === 110 && p.out), [...mineHz].join());
}
{ // lines, one after the other, in one recording
  const voices = [2.4, 2, 2.6], said = (from, s, hz = 150) => [[from, null, false], [from + s, hz, true]], SILENT = [99, null, false], listen = (parts, seconds, taps = []) => { const r = room(), t = read({ voices }), seen = []; t.subscribe(() => { const { line, phase } = t.getState(); if (line !== seen.at(-1)?.line || phase === "over") seen.push({ line, phase, at: t.getState().seconds }); }); r.run(parts, seconds, { act: taps.map((s) => [s, () => t.next()]) }); return { t, seen }; };
  const all = listen([...said(0.5, 2.4), ...said(4.2, 2), ...said(7.6, 2.6), SILENT], 11.8), take = await all.t.result;
  check("the next line comes 1.1 s after the last voice; after the last one the turn is over by itself", all.seen.map((s) => s.line).join() === "0,1,2,2" && near(all.seen[1].at, 2.9 + PAUSE_S + 0.09, 0.08) && near(all.seen[2].at, 6.2 + PAUSE_S + 0.09, 0.08) && take.ended === "pause", JSON.stringify(all.seen));
  { const late = listen([...said(0.5, 1.2), ...said(3.2, 1.2), ...said(5.8, 2), ...said(9.2, 1.3), ...said(12, 1.3), SILENT], 15), l = late.seen, t = await late.t.result; check("a long breath inside a line: the line stays, and so does the last one", near(l[1].at, 4.4 + PAUSE_S + 0.09, 0.08) && l[2].line === 2 && l.at(-1).phase === "over" && near(l.at(-1).at, 13.3 + PAUSE_S + 0.09, 0.08) && near(t.voicedS, 7.1, 0.3), JSON.stringify([t.voicedS, l])); }
  { const half = listen([...said(0.5, 1.2), SILENT], 5); check("half a line: the next one after 2 s", near(half.seen[1]?.at, 1.7 + LONG_PAUSE_S + 0.09, 0.08), JSON.stringify(half.seen)); half.t.cancel(); }
  { const end = listen([...said(0.5, 2.4), ...said(4.2, 2), ...said(7.6, 0.7), SILENT], 14); check("a cough before the last line does not end the turn", end.t.getState().line === 2 && end.t.getState().phase !== "over", JSON.stringify(end.seen)); check("...and the page knows how long nobody has been heard", near(end.t.getState().quietS, 14 - 8.3, 0.2), end.t.getState().quietS); end.t.cancel(); }
  { const nobody = listen([SILENT], 9); check("...from the beginning, too", near(nobody.t.getState().quietS, 9, 0.2) && nobody.t.getState().voicedS === 0, nobody.t.getState().quietS); nobody.t.cancel(); }
  check("...one recording of them all", near(take.voicedS, 7.2, 0.15) && near(take.to - take.from, 9.7, 0.1) && !wrongTake(take), [take.voicedS, take.to - take.from, wrongTake(take)].join());
  const cough = listen([...said(0.5, 0.5), SILENT], 6); check("a cough brings no other line, however long the rest", cough.t.getState().line === 0 && cough.t.getState().phase !== "over", JSON.stringify(cough.seen)); cough.t.cancel();
  const comma = listen([...said(0.5, 1.2), ...said(2.4, 1.2), SILENT], 3.5); check("...nor does a comma", comma.t.getState().line === 0); comma.t.cancel();
  const hand = listen([...said(0.5, 1), SILENT], 5, [1.2, 3, 4]), after = await hand.t.result; check("by hand: at once, in the middle of a line too; after the last one it is done", hand.seen.map((s) => s.line).join() === "0,1,2,2" && after.ended === "done", JSON.stringify(hand.seen));
  const fast = listen([...said(0.5, 2.4), ...said(3.3, 2), SILENT], 6.8); check("who reads on without a rest is waited for: one step then, and nothing lost", fast.t.getState().line === 1 && near(fast.t.getState().voicedS, 4.5, 0.15), JSON.stringify(fast.seen)); fast.t.done(); check("...Done ends it anywhere", (await fast.t.result).ended === "done");
}
{ // Done, cancel, a second turn, the microphone goes
  let r = room(), t = sentence(); r.run([[0.5, null, false], [9, 200, true]], 1.5, { act: [[1.4, () => t.done()]] }); const cut = await t.result;
  check("Done in the middle of a word: the pitch of the last sound still comes", cut.ended === "done" && near(cut.to - cut.from, 0.88, 0.06) && !wrongTake(cut), [cut.from, cut.to, wrongTake(cut)].join());
  r = room(); t = sentence(); r.run(SAID, 1, {}); t.cancel(); check("cancelled: nothing", await t.result === null && r.ports[0].closed);
  r = room(); const first = sentence(), second = sentence(); check("a new turn cancels the one before", await first.result === null && second.getState().phase === "waiting" && r.ports[0].closed && !r.ports[1].closed);
  r.run(SAID, 1.5); setVoicePreviewCapture(null); const lost = await second.result; check("the microphone goes: what there was", lost.ended === "lost" && lost.pts.length > 50 && !wrongTake(lost), wrongTake(lost));
  const without = sentence(); check("no microphone: null", await without.result === null && without.getState().phase === "over");
}
{ // the page's own voice, and voices without a pitch
  let r = room(), t = sentence(); setPageSpeaking(true); const spoke = Date.now();
  r.run([[9, 300, true, 0.3]], 1, { sentAt: () => spoke }); setPageSpeaking(false);
  r.run(SAID, 4); const take = await t.result; check("what the page plays is not the user's", take.pts.every((p) => p.hz === 200) && take.audio.pcm.every((v) => v < 0.2) && near(take.voicedS, 2.05, 0.15));
  r = room(); t = sentence(); r.run([[0.5, null, false], [2.5, null, true], [9, null, false]], 4); const breath = await t.result; check("a voice without any pitch was heard, and cannot be read", breath.voicedS > 1.8 && breath.pts.length === 0 && breath.creak === 1 && breath.levelDb > -30, [breath.voicedS, breath.pts.length, breath.creak, breath.levelDb].join());
  r = room(); t = sentence(); r.run(SAID, 4, { uneven: (s) => s > 1.5 }); check("uneven beats count as unreadable", near((await t.result).creak, 0.5, 0.05));
}
{ // holes
  const hops = (gap, voice) => Array.from({ length: 40 }, (_, k) => { const t = (k + 1) / 40, out = t > 0.4 && t <= 0.4 + gap + 1e-9; return { t, voice: !out || voice, values: out ? [] : [{ t: t - 0.02, hz: 100, regular: true }, { t: t - 0.0075, hz: 100, regular: true }] }; });
  const coarse = (l) => l.map((h) => ({ ...h, values: h.values.slice(0, 1) })), all = [0.3, 0.2].map((gap) => [creakOf(hops(gap, true)), creakOf(coarse(hops(gap, true)))]); check("...as much of it with the earlier detector's one value for two", all.every(([a, b]) => near(a, b, 0.03)) && creakOf(coarse(hops(0.1, true))) === 0, all.join(" | "));
  check("a hole in the voice counts, a consonant and a rest do not", creakOf(hops(0.3, true)) > 0.25 && creakOf(hops(0.1, true)) === 0 && creakOf(hops(0.3, false)) === 0, [creakOf(hops(0.3, true)), creakOf(hops(0.1, true)), creakOf(hops(0.3, false))].join());
}
await tick(); done();
