// lineFeed.js — the one place that decides where a pitch value is drawn (2026-12-21): from its moment on the audio clock (s) to the pitch graph's
// clock (ms, the DSP frames' absoluteTime, traceClock.js).
//
//   - The autocorrelation detector's value is what the display chain made of it at a display frame, and is drawn at that frame's time.
//   - Every other detector's values lie where their sound was: moment + the delay of the quickest of the last 10 s. The newest value of a message
//     that comes on time is thus drawn at "now"; values of a late message, or of several that come at once, fill the stretch they belong to
//     instead of piling up. All of them are drawn, also those of messages no display frame was paired with (hopPairing.js keeps one a frame).
//   - Where such a detector hears no pitch for up to LINK_S, the line goes on as a link at half strength (`held`, components/pitchLine.js).
//   - An audio clock that stood still is known for one only after RUN messages. Until then the points wait, else they would lie in the hole.
//
// Pure: times come in, points go out.
import { PITCH_TRACE_SECONDS } from "../utils/constants.js";

const HOLE_S = 0.1; // values missing for longer than this: the line breaks instead of joining across
const LINK_S = 0.15; // from one pitch to the next, no longer: joined
const MAX_WAITING = 2048;

/**
 * place(t, now, clock): where a moment t (s, audio clock) belongs on the clock of `now` (ms): t plus the delay of the quickest of the last
 * `memory` calls. After a stall the values that come all at once lie where their sound was.
 * An audio clock that stood still (the computer stopped, sound was lost) delays everything after it by the same amount, one that keeps losing sound
 * (a starved AudioContext) by more and more: the placing starts afresh when RUN calls in a row are later than the quickest by STOOD_MS and have not
 * become less late by more than SAME_MS, as what waited and comes at once does. clock: how far the audio clock was behind the computer's when the
 * capture sent the sound (ms), if the caller knows it: then a worker that is late cannot look like that. Without it the calls must all be late by the
 * same, and only a delay no worker is left with counts (loadControl.js).
 */
const RUN = 10, SAME_MS = 60, STOOD_MS = { known: 250, unknown: 1000 };
export function createPlacing({ memory = 250, resetMs = PITCH_TRACE_SECONDS * 1000 } = {}) {
  let delays = [], clocks = [];
  return (t, now, clock = null) => {
    const d = now - 1000 * t;
    if (d - Math.min(...delays) > resetMs) { delays = []; clocks = []; } // longer than the graph is
    delays.push(d); clocks.push(clock ?? d);
    if (delays.length > memory) { delays.shift(); clocks.shift(); }
    const run = clocks.slice(-RUN), least = Math.min(...run), less = (clock === null ? Math.max(...run) - least : run[0] - run.at(-1));
    if (run.length === RUN && less <= SAME_MS && least - Math.min(...clocks) >= (clock === null ? STOOD_MS.unknown : STOOD_MS.known)) { clocks = run; delays = delays.slice(-RUN); }
    return 1000 * t + Math.min(...delays);
  };
}

/**
 * For a line with one value a message: take(t, now, clock, value) -> [{ time, value }], what is to be drawn now. After the audio clock has jumped they wait
 * until it is known whether it stood still: placed at once they would lie left of where they belong.
 */
export function createPlacedFeed() {
  const place = createPlacing(); let waiting = [], clockWas = null, stood = null;
  return (t, now, clock, value) => {
    if (clock !== null && clockWas !== null && clock - clockWas >= STOOD_MS.known) stood = 0;
    clockWas = clock ?? clockWas;
    const shift = place(t, now, clock) - 1000 * t; waiting.push({ t, value });
    if (stood !== null && ++stood < RUN && now - 1000 * t - shift >= STOOD_MS.known) return [];
    const out = waiting.map((w) => ({ time: 1000 * w.t + shift, value: w.value })); waiting = []; stood = null;
    return out;
  };
}

export function createLineFeed() {
  let waiting = [], place, newestT, newest, voiceT; // { values, vadVoice, own, read, clock }; audio time and graph time of the newest point; audio time of the newest pitch
  let heardT, pitchT, voicePitchT, standT, clockWas, stood; // audio time of the newest value that has come, of the newest pitch, of the newest the voice gate does not hide, and of the newest that stands; the message before's clock; takes since the clock jumped, or null
  const reset = () => { waiting = []; place = createPlacing({ memory: 400 }); newestT = voiceT = heardT = pitchT = voicePitchT = standT = clockWas = stood = null; newest = -Infinity; };
  reset();
  return {
    /** A message's values, in time order, each with `shown` where roomMemory.js has said it (else the message's vadVoice counts) and `stands` where heldLine.js draws it all the same; vadVoice / own / read (do the readings beside the line get this voice too?): the message's, for all of them;
     *  clock: createPlacing's. */
    add(values, { vadVoice = null, own = null, read = true, clock = null } = {}) {
      if (!values?.length) return;
      waiting.push({ values, vadVoice, own, read, clock });
      if (waiting.length > MAX_WAITING) waiting.shift();
      for (const { t, hz, shown = vadVoice !== false, stands } of values) {
        if (t < heardT) pitchT = voicePitchT = standT = null; // the audio clock was set back
        heardT = t; if (hz !== null) { pitchT = t; if (shown) voicePitchT = t; if (stands) standT = t; }
      }
      if (clock === null) return;
      if (clockWas !== null && clock - clockWas >= STOOD_MS.known) stood = 0;
      clockWas = clock;
    },
    /** Did a pitch come within the last s seconds of the sound that has come? gated: one that the voice gate does not hide */
    heardWithin: (s, gated = false) => { const last = gated ? voicePitchT : pitchT; return last !== null && heardT - last < s - 1e-6; },
    /** ...one that stands? still: and no other pitch after it */
    stoodWithin: (s, still = false) => standT !== null && heardT - standT < s - 1e-6 && !(still && pitchT > standT),
    /**
     * At a display frame at `now`: the points of everything that has come since, in time order. hidden(vadVoice, shown): is the voice gate hiding it? A point that only
     * stands says so: the readings beside the line leave it out.
     * all: also those that wait to hear whether the audio clock stood still (nobody will ask again).
     */
    take(now, hidden = () => false, all = false) {
      const points = [], last = waiting.at(-1), end = last?.values.at(-1).t; // of what comes at once the last has waited least
      let shift = last ? place(end, now, last.clock) - 1000 * end : 0;
      if (stood !== null && last) {
        if (++stood < RUN && now - 1000 * end - shift >= STOOD_MS.known) {
          if (!all) return points;
          place = createPlacing({ memory: 400 }); shift = now - 1000 * end;
        }
        stood = null; // it did, and the placing has started afresh, or it was only the page that stood still
      }
      while (waiting.length) {
        const { values, vadVoice, own, read } = waiting[0];
        for (const { t, hz, shown, stands = false } of values) {
          const gone = hz !== null && hidden(vadVoice, shown), hide = gone && !stands;
          const time = Math.round(1000 * t + shift);
          if (time < newest) continue; // its place is taken: the messages have become quicker
          const voiced = hz !== null && !hide;
          if (newestT !== null && (t - newestT > HOLE_S || time - newest > 1000 * HOLE_S)) points.push({ time, pitch: null, voiced: false });
          const held = hz === null && voiceT !== null && t - voiceT < LINK_S - 1e-6;
          points.push(voiced ? { time, pitch: hz, voiced: true, ...(own === false ? { own: false } : {}), ...(read ? {} : { unread: true }), ...(gone ? { stands } : {}) } : { time, pitch: null, voiced: false, ...(held ? { held } : {}) });
          newestT = t; newest = time; if (voiced) voiceT = t;
        }
        waiting.shift();
      }
      return points;
    },
    /** A display-chain value was drawn at `time`: what comes from another detector goes after it. */
    drawnAt(time) { newest = Math.max(newest, time); newestT = voiceT = null; },
    reset,
  };
}
