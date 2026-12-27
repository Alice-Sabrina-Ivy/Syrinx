// record.js — the microphone's own sound, on the main thread: one more capture consumer (Voice Shaper's capture handle, voice-preview/bridge.js) only
// while something is recorded. Whole ~25 ms chunks are copied into a buffer made for maxS seconds at the capture rate; the recording ends by itself
// before the chunk that would not fit. Nothing is analysed here and nothing leaves the page.

/** Anything shorter (Stop pressed at once) is dropped. */
export const TAKE_MIN_S = 0.5;

/**
 * handle: { sampleRate, connect() -> MessagePort, disconnect(port) }. Returns null without one, else { stop(), seconds(), done }.
 * onChunk(samples, contextTime in s, seconds so far) for every chunk; onDone({ pcm, rate, seconds, from: the audio clock at its first sample } | null)
 * once: at stop(), or at maxS.
 */
export function recordTake(handle, { maxS, onChunk = () => {}, onDone = () => {} }) {
  if (!handle || !(handle.sampleRate > 0)) return null;
  const rate = handle.sampleRate, buf = new Float32Array(Math.floor(maxS * rate)), port = handle.connect();
  let fill = 0, from = null, done = false;

  function finish() {
    if (done) return;
    done = true;
    port.onmessage = null;
    try { handle.disconnect(port); } catch { /* capture already closed */ }
    try { port.close(); } catch { /* already closed */ }
    const seconds = fill / rate;
    onDone(seconds >= TAKE_MIN_S ? { pcm: buf.slice(0, fill), rate, seconds, from } : null);
  }

  port.onmessage = ({ data }) => {
    if (done || !data?.buffer) return;
    const x = data.buffer instanceof Float32Array ? data.buffer : new Float32Array(data.buffer);
    if (fill + x.length > buf.length) { finish(); return; }
    // contextTime: the end of the chunk
    if (from === null && typeof data.contextTime === "number") from = data.contextTime - x.length / rate;
    buf.set(x, fill);
    fill += x.length;
    onChunk(x, data.contextTime, fill / rate);
    if (fill + x.length > buf.length) finish(); // the next one would not fit
  };

  return { stop: finish, seconds: () => fill / rate, get done() { return done; } };
}
