// person.mjs — somebody at a microphone, for the scripts that use the Voice Shaper tab in the built app (../../voice-preview-smoke.mjs, ../wait.mjs).
/** Runs in the page before the app does: somebody at a microphone, who speaks when told to; what the page plays; what is read out. */
export function person() {
  const Native = window.AudioContext, start = AudioBufferSourceNode.prototype.start, stop = AudioBufferSourceNode.prototype.stop, P = window.__p = { played: [], sounds: [], orders: [], homes: [], tracks: [], refuse: null, said: [], echo: 0 }; // echo: so many s longer than it plays does the microphone hear the page's own sound
  let mic = null, out = null, open = null, on = null; const sounds = {};
  async function begin() {
    mic = new Native({ sampleRate: 48000 }); await mic.resume(); out = mic.createMediaStreamDestination();
    const b = mic.createBuffer(1, 5 * 48000, 48000), x = b.getChannelData(0), room = mic.createBufferSource(); // -70 dBFS
    let y = 0; for (let i = 0; i < x.length; i++) { y = 0.9 * y + Math.random() - 0.5; x[i] = y * 1.5 * 10 ** (-70 / 20); }
    room.buffer = b; room.loop = true; room.connect(out); start.call(room);
    for (const n of ["woman", "man", "low"]) sounds[n] = await mic.decodeAudioData(await (await fetch(`/voice/${n}`)).arrayBuffer());
  }
  navigator.mediaDevices.getUserMedia = async () => {
    if (P.refuse) throw new DOMException("made up", P.refuse);
    await (open ??= begin()); const s = new MediaStream(out.stream.getAudioTracks().map((t) => t.clone())); P.tracks.push(...s.getTracks()); return s;
  };
  AudioBufferSourceNode.prototype.start = function (when = 0, from = 0, ...a) {
    if (this.context === mic) return start.call(this, when, from, ...a);
    const wait = Math.max(0, when - this.context.currentTime), at = performance.now() + 1000 * wait, r = start.call(this, when, from, ...a), pcm = this.buffer.getChannelData(0), is = P.find(pcm), before = P.played.at(-1);
    // one entry for everything that is heard: the parts of a sound that is still being made come one behind the other
    let p = before; if (is && is.at > 0 && before?.id === is.id && before.end === null) p.upTo = is.at + pcm.length; else P.played.push(p = { by: this.context, at, from, end: null, seconds: (is?.n ?? pcm.length) / this.buffer.sampleRate, pcm, id: is?.id ?? null, n: is?.n ?? pcm.length, upTo: pcm.length, parts: 0, stopped: false, dry: false });
    p.parts++; p.last = this; this.__p = p; this.addEventListener("ended", () => { if (p.last !== this) return; p.end = performance.now(); p.dry = !p.stopped && p.upTo < p.n; });
    if (P.echo && mic) { const b = mic.createBuffer(1, this.buffer.length, this.buffer.sampleRate), s = this.__echo = mic.createBufferSource(), g = mic.createGain(); b.copyToChannel(pcm, 0); s.buffer = b; g.gain.value = 0.3; s.connect(g); g.connect(out); start.call(s, mic.currentTime + wait, from); }
    return r;
  };
  AudioBufferSourceNode.prototype.stop = function (when = 0) { if (this.__p) this.__p.stopped = true; if (this.__echo) stop.call(this.__echo, mic.currentTime + Math.max(0, when - this.context.currentTime) + P.echo); return stop.call(this, when); };
  P.say = (name, from = 0, seconds = Infinity, gain = 0.5, slow = 1) => { on?.stop(); const b = sounds[name], s = mic.createBufferSource(), g = mic.createGain(), m = Math.min(seconds, b.duration - from), n = m / slow, t = mic.currentTime; s.buffer = b; s.playbackRate.value = slow; /* (slower: a deeper voice) */ g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.02); g.gain.setValueAtTime(gain, t + n - 0.03); g.gain.linearRampToValueAtTime(0, t + n); s.connect(g); g.connect(out); start.call(s, 0, from, m); on = s; s.onended = () => { if (on === s) on = null; }; return n; };
  P.lose = () => { for (const t of P.tracks) { t.stop(); t.dispatchEvent(new Event("ended")); } };
  // what the worker is asked for and sends, and when it has said where the sentence lies by itself. (by, whole: until 2026-12-30 a setting had two sounds, the quick one's and then the network's; the pages of that time are counted with this script, too)
  const Plain = window.Worker; window.Worker = class extends Plain {
    constructor(...a) { super(...a); this.addEventListener("message", ({ data: m }) => { if ((m?.type === "sound" || m?.type === "part") && m.pcm) P.came(m); if (m?.type === "home") P.homes.push({ u: m.home?.u ?? null, at: performance.now() }); }); }
    postMessage(m, ...a) { if (m?.type === "order") P.orders.push({ id: m.id, st: m.st, pct: m.pct, whole: m.whole ?? true, at: performance.now() }); return super.postMessage(m, ...a); }
  };
  /** A sound comes in parts, or all of it at once: into `sounds` once all of it is there. (Since 2026-12-31; before, there were no parts.) */
  let coming = null;
  P.came = ({ type, id, by = "maker", ms, pcm, from = 0, n = pcm.length, wait }) => { if (coming?.id !== id) coming = { id, by, pcm: new Float32Array(n), there: 0, first: performance.now(), waits: [] }; coming.pcm.set(pcm, from); coming.there = from + pcm.length; if (type === "part") { coming.waits.push(wait); return; } P.sounds.push(Object.assign(coming, { ms, at: performance.now() })); coming = null; };
  /** The sound of the worker that these samples are a piece of, and where: { id, at, n }, or null. */
  P.find = (pcm) => { for (const s of [...(coming ? [coming] : []), ...P.sounds.toReversed()]) for (let a = s.pcm.indexOf(pcm[0]); a >= 0 && a + pcm.length <= s.there; a = s.pcm.indexOf(pcm[0], a + 1)) { let i = 1; while (i < pcm.length && s.pcm[a + i] === pcm[i]) i++; if (i === pcm.length) return { id: s.id, at: a, n: s.pcm.length }; } return null; };
  P.made = (p) => (p.id === null ? undefined : coming?.id === p.id ? coming : P.sounds.findLast((s) => s.id === p.id)); // what the worker sent, of which this is
  P.by = (p) => P.made(p)?.by ?? null;
  P.now = () => P.played.filter((p) => p.end === null && p.by.state !== "closed").length; // (one that is closed for good never says "ended")
  addEventListener("DOMContentLoaded", () => new MutationObserver((l) => { const seen = new Map(); for (const m of l) { const e = (m.target.nodeType === 3 ? m.target.parentElement : m.target).closest?.(".vs [role=status]"); if (e) seen.set(e, seen.get(e) || [...m.addedNodes].some((n) => n.textContent)); } for (const [e, anew] of seen) { const t = e.innerText.trim(); if (t && (anew || P.said.at(-1)?.t !== t)) P.said.push({ t, at: performance.now() }); } }).observe(document.body, { subtree: true, childList: true, characterData: true }));
}
