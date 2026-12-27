// probe.js — runs in the page before the app does (evaluateOnNewDocument) and writes down what is DRAWN; the page itself is not changed.
//
// - Canvas: the path calls are wrapped, so every line the page strokes is known to the exact point, with colour and strength. A graph is told by the
//   words drawn into it: "now" with numbers = pitch, "darker" / "brighter" = resonance. Its numbers and "-5s" marks give the two axes, so any scale works.
// - DOM, 20 times a second: number, words, markers (place and strength), the dome, the voice status.
// - Sound: chunks on their way to the workers, so that a moment of the page can be matched to the sample of the scene heard then (score.mjs whenHeard).
// Everything is in performance.now() ms and stays in window.__live until run.mjs fetches it.
export function probe(o) {
  try { for (const [k, v] of Object.entries(o.ls ?? {})) localStorage.setItem(k, v); } catch { /* site data blocked */ }
  const T = window.__live = { mic: null, errors: [], workers: [], full: { pitch: [], resonance: [] }, ends: { pitch: [], resonance: [] }, colors: [], dom: [], axes: [], chunks: [], sound: [], says: [], tracks: [], contexts: [] };
  const now = () => performance.now();
  addEventListener("error", (e) => T.errors.push(`error: ${e.message}`));
  addEventListener("unhandledrejection", (e) => T.errors.push(`unhandled: ${e.reason}`));

  // ---- workers, microphone, sound
  const W = window.Worker;
  window.Worker = class extends W {
    constructor(url, opts) {
      const name = String(url).match(/([\w-]*worker)[^/]*$/)?.[1] ?? String(url), fake = o.fake && /^pitch-worker/.test(name);
      super(fake ? o.fake.url : url, opts); if (fake) this.postMessage({ type: "fake", ...o.fake });
      T.workers.push(this.row = { name, start: now(), end: null }); this.addEventListener("error", (e) => T.errors.push(`${name}: ${e.message}`));
    }
    terminate() { this.row.end = now(); super.terminate(); }
  };
  // With o.feed the scene comes out of the page's own audio clock at the scene's rate, over a quiet room until T.play(): Chrome's file microphone only
  // knows 44.1 kHz, and Firefox has none.
  const media = navigator.mediaDevices, gum = media?.getUserMedia?.bind(media), Native = window.AudioContext;
  async function feed() {
    const c = new Native({ sampleRate: o.rate }), dest = c.createMediaStreamDestination(), room = c.createBuffer(1, 4 * o.rate, o.rate), r = room.getChannelData(0); await c.resume();
    for (let i = 0, y = 0; i < r.length; i++) { y = 0.8 * y + (Math.random() - 0.5) * 0.002; r[i] = y; }
    const source = (b, loop) => { const s = c.createBufferSource(); s.buffer = b; s.loop = loop; s.connect(dest); return s; }, idle = source(room, true); idle.start();
    const scene = await c.decodeAudioData(await (await fetch(o.feed)).arrayBuffer());
    T.play = () => { const s = source(scene, false), t = c.currentTime + 0.1; s.start(t); idle.stop(t); s.onended = () => { source(room, true).start(); }; T.played = now() + 100; };
    return dest.stream;
  }
  if (gum) media.getUserMedia = async (...a) => { const s = await (o.feed ? feed() : gum(...a)); T.mic ??= now(); T.tracks.push(...s.getTracks()); return s; };
  if (Native) window.AudioContext = class extends Native { constructor(...a) { super(...a); T.contexts.push(this); } };
  if (o.light) { T.start = T.stop = () => {}; return; } // the CPU run: only the sound
  const post = MessagePort.prototype.postMessage; let last = null, count = 0, until = 0;
  MessagePort.prototype.postMessage = function (m, ...a) {
    if (m?.buffer instanceof ArrayBuffer && typeof m.contextTime === "number" && m.contextTime !== last) {
      last = m.contextTime; const x = new Float32Array(m.buffer);
      if (count >= until) { T.sound.push({ at: count, x: [] }); until = count + 5 * 48000; }
      const w = T.sound.at(-1); if (w.x.length < 9600) w.x.push(...x);
      T.chunks.push([now(), m.contextTime, x.length]); count += x.length;
    }
    return post.call(this, m, ...a);
  };

  // ---- canvas
  const P = CanvasRenderingContext2D.prototype, states = new WeakMap();
  const of = (canvas) => { let s = states.get(canvas); if (!s) states.set(canvas, s = { labels: [], under: null, path: [], rect: null, clip: null, draw: null, lastFull: -1e9 }); return s; };
  const wrap = (name, before) => { const f = P[name]; P[name] = function (...a) { before(of(this.canvas), a, this); return f.apply(this, a); }; };
  const colorId = (c) => { const i = T.colors.indexOf(c); return i >= 0 ? i : T.colors.push(c) - 1; };
  const FULL_MS = 2500;
  function done(s, canvas) {
    const d = s.draw, labels = [...(s.under?.labels ?? []), ...s.labels]; s.draw = null; s.labels = s.under ? [] : s.labels;
    if (!labels.some((l) => l[0] === "now")) return;
    const graph = labels.some((l) => l[0] === "darker") ? "resonance" : labels.filter((l) => /^\d+$/.test(l[0])).length >= 3 ? "pitch" : null;
    if (!graph) return;
    let end = null; // the newest place of the line: x, y, strength, colour
    for (const l of d.lines) for (let i = 0; i < l.p.length; i += 3) if (!end || l.p[i] >= end[0]) end = [l.p[i], l.p[i + 1], l.a, l.c];
    T.ends[graph].push(end ? [d.t, ...end] : [d.t, null]);
    if (d.t - s.lastFull < FULL_MS && !T.wantFull) return;
    s.lastFull = d.t; const r = canvas.getBoundingClientRect();
    T.full[graph].push({ t: d.t, lines: d.lines, labels, clip: d.clip, w: canvas.width, h: canvas.height, box: [r.left, r.top, r.width, r.height], ...(T.wantFull ? { png: canvas.toDataURL() } : {}) });
    T.wantFull = false;
  }
  const draw = (s, canvas) => s.draw ?? (queueMicrotask(() => done(s, canvas)), s.draw = { t: now(), lines: [], clip: null });
  wrap("clearRect", (s, [x, y, w, h], c) => { if (x <= 0 && y <= 0 && w >= c.canvas.width && h >= c.canvas.height) s.labels = []; });
  wrap("fillText", (s, [t, x, y], c) => { s.labels.push([String(t), x, y]); if (c.canvas.isConnected) draw(s, c.canvas); });
  wrap("drawImage", (s, [src], c) => { if (src instanceof HTMLCanvasElement && states.has(src)) { s.under = of(src); draw(s, c.canvas); } });
  wrap("beginPath", (s) => { s.path = []; });
  wrap("moveTo", (s, [x, y]) => { s.path.push(x, y, 1); });
  wrap("lineTo", (s, [x, y]) => { s.path.push(x, y, 0); });
  wrap("rect", (s, a) => { s.rect = a; });
  wrap("clip", (s, a, c) => { s.clip = s.rect; if (s.rect) draw(s, c.canvas).clip = s.rect; });
  wrap("restore", (s) => { s.clip = null; });
  // a graph's line is thick and solid; grids, target edges and the start mark are thin or dashed
  wrap("stroke", (s, a, c) => { if (!a.length && s.path.length > 3 && c.lineWidth >= 2 * devicePixelRatio && !c.getLineDash().length) draw(s, c.canvas).lines.push({ c: colorId(c.strokeStyle), a: +c.globalAlpha.toFixed(2), p: s.path }); });

  // ---- DOM
  const strength = (e, top) => { let v = 1; for (; e; e = e.parentElement) { v *= +getComputedStyle(e).opacity; if (e === top) break; } return +v.toFixed(2); };
  const middle = (e) => { const r = e.getBoundingClientRect(); return r.height ? +(r.top + r.height / 2).toFixed(1) : null; };
  function look() {
    const row = { t: now() };
    for (const cue of ["pitch", "resonance"]) {
      const e = document.querySelector(`[data-cue=${cue}]`); if (!e) continue;
      const mark = e.querySelector("[data-cue-dot-mark]"), text = e.querySelector("[data-cue-value]"), start = e.querySelector("[data-cue-start]");
      const r = row[cue] = { state: e.dataset.state, value: e.dataset.value === "" || e.dataset.value == null ? null : +e.dataset.value, y: mark ? middle(mark) : null, a: mark ? strength(mark, e) : 0, start: start ? middle(start) : null };
      if (text) { r.text = text.innerText.replace(/\s+/g, " ").trim(); r.ta = strength(text, e); r.color = getComputedStyle(text).color; }
      if (cue === "pitch") { r.word = e.querySelector("[data-cue-word]")?.innerText ?? null; }
    }
    const h = document.querySelector("[data-heard-as]"), ax = h?.querySelector("[data-heard-as-axis]");
    row.dome = h?.dataset.heardAs !== "shown" || !ax ? null : ax.dataset.axisSplit === "1" ? "split" : +ax.dataset.tenthsMan > +ax.dataset.tenthsWoman ? "man" : "woman"; row.reason = h?.dataset.reason ?? null; row.model = h?.dataset.modelWorker ?? null;
    row.status = document.querySelector("[data-voice-status]")?.dataset.voiceStatus ?? null; row.notice = !!document.querySelector("[data-mic-notice]");
    T.dom.push(row);
  }
  const BAND_HZ = { men: [85, 155], women: [165, 255] }; // the pitch meter's scale, from the places of its two bands
  function slow() {
    const m = document.querySelector("[data-cue=pitch]"); if (!m) return;
    const pts = Object.entries(BAND_HZ).flatMap(([k, [lo, hi]]) => { const r = m.querySelector(`[data-cue-band=${k}] rect`)?.getBoundingClientRect(); return r?.height ? [[lo, r.bottom], [hi, r.top]] : []; });
    if (pts.length === 4) T.axes.push({ t: now(), pts });
    const s = document.body.innerText.match(/[^.\n]*(cannot read|can't read|move closer)[^.\n]*/i); if (s) T.says.push([now(), s[0].trim()]);
  }
  T.start = () => { T.timers = [setInterval(look, 50), setInterval(slow, 2000)]; slow(); };
  T.stop = () => { T.timers?.forEach(clearInterval); };
  T.fetch = () => ({ mic: T.mic, played: T.played ?? null, errors: T.errors, workers: T.workers, full: T.full, ends: T.ends, colors: T.colors, dom: T.dom, axes: T.axes, chunks: T.chunks, says: T.says, dpr: devicePixelRatio,
    sound: T.sound.map((s) => ({ at: s.at, x: s.x.map((v) => Math.round(v * 32768)) })) });
  T.left = () => ({ workers: T.workers.filter((w) => w.end === null).map((w) => w.name), tracks: T.tracks.filter((t) => t.readyState === "live").length, contexts: T.contexts.filter((c) => c.state === "running").length });
}
