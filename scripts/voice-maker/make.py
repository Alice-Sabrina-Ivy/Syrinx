"""make.py - a trained voice maker becomes the app's file, in one command.
  python -I make.py --net=<net-*.pt> --code=<the measuring's folder: net.py, inputs.py, render.py, measure.py> [--form=, --fall=<as in export.py>] [--write] [--quick] [--units=1] [--cases=<folder>]

  1  export.py     the file in the app's form, and one in 32 bit to hold it against -> build/voice-maker/ (gitignored)
  2  check.py      both against the training's own network in torch, on real voices, whole and in pieces
  3  check.mjs     the same through the app's runner and ONNX Runtime Web
  4  whole.py      the whole way from a recording to the finished sound in the app's own modules, 32-bit file, against the measuring's code calculated in 64 bit
  5  cost.py       finished sound of the training's 23 measuring voices, both files, the limits of measurements/voice-maker-file-plan-2026-12-29.md
  6  the file goes to build/models/voice-maker/voice-maker.onnx; its size and sha256 are printed. --write puts them into src/voice-preview/maker-model.js, whose mirrorCommit is null then: the published file is another one
  7  tests/voice-preview/maker-net-test.js, which then runs the file too
--quick ends after 3: nothing is known about the sound then, so the file stays in build/voice-maker/app.onnx, for trying things out, and --write is refused.
Stops at the first thing that is not right, before 6. Needs torch, onnx, onnxruntime, and for 4 what measure.py needs. --code is not the training's own folder but the measuring's, which has the app's corrections
at use (README.md); a folder without them is refused.
--cases: where the inputs of real voices are kept for check.mjs and bench.mjs (default build/voice-maker/cases; made of recordings: never commit them)."""
import hashlib, os, re, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(os.path.dirname(HERE)); WORK = REPO + "/build/voice-maker"; MODEL = REPO + "/src/voice-preview/maker-model.js"


def main():
    a = dict((q[2:].split("=", 1) + [""])[:2] for q in sys.argv[1:])
    if "net" not in a or "code" not in a: sys.exit(__doc__)
    if "quick" in a and "write" in a: sys.exit("--write names the file that the app will take. What the rounding costs grows with training, so that needs the finished sound counted: leave out --quick")
    try: twin = "def inputs_for" in open(a["code"] + "/render.py", encoding="utf-8").read()
    except OSError: twin = False
    if not twin: sys.exit("--code: this is not the measuring's folder. Its render.py has to have the app's corrections at use (inputs_for() and the rest): README.md, \"The corrections at use\"")
    sys.path.insert(0, HERE); import onnx; from export import FORM
    form = a.get("form", FORM); cases = a.get("cases", WORK + "/cases"); app, full = WORK + "/app.onnx", WORK + "/full.onnx"; units = int(a.get("units", 1)); env = dict(os.environ, PYTHONIOENCODING="utf-8", **{v: str(units) for v in ("OMP_NUM_THREADS", "MKL_NUM_THREADS", "OPENBLAS_NUM_THREADS") if v not in os.environ})
    def step(what, *cmd):
        print(f"\n== {what}", flush=True)
        if subprocess.run(cmd, cwd=REPO, env=env, stdin=subprocess.DEVNULL).returncode: sys.exit(f"\nSTOPPED at: {what}. The app's file was not touched.")
    py = lambda name, *w: (sys.executable, "-I", "-B", f"{HERE}/{name}", *w)
    fall = [f"--fall={a['fall']}"] if "fall" in a else []; step("the file", *py("export.py", f"--net={a['net']}", f"--form={form}", f"--out={app}", *fall)); step("the same in 32 bit", *py("export.py", f"--net={a['net']}", "--form=32", f"--out={full}", *fall))
    if "write" in a and any(p.key == "fall_from" and p.value == "NOT DECIDED" for p in onnx.load(app).metadata_props): sys.exit("\nSTOPPED: this network was taught with moved voices, and nobody has decided how much less breath it is to be ordered for a higher voice. README.md, \"The corrections at use\", says how; then --fall=new or --fall=taught. The app's file was not touched.")
    step("against the trained network", *py("check.py", f"--net={a['net']}", f"--code={a['code']}", f"--file={full},{app}", f"--keep={cases}", "--limits=-100,-15"))
    step("the app's runner, 32 bit", "node", HERE + "/check.mjs", f"--file={full}", f"--cases={cases}", "--limit=-100"); step("the app's runner, the app's file", "node", HERE + "/check.mjs", f"--file={app}", f"--cases={cases}", "--limit=-15")
    if "quick" in a: print(f"\n== --quick: the sound was NOT counted. The file stays in {app}"); return
    step("the whole way", *py("whole.py", f"--net={a['net']}", f"--code={a['code']}", f"--file={full}", f"--work={WORK}/whole"))
    step("finished sound", *py("cost.py", f"--code={a['code']}", f"--files={full},{app}", f"--units={units}", f"--out={WORK}/cost.json"))
    to = REPO + "/build/models/voice-maker"; os.makedirs(to, exist_ok=True); shutil.copyfile(app, to + "/voice-maker.onnx"); b = open(app, "rb").read(); sha = hashlib.sha256(b).hexdigest(); print(f"\n== build/models/voice-maker/voice-maker.onnx\n   bytes: {len(b)},\n   sha256: \"{sha}\",", flush=True)
    if "write" in a:
        t = open(MODEL, newline="", encoding="utf-8").read(); t, n = re.subn(r"^(  bytes: )(?:null|\d+),", rf"\g<1>{len(b)},", t, count=1, flags=re.M); t, m = re.subn(r"^(  sha256: )(?:null|\"[0-9a-f]{64}\"),", rf'\g<1>"{sha}",', t, count=1, flags=re.M)
        t, k = re.subn(r"^(  mirrorCommit: )(?:null|\"[0-9a-f]{40}\"),", r"\g<1>null,", t, count=1, flags=re.M)
        if (n, m, k) != (1, 1, 1): sys.exit("src/voice-preview/maker-model.js: no place for the size, the sha256 and the commit")
        open(MODEL, "w", newline="", encoding="utf-8").write(t); print("   written into src/voice-preview/maker-model.js, mirrorCommit null. Still to do by hand: a new `name` there, and README.md, \"Putting it where the app finds it\"")
    step("the runner's test", "node", REPO + "/tests/voice-preview/maker-net-test.js")
if __name__ == "__main__": main()
