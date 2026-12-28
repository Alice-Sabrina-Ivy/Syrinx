// number.mjs — how much voice the sounds of a sentence foretell. The counter and its dictionary lie outside the repository (the tools of the phrase list) and are never shipped.
//   node scripts/training/whole-sentence/number.mjs --sounds=<sounds.mjs> --in=<texts.json: [text, ..]> --out=<numbers.json>
// -> { text: { syl, dict: s of voice, comma: the share of it before the first comma or null, unknown: words the dictionary does not know } }
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), { hear } = await import(pathToFileURL(resolve(arg.sounds)).href), out = {};
for (const text of JSON.parse(readFileSync(arg.in, "utf8"))) {
  const h = hear(text), at = text.replace(/[.,?!”"’\s]+$/, "").indexOf(","), first = at > 0 ? hear(text.slice(0, at + 1)).voiceS * 1 : null;
  out[text] = { syl: h.syl, dict: Math.round(1000 * h.voiceS) / 1000, comma: first === null ? null : Math.round((1000 * first) / h.voiceS) / 1000, unknown: h.unknown.length };
}
writeFileSync(arg.out, JSON.stringify(out)); console.log(Object.keys(out).length, "texts");
