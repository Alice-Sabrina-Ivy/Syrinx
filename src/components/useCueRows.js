// useCueRows.js — what the Dashboard's two cues show right now, for both
// layouts (CueStrip.jsx: two meters side by side; LineMeterRows.jsx: a line
// that runs into its meter). The rules are cueStripModel.js's; this hook feeds
// them: it loads the reference bands, runs one 4 Hz tick (the resonance row's
// hold, the trails, once a second the screen-reader summaries) and takes a new
// resonance reading at once. No canvas, no animation loop.

import { useEffect, useMemo, useRef, useState } from "react";
import {
  axisPos,
  bandsFor,
  createTrail,
  createSteady,
  createSteadyState,
  cueResonanceRef,
  cueSummary,
  dotOpacity,
  NARROWBAND_INFO,
  highlightFor,
  cueRowStates,
  pitchReadout,
  resonanceClamp,
  resonanceComes,
  resonanceHeader,
  rowValue,
  shownResonance,
  shownState,
  steadyChange,
  SET_START,
  RESONANCE_TRAIL,
  TRAIL_EVERY_MS,
} from "./cueStripModel";
import { createStartMark } from "./startMark";
import { atRough } from "../resonance-net/rowState";
import { pitchTargetFor } from "../utils/trainingDirection";
import { loadReference, REF_RETRY_MS, REF_RETRY_MAX_MS } from "./resonanceReference";
import { COLORS, CUE_AXES } from "../utils/constants";
import { onDeleteAll } from "../utils/deleteAll";

const PITCH_INFO =
  "The number and the marker are your speaking pitch over the last ~1.5 s, the level the target judges. The line shows each " +
  "moment, so for about a second after a jump the two differ. A much quieter voice may be drawn thin and grey and not count at first; if it goes on, it counts like yours. Use headphones for videos. Off target the marker is hollow and the words say which way to go. " +
  "Once you stop, the number stays for a few seconds, dim and marked \"last heard\". " +
  "Bands: typical adult men's (85–155 Hz) and women's (165–255 Hz) average speaking pitch.";
const NET_MARKER_MS = 180;
const NO_TRAIL = [];
const PITCH_STREAK = "The streak shows the last ~2 s.";
const PITCH_LINE_COLOURS =
  "The line is green where both your level and the moment are in the target, else lavender. The number, the marker and the words judge the level: green in the target, red outside it.";
const PITCH_DEEP = " Deeper than the target is not judged, so never red.";
const MIC_INFO =
  "Your microphone, how you hold or wear it, the room and distance all shift the whole scale, so compare yourself " +
  "on one device used the same way, and trust how the marker moves more than where it sits.";
const RESONANCE_INFO =
  "How dark or bright your voice sounds, from your last ~5 s of running speech (held vowels and single words don't count). After a clear " +
  `change it needs about 5 to 7 s to follow. ${MIC_INFO} ` +
  "Grey bands: 8 in 10 readings of 20 men and 20 women reading aloud.";
/** The trained network's (audio/resonanceReader.js); readers: whom its bands were measured on. */
const netInfo = ({ men, women }) =>
  "How dark or bright your voice sounds, creaky voice too. It needs running speech: one held or sung vowel can mislead it. A small change looks smaller than it is " +
  "and takes a few seconds to show. Whispering reads a little brighter. Dim: it is not sure, or your voice is much quieter than before. " +
  "A pale marker or line with \"rough reading\" beside it is a value the page is less sure of, often in light, high or thin voices, in noise, or when one sound is repeated: it can be well off, and after a change of voice it can stay near the voice before for about 10 s. " +
  `Don't compare it with your start; "${SET_START}" needs a clear reading. ` +
  `It cannot tell whose voice it hears: use headphones for videos. ${MIC_INFO} ` +
  `Grey bands: 8 in 10 readings of ${men} men and ${women} women reading aloud.`;
const RESONANCE_START =
  `To see how far you move, talk for about 5 seconds and press "${SET_START}". The mark stays there until you turn the microphone off or press again.`;
const RESONANCE_STREAK =
  "The streak shows about the last 40 s.";
function directionNote(cue, direction) {
  if (!direction || direction === "exploring") return null;
  if (cue === "pitch") {
    const t = pitchTargetFor(direction);
    return t ? `Your target (outlined): ${t.low}–${t.high} Hz. ${PITCH_LINE_COLOURS}${t.toward === "down" ? PITCH_DEEP : ""}` : null;
  }
  if (cue === "resonance") {
    return direction === "androgynous"
      ? "Outlined: between typical men's and women's readings — an outline only, never judged, since the scale shifts with your setup."
      : `Outlined: the typical ${direction === "feminine" ? "women's" : "men's"} band — an outline only, never judged, since the scale shifts with your setup.`;
  }
  return null;
}

const netView = (snap, startMark) => (snap?.reader === "net"
  ? { snap, reader: "net", start: startMark.value("net"), said: startMark.said(), canStart: startMark.ready(1000 * snap.t) } : {});

/**
 * -> { everVoiced, pitch, resonance }, each cue { state, value, beyond, color,
 * hollow, held, bands, highlight, trail, srText, info } — held: the voice has
 * ended, the value is its last one; bands and highlight as fractions of `axes`
 * — plus pitch.word / pitch.status (pitchReadout) and resonance.words /
 * resonance.startX / resonance.setStart ({ disabled, run }, null where there
 * is no reading to come). info: { urgent, texts } for the "i".
 * streak: whether the layout draws the trail (its info says so).
 */
export function useCueRows({
  direction = null,
  // The pitch display's voiced flag (the voice gate's mask), then the page's
  // clock for what is held (useShownVoice.js): both cues read these.
  pitchVoiced,
  pitchHolding,
  quiet = !pitchVoiced,
  noPitch = false,
  // The pitch cue's own: the same flags, but it goes on in held notes that the
  // voice detector no longer hears (audio/heldLine.js); this moment's pitch
  // (Hz), and the 1.5 s level the target judges.
  line = { voiced: pitchVoiced, holding: pitchHolding, quiet, noPitch, pitch: null, pitchLevel: null },
  resonanceRef,
  // The hook's resonance notifications (subscribeResonance): a new reading
  // shows on the next animation frame, not at the next 4 Hz tick.
  subscribeResonance = null,
  resonanceStatus,
  // The voice to compare with (App keeps it, so that every tab and graph has
  // the same one; alone, as in a test page, the cues keep their own).
  startMark: shared = null,
  // The resonance is still catching up with another voice (useCatchingUp.js).
  following = false,
  axes = CUE_AXES,
  streak = false,
}) {
  const [assets, setAssets] = useState(null);
  const [own] = useState(createStartMark);
  const startMark = shared ?? own;
  // What the 4 Hz tick saw: the resonance worker's latest state (snap: a newer
  // one replaces it between ticks, see below), each cue's trail, at which end
  // of the scale the resonance has been for a while and (once a second) the
  // screen-reader summaries.
  // Render reads only this, never the refs.
  // everVoiced: whether there was a voice since the microphone started, also
  // before this layout or tab was opened (a level or a reading is there then).
  // The network's row is whole at once where it is opened while somebody talks (another tab, the other layout).
  const [view, setView] = useState(() => ({ snap: null, state: null, reader: null, start: null, said: 0, canStart: false, ...netView(resonanceRef?.current, startMark), trails: { pitch: [], resonance: [], rough: [] }, beyond: 0, everVoiced: line.pitchLevel != null || resonanceRef?.current?.u != null, sr: {} }));
  const latest = useRef(null);
  useEffect(() => { latest.current = { quiet, noPitch, following, pitchVoiced, pitchHolding, line, resonanceStatus, direction }; });

  useEffect(() => {
    if (assets) return undefined;
    let alive = true;
    let timer = null;
    let wait = REF_RETRY_MS;
    const attempt = () => {
      loadReference().then((r) => {
        if (!alive) return;
        if (r) { setAssets(r); return; }
        if (resonanceStatus !== "ready") return; // a status change retries
        timer = setTimeout(attempt, wait);
        wait = Math.min(wait * 2, REF_RETRY_MAX_MS);
      });
    };
    attempt();
    return () => { alive = false; clearTimeout(timer); };
  }, [assets, resonanceStatus]);

  const earlierRef = useMemo(() => (assets?.reference?.vtln ? cueResonanceRef(assets.reference.vtln, assets.cueBands) : null), [assets]);

  // One 4 Hz tick: sample each cue's value into its trail while live; the
  // screen-reader summaries every 4th tick (1 Hz). The hold (useShownVoice.js,
  // K4 in it) keeps the rows out of "idle" for the first ticks of resumed
  // speech after a pause (the onset blink) and for up to 5 s into a pause, so
  // those do not clear a trail; a room within ~5 dB of the voice
  // still clears it, and so does a voice that drops > ~6 dB below its own
  // last-minute level (phone moved away), for ~12–33 s until that level
  // catches up (synthetic probe, review 2026-11-01; never worse than without
  // the hold) (measurements/resonance-row-hold-narrow-2026-11-01.md;
  // C1, the 5 s hold at any floor, failed its noise guards:
  // resonance-row-hold-2026-10-28.md).
  useEffect(() => {
    const t = { pitch: createTrail(), resonance: createTrail(RESONANCE_TRAIL.n, RESONANCE_TRAIL.everyTicks), rough: createTrail(RESONANCE_TRAIL.n, RESONANCE_TRAIL.everyTicks) }; // rough: of values of either strength
    const end = createSteady(), steady = createSteadyState();
    let n = 0;
    let sr = {}, drew = null;
    const id = setInterval(() => {
      const p = latest.current;
      if (!p) return;
      const snap = resonanceRef?.current ?? null, reader = snap?.reader ?? "earlier", ref = reader === "net" ? snap.ref : earlierRef;
      if (reader !== drew) { t.resonance.clear(); t.rough.clear(); drew = reader; } // values of the other one lie on another scale
      const inputs = { ...p, snap, workerStatus: p.resonanceStatus };
      const states = cueRowStates({ ...inputs, hasRef: !!ref });
      const start = startMark.value(reader), said = startMark.said(), now = performance.now(), seen = shownResonance(states.resonance, inputs);
      const state = reader === "net" ? seen : steady.take(seen, p.quiet, now);
      const beyond = end.take(axisPos("resonance", rowValue("resonance", inputs, state), { clamp: resonanceClamp(snap) })?.beyond ?? 0, now);
      if (n++ % 4 === 0) {
        sr = {
          pitch: cueSummary("pitch", { state: shownState(states.pitch, p.line.quiet), direction: p.direction, noPitch: p.line.noPitch, pitchLevel: p.line.pitchLevel, pitch: p.line.pitch }),
          resonance: cueSummary("resonance", { state, snap, start, beyond, said, vtlnRef: ref }),
        };
      }
      const pitchTrail = t.pitch.tick(states.pitch, rowValue("pitch", p.line));
      const reading = rowValue("resonance", inputs, states.resonance), resonanceTrail = t.resonance.tick(states.resonance, reading);
      const roughTrail = t.rough.tick(states.resonance === "rough" ? "live" : states.resonance, reading);
      setView((v) => ({
        snap,
        state,
        reader,
        start,
        said,
        canStart: reader === "net" && startMark.ready(1000 * snap.t),
        beyond,
        everVoiced: v.everVoiced || !!p.pitchVoiced,
        sr,
        trails: {
          pitch: pitchTrail,
          resonance: resonanceTrail,
          rough: roughTrail,
        },
      }));
    }, TRAIL_EVERY_MS);
    const offAll = onDeleteAll(() => { for (const trail of Object.values(t)) trail.clear(); });
    return () => { clearInterval(id); offAll(); };
  }, [resonanceRef, earlierRef, startMark]);

  // A new reading (or its removal): only the snapshot changes between ticks.
  // The trails and the screen-reader text keep the tick's clock; a
  // hidden page runs no animation frames, and the tick covers it. The network
  // has one 25 times a second: the marker, which glides for as long, takes
  // every fifth; the line has them all.
  useEffect(() => {
    if (!subscribeResonance) return undefined;
    let frame = null, shownAt = -Infinity;
    const show = () => {
      frame = null;
      const snap = resonanceRef?.current ?? null, now = performance.now();
      if (snap?.reader === "net" && now - shownAt < NET_MARKER_MS) return;
      shownAt = now;
      setView((v) => (v.snap === snap ? v : { ...v, snap, said: startMark.said() })); // the words with the value they are about
    };
    const unsubscribe = subscribeResonance(() => { frame ??= requestAnimationFrame(show); });
    return () => { unsubscribe(); if (frame !== null) cancelAnimationFrame(frame); };
  }, [resonanceRef, subscribeResonance, startMark]);

  const snap = view.snap, net = snap?.reader === "net", ref = net ? snap.ref : earlierRef;
  const same = view.reader === (net ? "net" : "earlier"); // what the last tick saw is of the reader that draws now
  const inputs = { pitchVoiced, pitchHolding, quiet, noPitch, following, line, snap, workerStatus: resonanceStatus };
  const newest = shownResonance(cueRowStates({ ...inputs, hasRef: !!ref }).resonance, inputs);
  // The earlier reading's words wait until a change has stood for a while; the network's marker, words and button are always of one state.
  const rState = !net && steadyChange(view.state, newest, quiet) ? view.state : newest;
  const rNarrow = rState === "narrowband";
  const rough = net && atRough(snap, rState);
  // Not from a reading that is of another voice, or old. (The network's start is of the last seconds of voice, so it can be set in a pause too; but
  // only of values at full strength: beside a rough one it would land somewhere else than the marker.)
  const canStart = snap?.u != null && (net ? same && view.canStart && !rough : ["live", "settling"].includes(rState));
  const setStart = useMemo(() => ({
    disabled: !canStart,
    run: () => {
      const { u = null, reader = "earlier", t = 0 } = resonanceRef.current ?? {};
      startMark.set(u, reader, 1000 * t);
      setView((v) => ({ ...v, reader, start: startMark.value(reader), said: 0 }));
    },
  }), [canStart, startMark, resonanceRef]);
  const start = same ? view.start : null;

  // Stable props for the memoised drawings: bands / highlights / info follow
  // the direction and the reference assets only.
  const pitchBands = useMemo(() => bandsFor("pitch", null, axes), [axes]);
  const resonanceBands = useMemo(() => (ref ? bandsFor("resonance", ref, axes) : null), [ref, axes]);
  const pitchHighlight = useMemo(() => highlightFor("pitch", direction, null, axes), [direction, axes]);
  const resonanceHighlight = useMemo(() => (ref ? highlightFor("resonance", direction, ref, axes) : null), [direction, ref, axes]);
  const pitchInfo = useMemo(() => ({
    urgent: null,
    texts: [streak ? `${PITCH_INFO} ${PITCH_STREAK}` : PITCH_INFO, directionNote("pitch", direction)].filter(Boolean),
  }), [direction, streak]);
  // Phone-quality audio: the reason the cue is paused comes first.
  const readers = net ? ref.readers : null;
  const resonanceInfo = useMemo(() => {
    const text = readers ? netInfo(readers) : RESONANCE_INFO;
    return { urgent: rNarrow ? NARROWBAND_INFO : null, texts: [streak ? `${text} ${RESONANCE_STREAK}` : text, directionNote("resonance", direction), RESONANCE_START].filter(Boolean) };
  }, [direction, rNarrow, streak, readers]);

  return {
    everVoiced: view.everVoiced || pitchVoiced,
    // The big number IS the thumb: the 1.5 s level the target judges.
    pitch: {
      ...pitchReadout({ ...line, direction }),
      value: rowValue("pitch", line),
      beyond: 0,
      bands: pitchBands,
      highlight: pitchHighlight,
      trail: view.trails.pitch,
      srText: view.sr.pitch,
      info: pitchInfo,
    },
    resonance: {
      state: rState,
      held: net ? ![1, null].includes(dotOpacity(rState)) : rState === "holding" || (quiet && dotOpacity(rState) !== null),
      value: rowValue("resonance", inputs, rState),
      beyond: resonanceClamp(snap),
      words: resonanceHeader(rState, snap, start, view.beyond, view.said),
      setStart: resonanceComes(rState) ? setStart : null,
      startX: start != null && !rNarrow ? axisPos("resonance", start, { axes })?.x ?? null : null,
      color: COLORS.neutralTrace,
      hollow: false,
      bands: resonanceBands,
      highlight: resonanceHighlight,
      trail: same && !rNarrow ? view.trails[rough ? "rough" : "resonance"] : NO_TRAIL, // behind a marker at full strength only values of that strength
      srText: view.sr.resonance,
      info: resonanceInfo,
    },
  };
}
