"""common.py -- shared by the scripts of this folder: arguments, modules loaded by path, a guard for a PC that people are using.
Times: 16 kHz sound, truth tracks of one value per 10 ms with index i = i * 0.01 s, network steps of 25 ms (see features.py)."""
import ctypes, importlib.util, os, subprocess, sys, time

SR, FR, HOP = 16000, 160, 400


def args(argv=None):
    """--name=value -> dict, --name -> "1" """
    return {k: (v or "1") for k, _, v in (a[2:].partition("=") for a in (sys.argv[1:] if argv is None else argv) if a.startswith("--"))}


def load(path, name=None):
    """a module by its file, so that simulators and data tools can stay where they are (python -I ignores PYTHONPATH)"""
    path = os.path.abspath(path); name = name or os.path.splitext(os.path.basename(path))[0]; spec = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(spec); sys.modules[name] = m; spec.loader.exec_module(m); return m


def polite(cores=0, below=False):
    """idle priority, or below normal for a program that only feeds the graphics card; cores > 0 also ties the process to that many logical processors (Praat starts one thread per processor)"""
    if os.name != "nt": os.nice(19); return
    k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; h = ctypes.c_void_p(k.GetCurrentProcess()); k.SetPriorityClass(h, 0x4000 if below else 0x40)
    if cores: n = os.cpu_count(); a = os.getpid() // 4 * cores % n; k.SetProcessAffinityMask(h, ctypes.c_size_t(sum(1 << ((a + i) % n) for i in range(cores))))


def _busy():
    if os.name != "nt": return None
    t = [ctypes.c_ulonglong() for _ in range(3)]; ctypes.windll.kernel32.GetSystemTimes(*map(ctypes.byref, t)); return [v.value for v in t]


def cpu_load(s=0.5):
    """share of the whole processor in use over the next s seconds"""
    a = _busy(); time.sleep(s); b = _busy(); d = [y - x for x, y in zip(a or [0] * 3, b or [0] * 3)]; return 1 - d[0] / max(1, d[1] + d[2])


def alive(pid):
    if os.name != "nt": return os.path.exists(f"/proc/{pid}")
    k = ctypes.windll.kernel32; k.OpenProcess.restype = ctypes.c_void_p; h = k.OpenProcess(0x1000, False, pid)
    if not h: return False
    c = ctypes.c_ulong(); k.GetExitCodeProcess(ctypes.c_void_p(h), ctypes.byref(c)); k.CloseHandle(ctypes.c_void_p(h)); return c.value == 259


def ram_free():
    if os.name != "nt": return float("inf")
    class M(ctypes.Structure): _fields_ = [("n", ctypes.c_ulong), ("load", ctypes.c_ulong)] + [(k, ctypes.c_ulonglong) for k in ("total", "avail", "a", "b", "c", "d", "e")]
    m = M(); m.n = ctypes.sizeof(M); ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)); return m.avail / 2 ** 30


def trim():
    """gives back the pages this process has only read, such as those of large files on disk; Windows keeps them in use otherwise"""
    if os.name == "nt": k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.K32EmptyWorkingSet(ctypes.c_void_p(k.GetCurrentProcess()))


def disk_free(path):
    import shutil; return shutil.disk_usage(path).free / 1e9


def gpu():
    """(GB in use, GB there, load in %) of the first card, or None"""
    try: return [float(v) / d for v, d in zip(subprocess.run(["nvidia-smi", "--query-gpu=memory.used,memory.total,utilization.gpu", "--format=csv,noheader,nounits"], capture_output=True, text=True, timeout=20).stdout.split("\n")[0].split(","), (1024, 1024, 1))]
    except Exception: return None


class Guard:
    """wait() blocks while the PC is short of memory, and gives way (up to `patience` s) while the processor is busier than `cpu`"""
    def __init__(s, cpu=0.88, ram=6.0, patience=20.0, every=5.0): s.cpu, s.ram, s.patience, s.every, s.last, s.waited = cpu, ram, patience, every, 0.0, 0.0
    def wait(s):
        if time.time() - s.last < s.every: return
        t0 = time.time()
        if ram_free() < s.ram: trim(); time.sleep(1)
        while ram_free() < s.ram: print(f"waiting: {ram_free():.1f} GB of memory free", flush=True); time.sleep(20)
        while time.time() - t0 < s.patience and cpu_load() > s.cpu: time.sleep(1)
        s.last = time.time(); s.waited += s.last - t0
