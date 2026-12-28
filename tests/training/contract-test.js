// contract-test.js — the modules of Training that others build on have what src/training/contract.js promises, and so have the made-up takes
// and answers of the other tests (made-up.js), which no file of the page may use.
//
//   node tests/training/contract-test.js
import { readdirSync, readFileSync } from "node:fs";
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { KEYS } from "../../src/training/contract.js";
import * as judge from "../../src/training/judge.js";
import * as mic from "../../src/training/mic.js";
import { player } from "../../src/training/player.js";
import * as shaper from "../../src/training/shaper.js";
import { EXAMPLES, example, fake, fakeTake, fakeTurn, fakeVersion } from "./made-up.js";
import { wrongFinding, wrongTake, wrongVersion } from "./contract-lib.js";

const { check, done } = makeChecker(), are = (m, names) => names.filter((n) => typeof m[n] !== "function").join();
check("the microphone, the shaper, the player and the judge have their functions", !are(mic, ["talk", "sentence", "cancel"]) && !are(shaper, ["prepare", "versions", "dispose"]) && !are(player, ["subscribe", "getState", "unlock", "play", "stop", "close"]) && !are(judge, [...Object.keys(KEYS), "onceMore", "everyday"]));
check("every key of the judge has an example with its numbers", Object.keys(KEYS).every((fn) => Object.keys(EXAMPLES[fn]).sort().join() === [...KEYS[fn]].sort().join() && KEYS[fn].every((k) => !wrongFinding(fn, example(fn, k)))));

{
  const takes = [fakeTake(), fakeTake({ voicedS: 20 }), Object.assign(fake, { hz: 230, creak: 0.4 }) && fakeTake(), Object.assign(fake, { hz: 70, creak: 0 }) && fakeTake(), Object.assign(fake, { heard: false }) && fakeTake({ ended: "limit" })];
  check("made-up takes: usual, long, high and creaky, low, silent", takes.every((t) => !wrongTake(t)), takes.map(wrongTake).join(" | ")); Object.assign(fake, { hz: 118, creak: 0.08, heard: true });
  check("...the long one is as long as asked for, the creaky one says so", Math.abs(takes[1].voicedS - 20) < 0.1 && takes[2].creak === 0.4 && takes[2].pts.length < 0.75 * takes[2].voicedS / 0.0125 && takes[4].voicedS === 0);
  const steps = [{ st: 0, pct: 0 }, { st: 2, pct: 8 }, { st: -3, pct: -16 }];
  check("made-up versions", steps.every((s) => !wrongVersion(fakeVersion(takes[0], s), takes[0], s)), steps.map((s) => wrongVersion(fakeVersion(takes[0], s), takes[0], s)).join(" | "));
}
{ // a turn, 40 times as fast
  fake.speed = 40; const end = async (o, act) => { const t = fakeTurn(o), seen = []; t.subscribe(() => seen.push(t.getState())); act?.(t); return { take: await t.result, seen, state: t.getState() }; };
  const whole = await end({ voicedS: 20, maxS: 60 }), limit = await end({ voicedS: 20, maxS: 6 }), stopped = await end({ voicedS: 20, maxS: 60 }, (t) => setTimeout(() => t.done(), 200)), gone = await end({ voicedS: 20, maxS: 60 }, (t) => setTimeout(() => t.cancel(), 100));
  check("a turn: live states, then its take", whole.seen.some((s) => s.phase === "voice" && s.point && s.level > 0.3) && whole.seen.every((s, i) => !i || s.voicedS >= whole.seen[i - 1].voicedS) && whole.state.phase === "over" && !wrongTake(whole.take) && whole.take.ended === "pause", wrongTake(whole.take));
  check("...at the limit, at Done, cancelled", limit.take.ended === "limit" && !wrongTake(limit.take) && stopped.take.ended === "done" && !wrongTake(stopped.take) && stopped.take.voicedS < 19 && gone.take === null, [limit, stopped].map((x) => wrongTake(x.take)).join(" | "));
  fake.speed = 1;
}
{
  const dir = new URL("../../src/", import.meta.url), using = readdirSync(dir, { recursive: true }).filter((f) => /\.jsx?$/.test(f) && /from "[^"]*(made-up|standIn)|STAND_IN/.test(readFileSync(new URL(f.replaceAll("\\", "/"), dir), "utf8")));
  check("nothing on the page is made up", using.length === 0, using.join());
}
done();
