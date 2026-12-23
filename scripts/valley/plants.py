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

    p.add(sheet(fn, 7, 7, wrap=True, flip=True), leaf, sway=0.08, ground=0)
    for x in (-0.75, 0.55):
        p.add(tube([(x, 0, -0.2), (x, 0, 0.75)], 0.05, 4, False), "#6b4a30", ground=0)
    return p


def lavender(seed):
    p, q = Part(), np.random.default_rng(300 + seed)
    p.add(ball(0, 0, 0.1, 0.36, 0.36, 0.26, 6, 4, 0.3, 3, seed), "#7d9461", jitter=0.3)
    for i in range(15):
        a, d = q.uniform(0, TAU), math.sqrt((i + 0.5) / 15) * 0.36
        x, y = d * math.cos(a), d * math.sin(a)
        lean, h = 0.42 * d, q.uniform(0.52, 0.8)
        dx, dy = lean * math.cos(a), lean * math.sin(a)
        g = tube([(x + 0.4 * dx, y + 0.4 * dy, h * 0.4), (x + 0.75 * dx, y + 0.75 * dy, h * 0.72), (x + dx, y + dy, h)], [0.03, 0.07, 0.004], 3, False)
        p.add(g, shade("#7760b4", "#c0a5ea", h * 0.4, h), sway=lambda v: 0.35 * v[:, 2] ** 2)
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
