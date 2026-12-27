// mic-notice-test.js — the notice that quiet sounds are being cut out and its
// "How to fix" sheet (src/components/MicNotice.jsx): the reader's own system
// comes first, the notice is as tall as the title it stands in for, and it
// says nothing about the voice.
//
//   node tests/site/mic-notice-test.js

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "vite";
import { systemOf } from "../../src/utils/system.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS  ${name}`); } else { failed++; console.log(`  FAIL  ${name}${detail ? `  (${detail})` : ""}`); }
}
const src = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

console.log("which system");
const NAVS = {
  windows: [{ platform: "Win32", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0" }, { userAgentData: { platform: "Windows" }, userAgent: "" }],
  mac: [{ platform: "MacIntel", maxTouchPoints: 0, userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15" }],
  ios: [{ platform: "iPhone", maxTouchPoints: 5, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)" }, { platform: "MacIntel", maxTouchPoints: 5, userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" }],
  null: [{ platform: "Linux armv81", maxTouchPoints: 5, userAgent: "Mozilla/5.0 (Linux; Android 10; K) Chrome/143.0.0.0 Mobile" }, { platform: "Linux x86_64", userAgent: "Mozilla/5.0 (X11; Linux x86_64)" }, {}],
};
for (const [want, navs] of Object.entries(NAVS)) {
  check(`${want}: ${navs.length} browsers`, navs.every((n) => String(systemOf(n)) === want), navs.map((n) => systemOf(n)).join());
}

console.log("the notice and its sheet");
const [out] = [await build({
  configFile: false, publicDir: false, logLevel: "silent", root: fileURLToPath(new URL("../..", import.meta.url)),
  esbuild: { jsx: "automatic" }, build: { ssr: "src/components/MicNotice.jsx", write: false, minify: false, rollupOptions: { external: [/^react/] } },
})].flat();
// The external React is this file's own: a data: module can't resolve "react".
const code = out.output[0].code.replace(/from "(react[^"]*)"/g, (_, id) => `from ${JSON.stringify(import.meta.resolve(id))}`);
const { MicHelp, MicNotice } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
const on = (nav, f) => {
  const had = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { value: nav, configurable: true });
  try { return f(); } finally { Object.defineProperty(globalThis, "navigator", had); }
};
const help = (nav, cut = true) => on(nav, () => renderToStaticMarkup(createElement(MicHelp, { cut, onClose() {} })));
const cards = (html) => [...html.matchAll(/data-mic-help-card="(\w+)"/g)].map((m) => m[1]);
for (const id of ["windows", "mac", "ios"]) {
  const html = help(NAVS[id][0]), c = cards(html);
  check(`${id}: its own steps first, then the devices, the other systems folded`, c[0] === id && c.slice(1, 3).join() === "headset,webcam" && c.length === 5 && new Set(c).size === 5 && !/<details[^>]* open/.test(html), c.join());
}
{
  const html = help(NAVS.null[0]);
  check("another system: the devices first, the three systems folded under their names", cards(html).join() === "headset,webcam,windows,mac,ios" && /<summary[^>]*>Windows, Mac, iPhone and iPad</.test(html), cards(html).join());
}
check("the sheet's title stays true when it is over", [true, false].every((cut) => /<h2[^>]*>When quiet sounds are cut out</.test(help({}, cut))) && !/are being cut out/i.test(help({}, false)));
check("the sheet says whether it still happens", /data-mic-help-state="cut"/.test(help({})) && /data-mic-help-state="whole"/.test(help({}, false)));
const all = `${help(NAVS.windows[0])}${help({}, false)}${renderToStaticMarkup(createElement(MicNotice, { onHelp() {} }))}`.replace(/<[^>]+>/g, " ");
check("no address on the page, no word about gender", !/https?:|\b(wom[ae]n|m[ae]n|male|female|feminine|masculine)\b/i.test(all));

console.log("in the page");
const app = src("src/App.jsx"), header = app.slice(app.indexOf("<header"), app.indexOf("</header>"));
check("the notice stands in the header, on every tab, and is announced", /role="status">\s*\{micCutNow && <MicNotice/.test(header) && app.split("<MicNotice").length === 2);
check("... in the title's place; the page keeps its heading", /<h1 className=\{micCutNow \? "sr-only"/.test(header) && /\{!micCutNow && \(\s*<p/.test(header));
// Title 32 px (text-2xl) + 2 + 16 px (text-xs) = 50 px.
check("... as tall as the title: 50 px", /h-\[50px\]/.test(src("src/components/MicNotice.jsx")) && /text-2xl/.test(header) && /text-xs mt-0\.5/.test(header));
check("the page behind the sheet is inert", /const blocked = [^;]*showMicHelp/.test(app));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
