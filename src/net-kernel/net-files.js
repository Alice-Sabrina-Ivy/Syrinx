// net-files.js — where a network's weight file comes from. A model is { key, mirror, mirrorCommit, dir, name, bytes, sha256 }:
// the project's Hugging Face mirror at mirrorCommit or, where that is null (a trial of other weights), the app's own copy under dir. Both ways the file goes
// through the voice detector's loader (ml/speech-detector.js): a good copy in Cache Storage first, else the network, always checked
// against the pinned sha256. One cache per model, because that loader drops every other entry of the cache it is given.
// A file that does not match may be an old or damaged copy in the browser's own HTTP cache, which a reload of the page does not replace
// while it is fresh: it is fetched once more past that cache.
import { loadVerifiedModel } from "../ml/speech-detector.js";
import { LOAD_LIMIT_MS } from "./net-kernel.js";

export const NET_CACHE_PREFIX = "syrinx-net-";

/** The reason for the page's words when a network could not be loaded: "reload" = the site no longer has this page's file, a newer version is there; else "load",
 *  the next start of the microphone asks again. */
export const loadFailure = (message) => (/\bHTTP 404\b/.test(message) ? "reload" : "load");

/** assetBase: the app's base URL (absolute, or a path on the page's own origin) */
export function netFileUrl(model, assetBase = "/") {
  if (model.mirrorCommit) return `https://huggingface.co/${model.mirror}/resolve/${model.mirrorCommit}/${model.name}`;
  const path = `${assetBase}${model.dir}${model.name}`, here = globalThis.location?.href;
  return here ? new URL(path, here).href : path; // Cache Storage compares absolute URLs
}

/** -> the file's bytes (ArrayBuffer); throws in words */
export async function loadNetFile(model, { assetBase, fetchFn = globalThis.fetch, cachesApi = globalThis.caches, limitMs = LOAD_LIMIT_MS } = {}) {
  const get = (cache) => loadVerifiedModel({
    url: netFileUrl(model, assetBase), sha256: model.sha256, cachesApi, cacheName: NET_CACHE_PREFIX + model.key,
    fetchFn: (url) => fetchFn(url, { cache, signal: AbortSignal.timeout(limitMs) }),
  });
  let got;
  try {
    got = await get("default").catch((err) => { if (/hash mismatch/.test(err?.message)) return get("reload"); throw err; });
  } catch (err) {
    // (that loader words its errors for the model it was written for)
    throw new Error(`${model.name}: ${String(err?.message || err).replace(/^speech detector model /, "")}`, { cause: err });
  }
  if (got.bytes.byteLength !== model.bytes) throw new Error(`${model.name}: ${got.bytes.byteLength} bytes, expected ${model.bytes}`);
  return got.bytes;
}
