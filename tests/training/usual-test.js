// usual-test.js — the sentence in the usual voice (src/training/usual.js): twice, a third time only where the two came out far apart, and never twice in one
// visit. With the real judge and the real screen.
//
//   node tests/training/usual-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { clearest, middle } from "../../src/training/judge.js";
import { saidUsual, TIMES } from "../../src/training/usual.js";
import { screen, take, wordsIn } from "./training-render-lib.js";

const { check, done } = makeChecker(), up = (st, hz = 118) => take(hz * 2 ** (st / 12)), hidden = (st) => ({ ...up(st), creak: 0.9 });
/** Say these one after the other for as long as the page asks. -> what is kept, and how many were asked for */
function say(takes, kept = {}) { let n = 0; for (const t of takes) { if ((kept.usual?.length ?? 0) >= TIMES && kept.apart !== "asks") break; kept = { ...kept, ...saidUsual(kept, t) }; n++; } return { ...kept, n }; }
const third = up(0.4), low = up(0), high = up(5);

for (const by of [0, 2, 3, -3]) check(`two sentences ${by} semitones apart: enough`, ((k) => k.n === 2 && k.usual.length === 2 && !k.apart)(say([low, up(by), third])));
for (const by of [4, 6, -5]) check(`...${by} apart: once more`, ((k) => k.n === 3 && k.apart === "asked" && k.usual.length === 2)(say([low, up(by), third, third])));
check("the two nearest to each other count, in their order, and the later one stands there as \"Before\"", ((k) => k.usual[0] === low && k.usual[1] === third && clearest(k.usual) === third)(say([low, high, third])) && ((k) => k.usual[0] === low && k.usual[1] === third)(say([high, low, third])));
check("...the first two, when it was the third that lies elsewhere", ((k) => k.usual[0] === low && middle(k.usual[1]) - middle(low) > 3.5)(say([low, up(4), up(12)])));
check("a third as far off as the others, or one that cannot be read: no fourth", [up(12), hidden(0)].every((t) => ((k) => k.n === 3 && k.usual.length === 2)(say([low, high, t, third]))));
check("one of the two cannot be read: nothing is asked", say([low, hidden(9)]).n === 2 && say([hidden(0), high]).n === 2);
{
  const once = say([low, high, third]), again = say([low, high, third], { ...once, usual: [] }); check("said again from the beginning in the same visit: it is not asked a second time", again.n === 2 && again.apart === "asked" && again.usual[1] === high);
}
{
  const kept = { usual: [low, high], apart: "asks" }, asks = wordsIn(screen("first", "feminine", "sentence", kept)).text, plain = wordsIn(screen("first", "feminine", "sentence", { usual: [low] })).text, back = wordsIn(screen("first", "feminine", "sentence", { usual: [low, third], apart: "asked" })).text;
  check("the screen: the third of three, with its reason", asks.startsWith("3 of 3") && asks.includes("Those two came out far apart in pitch. Once more, in your everyday voice.") && asks.includes("Your turn"), asks);
  check("...otherwise two, and nothing of it", plain.startsWith("2 of 2") && !plain.includes("far apart") && !back.includes("far apart") && back.includes("I have both."), `${plain} | ${back}`);
}
done();
