"""physical_tlm.py -- real articulation, physically resized: diffTLM (MIT) reads the tract shapes out of a real reader's sound, and its simulator speaks them again with another tract length or another pitch

  <python with jax, flax, parselmouth> -I physical_tlm.py --clips=<dir with clips.json> --out=<dir> --code=<difftlm checkout at cce8464> --weights=<difftlm-english.safetensors> [--share=0/3]

physical.py clips makes the 24 s clips; physical.py make --tlm=<out> takes the voices up. Length change p %: 15.5 cm x exp(-p / 100), so every resonance moves by p % and that is the truth. The pitch is the reader's own
contour, moved to the median asked for; the noise parts stay as the encoder read them. Three to five minutes per reader, on three to four processor threads whatever the flags below say. Run --share=0/2 and 1/2 side by side, then once with --join."""
import glob, json, math, os, sys, time, types
os.environ["XLA_FLAGS"] = "--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1"; os.environ["OMP_NUM_THREADS"] = "1"
A = dict(q[2:].split("=", 1) if "=" in q else (q[2:], "1") for q in sys.argv[1:]); out = A["out"]; os.makedirs(out, exist_ok=True)
if "join" in A: V = [v for f in sorted(glob.glob(out + "/voices.*.json")) for v in json.load(open(f))]; json.dump(V, open(out + "/voices.json", "w")); sys.exit(print(len(V), "voices,", len({v["body"] for v in V}), "readers"))
if os.name == "nt": import ctypes; k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x4000)
for n in ("librosa", "soundfile", "swift_f0", "tyro", "huggingface_hub"): sys.modules[n] = types.ModuleType(n)      # imported by the package, not used here
sys.modules["swift_f0"].SwiftF0 = None; sys.modules["huggingface_hub"].hf_hub_download = None; sys.path.append(A["code"]); v = types.ModuleType("difftlm.viz"); v.save_tract_visualizations = None; sys.modules["difftlm.viz"] = v
import numpy as np, jax, jax.numpy as jnp, parselmouth
from flax import nnx
from difftlm.jax.glottis import lf_pulse
from difftlm.jax.infer_autoencoder import load_autoencoder
from difftlm.jax.tract import SimulatorOptions, TransmissionLineSimulator
SR = 16000; sim = TransmissionLineSimulator(SimulatorOptions(SR=SR, TF=3.0, N=32, win_size=.025, fft_size=1024)); enc = load_autoencoder(A["weights"], n_windows=sim.n_windows, n_sections=sim.N); C = sim.NF; T = 8 * C
VOICES = [(f, 0) for f in (80, 100, 140, 190, 230, 270)] + [(f, p) for f in (100, 230) for p in (-10, -5, 5, 10)]


@nnx.jit
def read(m, x): a, g, _, r, _, _ = m(x[None]); return a[0], g[0], r[0]


@jax.jit
def speak(a, g, r, u, L, key):
    k1, k2 = jax.random.split(key); up = lambda q: jnp.interp(jnp.linspace(0., 1., C), jnp.linspace(0., 1., q.shape[-1]), q); return sim.rollout(up(r) * u + jax.random.normal(k1, u.shape) * up(g), a, L=L, key=k2)


k, of = map(int, A.get("share", "0/1").split("/")); V = []
for r in json.load(open(A["clips"] + "/clips.json"))[k::of]:
    t0 = time.time(); x = np.fromfile(r["file"], "<f4")[:T]; x = np.pad(x, (0, T - len(x))); x = x - x.mean(); x = (x / np.abs(x).max()).astype(np.float32); p = parselmouth.Sound(x.astype(float), SR).to_pitch_ac(.01, 60, pitch_ceiling=450); f = p.selected_array["frequency"]; g = np.arange(T // 256) * 256 / SR
    on = np.interp(g, p.xs(), (f > 0) * 1.); f0 = np.interp(g, p.xs()[f > 0], f[f > 0]); m = float(np.median(f[f > 0])); f0 = np.clip(f0, m / 1.5, m * 1.5); rm = np.array([np.sqrt(np.mean(x[max(0, int(q * SR) - 256):int(q * SR) + 256] ** 2)) for q in g]); rm = rm / rm.max(); Z = [read(enc, jnp.asarray(x[j * C:(j + 1) * C])) for j in range(8)]
    for hz, pc in VOICES:
        u = np.asarray(lf_pulse(jnp.asarray(f0 * hz / m, jnp.float32), jnp.asarray(rm, jnp.float32), jnp.asarray(1 - on, jnp.float32), key=jax.random.key(1), sr=SR, nf=T), np.float32); y = np.concatenate([np.asarray(speak(*Z[j], jnp.asarray(u[j * C:(j + 1) * C]), jnp.float32(15.5 * math.exp(-pc / 100)), jax.random.key(10 + j))) for j in range(8)])
        fn = f"{out}/{r['body']}-{hz}{pc:+d}.f32"; y.astype("<f4").tofile(fn); V.append(dict(body=r["body"], sex=r["sex"], f0=hz, p=pc, file=fn))
    json.dump(V, open(f"{out}/voices.{k}.json", "w")); print(r["body"], round(m), "Hz", round(time.time() - t0), "s", flush=True)
