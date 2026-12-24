"""One model of every plant; the valley repeats them hundreds of times."""
from kit import *


def cypress(seed, h=7.0, seg=11, rows=17):
    p = Part()

    def fn(u, v):
        a = u * TAU
        r = 0.92 * np.clip(v / 0.16, 0, 1) ** 0.6 * (1 - v) ** 0.62 * (1 + 0.3 * noise(np.cos(a) * 1.7 + seed, np.sin(a) * 1.7, v * 7 + seed) + 0.2 * noise(np.cos(a) * 4 + seed, np.sin(a) * 4, v * 19))
        return r * np.cos(a) + 0.1 * np.sin(v * 5 + seed) * v, r * np.sin(a), 0.35 + v * (h - 0.35)

    g = sheet(fn, seg, rows, wrap=True)

    def leaf(v):
        n = noise(v[:, 0] * 2.6 + seed, v[:, 1] * 2.6, v[:, 2] * 1.7)
        k = np.clip(0.42 + 0.5 * n + 0.32 * v[:, 2] / h, 0, 1)[:, None]
        return lin("#2f4a2c") * (1 - k) + lin("#7d9a4b") * k

    p.add(g, leaf, sway=lambda v: 0.5 * (v[:, 2] / h) ** 2, ground=0)
    p.add(tube([(0, 0, -0.4), (0, 0, 0.6)], 0.14, 5, False), "#6b4a30", ground=0)
    return p


def olive(seed, r=1.0):
    p, q = Part(), np.random.default_rng(100 + int(seed * 10))
    p.add(tube(curve([(0, 0, -0.3), (0.12, 0.05, 0.7), (-0.05, 0, 1.35), (0.1, 0, 2.0)], 6), [0.3, 0.2, 0.17, 0.1, 0.1, 0.06], 6, False), "#83654a", ground=0)

    def leaf(v):
        n = noise(v[:, 0] * 3 + seed, v[:, 1] * 3, v[:, 2] * 3)
        k = np.clip(0.45 + 0.45 * n + 0.22 * (v[:, 2] - 2), 0, 1)[:, None]
        return lin("#5c7443") * (1 - k) + lin("#b3c07c") * k

    for i in range(6):
        a, d = i * TAU / 5 + q.uniform(-0.3, 0.3), 0.0 if i == 5 else q.uniform(0.6, 0.95)
        s = q.uniform(0.72, 1.0) * r
        p.add(ball(d * math.cos(a), d * math.sin(a), 2.0 + q.uniform(-0.2, 0.3) + (0.62 if i == 5 else 0), s, s, s * 0.78, 9, 6, 0.3, 2.3, seed + i), leaf, sway=0.25, ground=0)
    return p


def vine(seed):
    """A piece of a row, 2.4 m long along x."""
    p = Part()

    def fn(u, v):
        a = u * TAU
        x = (v - 0.5) * 2.5
        k = 1 + 0.42 * noise(x * 2.2 + seed * 9, np.cos(a) * 1.6, np.sin(a) * 1.6 + seed)
        return x, 0.42 * np.cos(a) * k, 0.98 + 0.56 * np.sin(a) * k

    def leaf(v):
        n = noise(v[:, 0] * 4 + seed, v[:, 1] * 4, v[:, 2] * 4)
        k = np.clip(0.4 + 0.5 * n + 0.45 * (v[:, 2] - 1), 0, 1)[:, None]
        return lin("#4f6e2f") * (1 - k) + lin("#a9b94e") * k

    p.add(sheet(fn, 7, 7, wrap=True), leaf, sway=0.08, ground=0)
    for x in (-0.75, 0.55):
        p.add(tube([(x, 0, -0.2), (x, 0, 0.75)], 0.05, 4, False), "#6b4a30", ground=0)
    return p


def lavender(seed):
    p, q = Part(), np.random.default_rng(300 + seed)
    for i in range(9):                                # leaves at the foot
        a, h = i * TAU / 9 + q.uniform(-0.3, 0.3), q.uniform(0.24, 0.38)
        x, y, b = 0.12 * math.cos(a), 0.12 * math.sin(a), a + 1.57
        v = [(x - 0.07 * math.cos(b), y - 0.07 * math.sin(b), -0.03), (x + 0.07 * math.cos(b), y + 0.07 * math.sin(b), -0.03), (x + 0.3 * math.cos(a), y + 0.3 * math.sin(a), h)]
        p.add((np.array(v), np.array([[0, 1, 2]])), shade("#64794c", "#93a86c", 0, 0.35))
    for i in range(21):
        a, d = i * 2.4 + q.uniform(-0.3, 0.3), math.sqrt((i + 0.5) / 21) * 0.34
        x, y = 0.55 * d * math.cos(a), 0.55 * d * math.sin(a)
        lean, h = 0.95 * d, q.uniform(0.56, 0.84) * (1 - 0.55 * d)
        dx, dy = lean * math.cos(a), lean * math.sin(a)
        b = a + 1.57
        stem = [(x - 0.012 * math.cos(b), y - 0.012 * math.sin(b), 0.02), (x + 0.012 * math.cos(b), y + 0.012 * math.sin(b), 0.02), (x + 0.6 * dx, y + 0.6 * dy, h * 0.6)]
        p.add((np.array(stem), np.array([[0, 1, 2]])), "#7f9660", sway=lambda v: 0.35 * v[:, 2] ** 2)
        g = tube([(x + 0.5 * dx, y + 0.5 * dy, h * 0.48), (x + 0.74 * dx, y + 0.74 * dy, h * 0.72), (x + dx, y + dy, h)], [0.018, 0.046, 0.004], 3, False)
        p.add(g, shade("#6a55b0", "#cdb4f2", h * 0.45, h), sway=lambda v: 0.35 * v[:, 2] ** 2, jitter=0.25)
    return p


def lavender_far(seed):
    """The same bush for the distance: ten spikes of three triangles."""
    p, q = Part(), np.random.default_rng(300 + seed)
    p.add(lathe([(0.3, 0.0), (0.0, 0.42)], 5), "#6f8455")
    for i in range(10):
        a, d = i * 2.4, math.sqrt((i + 0.5) / 10) * 0.34
        h = q.uniform(0.62, 0.84) * (1 - 0.55 * d)
        x, y = 1.2 * d * math.cos(a), 1.2 * d * math.sin(a)
        g = lathe([(0.075, 0.42 * h), (0.0, h)], 3)
        p.add(move(g, place(x, y, 0, a)), shade("#6a55b0", "#cdb4f2", h * 0.4, h), sway=lambda v: 0.35 * v[:, 2] ** 2)
    return p


def bush(seed, tone="#6f8c43", top="#a8b965", r=0.75):
    p = Part()
    g = ball(0, 0, r * 0.55, r, r, r * 0.8, 10, 7, 0.32, 2.6, seed)

    def leaf(v):
        k = np.clip(0.4 + 0.5 * noise(v[:, 0] * 4 + seed, v[:, 1] * 4, v[:, 2] * 4) + 0.4 * (v[:, 2] - r * 0.6), 0, 1)[:, None]
        return lin(tone) * (1 - k) + lin(top) * k

    return p.add(g, leaf, sway=0.05, ground=0)


def rose_model(seg=8, rows=5):
    """A small rose of size 1: a bud inside two rings of petals. Returns the shape and its own shading."""

    def fn(u, v):
        a = u * TAU
        rr = np.interp(v, [0, 0.25, 0.5, 0.75, 1], [0.3, 0.92, 1.04, 0.56, 0.0])
        rr = rr * (1 + 0.13 * np.sin(a * 3 + v * 7) * (v < 0.9))
        z = np.interp(v, [0, 0.25, 0.5, 0.75, 1], [-0.5, -0.22, 0.34, 0.62, 0.5])
        return rr * np.cos(a + v * 0.9), rr * np.sin(a + v * 0.9), z

    v, f = sheet(fn, seg, rows, wrap=True)
    ring = np.tile(np.arange(rows), seg)
    tone = np.array([0.55, 0.86, 1.1, 0.84, 0.6] if rows == 5 else [0.6, 1.08, 0.86, 0.62])[ring]
    return (v, f), tone[:, None] * [1.0, 1.0, 1.0] - np.array([0, 0.1, 0.09]) * (1.1 - tone)[:, None]


def rose_fine(outer=6, middle=5, nu=5, nv=4, bud=14):
    """A rose with real petals, for the page only: it takes the light of the simple one."""
    p, q = Part(), np.random.default_rng(77)

    def petal(turn, half, r0, r1, z0, z1, curl):
        def fn(u, v):
            s = 2 * u - 1
            e = v * (1 - 0.2 * s * s)                 # a round rim
            w = half * np.sin(np.pi * (0.2 + 0.62 * v)) ** 0.8
            out = np.clip((e - 0.6) / 0.4, 0, 1) ** 2
            r = r0 + (r1 - r0) * e ** 1.15 + curl * out + 0.045 * s * s * v
            z = z0 + (z1 - z0) * np.sin(e * np.pi / 2) - 0.55 * curl * out + 0.035 * np.sin(s * 5 + turn * 3) * v
            a = turn + s * w
            return r * np.cos(a), r * np.sin(a), z
        return sheet(fn, nu, nv)

    def heart(u, v):
        a = u * TAU * 1.9
        r = 0.05 + 0.25 * u ** 0.8 + 0.1 * v * (0.3 + u)
        return r * np.cos(a), r * np.sin(a), -0.1 + v * (0.74 - 0.16 * u) + 0.02 * np.sin(a * 2.5)

    p.add(sheet(heart, bud, 3), "#ffffff")
    for ring, (n, half, r0, r1, z0, z1, curl) in enumerate(((3, 1.0, 0.14, 0.44, -0.3, 0.58, 0.07), (middle, 3.75 / middle, 0.1, 0.68, -0.38, 0.46, 0.14), (outer, 4.1 / outer, 0.08, 0.94, -0.46, 0.2, 0.22))):
        for k in range(n):
            t = (k + 0.37 * ring) * TAU / n + q.uniform(-0.09, 0.09)
            p.add(petal(t, half * q.uniform(0.94, 1.08), r0, r1 * q.uniform(0.95, 1.05), z0, z1 * q.uniform(0.93, 1.06), curl * q.uniform(0.8, 1.3)), "#ffffff")
    # The bottom of the bud: nobody looks through a rose.
    a = np.arange(7) * TAU / 7
    p.add((np.concatenate([[[0, 0, 0.4]], np.stack([0.24 * np.cos(a), 0.24 * np.sin(a), 0 * a + 0.31], 1)]), np.array([[0, 1 + k, 1 + (k + 1) % 7] for k in range(7)])), "#ffffff")
    v, f, *_ = p.arrays()
    return v, f


def leaf_fine():
    x = np.array([0, 0.3, 0.3, 0.3, 0.72, 0.72, 0.72, 1.18])
    y = np.array([0, -0.3, 0, 0.3, -0.3, 0, 0.3, 0])
    z = np.array([0, 0.15, 0.03, 0.15, 0.17, 0.05, 0.17, 0.0])
    return np.stack([x, y, z], 1), np.array([[0, 1, 2], [0, 2, 3], [1, 4, 5], [1, 5, 2], [2, 5, 6], [2, 6, 3], [4, 7, 5], [5, 7, 6]])


# Shapes that only the page uses; small.py gives them their soft shade.
FINE = {"rose_near": lambda: rose_fine(), "rose_mid": lambda: rose_fine(5, 4, 4, 3, 8), "leaf_near": leaf_fine}
LEAF = (np.array([[0, 0, 0], [0.5, 0.42, 0.16], [1.15, 0, 0.05], [0.5, -0.42, 0.16]]), np.array([[0, 1, 2], [0, 2, 3]]))
MODELS = {"rose": rose_model(8, 5), "bud": rose_model(6, 4), "leaf": (LEAF, np.array([[0.7] * 3, [1.0] * 3, [1.12] * 3, [0.92] * 3]))}
ROSES = ["#f6b6ae", "#fbe3d6", "#e98d86", "#fff4e6", "#f3a183"]
GREENS = ["#6d8a45", "#8fa758", "#57743a", "#7d9a4d"]


def flowers(places, r=0.15, seed=0, colors=ROSES, leaves=0.8, model="rose"):
    """Roses with leaves at (x, y, z, normal x, normal y, normal z)."""
    p, q = Part(), np.random.default_rng(700 + seed)
    geo, tone = MODELS[model]
    for x, y, z, nx, ny, nz in places:
        n = np.array([nx, ny, nz], float)
        n /= np.linalg.norm(n) + 1e-9
        s = r * q.uniform(0.75, 1.3)
        m = place(x, y, z, math.atan2(n[1], n[0]), s, math.acos(np.clip(n[2], -1, 1))) @ place(turn=q.uniform(0, TAU))
        p.copy(model, geo, m, lin(colors[q.integers(len(colors))]) * (1 + q.uniform(-0.08, 0.08)) * tone)
        for _ in range(int(leaves + q.random())):
            a = q.uniform(0, TAU)
            t = np.cross(n, [math.cos(a), math.sin(a), 0.3])
            t /= np.linalg.norm(t) + 1e-9
            m = np.eye(4)
            m[:3, 0], m[:3, 1], m[:3, 2] = t * s * 1.2, np.cross(n, t) * s * 1.2, n * s * 1.2
            m[:3, 3] = np.array([x, y, z]) + t * s * 0.85
            p.copy("leaf", LEAF, m, lin(GREENS[q.integers(4)]) * MODELS["leaf"][1])
    return p


def poppy(seed):
    p, q = Part(), np.random.default_rng(500 + seed)
    for i in range(4):
        x, y, h = q.uniform(-0.28, 0.28), q.uniform(-0.28, 0.28), q.uniform(0.3, 0.55)
        p.add(tube([(x, y, 0), (x + 0.03, y, h)], 0.012, 3, False), "#7f9a4a", sway=0.1, ground=0)
        g = lathe([(0.02, 0), (0.1, 0.05), (0.12, 0.12)], 6)
        p.add(move(g, place(x + 0.03, y, h, q.uniform(0, 6), 1, q.uniform(-0.5, 0.5))), ["#e5553f", "#f07a55", "#fbe7a8"][int(seed) % 3], sway=0.12, ground=0, jitter=0.2)
    return p


def daisy(seed):
    """A handful of meadow flowers: white daisies, pink cosmos, blue cornflowers."""
    p, q = Part(), np.random.default_rng(560 + seed)
    petals, heart = [("#fffdf6", "#f6c445"), ("#f3a5b8", "#f8d774"), ("#7f8fe0", "#d9d2ff")][int(seed) % 3]
    n = 8 if int(seed) % 3 < 2 else 7
    for i in range(6):
        x, y, h = q.uniform(-0.3, 0.3), q.uniform(-0.3, 0.3), q.uniform(0.24, 0.55)
        a, bend, r = q.uniform(0, TAU), q.uniform(0.15, 0.6), q.uniform(0.075, 0.115)
        top = (x + 0.05 * math.cos(a), y + 0.05 * math.sin(a), h)
        p.add(tube([(x, y, -0.02), top], 0.008, 3, False), "#7f9a4a", sway=lambda v: 0.22 * v[:, 2], ground=0)
        m = place(*top, a, r, bend)
        t = np.arange(n) * TAU / n
        w = TAU / n * 0.44
        inner = np.stack([0.24 * np.cos(t), 0.24 * np.sin(t), 0 * t + 0.02], 1)
        left = np.stack([0.86 * np.cos(t - w), 0.86 * np.sin(t - w), 0 * t + 0.1], 1)
        right = np.stack([0.86 * np.cos(t + w), 0.86 * np.sin(t + w), 0 * t + 0.1], 1)
        tip = np.stack([1.05 * np.cos(t), 1.05 * np.sin(t), 0 * t + 0.04], 1)
        k = np.arange(n)
        f = np.concatenate([np.stack([k, k + n, k + 2 * n], 1), np.stack([k + n, k + 3 * n, k + 2 * n], 1)])
        tone = np.repeat([0.8, 1.0, 1.0, 1.06], n)[:, None]
        p.add(move((np.concatenate([inner, left, right, tip]), f), m), lin(petals) * tone, sway=0.12, ground=0)
        p.add(move(lathe([(0.29, 0.03), (0.0, 0.17)], 6), m), heart, sway=0.12, ground=0)
        b = q.uniform(0, TAU)                         # one or two leaves
        v = [(x - 0.02 * math.sin(b), y + 0.02 * math.cos(b), 0), (x + 0.02 * math.sin(b), y - 0.02 * math.cos(b), 0), (x + 0.16 * math.cos(b), y + 0.16 * math.sin(b), h * 0.55)]
        p.add((np.array(v), np.array([[0, 1, 2]])), shade("#6d8a45", "#a9bd63", 0, 0.3), sway=0.04, ground=0)
    return p


def tuft(seed):
    p, q = Part(), np.random.default_rng(900 + seed)
    for i in range(7):
        a, h, d = q.uniform(0, TAU), q.uniform(0.25, 0.6), q.uniform(0, 0.13)
        x, y = d * math.cos(a), d * math.sin(a)
        b = a + 1.57
        w = 0.035
        v = [(x - w * math.cos(b), y - w * math.sin(b), -0.03), (x + w * math.cos(b), y + w * math.sin(b), -0.03), (x + h * 0.42 * math.cos(a), y + h * 0.42 * math.sin(a), h)]
        p.add((np.array(v), np.array([[0, 1, 2]])), shade("#7b9443", "#d9d684", 0, 0.5), sway=lambda v: 0.3 * v[:, 2], ground=0)
    return p
