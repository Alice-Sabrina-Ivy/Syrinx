// webmLength.js — Chrome and Firefox record WebM as a live stream: without its length and without a table of its places. Chrome finds both when it is
// asked (audioLength.js), Firefox never does: "Infinity", and it cannot be wound. The file given to the player gets the two; what is saved stays.
const ID = { head: 0x1a45dfa3, segment: 0x18538067, seekHead: 0x114d9b74, info: 0x1549a966, cues: 0x1c53bb6b, cluster: 0x1f43b675, time: 0xe7, group: 0xa0, block: 0xa1, simpleBlock: 0xa3, duration: 0x4489, empty: 0xec };

/** The element at a place: { id, at, from, to } (from..to: what is in it; to is Infinity when the recorder left its size open). */
function element(b, at) {
  const idLength = Math.clz32(b[at]) - 23, s = at + idLength, length = Math.clz32(b[s]) - 23;
  if (!(idLength <= 4 && length <= 8)) return null;
  let id = 0, size = b[s] & (0xff >> length), open = size === 0xff >> length;
  for (let i = at; i < s; i++) id = id * 256 + b[i];
  for (let i = 1; i < length; i++) { size = size * 256 + b[s + i]; open &&= b[s + i] === 0xff; }
  return { id, at, from: s + length, to: open ? Infinity : s + length + size };
}
const number = (b, { from, to }) => b.subarray(from, to).reduce((n, x) => n * 256 + x, 0);
/** A whole element with its size in 8 bytes. */
function made(id, ...parts) {
  const size = parts.reduce((n, p) => n + p.length, 0), out = new Uint8Array(12 + size), v = new DataView(out.buffer);
  v.setUint32(0, id); v.setUint32(4, 0x01000000); v.setUint32(8, size);
  let at = 12; for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** -> the parts of the same recording with length and places, or null: not such a file, or it has them. */
export function withLength(buffer) {
  const b = new Uint8Array(buffer), head = element(b, 0), segment = head?.id === ID.head && element(b, head.to);
  if (!segment || segment.id !== ID.segment) return null;
  const clusters = [], kept = []; let info = null, track = 1, last = 0, before = 0;
  for (let at = segment.from; at < b.length;) {
    const e = element(b, at);
    if (!e) break;
    if (e.id === ID.cluster || e.id === ID.group) { // go on inside
      if (e.id === ID.cluster) clusters.push({ at, time: 0 });
      at = e.from; continue;
    }
    if (e.to > b.length) break; // cut off
    if (e.id === ID.cues) return null;
    if (e.id === ID.info) info = e;
    else if (!clusters.length) { if (e.id !== ID.seekHead && e.id !== ID.empty) kept.push(b.subarray(at, e.to)); }
    else if (e.id === ID.time) clusters.at(-1).time = number(b, e);
    else if (e.id === ID.simpleBlock || e.id === ID.block) {
      track = b[e.from] & 0x7f; before = last;
      last = clusters.at(-1).time + ((b[e.from + 1] << 24) >> 16 | b[e.from + 2]);
    }
    at = e.to;
  }
  if (!info || !clusters.length) return null;

  const inInfo = [];
  for (let at = info.from; at < info.to;) { const e = element(b, at); if (!e) return null; if (e.id !== ID.duration) inInfo.push(b.subarray(at, e.to)); at = e.to; }
  const length = new Uint8Array(11); length.set([0x44, 0x89, 0x88]); new DataView(length.buffer).setFloat64(3, last + Math.min(last - before, 100)); // ms; the last piece is as long as the one before, but for a gap
  const top = [made(ID.info, ...inInfo, length), ...kept], POINT = 27, first = clusters[0].at;
  const start = top.reduce((n, p) => n + p.length, 0) + 12 + POINT * clusters.length;
  const points = clusters.map(({ at, time }) => {
    const p = new Uint8Array(POINT), v = new DataView(p.buffer);
    p.set([0xbb, 0x80 | (POINT - 2), 0xb3, 0x88]); v.setUint32(8, time); // when
    p.set([0xb7, 0x80 | 13, 0xf7, 0x81, track, 0xf1, 0x88], 12); v.setUint32(23, start + at - first); // where
    return p;
  });
  return [b.subarray(0, segment.at), new Uint8Array([0x18, 0x53, 0x80, 0x67, 1, 255, 255, 255, 255, 255, 255, 255]), ...top, made(ID.cues, ...points), b.subarray(first)];
}
