// person.js — somebody in front of a built page, for headless visits: runs in the page before the app does (evaluateOnNewDocument). They speak when they are
// told to, in a room with a little noise, and their microphone hears what the page plays, as loud as wished. Nothing sounds: the browser is muted.
//
//   window.__person.say(name | sound, { gain, from, seconds }) -> seconds      hush()      played: every sound the page began [{ at, from, end, sound }]
//   said: [{ at, end, name }]       levels(): dB at the microphone while the person speaks and while the page does       lose(): the microphone is unplugged
// at, end: performance.now(). A sound is an AudioBuffer: played.at(-1).sound said again is a perfect copy.
export function person({ sounds, echoDb = null, noiseDb = -70, delayMs = 40, refuse = null }) {
  const Native = window.AudioContext, connect = AudioNode.prototype.connect, start = AudioBufferSourceNode.prototype.start, db = (v) => 10 ** (v / 20);
  const P = window.__person = { played: [], said: [], tracks: [], asked: 0 }, own = { me: [], page: [] };
  let mic = null, out = null, voice = null, room = null, open = null, on = null, seen = null;
  const loudness = (node, kind) => { const a = mic.createAnalyser(), x = new Float32Array(a.fftSize = 2048); connect.call(node, a); return () => { a.getFloatTimeDomainData(x); let s = 0; for (const v of x) s += v * v; if (s > 0) own[kind].push(10 * Math.log10(s / x.length)); }; };

  async function begin() {
    mic = new Native({ sampleRate: 48000 }); await mic.resume();
    out = mic.createMediaStreamDestination(); voice = mic.createGain(); connect.call(voice, out);
    const n = mic.createBuffer(1, 5 * 48000, 48000), x = n.getChannelData(0), hiss = mic.createBufferSource();
    let y = 0; for (let i = 0; i < x.length; i++) { y = 0.9 * y + Math.random() - 0.5; x[i] = y * 1.5 * db(noiseDb); }
    hiss.buffer = n; hiss.loop = true; connect.call(hiss, out); start.call(hiss);
    // a small room: what the loudspeaker says arrives a little late, and rings for .3 s
    room = mic.createDelay(1); room.delayTime.value = delayMs / 1000;
    const gain = mic.createGain(), tail = mic.createConvolver(), h = mic.createBuffer(1, 0.4 * 48000, 48000), t = h.getChannelData(0); tail.normalize = false;
    for (let i = 0; i < t.length; i++) t[i] = (Math.random() - 0.5) * 0.02 * 10 ** ((-3 * i) / 48000 / 0.3);
    tail.buffer = h; gain.gain.value = echoDb === null ? 0 : db(echoDb);
    connect.call(room, gain); connect.call(room, tail); connect.call(tail, gain); connect.call(gain, out);
    P.sounds = {}; for (const [name, url] of Object.entries(sounds)) P.sounds[name] = await mic.decodeAudioData(await (await fetch(url)).arrayBuffer());
    const look = [loudness(voice, "me"), loudness(gain, "page")]; seen = setInterval(() => { for (const l of look) l(); }, 40);
  }
  navigator.mediaDevices.getUserMedia = async () => {
    P.asked++; if (P.refuse ?? refuse) throw new DOMException("made up", P.refuse ?? refuse);
    await (open ??= begin()); const s = new MediaStream(out.stream.getAudioTracks().map((t) => t.clone())); P.tracks.push(...s.getTracks()); return s;
  };

  // whatever another context sends to the loudspeaker
  const taps = new WeakMap();
  AudioNode.prototype.connect = function (to, ...a) {
    const c = this.context;
    if (to instanceof AudioDestinationNode && c !== mic && room) {
      if (!taps.has(c)) { const d = c.createMediaStreamDestination(), s = mic.createMediaStreamSource(d.stream); taps.set(c, d); connect.call(s, room); d.kept = s; }
      connect.call(this, taps.get(c));
    }
    return connect.call(this, to, ...a);
  };
  AudioBufferSourceNode.prototype.start = function (when, from = 0, ...a) {
    if (this.context !== mic) { const p = { at: performance.now(), from, end: null, sound: this.buffer, by: this.context }; P.played.push(p); this.addEventListener("ended", () => { p.end = performance.now(); }); }
    return start.call(this, when, from, ...a);
  };

  P.say = (what, { gain = 1, from = 0, seconds = Infinity } = {}) => {
    P.hush(); const b = typeof what === "string" ? P.sounds[what] : what, s = mic.createBufferSource(), g = mic.createGain(), length = Math.min(seconds, b.duration - from), row = { at: performance.now(), end: null, name: typeof what === "string" ? what : "copy" };
    s.buffer = b; g.gain.value = gain; connect.call(s, g); connect.call(g, voice); start.call(s, 0, from, length); on = s; P.said.push(row); s.onended = () => { row.end ??= performance.now(); if (on === s) on = null; };
    return length;
  };
  P.hush = () => { if (on) { P.said.at(-1).end = performance.now(); on.stop(); on = null; } };
  P.speaking = () => on !== null;
  /** does the page sound? (one that closes its sound for good never says "ended") */
  P.playing = () => { const p = P.played.at(-1); return Boolean(p) && p.end === null && p.by.state === "running"; };
  P.levels = () => Object.fromEntries(Object.entries(own).map(([k, l]) => { const s = l.toSorted((a, b) => a - b), top = s.at(-1) ?? -Infinity, loud = s.filter((v) => v > top - 25); return [k, loud.length ? Math.round(10 * loud[loud.length >> 1]) / 10 : null]; }));
  P.lose = () => { for (const t of P.tracks) t.stop(); };
  P.close = () => { clearInterval(seen); mic?.close(); };
}
