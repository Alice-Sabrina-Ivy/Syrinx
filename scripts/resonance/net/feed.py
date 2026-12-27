"""feed.py -- prepares the training steps ahead of time in helper processes, so that the card never waits: reads the readers' sound and tracks, draws what happens to them, plans creak and damage.

An item's content depends only on (seed, its number): a resumed training gets exactly the items it would have had. ("step" below = one item, enough for `per` training steps)"""
import multiprocessing as mp, os, queue, sys, threading, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np


class Maker:
    """content of one item, enough for `per` training steps: `pairs` new pairs of versions and the damage for `bs` rows, both per training step"""
    def __init__(s, speech, more, tracks, sims, seed, pairs, bs, length, per=1, only=None, light=1., damaged=(.45,), balanced=False, bigger=1., same=0., high=0., still=0.):
        import sound; from readers import Readers
        s.snd = sound; s.CK, _, s.CM = sound.simulators(sims); s.R = Readers(speech, more, tracks); s.light, s.damaged = light, damaged; s.kind, s.same, s.still = dict(balanced=balanced, bigger=bigger, high=high), same, still; s.seed, s.pairs, s.bs, s.N = seed, pairs * per, bs * per, length; s.n = int(1.25 * length) + sound.SPARE
        s.ids = np.asarray(only if only is not None else np.flatnonzero(s.R.share > 0)); s.ids = s.ids[s.R.frames[s.ids] * 160 > s.n + 1600]; w = s.R.share[s.ids] if only is None else np.ones(len(s.ids)); s.w = w / w.sum()

    def rng(s, step, what): return np.random.default_rng([s.seed, what, step + 2 ** 20])

    def versions(s, step):
        g = s.rng(step, 1); R, n = s.R, s.n; i = np.repeat(g.choice(s.ids, s.pairs, p=s.w), 2); a = np.array([g.integers(0, (R.frames[k] * 160 - n) // 160) for k in i]); T = n // 160 + 1; same = equal = None
        if s.same: same = np.zeros(len(i), bool); same[1::2] = g.random(s.pairs) < s.same; a[1::2] = np.where(same[1::2], a[::2], a[1::2])         # the second version is the same passage
        if s.still: equal = np.zeros(len(i), bool); equal[1::2] = g.random(s.pairs) < s.still
        x = np.stack([R.sound(k, 160 * q, n) for k, q in zip(i, a)]); plan = s.snd.draw_versions(R.f0[i], g, light=s.light, same=same, equal=equal, **s.kind); j = np.flatnonzero(plan["source"] == s.snd.CREAK)
        creak = [s.snd.draw_creak(s.CK, x[k], plan, k, s.N, g) for k in j]; creak = ({k: np.stack([c[0][k] for c in creak]).astype(np.float32) for k in creak[0][0]}, {k: np.array([c[1][k] for c in creak], np.float32) for k in creak[0][1]}) if len(j) else None
        return dict(i=i, same=same if s.same else equal, x=x, tracks=np.stack([R.track(k, q, T) for k, q in zip(i, a)]), plan=plan, creak=creak, piece=(a * 160 + n // 2) // 160000)       # piece: which 10 s of the reader the version's middle lies in

    def make(s, step, batch=True):
        o = s.versions(step)
        if batch:           # one list per share of damaged rows asked for
            o["damage"], o["kinds"] = [], []
            for k, d in enumerate(s.damaged): passes, kinds = s.snd.draw_damage(s.CM, s.bs, s.rng(step, 2 + k), d); o["damage"].append([(r, {k: v.numpy() for k, v in p.items()}, q) for r, p, q in passes]); o["kinds"] += kinds
        return o


def helper(k, of, first, start, last, crowded, out, args):
    """steps first + k, first + k + of, ...; before `start` only the versions (they fill the pool)"""
    import torch, pc; torch.set_num_threads(1); pc.priority("below"); m = Maker(**args); idle = False
    for step in range(first + k, last, of):
        if crowded.value != idle: idle = bool(crowded.value); pc.priority("idle" if idle else "below")
        if step // of % 40 == 0: pc.trim()          # the readers' files are mapped into memory: hand the pages back, or they count as used on this PC
        out.put(m.make(step, step >= start))


class Feed:
    """for step, content in Feed(...): steps in order. waited: seconds the reader of this loop has waited"""
    def __init__(s, first, start, last, args, helpers=2, ahead=3):
        c = mp.get_context("spawn"); s.crowded = c.Value("b", 0); s.q = [c.Queue(ahead) for _ in range(helpers)]; s.p = [c.Process(target=helper, args=(k, helpers, first, start, last, s.crowded, s.q[k], args), daemon=True) for k in range(helpers)]; [p.start() for p in s.p]
        s.first, s.last, s.waited, s.ready, s.gone = first, last, 0., queue.Queue(4), False; threading.Thread(target=s._collect, daemon=True).start()

    def _collect(s):
        for step in range(s.first, s.last):
            k = (step - s.first) % len(s.q)
            while True:
                try: o = s.q[k].get(timeout=5); break
                except queue.Empty:
                    if s.gone: return
                    if not s.p[k].is_alive(): s.ready.put(RuntimeError(f"helper {k} ended with code {s.p[k].exitcode}")); return
            s.ready.put(o)

    def __iter__(s):
        for step in range(s.first, s.last):
            t = time.perf_counter(); o = s.ready.get(); s.waited += time.perf_counter() - t
            if isinstance(o, Exception): raise o
            yield step, o

    def close(s): s.gone = True; [p.terminate() for p in s.p]
