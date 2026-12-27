// own-voice-test.js — src/audio/ownVoice.js: a voice much softer than the user ever speaks is not theirs; the user's own usual voice always is, also after a laugh; a "no" ends by itself.
import { createOwnVoice, createOwnVoiceFeed, OWN_VOICE } from "../../src/audio/ownVoice.js";

let failed = 0;
const check = (name, ok, got) => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || got === undefined ? "" : ` (got ${JSON.stringify(got)})`}`); if (!ok) failed++; };
const RULE = OWN_VOICE ?? { belowDb: 8, memoryS: 120, share: 0.15, trustS: 10, longestS: 12 };
/** parts 0.3 s apart; words of 0.4 s with 0.1 s between and a breath of 0.4 s after every fifth, loudness going up and down by 3 dB; [[dB, seconds], ...], dB null = silence -> answers of voiced hops per part */
function play(parts, rule = RULE) {
  const v = createOwnVoice(rule); let t = 0, k = 0;
  return parts.map(([db, sec]) => { const a = []; t += 0.3; for (let i = 0; i < sec * 40; i++) { k++; t += 0.025; const at = k % 116, voiced = at < 100 && at % 20 < 16, own = v.push(t, db === null ? -80 : voiced ? db + 3 * Math.sin(2.1 * k) : db - 25, voiced && db !== null); if (voiced && db !== null) a.push(own); } return a; });
}
const share = (a, x) => a.filter((y) => y === x).length / a.length, no = (a) => a.filter((x) => x === false).length * 0.025, USER = [-30, 20];

{
  const [user, other, again] = play([USER, [-50, 5], [-30, 5]]);
  check("the user counts from the first moment", share(user, true) === 1);
  check("a voice 20 dB softer is refused after 0.15 s", other.slice(6).every((a) => a === false), other.slice(0, 12));
  check("the user is taken back at once", again.slice(1).every((a) => a === true), again.slice(0, 6));
  check("2 dB inside the limit is still the user", no(play([USER, [-30 - RULE.belowDb + 2, 10]])[1]) === 0);
  check("louder is always the user", no(play([[-40, 20], [-15, 10]])[1]) === 0);
}
for (const x of [2, 8, 12, 20]) check(`the usual voice after ${x} s at +14 dB (a laugh, excited talk)`, no(play([USER, [-16, x], USER])[2]) === 0);
for (const x of [4, 8, 12]) check(`the usual voice after a loud start of ${x} s`, no(play([[-16, x], [-30, 10]])[1]) === 0);
{
  const sum = (a) => a.reduce((s, x) => s + no(x), 0);
  for (const [a, b] of [[8, 8], [40, 10]]) {
    const softs = play([USER, ...Array.from({ length: 8 }, () => [[-30, a], [-46, b]]).flat()]).slice(1).filter((_, i) => i % 2);
    check(`a soft and a loud voice in turn, ${a} and ${b} s: ${RULE.longestS} s refused in all, never again after`, sum(softs) > RULE.longestS - 0.5 && sum(softs) <= RULE.longestS && no(softs.at(-1)) === 0, softs.map(no));
  }
  const gone = play([[-30, 60], [-55, 60]])[1];
  check("a \"no\" ends after longestS of voice, for good", no(gone) > RULE.longestS - 0.5 && no(gone) <= RULE.longestS && gone.at(-1) === true, no(gone));
  const long = play([[-30, 160], [-55, 60], [-30, 30], [-55, 10]]); check("also when the user was heard for minutes before", no(long[1]) <= RULE.longestS && no(long[3]) === 0, long.map(no));
  check("a laugh, then a video: refused all the same", share(play([USER, [-16, 8], [-52, 10]])[2], false) > 0.95);
}
{
  const [, video, , again] = play([USER, [-50, 5], USER, [-50, 5]]);
  check("the first moments of a refused word teach nothing", no(video) > 3 && no(again) > 3, [no(video), no(again)]);
  check("six minutes later the old loudness is forgotten", no(play([USER, [null, 360], [-46, 10]])[2]) === 0);
  const first = play([[-50, 20], USER, [-50, 5]]); check("a video that ran first counts, and still does while it is remembered", no(first[1]) === 0 && no(first[2]) === 0, first.map(no));
}
{
  const v = createOwnVoice(RULE); for (let i = 0; i < 600; i++) v.push(i * 0.025, -30, true);
  check("without a voice the last answer stays", v.push(15.1, -80, false) === true);
  for (let i = 0; i < 40; i++) v.push(16 + i * 0.025, -60, true); check("also a no", v.push(17.1, -80, false) === false);
  const was = v.reference(); v.push(17.2, NaN, true); v.push(17.3, -Infinity, true); check("a level that is no number changes nothing", v.reference() === was);
  check("a clock that begins again: a new session", v.push(0, -60, true) === true && v.reference() === null);
  check("no rule: no answer, ever", share(play([USER, [-60, 10]], null)[1], null) === 1);
  check("the shipped rule is complete or absent", OWN_VOICE === null || ["belowDb", "memoryS", "share", "trustS", "longestS"].every((k) => OWN_VOICE[k] > 0), OWN_VOICE);
}
{ // messages as the pitch worker posts them: contextTime = end of the chunk levelDb describes; a network's values lie further back
  const f = createOwnVoiceFeed(RULE), say = (k, db, hz, hidden, detector = "net") => f.message({ detector, contextTime: k * 0.025, levelDb: db, line: [{ t: k * 0.025 - 0.04, hz }, { t: k * 0.025 - 0.0275, hz }] }, hidden);
  let own; for (let k = 1; k <= 600; k++) own = say(k, -30, 120); check("feed: the user", own === true);
  own = say(601, -60, 120); const next = say(602, -60, 120); check("feed: a value has its own sound's loudness, not the newest chunk's", own === true && next === true);
  for (let k = 620; k <= 640; k++) own = say(k, -60, 120); check("feed: another voice", own === false);
  f.reset(); for (let k = 1; k <= 600; k++) say(k, -30, 120, true); for (let k = 620; k <= 640; k++) own = say(k, -60, 120); check("feed: what the voice gate hides teaches nothing", own === true);
  check("feed: messages without a line or a time", f.message({ detector: "net", contextTime: 16.1, levelDb: -30 }) === true && f.message({ detector: "net", levelDb: -30, line: [] }) === null);
  f.reset(); const ac = new Set(); for (let k = 1; k <= 800; k++) ac.add(say(k, k > 600 ? -60 : -30, 120, false, "ac")).add(f.message({ contextTime: k * 0.025, levelDb: -30, pitch: 120 }));
  check("feed: no answer on the autocorrelation detector's line", ac.size === 1 && ac.has(null), [...ac]);
}
console.log(failed ? `\n${failed} FAILED` : "\nall passed"); process.exit(failed ? 1 : 0);
