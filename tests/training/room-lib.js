// room-lib.js — a made-up capture and a made-up pitch line for the user's turn (src/training/mic.js): its time is counted in messages, not waited for.
import { setVoicePreviewCapture, voicePreviewPitchTap } from "../../src/voice-preview/bridge.js";

export const RATE = 48000, LATER = Date.now() + 60000; // long after everything the page plays here
const N = 1200;

/** parts: [until s, hz | null, voice heard, amplitude (a sound without voice has one, too)]; the pitch of a sound comes .09 s after it. act: [s, fn]; late: so many messages the pitch line is behind; sent(buffer): every piece of sound */
export function room(from = 7) {
  const ports = [], handle = { sampleRate: RATE, connect() { const p = { onmessage: null, closed: false, close() { p.closed = true; } }; ports.push(p); return p; }, disconnect(p) { p.gone = true; } };
  const waiting = []; let k = 0; setVoicePreviewCapture(handle);
  const at = (parts, t) => parts.find(([until]) => t <= until + 1e-9) ?? parts.at(-1);
  return {
    ports, handle,
    run(parts, seconds, { act = [], sentAt = () => LATER, uneven = () => false, tap = true, late = 0, sent = null } = {}) {
      const k0 = k, todo = [...act];
      for (; k - k0 < seconds * 40; k++) {
        const t = (k - k0 + 1) / 40, [, , heard, amp = heard ? 0.05 : 1e-4] = at(parts, t), contextTime = from + (k + 1) / 40, x = new Float32Array(N).fill(amp);
        while (todo.length && todo[0][0] <= t) todo.shift()[1]();
        for (const p of ports) { const { buffer } = x.slice(); sent?.(buffer); p.onmessage?.({ data: { buffer, contextTime, sentAt: sentAt(t) } }); }
        if (!tap) continue;
        const values = [0.0925, 0.08].map((b) => ({ t: contextTime - b, hz: t - b > 0 ? at(parts, t - b)[1] : null, regular: !uneven(t - b) })).filter((v) => v.hz);
        waiting.push(() => voicePreviewPitchTap({ triggerTime: contextTime, contextTime: contextTime - 0.05, pitch: values[0]?.hz ?? null }, values, !!heard)); while (waiting.length > late) waiting.shift()();
      }
    },
  };
}
