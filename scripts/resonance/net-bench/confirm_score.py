"""confirm_score.py -- the frozen network and the baselines on the confirmation sets (plan, sections 8, 12 and 18). Nothing is fitted: every line's constants are copied from its development scores.

  python -I confirm_score.py --bench=<confirm dir> --raw=<confirm raw dir> --dev-raw=<development raw dir> --ckpt=<exported int8 weights as a checkpoint> --frozen=<dev name whose const.json is frozen> --t2=<T2.pt> [--full]
"""
import json, math, os, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *
import bench as BE, readout as RO, run as RUN, score as SC, selftest as ST
from line import Line, the_set
SX, med, nine, rnd, by_sex = "FM", SC.med, SC.nine, SC.rnd, SC.by_sex
ALL = ("live", "clean", "steady", "background", "start", "pitch", "pairs", "nst", "svd", "ears", "scale")


def whole(L, st, gate=True):
    """one long reading per row: its value and its stated error, percent"""
    S = the_set(L.bench, st); v, la, lb = L.raws(st); w = np.exp(np.clip(la, *RO.LA)) * S.on * (S.V if gate else 1); K = np.maximum(w.sum(1), 1e-9); B = (w * np.exp(np.clip(lb, *RO.LB))).sum(1) / K; c1, c2, _ = L.constants()
    return 100 * (w * v).sum(1) / K, 100 * np.sqrt(c1 / K + c2 * B)


def nst(L, M):
    """one voice through two real microphones at once"""
    S = the_set(L.bench, "nst"); y, s = whole(L, "nst"); i = {(v, k): j for j, (v, k) in enumerate(zip(S.voice_id, S.kind))}; P = list(dict.fromkeys(S.voice_id)); a, b = (np.array([i[(p, m)] for p in P]) for m in ("close", "distant")); sx = S.sex[a]; d = y[b] - y[a]
    M["two microphones, difference, median"], M["two microphones, 9 of 10"], M["two microphones, signed"] = by_sex(sx, np.abs(d)), by_sex(sx, np.abs(d), nine), by_sex(sx, d)
    if not L.plain: q = np.hypot(s[a], s[b]); M["two microphones, stated"] = by_sex(sx, q); M["two microphones, covered (%)"] = by_sex(sx, 100.0 * (np.abs(d) <= q), np.nanmean)
    for m, k in (("close", a), ("distant", b)): M[f"AUC NST {m}"] = rnd(auc(y[k][sx == "F"], y[k][sx == "M"]), 3); M[f"place NST {m}"] = by_sex(sx, y[k])


def svd(L, M):
    """from a person's low to their high pitch on a, i, u: what is read against what the formants did"""
    S = the_set(L.bench, "svd"); y, _ = whole(L, "svd", False); i = {(v, k): j for j, (v, k) in enumerate(zip(S.voice_id, S.kind))}; P = list(dict.fromkeys(S.voice_id)); sx = np.array([S.sex[i[(p, "a-h")]] for p in P]); r, m, raw = [], [], []
    for p in P:
        q = [(y[i[(p, f"{v}-h")]] - y[i[(p, f"{v}-l")]], e["measured"], e["raw"]) for v in "aiu" if (e := S.rows[i[(p, f"{v}-h")]]["extra"]) and np.isfinite(e["measured"])]
        z = np.mean(q, 0) if len(q) == 3 else [np.nan] * 3; r.append(z[0]); m.append(z[1]); raw.append(z[2])
    r, m, raw = map(np.array, (r, m, raw)); M["low to high, read"], M["low to high, measured"], M["low to high, measured without correction"] = by_sex(sx, r), by_sex(sx, m), by_sex(sx, raw)
    M["low to high, |read - measured|, median"], M["low to high, read - measured, median"] = by_sex(sx, np.abs(r - m)), by_sex(sx, r - m); ok = np.isfinite(r - m); M["low to high, correlation"] = {x: rnd(SC.rank_corr(r[ok & (sx == x)], m[ok & (sx == x)])) for x in SX}


def outcome(R, T2, S0):
    """[what, limit for success, value women / men, held; limit for a partial success, held]"""
    M, O = R["M"], []; q, n = SC.ratio_on_common(M["_cost"], T2["M"]["_cost"]); z, _ = SC.ratio_on_common(M["_cost"], S0["M"]["_cost"]); f = lambda v: " / ".join("-" if a is None else f"{a:.3g}" if isinstance(a, float) else str(a) for a in v)
    add = lambda what, limit, v, ok, plimit="", pok=None: O.append(dict(what=what, limit=limit, value=v if isinstance(v, str) else f(v), ok=bool(ok), partial_limit=plimit, partial_ok=None if pok is None else bool(pok)))
    Q = [M["Q"][x] for x in SX]; add("Q", "<= 4.3", Q, max(Q) <= 4.3)
    t = [float(q[x][0]) for x in SX]; add("Q against T2", "<= .80", t, max(t) <= .8, "<= .90", max(t) <= .9); t = [float(z[x][0]) for x in SX]; add("Q against the shipped line (its half of the voices)", "< 1", t, max(t) < 1)
    for k, (g, lim) in enumerate((("everyday", .95), ("voice", .95), ("damage", .85), ("light", .85))): t = [float(q[x][k + 1]) for x in SX]; add(f"Q against T2, {g}", f"<= {lim}", t, max(t) <= lim, "<= 1", max(t) <= 1)
    G = [g for g in SC.verdicts(M, T2["M"], R["name"]) if any(ok is not None for _, ok in g[4].values()) and g[0] not in (9, 11, 13)]
    for g in sorted({g[0] for g in G}): bad = [f"{w} {f([v for v, _ in r.values()])}" for k, w, _, _, r in G if k == g and any(ok is False for _, ok in r.values())]; add(f"guard {g}", "all", "; ".join(bad) or "holds", not bad, "holds" if g in (1, 6, 7) else "", not bad if g in (1, 6, 7) else None)
    A_ = {k: M[k] for k in M if k.startswith("AUC ") and M[k] is not None}; add("women above men (AUC): " + ", ".join(k[4:] for k in A_), ">= .97", list(A_.values()), min(A_.values()) >= .97)
    v = [M["two microphones, difference, median"][x] for x in SX]; add("two real microphones, median difference", "<= 2 %", v, max(v) <= 2); v = [M["two microphones, 9 of 10"][x] for x in SX]; add("... nine of ten", "<= 4 %", v, max(v) <= 4); v = [M["two microphones, covered (%)"][x] for x in SX]; add("... covered by the stated error", ">= 60 %", v, min(v) >= 60)
    v = [M["low to high, |read - measured|, median"][x] for x in SX]; add("low to high natural pitch, read against measured", "<= 2 %", v, max(v) <= 2)
    a, b, c = (m["M"]["EARS rank"] for m in (R, T2, S0)); add("EARS, closed people, rank correlation, all / women / men", f"over {b['both']} (T2) and {c['both']} (shipped); each sex >= T2 {b['F']} / {b['M']}", [a[k] for k in ("both", "F", "M")], a["both"] > max(b["both"], c["both"]) and a["F"] >= b["F"] and a["M"] >= b["M"])
    return O, q, z, n


if __name__ == "__main__":
    a = args(); idle(); B, W, D = a["bench"], a["raw"], a["dev_raw"]; sets = [s for s in ALL if os.path.exists(f"{B}/{s}.json")]
    for n, src in (("N3", a["frozen"]), ("T2", "T2"), ("S0", "S0"), ("T2+S0", "T2+S0"), ("pitch", "T2")):
        os.makedirs(f"{W}/{n}", exist_ok=True)
        if not os.path.exists(f"{W}/{n}/const.json"): shutil.copy(f"{D}/{src}/const.json", f"{W}/{n}/const.json")
    BE.answers(B, W, "N3", a["ckpt"], sets); BE.answers(B, W, "T2", a["t2"], sets); T = Line(B, W, "T2"); json.dump(dict(c1=.5, c2=1., c3=0., k1=1., k2=1., h_balanced=.6, min_voice_s=0, version=SC.VERSION, d1=1., d2=1.), open(f"{W}/pitch/const.json", "w"))
    for st in sets:
        if st != "svd" and not os.path.exists(f"{W}/pitch/{st}.npy"): RUN.save(W, "pitch", st, np.stack(ST.made(B, W, "pitch", st, T)).astype(np.float32))
    R = {}
    for n in ("N3", "T2", "T2+S0", "S0", "pitch"):
        if not Line(B, W, n).has("live"): continue
        R[n] = r = SC.score(B, W, n); L = Line(B, W, n); M = r["M"]; [M.pop(k, None) for k in ("AUC dev", "AUC conf")]
        if L.has("clean"): S = the_set(B, "clean"); y = L.level("clean"); M["AUC archive 10"] = rnd(auc(*(y[(S.sex == x) & np.isfinite(y)] for x in SX)), 3); M["place archive 10"] = by_sex(S.sex, y)
        if n in ("N3", "T2", "pitch") and L.has("nst"): nst(L, M)
        if n in ("N3", "T2") and L.has("svd"): svd(L, M)
    r = dict(R["N3"], M={k: v for k, v in R["N3"]["M"].items()}); SC.report(r, [R[n] for n in ("T2", "T2+S0", "S0", "pitch") if n in R], "full" in a); print()
    for k in ("AUC archive 10", "AUC NST close", "AUC NST distant", "AUC EARS", "two microphones, difference, median", "two microphones, 9 of 10", "two microphones, signed", "two microphones, stated", "two microphones, covered (%)", "low to high, read", "low to high, measured", "low to high, measured without correction", "low to high, |read - measured|, median", "low to high, read - measured, median", "low to high, correlation", "EARS rank", "EARS high", "EARS low", "EARS loud"):
        print(f"{k:50s}" + "".join(f"{n}: {SC.cell(R[n]['M'], k)}" .ljust(26) for n in R))
    print({k: R["N3"]["M"][k] for k in ("_EARS H measured", "_EARS L measured", "_EARS O measured")})
    if "S0" in R:
        O, q, z, n = outcome(R["N3"], R["T2"], R["S0"]); print("\nOUTCOME, women / men")
        for o in O: print(f"{'ok  ' if o['ok'] else 'FAIL'} {o['what'][:70]:70s} {o['limit'][:60]:>30s}  {o['value']}" + ("" if o["partial_ok"] is None else f"   [partial {o['partial_limit']}: {'ok' if o['partial_ok'] else 'FAIL'}]"))
        json.dump(dict(outcome=O, M={n: {k: v for k, v in r["M"].items() if not k.startswith("_cost")} for n, r in R.items()}), open(f"{W}/confirm.json", "w"))
