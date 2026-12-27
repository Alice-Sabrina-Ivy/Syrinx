"""pc.py -- a long job as a polite guest on a PC in use: priority, a lock on the card, and a watch over memory and load."""
import atexit, ctypes, os, sys, threading, time

WINDOWS = os.name == "nt"


def args():
    """--name=value -> dict, --name -> "1" """
    return {k: v or "1" for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}


def priority(level):
    """"idle" or "below" (below normal): for this process and the helpers it starts afterwards"""
    if not WINDOWS: return
    k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), {"idle": 0x40, "below": 0x4000}[level])


def ram_free():
    """GB"""
    if not WINDOWS: return os.sysconf("SC_AVPHYS_PAGES") * os.sysconf("SC_PAGE_SIZE") / 2 ** 30
    class M(ctypes.Structure): _fields_ = [("n", ctypes.c_ulong), ("load", ctypes.c_ulong)] + [(k, ctypes.c_ulonglong) for k in ("total", "avail", "a", "b", "c", "d", "e")]
    m = M(); m.n = ctypes.sizeof(M); ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)); return m.avail / 2 ** 30


def trim():
    """gives back the memory pages this process has not touched lately (mapped files above all)"""
    if WINDOWS: k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetProcessWorkingSetSize(ctypes.c_void_p(k.GetCurrentProcess()), ctypes.c_size_t(-1), ctypes.c_size_t(-1))


def busy_times():
    """(idle, all) processor time of the whole PC so far"""
    if not WINDOWS: v = [int(q) for q in open("/proc/stat").readline().split()[1:]]; return v[3], sum(v)
    t = [ctypes.c_ulonglong() for _ in range(3)]; ctypes.windll.kernel32.GetSystemTimes(*map(ctypes.byref, t)); return t[0].value, t[1].value + t[2].value


def alive(pid):
    if not WINDOWS: return os.path.exists(f"/proc/{pid}")
    k = ctypes.windll.kernel32; k.OpenProcess.restype = ctypes.c_void_p; h = k.OpenProcess(0x1000, False, pid)
    if not h: return False
    c = ctypes.c_ulong(); k.GetExitCodeProcess(ctypes.c_void_p(h), ctypes.byref(c)); k.CloseHandle(ctypes.c_void_p(h)); return c.value == 259


def lock(folder, note):
    """one long training on the card at a time: makes the folder, or ends the program when a living process holds it; removed when this program ends"""
    f = folder + "/owner.txt"
    try: os.makedirs(folder)
    except FileExistsError:
        held = open(f).read() if os.path.exists(f) else ""; pid = [q[4:] for q in held.split() if q.startswith("pid=")]
        if not pid or alive(int(pid[0])): sys.exit(f"the card is taken: {held or folder}")
        print("taking over the lock of a training that is gone:", held, flush=True)
    open(f, "w").write(f"{note} pid={os.getpid()} started={time.strftime('%Y-%m-%dT%H:%M:%S')}\n"); atexit.register(lambda: (os.remove(f), os.rmdir(folder)))


class Watch(threading.Thread):
    """looks every 5 s. crowded: the processors were over `cpu` busy in the last minute (helpers then give way: feed.py); short: less than `ram` GB of memory free"""
    def __init__(s, cpu=.90, ram=5.):
        super().__init__(daemon=True); s.cpu, s.ram, s.load, s.free, s.crowded, s.least = cpu, ram, 0., ram_free(), False, 1e9; s.start()

    def run(s):
        seen = [busy_times()]
        while True:
            time.sleep(5); seen = (seen + [busy_times()])[-13:]; (a, b), (c, d) = seen[0], seen[-1]; s.load = 1 - (c - a) / max(1, d - b); s.free = ram_free(); s.least = min(s.least, s.free)
            s.crowded = s.load > s.cpu or s.crowded and s.load > s.cpu - .08

    def wait_for_memory(s, patience=600):
        """True when there is room; False after `patience` s without"""
        t = time.time()
        while s.free < s.ram:
            if time.time() - t > patience: return False
            print(f"waiting: only {s.free:.1f} GB of memory free", flush=True); time.sleep(20)
        return True
