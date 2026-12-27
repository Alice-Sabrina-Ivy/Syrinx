// take-focus-test.js — where the keyboard's focus goes when a pressed button goes with its screen (src/utils/takeFocus.js), and that App uses it so.
//
//   node tests/site/take-focus-test.js
import { readFileSync } from "node:fs";
import { createFocusMover } from "../../src/utils/takeFocus.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";
const { check, done } = makeChecker();

const body = {}, there = {}; let asked = [];
globalThis.document = { body, activeElement: body, querySelector: (s) => { asked.push(s); return there[s] ?? null; } };
const button = (name) => (there[name] = { name, focus() { document.activeElement = this; }, closest: (s) => (s === "button" ? there[name] : null) });
const field = { closest: () => null }, at = () => document.activeElement.name ?? "page", gone = () => { document.activeElement = body; };
const key = (target, k = "Enter", repeat = false) => { const e = { key: k, repeat, target, stopped: false, preventDefault() { this.stopped = true; } }; return e; };
const start = button("start"), record = button("record");

let m = createFocusMover(); m.keyDown(key(start)); m.pressed(); gone(); m.move("missing", "record");
check("a button pressed on the keyboard goes: the first one that is there takes its place", at() === "record"); m.settled();
gone(); m.move("start");
check("a screen that goes by itself (a lost microphone): the focus stays on the page", at() === "page");
for (const k of [" ", "a"]) m.keyDown(key(field, k)); m.move("start");
check("... also while a note is being typed", at() === "page");
m.pointerDown(); m.pressed(); m.move("record"); check("a press with the mouse or a finger: too, so that Space presses nothing", at() === "page"); m.settled();
m.keyDown(key(record)); m.pressed(); document.activeElement = there.start; m.move("record"); check("whatever has the focus keeps it", at() === "start");

const held = (target, k, repeat) => { const e = key(target, k, repeat); m.keyDown(e); return e.stopped; };
check("Enter held down: its repeats press no button, the first press does", held(start, "Enter", true) && !held(start, "Enter", false));
check("... in a field, and other keys, everything as it was", !held(field, "Enter", true) && !held(start, "Tab", true) && !held(start, " ", true));

const app = readFileSync(new URL("../../src/App.jsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
check("App: its outermost element hears every key and pointer", /<div className="h-dvh[^"]*" onKeyDownCapture=\{focusMover\.keyDown\} onPointerDownCapture=\{focusMover\.pointerDown\}>/.test(app));
check("App: Start, both ways out of the first question, Mic off and Cancel say that they were pressed", ["function requestStart() {", "function confirmDirection(next, { start: startListening = true } = {}) {", "function dismissDirection() {", "function micOff() {"].every((f) => app.includes(`${f}\n    focusMover.pressed();`))
  && app.includes("onMicOff={micOff}") && app.includes("onCancel={() => { focusMover.pressed(); cancelStart(); }}") && !/\btakeFocus\(/.test(app));
done();
