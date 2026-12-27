// wav.mjs — WAV files for the exam: 16-bit or 32-bit float in (the first channel), 16-bit mono out.
export function readWav(b) {
  let at = 12, f = null; while (at + 8 <= b.length) {
    const id = b.toString("latin1", at, at + 4), n = b.readUInt32LE(at + 4), p = at + 8;
    if (id === "fmt ") f = { type: b.readUInt16LE(p), ch: b.readUInt16LE(p + 2), rate: b.readUInt32LE(p + 4), bits: b.readUInt16LE(p + 14) };
    if (id === "data") { const step = (f.ch * f.bits) / 8, x = new Int16Array(Math.floor(Math.min(n, b.length - p) / step)); for (let i = 0; i < x.length; i++) x[i] = f.bits === 16 ? b.readInt16LE(p + i * step) : Math.max(-32768, Math.min(32767, 32768 * b.readFloatLE(p + i * step))); if (f.bits !== 16 && f.bits !== 32) break; return { x, rate: f.rate }; }
    at = p + n + (n & 1);
  }
  throw new Error("not a 16-bit or float WAV");
}
export function writeWav(x, rate) { const b = Buffer.alloc(44 + 2 * x.length); b.write("RIFF", 0); b.writeUInt32LE(36 + 2 * x.length, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(2 * rate, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(2 * x.length, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(x[i], 44 + 2 * i); return b; }
