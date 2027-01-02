// model-host.mjs — a server on this computer that stands in for the model host, for the scripts that use the Voice Shaper tab in the built app (../../voice-preview-smoke.mjs, ../wait.mjs).
import https from "node:https";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { getCertificate } from "@vitejs/plugin-basic-ssl";
import { FIRERED_MODEL } from "../../../src/dsp/firered-vad.js";
import { DFN3_MODEL } from "../../../src/voice-preview/dfn3-model.js";
import { PITCH_NET } from "../../../src/pitch-net/model.js";
import { RESONANCE_NET } from "../../../src/resonance-net/model.js";
import { netFileUrl } from "../../../src/net-kernel/net-files.js";

const repo = path.resolve(import.meta.dirname, "../../..");
/** models: a folder with firered/ and dfn3/ (scripts/fetch-firered-model.mjs, fetch-dfn3-model.mjs), or "": then every other host is "not found". The two networks come from public/.
 *  place: the resonance network, "on" | "off" (not found) | "never" (no answer) -> { rules: for Chrome's command line, close } */
export async function modelHost({ models, port, place = "on" }) {
  if (!models) return { rules: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1"], close() {} };
  const pem = await getCertificate(path.join(repo, "build/voice-shaper-cert"), "stand-in", ["huggingface.co"]), files = {}, add = (dir, m) => { for (const f of m.files ?? []) files[`/${m.mirror}/resolve/${m.mirrorCommit}/${f.name}`] = path.join(models, dir, f.name); };
  add("firered", FIRERED_MODEL); add("dfn3", DFN3_MODEL);
  for (const m of [PITCH_NET, RESONANCE_NET]) files[new URL(netFileUrl(m)).pathname] = path.join(repo, "public", m.dir, m.name);
  const reads = new URL(netFileUrl(RESONANCE_NET)).pathname;
  const server = https.createServer({ key: pem, cert: pem }, (q, r) => {
    const at = q.url.split("?")[0], f = at === reads && place === "off" ? null : files[at], open = { "access-control-allow-origin": "*", "cache-control": "no-store" };
    if (at === reads && place === "never") return;
    if (!f || !existsSync(f)) { r.writeHead(404, open); r.end(); return; }
    const b = readFileSync(f); r.writeHead(200, { ...open, "content-type": "application/octet-stream", "content-length": b.length }); r.end(b);
  });
  await new Promise((ok, no) => { server.on("error", no); server.listen(port, "127.0.0.1", ok); });
  return { rules: [`--host-resolver-rules=MAP huggingface.co:443 127.0.0.1:${port}, MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1`, "--ignore-certificate-errors"], close: () => server.close() };
}
