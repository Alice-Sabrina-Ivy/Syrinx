// useVersions.js — changed versions of one take, each asked for once and kept in the visit: going back, another tab, or the microphone going on makes none twice.
import { useEffect } from "react";
import { visit } from "../session.js";
import { versions } from "../shaper.js";

const same = (a, b) => a.st === b.st && a.pct === b.pct, changed = (v) => v.st !== 0 || v.pct !== 0;
const NONE = Object.freeze({ take: null, asked: [], over: [], versions: [], loud: false, problem: null });

/** kept.line: the last request of this visit, for one goes after the other (the worker behind it does one thing at a time); kept.made: { take, asked, over: Step[] whose answer is in, versions: Version[], loud, problem } */
function ask(take, steps) {
  const made = () => { const { made: m } = visit.getState().kept; return m?.take === take ? m : { ...NONE, take }; };
  const wanted = () => visit.getState().kept.usual?.includes(take);
  const put = (patch) => { if (wanted()) visit.keep({ made: { ...made(), ...patch } }); };
  const fresh = steps.filter((s, i) => steps.findIndex((q) => same(q, s)) === i && !made().asked.some((a) => same(a, s)));
  if (!fresh.length) return;
  put({ asked: [...made().asked, ...fresh] });
  visit.keep({ line: (visit.getState().kept.line ?? Promise.resolve()).then(async () => {
    if (!wanted()) return;
    let answer;
    try { answer = await versions(take, fresh, (v) => put({ versions: [...made().versions, v] })); } catch { answer = { loud: false, problem: "browser" }; }
    put({ over: [...made().over, ...fresh], loud: made().loud || answer.loud, problem: made().versions.some(changed) ? null : answer.problem });
  }) });
}

/** What is there of a take's versions. of(step): it, or null; the nearest one when the limits made two the same (never the unchanged one for a change). ready(step): no answer is outstanding */
export function madeOf(kept, take) {
  const m = take && kept.made?.take === take ? kept.made : NONE, ready = (step) => m.over.some((s) => same(s, step));
  const of = (step) => m.versions.find((v) => same(v.want, step)) ?? null, far = (v, s) => Math.abs(v.st - s.st) + Math.abs(v.pct - s.pct) / 4;
  return { ...m, of, ready, near: (step) => of(step) ?? (ready(step) ? m.versions.filter((v) => changed(v) === changed(step)).sort((a, b) => far(a, step) - far(b, step))[0] ?? null : null) };
}

export function useVersions(kept, take, steps) {
  useEffect(() => { if (take) ask(take, steps); });
  return madeOf(kept, take);
}
