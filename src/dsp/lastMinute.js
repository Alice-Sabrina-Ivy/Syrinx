// lastMinute.js — the last minute of the microphone, in memory only: it leaves it when the user presses "Save last minute" (a file on their own
// PC). The pitch worker keeps it, whatever else is on; after Mic off the page holds it until the next start (useAudioPipeline.js).
const KEEP_S = 60;

export function createLastMinute(rate) {
  const tape = new Float32Array(KEEP_S * rate); let taped = 0;
  return {
    add(x) {
      for (let i = 0; i < x.length; i++) tape[(taped + i) % tape.length] = x[i];
      taped += x.length;
    },
    clear() { tape.fill(0); taped = 0; },
    /** -> ArrayBuffer: a mono 16-bit WAV file. */
    wav() {
      const n = Math.min(taped, tape.length), b = new DataView(new ArrayBuffer(44 + 2 * n)), w = (o, s) => { for (let i = 0; i < s.length; i++) b.setUint8(o + i, s.charCodeAt(i)); };
      w(0, "RIFF"); b.setUint32(4, 36 + 2 * n, true); w(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
      b.setUint32(24, rate, true); b.setUint32(28, 2 * rate, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, "data"); b.setUint32(40, 2 * n, true);
      for (let i = 0; i < n; i++) b.setInt16(44 + 2 * i, Math.max(-1, Math.min(1, tape[(taped - n + i) % tape.length])) * 32767, true);
      return b.buffer;
    },
  };
}
