"""round5_page.py -- the page's lines of round 5 (measurements/resonance-net-prereg-2026-12-21.md, section 22) for a candidate against P1, women / men: help H1-H3, harm W1-W10.

  python -I round5_page.py --dir=<dir> --net=V1 [--practice]

<dir>/page/<net>.json      per set and sex, "rows": one entry per stream with who, value (% of the heard time with a value of now), words, spread, jump, half, slow, error, size, voice; made by replaying the sounds through the page's own rules
<dir>/page/<net>/<set>.json, .f32      the replay's tables (columns: time, heard, value, of now, ..) for the creep
<dir>/attack/<net>/sc.json      breaking_score.py --json, P1 and the candidate
Differences are per person; 90 % interval over people. --practice: the practice sets of round5.py; the lines that need other sets are left out.
"""
import json, os, sys
import numpy as np

A = dict((a[2:].split("=", 1) + [""])[:2] for a in sys.argv[1:]); Q, n = A["dir"] + "/", A["net"]; pr = "practice" in A; X = "" if pr else "x"
J = [json.load(open(f"{Q}page/{k}.json")) for k in ("P1", n)]; g = np.random.default_rng(0); fails = []; helps = {}


def per(sets, key, x, voice=None):
    """(people, 2): mean over a person's rows of all these sets, P1 and the candidate; only rows both have; still5 and turns5 are the same readers"""
    by={}
    for s in sets:
        if s not in J[0] or s not in J[1]: continue
        for a, b in zip(J[0][s][x]["rows"], J[1][s][x]["rows"]):
            if voice and a.get("voice")!=voice: continue
            if np.isfinite(a.get(key, np.nan)) and np.isfinite(b.get(key, np.nan)): by.setdefault(("5" if s[:6] in ("still5", "turns5") else s.split("-")[0], a["who"]), []).append((a[key], b[key]))
    return np.array([np.mean(v, 0) for v in by.values()]).reshape(-1, 2)


def d(v): e=v[:, 1]-v[:, 0]; b=g.integers(0, len(e), (4000, len(e))); return (e.mean(), *np.quantile(e[b].mean(1), [.05, .95]))


def line(name, what, V, ok, harm=True):
    """V: {sex: people x 2}; ok(sex, P1 mean, candidate mean, difference, low, high)"""
    if min(map(len, V.values()))<4: print(f"{name:3s} {what:58s} -"); return None
    r=[]; t=f"{name:3s} {what:58s}"
    for x in "FM": m, lo, hi=d(V[x]); a, b=V[x].mean(0); q=ok(x, a, b, m, lo, hi); r.append(q); t+=f" {'women' if x=='F' else 'men'} n {len(V[x])}: {a:.2f} -> {b:.2f}, {m:+.2f} [{lo:+.2f} {hi:+.2f}]{'' if q else ' MISSED'} |"
    print(t); (fails.append(name) if harm and not all(r) else None); return all(r)


S=lambda *c: [f"still5{X}-{k}" for k in c]; T=lambda *c: [f"turns5{X}-{k}" for k in c]; both=lambda f: {x:f(x) for x in "FM"}
same=S("clean") if pr else ["reading","fresh","talk"]
helps["H1"]=line("H1","wrong words, unchanged voice, % of the time", both(lambda x:per(same,"words", x)), lambda x, a, b, m, lo, hi:(b<=.85*a and hi<0) if x=="F" else hi<1, False)
hv=lambda x:np.concatenate([per([f"high5{X}-300"],"value", x)]+([] if pr else [per(["styles"],"value", x,"H")]))
helps["H2"]=line("H2","time with a value, high voices", both(hv), lambda x, a, b, m, lo, hi:(m>=4 and lo>0) if x=="F" else lo>-2, False)
helps["H3"]=line("H3","time with a value, room, webcam, dull", both(lambda x:per(S("room","webcam")+T("room","webcam","dull12","dull20"),"value", x)), lambda x, a, b, m, lo, hi:(m>=3 and lo>0) if x=="F" else lo>-2, False)
ch=T("clean","room")+([] if pr else ["turns"])
line("W1","half of a change, s", both(lambda x:per(ch,"half", x)), lambda x, a, b, m, lo, hi:m<=.10); line("W1","slowest tenth of the changes, s", both(lambda x:per(ch,"slow", x)), lambda x, a, b, m, lo, hi:m<=.25)
line("W2","share of a change that is shown", both(lambda x:per(ch,"size", x)), lambda x, a, b, m, lo, hi:m>=-.03 or .95<=b<=1.05); line("W3","error in the first 3 s after a change, %", both(lambda x:per(ch,"error", x)), lambda x, a, b, m, lo, hi:m<=.3)
line("W4","time with a value, usual voice", both(lambda x:per(same+["turns"],"value", x)), lambda x, a, b, m, lo, hi:m>=-1)
if not pr:
    for v, t in (("L","deep"), ("O","loud")): line("W4",f"time with a value, {t} voice", both(lambda x:per(["styles"],"value", x, v)), lambda x, a, b, m, lo, hi:m>=-2)
    line("W5","time with a value, creak", both(lambda x:per(["creak"],"value", x)), lambda x, a, b, m, lo, hi:m>=-1)
line("W6","spread of an unchanged voice, %", both(lambda x:per(same,"spread", x)), lambda x, a, b, m, lo, hi:m<=.05); line("W6","change within 1 s, unchanged voice, %", both(lambda x:per(same,"jump", x)), lambda x, a, b, m, lo, hi:m<=.05)
if not pr:
    TRUE=dict(L=(-2.3, -3.0), O=(1.5, 1.3), H=(3.6, 4.2))
    for v, m in TRUE.items():
        t="W7  "+{"L":"deep","O":"loud","H":"high"}[v]+" voice against the usual one, %, median (formants say "+" / ".join(map(str, m))+")"; ok=True
        for x, w in zip("FM", m): a, b=(j["styles"][x]["level "+v] for j in J); q=abs(b-w)<=abs(a-w)+.7; ok&=q; t+=f" {x}: {a:+.1f} -> {b:+.1f}{'' if q else ' MISSED'}"
        print(t); ok or fails.append("W7")
        line("W8",f"wrong words, {v}, % of the time", both(lambda x:per(["styles"],"words", x, v)), lambda x, a, b, m, lo, hi:m<=2)
o=[]
for x in "FM":
    q=[]
    for name in ("P1", n):
        for s in S("clean"):
            R=json.load(open(f"{Q}page/{name}/{s}.json", encoding="utf-8")); Y=np.fromfile(f"{Q}page/{name}/{s}.f32","<f4"); z=[]
            for r in R:
                if r["sex"]!=x: continue
                T_=Y[r["at"]:r["at"]+r["n"]*r["C"]].reshape(-1, r["C"]); k=T_[:, 3]>0; t=T_[:, 0]; a, b=k&(t>5)&(t<=25), k&(t>42); (a.sum()>50 and b.sum()>50) and z.append(T_[b, 2].mean()-T_[a, 2].mean())
            q.append(np.median(z))
    o.append(q)
ok=all(abs(q[1])<=max(.5, abs(q[0])) for q in o); print(f"W9  creep over a minute, %, median: women {o[0][0]:+.2f} -> {o[0][1]:+.2f}, men {o[1][0]:+.2f} -> {o[1][1]:+.2f}{'' if ok else ' MISSED'}"); ok or fails.append("W9")
f=f"{Q}attack/{n}/sc.json"
if os.path.exists(f):
    B=json.load(open(f)); K=[(s, k) for s in ("tubes","size","readers") for k in B[s] if "P1" in B[s][k] and n in B[s][k]]; get=lambda N, x, q: np.array([B[s][k][N][x][q] for s, k in K], float); still=[i for i, (s, k) in enumerate(K) if k.startswith(("plain high","slide","climbing","turns 0"))]
    for x in "FM":
        a, b=(get(N, x,"over5") for N in ("P1", n)); m=np.nanmean(b)-np.nanmean(a); w=max(np.nanmax((get(n, x, q)-get("P1", x, q))[still]) for q in ("false","over5")); q=m<=1 and w<=3; print(f"W10 attack, {'women' if x=='F' else 'men'}: time over 5 % off, mean of {len(K)} kinds {np.nanmean(a):.1f} -> {np.nanmean(b):.1f}; same tract, other pitch: largest rise of false words or of time over 5 % {w:+.1f} points{'' if q else ' MISSED'}"); q or fails.append("W10")
else: print("W10 attack: not run")
print("HELP:", {k:v for k, v in helps.items()},"->","enough" if helps["H1"] and (helps["H2"] or helps["H3"]) else "not enough"); print("HARM lines missed on the page:", sorted(set(fails)) or "none")
