// cutMic.js — is something in front of the app cutting sounds out? (The pitch worker asks, for the whole app: the state's micCut.) A room is never
// exactly silent, so a microphone whose signal keeps dropping to nothing between sounds has a noise suppressor in its path (a
// webcam driver, Windows' audio enhancements, a headset). It also eats deep voices: their lowest partials go, and the
// pitch line can jump to a multiple. A muted microphone (nothing at all) is not this.
const WINDOW_S = 20, EMPTY = 2e-5, MIN_SHARE = 0.03, MIN_CUTS = 5;
const NOW_S = 3; // without the voice detector: the notice goes when nothing was cut for that long
// With it (2026-12-23, measurements/room-noise-2026-12-23.md) the notice counts only cuts inside speech, a voice shortly before and after: a pause that is
// cut silent harms nothing.
export const IN_SPEECH = { score: 0.4, nearS: 0.3, longestS: 1, cuts: 3, lastS: 5, after: true };
const EPS = 1e-6;

export const loudest = (x) => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); return m; };

export function createCutMicCheck(rule = IN_SPEECH) {
  let q = [], sinceS = Infinity; // [seconds, empty]; sound since the last empty chunk
  let t = 0, voiceT = -Infinity, was = false, open = null, cuts = []; // open: a silence that began in a voice { from, to }; cuts: when they counted
  function inSpeech(empty, p) {
    const voice = p >= rule.score;
    if (voice) voiceT = t;
    if (empty && !was) {
      open = t - voiceT <= rule.nearS + EPS ? { from: t, to: null } : null;
      if (open && !rule.after) { cuts.push(t); open = null; }
    } else if (!empty && was && open) open.to = t;
    if (open && (open.to ?? t) - open.from > rule.longestS + EPS) open = null;
    if (open?.to != null) {
      if (voice) { cuts.push(t); open = null; } else if (t - open.to > rule.nearS + EPS) open = null;
    }
    was = empty;
    cuts = cuts.filter((c) => t - c <= WINDOW_S);
    return cuts.length >= rule.cuts && t - cuts.at(-1) <= rule.lastS + EPS;
  }
  return {
    /**
     * One capture chunk of d s, its loudest sample, p: the voice detector's score with it, null without one.
     * -> cut: is there something in the path that cuts sounds out? now: does it cut into the voice at present?
     */
    push(d, m, p = null) {
      t += d;
      q.push([d, m < EMPTY]);
      sinceS = m < EMPTY ? 0 : sinceS + d;
      let s = 0; for (const [d] of q) s += d;
      while (q.length && s > WINDOW_S) s -= q.shift()[0];
      let empty = 0, n = 0; for (let i = 0; i < q.length; i++) { if (q[i][1]) { empty += q[i][0]; if (i && !q[i - 1][1]) n++; } }
      const cut = empty >= MIN_SHARE * WINDOW_S && n >= MIN_CUTS, now = inSpeech(m < EMPTY, p ?? 0);
      return p === null ? { cut, now: cut && sinceS < NOW_S } : { cut: cut || now, now };
    },
  };
}
