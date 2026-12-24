"""What waits beside the road: five moments of the wedding day, the gate, lanterns, balloons.
Every set stands on z = 0 and looks along -y."""
from kit import *
from plants import flowers, bush, ROSES

WOOD, CREAM, GOLD, BURGUNDY = "#9b6238", "#fff3df", "#e8b45a", "#8a2f3c"
WARM = np.array([1.0, 0.56, 0.2])


def dome(q, x, y, z, r, n, flat=0.8, low=-0.25):
    """Places for roses on a ball."""
    out = []
    for _ in range(n):
        a, h = q.uniform(0, TAU), q.uniform(low, 1)
        c = math.sqrt(max(0, 1 - h * h))
        k = q.uniform(0.92, 1.05)
        out.append((x + r * c * math.cos(a) * k, y + r * c * math.sin(a) * k, z + r * flat * h * k, c * math.cos(a), c * math.sin(a), h))
    return out


def bouquet(p, x, y, z, r, n, size, seed, colors=ROSES):
    q = np.random.default_rng(seed)
    p.add(ball(x, y, z, r * 0.88, r * 0.88, r * 0.7, 14, 9, 0.12, 3, seed), "#6d8a45", jitter=0.35)
    p.merge(flowers(dome(q, x, y, z, r, n), size, seed, colors, leaves=0.9))
    for _ in range(int(n * 0.22)):         # long sprigs
        a, h = q.uniform(0, TAU), q.uniform(-0.15, 0.9)
        c = math.sqrt(1 - h * h)
        d = np.array([c * math.cos(a), c * math.sin(a), h])
        s = np.array([x, y, z]) + d * r * [1, 1, 0.8]
        e = s + d * r * q.uniform(0.25, 0.5) + [0, 0, 0.1 * r]
        p.add(tube([s, (s + e) / 2 + [0, 0, 0.05 * r], e], [0.012, 0.03, 0.006], 4, False), ["#8fa758", "#c7d08a", "#f7e7d6"][q.integers(3)])


def candle(p, x, y, z, h=0.22, r=0.035):
    p.spark(x, y, z + h + 0.04, 0.42)
    p.add(lathe_at([(r, 0), (r, h), (0, h)], x, y, z, 7), "#fff6e6", glow=WARM * 0.5)
    p.add(lathe_at([(0.0, 0), (0.016, 0.02), (0.01, 0.055), (0.0, 0.085)], x, y, z + h, 5), "#fff0b8", glow=np.array([1, 0.72, 0.34]) * 60)


def lathe_at(profile, x, y, z, seg=10):
    return move(lathe(profile, seg), place(x, y, z))


def lantern(p, x, y, z, s=1.0):
    """A glass lantern with a candle."""
    p.spark(x, y, z + 0.24 * s, 1.0 * s)
    p.add(move(box(0, 0, 0, 0.3, 0.3, 0.05, 0.2, True), place(x, y, z, 0.3, s)), "#7c5434")
    for a in range(4):
        dx, dy = 0.12 * (1 if a in (0, 3) else -1), 0.12 * (1 if a < 2 else -1)
        p.add(move(box(dx, dy, 0.05, 0.03, 0.03, 0.42, 0.3), place(x, y, z, 0.3, s)), "#7c5434")
    p.add(move(lathe([(0.23, 0.46), (0.14, 0.58), (0.05, 0.62), (0.05, 0.68), (0, 0.7)], 8), place(x, y, z, 0.3, s)), "#7c5434")
    p.add(move(lathe([(0.075, 0.05), (0.075, 0.27), (0, 0.27)], 8), place(x, y, z, 0.3, s)), "#fff3d8", glow=WARM * 14)


def bulbs(p, line, n, r=0.055):
    """A string of lights along the line."""
    p.add(tube(line, 0.012, 4, False), "#4b3324")
    idx = np.linspace(0.02, 0.98, n) * (len(line) - 1)
    for i in idx:
        k = min(int(i), len(line) - 2)
        x, y, z = line[k] + (line[k + 1] - line[k]) * (i - k)
        p.spark(x, y, z - 0.09, 0.5)
        p.add(lathe_at([(0.0, -0.15), (r, -0.1), (r * 0.8, -0.05), (0.02, 0)], x, y, z, 6), "#ffe6ae", glow=WARM * 30)


def sag(a, b, drop, n=14):
    t = np.linspace(0, 1, n)[:, None]
    return np.asarray(a) * (1 - t) + np.asarray(b) * t - np.array([0, 0, 1.0]) * drop * 4 * t * (1 - t)


BOARD = place(-1.05, -1.5, 0.2, -0.32, 1, 0, -0.16)       # the easel; its picture is 0.76 by 1.02 m


def welcome():
    p = Part()
    p.add(lathe(fine([(0, 0.2), (2.35, 0.2), (2.42, 0.16), (2.42, 0.0)][::-1], 0.24), 48), CREAM, jitter=0.05)
    p.add(lathe(fine([(0, 0.3), (1.0, 0.3), (1.06, 0.26), (1.06, 0.2)][::-1], 0.25), 28), "#f6e3c4")
    # An urn with a cloud of roses.
    p.add(lathe_at([(0.4, 0), (0.42, 0.08), (0.2, 0.2), (0.15, 0.42), (0.3, 0.56), (0.52, 0.85), (0.58, 1.12), (0.66, 1.18), (0.62, 1.24), (0.4, 1.22)], 0, 0, 0.3, 24), "#fbeed8")
    for a in np.linspace(0, TAU, 12, endpoint=False):
        p.add(ball(0.5 * math.cos(a), 0.5 * math.sin(a), 1.22, 0.05, seg=6, rows=5), GOLD)
    bouquet(p, 0, 0, 2.25, 1.12, 150, 0.19, 1)
    # Flower columns on both sides.
    for x, y, h, r, sd in ((-1.75, 0.35, 1.25, 0.56, 2), (1.75, 0.35, 1.25, 0.56, 3), (-2.45, -0.75, 0.62, 0.46, 4), (2.45, -0.75, 0.62, 0.46, 5)):
        p.add(lathe_at([(0.27, 0), (0.27, 0.09), (0.18, 0.14), (0.16, h - 0.14), (0.25, h - 0.06), (0.25, h)], x, y, 0.0 if abs(x) > 2 else 0.2, 14), CREAM)
        bouquet(p, x, y, h + (0.32 if abs(x) < 2 else 0.1), r, 46, 0.14, sd)
    # A board on an easel; the page writes the names on it.
    m = BOARD
    for a, b in (((-0.42, 0, 0), (-0.1, 0, 1.75)), ((0.42, 0, 0), (0.1, 0, 1.75)), ((0, 0.55, 0), (0, 0.02, 1.6))):
        p.add(move(tube(np.linspace(a, b, 4), 0.028, 6), m), WOOD)
    p.add(move(box(0, -0.06, 0.52, 0.84, 0.05, 1.1, 0.3, True), m), GOLD)
    p.add(move(box(0, -0.075, 0.56, 0.76, 0.05, 1.02, 0.3, True), m), "#fffaf0")
    q = np.random.default_rng(77)
    pl = [(-0.36 + q.normal(0, 0.1), -0.13, 1.56 + q.normal(0, 0.09), q.normal(0, 0.4), -1, 0.3) for _ in range(16)] + [(0.36 + q.normal(0, 0.09), -0.13, 0.56 + q.normal(0, 0.08), q.normal(0, 0.4), -1, 0.3) for _ in range(12)]
    p.merge(flowers(pl, 0.085, 12), m)
    # A basket with gifts and lanterns.
    m = place(1.15, -1.45, 0.2, 0.35)
    p.add(move(lathe([(0.3, 0), (0.42, 0.34), (0.45, 0.36), (0.4, 0.36), (0.32, 0.12)], 16), m), "#b98246", jitter=0.25)
    a = np.linspace(0, math.pi, 14)
    p.add(move(tube(np.stack([0.42 * np.cos(a), 0 * a, 0.34 + 0.5 * np.sin(a)], 1), 0.022, 6), m), "#b98246")
    p.merge(flowers(dome(np.random.default_rng(5), 0, 0, 0.33, 0.36, 34, 0.5, 0), 0.11, 9, leaves=0.6), m)
    for x, y, s in ((-0.35, -2.05, 1.0), (0.32, -2.1, 0.75), (2.05, -1.35, 0.95), (-2.1, -1.5, 0.8)):
        lantern(p, x, y, 0.2 if abs(x) < 1.5 else 0.0, s)
    return p


def chair(p, x, y, turn):
    m = place(x, y, 0, turn)
    c = "#fff8ec"
    for sx in (-0.2, 0.2):
        p.add(move(tube([(sx, -0.2, 0), (sx * 0.95, -0.19, 0.46)], 0.022, 4, False), m), c)
        p.add(move(tube([(sx * 1.05, 0.24, 0), (sx, 0.2, 0.46), (sx * 0.95, 0.27, 1.0)], 0.022, 4, False), m), c)
    p.add(move(box(0, 0, 0.45, 0.46, 0.44, 0.05, 0.5, True), m), "#f3cfc4")
    for z in (0.68, 0.85, 1.0):
        p.add(move(tube([(-0.19, 0.225 + 0.07 * (z - 0.6), z), (0, 0.24 + 0.07 * (z - 0.6), z + 0.02), (0.19, 0.225 + 0.07 * (z - 0.6), z)], 0.02, 4, False), m), c)
    p.merge(flowers([(0.0, 0.3, 0.98, 0, 1, 0.3), (-0.07, 0.29, 0.95, 0, 1, 0), (0.07, 0.29, 0.95, 0, 1, 0)], 0.06, 3, leaves=1), m)


def ceremony():
    p, q = Part(), np.random.default_rng(12)
    p.add(lathe(fine([(0, 0.16), (2.1, 0.16), (2.16, 0.12), (2.16, 0.0)][::-1], 0.22), 44), CREAM, jitter=0.05)
    # The arch.
    R, H = 1.55, 1.95
    a = np.linspace(0, math.pi, 40)
    line = np.concatenate([np.stack([np.full(14, R), np.zeros(14), np.linspace(0.1, H, 14)], 1), np.stack([R * np.cos(a), 0 * a, H + R * np.sin(a)], 1)[1:-1], np.stack([np.full(14, -R), np.zeros(14), np.linspace(H, 0.1, 14)], 1)])
    p.add(tube(line, 0.13, 8), "#6d8a45", jitter=0.35)
    pl = []
    for _ in range(330):
        k = q.uniform(0, len(line) - 1.01)
        i = int(k)
        c = line[i] + (line[i + 1] - line[i]) * (k - i)
        t = line[i + 1] - line[i]
        t = t / np.linalg.norm(t)
        b = q.uniform(0, TAU)
        n1 = np.array([0, -1.0, 0])
        n2 = np.cross(t, n1)
        n = n1 * math.cos(b) + n2 * math.sin(b)
        thick = 0.2 + 0.16 * (0.5 + 0.5 * math.sin(k * 0.55 + 0.8)) + (0.12 if c[2] < 0.7 else 0)
        pl.append((*(c + n * thick), *n))
    p.merge(flowers(pl, 0.155, 21, leaves=1.1))
    # Silk on both sides, tied with roses.
    for s in (-1, 1):
        def silk(u, v, s=s):
            x = s * (1.42 - 0.75 * v * (1 - v) * 2.2 + 0.36 * (u - 0.5) * (0.5 + 1.6 * np.abs(v - 0.52)))
            y = 0.06 + 0.05 * np.sin(u * 17 + v * 3) * (0.4 + np.abs(v - 0.5))
            return x, y, 0.16 + 3.0 * v
        g = sheet(silk, 22, 14, flip=s < 0)     # one side for the guests, one for the back
        p.add(g, "#fff7ec")
        p.add((g[0] + [0, 0.012, 0], g[1][:, ::-1]), "#fff7ec")
        bouquet(p, s * 1.05, -0.05, 1.6, 0.2, 18, 0.1, 30 + s)
        bouquet(p, s * 1.95, -0.35, 0.42, 0.5, 46, 0.15, 40 + s)
    # A heart of red roses hangs in the arch.
    t = np.linspace(0, TAU, 46, endpoint=False)
    hx, hz = 16 * np.sin(t) ** 3, 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)
    heart = np.stack([hx * 0.036, 0 * t, 2.5 + hz * 0.036], 1)
    p.merge(flowers([(x, y - 0.03, z, q.normal(0, 0.3), -1, q.normal(0, 0.3)) for x, y, z in heart], 0.095, 50, ["#d8434e", "#e8625f", "#b8303f"], leaves=0.4))
    for s in (-1, 1):
        p.add(tube([(s * 0.36, 0, 2.94), (s * 0.3, 0, 3.4)], 0.008, 4, False), CREAM)
    # The aisle with petals, lanterns and chairs for the guests.
    p.add(sheet(lambda u, v: ((u - 0.5) * 1.3, -2.0 - 3.6 * v, 0.05 + 0 * u + 0.11 * smooth(0.12, 0.0, v)), 9, 22, flip=True), "#fff6e6")
    for _ in range(90):
        x, y, a = q.normal(0, 0.42), -2.0 - 3.5 * q.random(), q.uniform(0, TAU)
        r = q.uniform(0.04, 0.075)
        quad = np.array([[x + r * math.cos(a + k * 1.57), y + 0.7 * r * math.sin(a + k * 1.57), 0.075 + 0.02 * (k % 2)] for k in range(4)])
        p.add((quad, np.array([[0, 1, 2, 3]])), ["#f3a6a0", "#fbd7cc", "#e4726f"][q.integers(3)])
    for s in (-1, 1):
        for r in range(3):
            for k in range(2):
                chair(p, s * (1.15 + 0.62 * k), -2.55 - 1.05 * r, math.pi + s * 0.1)
        for y in (-2.05, -3.1, -4.15, -5.2):
            lantern(p, s * 0.78, y, 0.02, 0.72)
    return p


def dinner():
    p, q = Part(), np.random.default_rng(14)
    # A pergola with lights and hanging flowers.
    W, D, H = 5.4, 2.9, 3.1
    for x in (-W / 2, W / 2):
        for y in (-D / 2, D / 2):
            p.add(box(x, y, 0, 0.17, 0.17, H, 0.45), "#b98a5c", jitter=0.12)
            bouquet(p, x, y, 0.22, 0.36, 24, 0.13, int(20 + x + 3 * y))
            pl = []
            for _ in range(42):
                z, a = q.uniform(0.4, H), q.uniform(0, TAU)
                pl.append((x + 0.15 * math.cos(a), y + 0.15 * math.sin(a), z, math.cos(a), math.sin(a), 0.3))
            p.merge(flowers(pl, 0.1, int(60 + x + y), leaves=1.6))
    for y in (-D / 2, D / 2):
        p.add(box(0, y, H, W + 0.7, 0.15, 0.17, 0.6, True), "#b98a5c", jitter=0.12)
    for x in np.linspace(-W / 2, W / 2, 7):
        p.add(box(x, 0, H + 0.17, 0.1, D + 0.8, 0.12, 0.6, True), "#a87a4f", jitter=0.12)
    pl = []
    for _ in range(250):
        x, side = q.uniform(-W / 2 - 0.3, W / 2 + 0.3), q.choice([-1, 1], p=[0.72, 0.28])
        pl.append((x, side * D / 2 - 0.1 * (side < 0) + q.normal(0, 0.07), H + 0.12 + q.normal(0, 0.12) - 0.2 * abs(q.normal()) * abs(math.sin(x * 2.2)), q.normal(0, 0.4), side, q.uniform(-0.4, 0.8)))
    p.merge(flowers(pl, 0.135, 15, leaves=1.5))
    for y, z in ((-D / 2 - 0.12, H - 0.02), (0.0, H + 0.12), (D / 2, H - 0.02)):
        for k in range(3):
            x0 = -W / 2 + k * W / 3
            bulbs(p, sag((x0, y, z), (x0 + W / 3, y, z), 0.32), 8)
    # The table: cloth in soft folds, a runner of roses, candles, plates, dishes.
    L, B, T = 4.3, 1.15, 0.78

    def cloth(u, v):
        a = u * TAU
        cx, cy = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.28, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** 0.28
        drop = smooth(0.55, 1.0, v)
        k = np.where(v < 0.55, v / 0.55, 1 + 0.07 * drop + 0.035 * drop * np.sin(a * 26))
        kk = np.where(v < 0.55, v / 0.55, 1 + 0.16 * drop + 0.08 * drop * np.sin(a * 26))
        return cx * L / 2 * k, cy * B / 2 * kk, T - 0.62 * np.clip((v - 0.55) / 0.45, 0, 1)

    p.add(sheet(cloth, 104, 13, wrap=True, flip=True), "#fff8ec")
    pl = []
    for _ in range(190):
        x = q.uniform(-L / 2 + 0.25, L / 2 - 0.25)
        r = 0.15 + 0.06 * math.sin(x * 5)
        a = q.uniform(0, math.pi)
        pl.append((x, r * math.cos(a), T + 0.03 + 0.15 * math.sin(a), 0.2 * q.normal(), math.cos(a), math.sin(a)))
    for x in (-1.5, 0, 1.5):
        pl += [(px, py, pz, a, b, c) for px, py, pz, a, b, c in dome(q, x, 0, T + 0.22, 0.27, 30)]
    p.merge(flowers(pl, 0.1, 16, leaves=0.9))
    for x in np.linspace(-1.9, 1.9, 8):
        candle(p, x, 0.02 + 0.03 * math.sin(x * 9), T + 0.12, 0.34 + 0.08 * math.sin(x * 7), 0.028)
    for k, x in enumerate(np.linspace(-1.75, 1.75, 6)):
        for s in (-1, 1):
            y = s * 0.41
            p.add(lathe_at([(0.0, 0.012), (0.1, 0.012), (0.155, 0.035), (0.16, 0.03), (0.1, 0.0)][::-1], x, y, T + 0.005, 16), "#ffffff")
            p.add(lathe_at([(0.0, 0.03), (0.075, 0.03), (0.1, 0.042)][::-1], x, y, T + 0.012, 12), GOLD)
            p.add(box(x, y, T + 0.045, 0.05, 0.12, 0.02, 0.1), "#f3b9ac")
            chair(p, x, s * 0.98, 0 if s > 0 else math.pi)
    for k, x in enumerate((-1.02, 1.02)):     # fruit and pastry stands
        for z, r in ((0.3, 0.2), (0.5, 0.13)):
            p.add(lathe_at([(0.0, 0.0), (r, 0.01), (r + 0.02, 0.04)][::-1], x, 0.02, T + z, 16), GOLD)
            for i in range(9 if r > 0.15 else 6):
                a = i * TAU / (9 if r > 0.15 else 6)
                p.add(ball(x + r * 0.72 * math.cos(a), 0.02 + r * 0.72 * math.sin(a), T + z + 0.055, 0.05, seg=8, rows=6), ["#e0563f", "#f4b23e", "#9db24a"][(i + k) % 3])
        p.add(tube([(x, 0.02, T), (x, 0.02, T + 0.62)], 0.014, 5), GOLD)
    return p


def komuz(m, p):
    """The three-stringed Kyrgyz lute, 2.6 m tall for the stage."""
    wood, dark = "#d58d48", "#7a4122"
    # Body: a long drop, flat in front.
    zs = np.linspace(0, 1, 18)
    w = np.interp(zs, [0, 0.05, 0.16, 0.34, 0.55, 0.75, 0.9, 1], [0.05, 0.2, 0.33, 0.385, 0.33, 0.2, 0.11, 0.07])

    def fn(u, v):
        a = u * TAU
        r = np.interp(v, zs, w)
        y = np.where(np.sin(a) > 0, 0.55 * r * np.sin(a), 0.16 * r * np.sin(a))
        return r * np.cos(a), y, 1.15 * v

    def grain(v):
        k = np.clip(0.5 + 0.4 * noise(v[:, 0] * 7, v[:, 2] * 1.2, 3) - 0.6 * smooth(0.0, 0.14, v[:, 1]), 0, 1)[:, None]
        return lin("#a85d2c") * (1 - k) + lin("#efb267") * k

    p.add(move(sheet(fn, 26, 22, wrap=True), m), grain)
    p.add(move(lathe([(0.0, 0.004), (0.07, 0.004), (0.075, 0)][::-1], 14), m @ place(0, -0.062, 0.62, 0, 1, 0, math.pi / 2)), dark)
    p.add(move(box(0, -0.075, 0.2, 0.2, 0.05, 0.035, 0.2, True), m), dark)
    # Neck, head, pegs, strings.
    p.add(move(loft([(-0.045, 0.04, 1.02, 2.35, 5), (0.02, 0.046, 1.02, 2.37, 5), (0.055, 0.025, 1.02, 2.35, 5)], 16), m), "#c67d3d")
    p.add(move(ball(0, 0.0, 2.42, 0.062, 0.045, 0.11, 12, 9), m), dark)
    for k, z in enumerate((2.16, 2.26, 2.36)):
        s = 1 if k % 2 else -1
        p.add(move(tube([(0, 0, z), (s * 0.15, 0, z)], [0.013, 0.013], 6), m), dark)
        p.add(move(ball(s * 0.18, 0, z, 0.042, 0.018, 0.032, 8, 6), m), dark)
        x = (k - 1) * 0.022
        p.add(move(tube([(x * 1.8, -0.106, 0.24), (x, -0.058, 1.1), (x, -0.052, z)], 0.0045, 4, False), m), "#fff6dc", glow=WARM * 1.2)
    # A golden pattern of ram's horns on the front.
    for s in (-1, 1):
        a = np.linspace(0, 4.4, 22)
        r = 0.085 * (1 - a / 6)
        spiral = np.stack([s * (0.15 + r * np.cos(a + 1.9)), np.full(22, -0.056), 0.42 + r * np.sin(a + 1.9)], 1)
        p.add(move(tube(spiral, 0.0085, 5, False), m), GOLD)


def concert():
    p, q = Part(), np.random.default_rng(15)
    # A round stage with a ring of bulbs.
    p.add(lathe(fine([(2.55, 0), (2.55, 0.4), (2.6, 0.42), (2.6, 0.47), (0, 0.47)], 0.22), 56), lambda v: np.where((v[:, 2] > 0.455)[:, None], lin("#c98d58") * (1 + 0.16 * np.sin(v[:, 0] * 21))[:, None], lin(BURGUNDY)))
    for k in range(34):
        a = math.pi + (k + 0.5) * math.pi / 34 if k < 34 else 0
        p.add(ball(2.6 * math.cos(a), 2.6 * math.sin(a), 0.24, 0.06, seg=7, rows=5), "#ffe6ae", glow=WARM * 26)
        p.spark(2.62 * math.cos(a), 2.62 * math.sin(a), 0.24, 0.45)
    p.add(box(0, -2.75, 0, 1.5, 0.45, 0.16, 0.3), "#e9c79c")
    p.add(box(0, -2.6, 0.16, 1.5, 0.3, 0.15, 0.3), "#e9c79c")
    # The shell: ribs open like a fan, with lights along its edge.
    R, n = 2.25, 11

    def shell(u, v):
        a = math.pi * u
        rib = np.abs(np.sin(a * n))
        r = R * v * (1 + 0.075 * rib * v)
        depth = 1.35 - 1.15 * v ** 2.2 - 0.13 * rib * v
        return r * np.cos(a), depth, 0.47 + 1.18 * r * np.sin(a) + 0.02

    def pearl(v):
        r = np.hypot(v[:, 0], (v[:, 2] - 0.47) / 1.18) / R
        k = smooth(0.1, 1.0, r)[:, None]
        return lin("#e8a68e") * (1 - k) + lin("#fff0dc") * k

    g = sheet(shell, 133, 14, flip=True)
    p.add(g, pearl)
    back = (g[0] + [0, 0.1, 0], g[1][:, ::-1])
    p.add(back, "#d9a184")
    for k in range(n + 1):
        a = math.pi * k / n
        if 0 < k < n:
            ray = [shell(np.array(k / n), np.array(v)) for v in np.linspace(0.12, 1, 8)]
            p.add(tube(np.array(ray, float) + [0, -0.02, 0], 0.022, 5, False), GOLD)
    for k in range(2 * n):
        u = (k + 0.5) / (2 * n)
        x, y, z = (float(c) for c in shell(np.array(u), np.array(1.0)))
        p.add(ball(x * 1.02, y - 0.03, 0.47 + (z - 0.47) * 1.02, 0.062, seg=7, rows=5), "#ffe6ae", glow=WARM * 28)
        p.spark(x * 1.02, y - 0.07, 0.47 + (z - 0.47) * 1.02, 0.6)
    # The komuz in the light, a microphone, gifts and flowers.
    komuz(place(0, 0.05, 0.66, 0, 1.0, 0.13, 0.0), p)
    p.add(lathe_at([(0.4, 0), (0.4, 0.14), (0.2, 0.18), (0.13, 0.3)], -0.02, 0.05, 0.47, 20), GOLD)
    p.add(tube(curve([(1.0, -0.75, 0.47), (1.0, -0.75, 1.75), (0.93, -0.85, 1.98)], 10), 0.016, 6), "#5b4a44")
    p.add(lathe_at([(0.2, 0), (0.18, 0.03), (0, 0.035)], 1.0, -0.75, 0.47, 14), "#5b4a44")
    p.add(ball(0.92, -0.88, 2.03, 0.06, 0.06, 0.075, 10, 7), GOLD)
    for k, (x, y, w, h, c, t) in enumerate(((-1.35, -0.75, 0.62, 0.5, "#f3b4ab", 0.3), (-1.42, -0.72, 0.42, 0.36, "#fff2dc", -0.2), (-0.85, -1.25, 0.42, 0.34, "#cfa2c4", 0.7), (1.6, -0.45, 0.46, 0.4, "#f7d48c", 0.2))):
        z = 0.47 + (0.5 if k == 1 else 0)
        m = place(x, y, z, t)
        p.add(move(box(0, 0, 0, w, w, h, 0.25), m), c)
        for turn in (0, math.pi / 2):
            p.add(move(box(0, 0, 0, w + 0.012, 0.07, h + 0.006, 0.3), m @ place(turn=turn)), GOLD)
        for s in (-1, 1):
            a = np.linspace(0, TAU, 12)
            loop = np.stack([s * (0.09 + 0.09 * np.cos(a)), 0.02 * np.sin(2 * a), h + 0.05 + 0.055 * np.sin(a)], 1)
            p.add(move(tube(loop, 0.02, 5, False), m), GOLD)
    for x, y, r, sd in ((-2.05, -0.95, 0.36, 71), (2.1, -0.85, 0.36, 72), (-2.35, -1.75, 0.45, 73), (2.4, -1.75, 0.45, 74)):
        bouquet(p, x, y, (0.62 if abs(x) < 2.2 else 0.3), r, 40, 0.14, sd)
    return p


def cake():
    p, q = Part(), np.random.default_rng(16)
    p.add(lathe(fine([(0, 0.2), (2.2, 0.2), (2.28, 0.15), (2.28, 0.0)][::-1], 0.22), 48), CREAM, jitter=0.05)

    def cloth(u, v):
        a = u * TAU
        d = np.clip((v - 0.4) / 0.6, 0, 1)
        r = np.where(v < 0.4, 1.12 * v / 0.4, 1.12 + 0.2 * d + 0.085 * d * np.sin(a * 18))
        return r * np.cos(a), r * np.sin(a), 1.0 - 0.78 * d

    p.add(sheet(cloth, 110, 14, wrap=True, flip=True), "#fff6ea")
    a = np.linspace(0, TAU, 73)
    swag = np.stack([1.2 * np.cos(a), 1.2 * np.sin(a), 0.92 - 0.13 * np.abs(np.sin(a * 4.5))], 1)
    p.merge(flowers([(x + q.normal(0, 0.02), y + q.normal(0, 0.02), z + q.normal(0, 0.025), x, y, 0.4) for x, y, z in swag for _ in range(2)], 0.085, 17, leaves=0.9))
    # Five tiers; every second one is blush.
    z = 1.03
    tiers = [(0.92, 0.5), (0.74, 0.46), (0.57, 0.43), (0.41, 0.4), (0.27, 0.36)]
    for k, (r, h) in enumerate(tiers):
        tone = "#fffaf1" if k % 2 == 0 else "#f9d9cd"
        p.add(lathe_at(fine([(r - 0.02, 0), (r, 0.03), (r, h - 0.05), (r - 0.05, h), (0, h)], 0.075), 0, 0, z, 64), tone)
        n = int(r * 46)
        for i in range(n):                     # pearls at the foot, a swag of cream above
            a = i * TAU / n
            p.add(ball(r * 1.0 * math.cos(a), r * math.sin(a), z + 0.035, 0.038, seg=5, rows=4), "#fffdf7")
        a = np.linspace(0, TAU, 97)
        w = max(5, round(r * 12))
        line = np.stack([(r + 0.012) * np.cos(a), (r + 0.012) * np.sin(a), z + h - 0.09 - 0.1 * np.abs(np.sin(a * w / 2))], 1)
        p.add(tube(line, 0.02, 5, False), GOLD if k % 2 == 0 else "#fffaf1")
        z += h
    top = z
    # Roses wind around the cake from the foot to the crown.
    pl = []
    for t in np.linspace(0, 1, 220):
        h = 1.03 + (top - 1.03) * t
        zz = 1.03
        for r, hh in tiers:
            if h <= zz + hh + 1e-6:
                break
            zz += hh
        a = -math.pi / 2 - 0.9 + t * TAU * 1.35 + q.normal(0, 0.13 / r)
        rr = r + 0.05 + (0.06 if h - zz < 0.12 else 0)
        pl.append((rr * math.cos(a), rr * math.sin(a), h + q.normal(0, 0.05), math.cos(a), math.sin(a), 0.35))
    p.merge(flowers(pl, 0.105, 18, leaves=0.7))
    bouquet(p, 0, 0, top + 0.12, 0.24, 36, 0.1, 81)
    for k in range(3):                          # golden sparklers
        a = -math.pi / 2 + (k - 1) * 1.15
        p.add(tube([(0.17 * math.cos(a), 0.17 * math.sin(a), top + 0.1), (0.3 * math.cos(a), 0.3 * math.sin(a), top + 0.66)], 0.011, 5), GOLD)
    for k in range(10):                         # candles on the table and lanterns around it
        a = k * TAU / 10 + 0.3
        candle(p, 1.03 * math.cos(a), 1.03 * math.sin(a), 1.02, 0.2, 0.032)
    for x, y, r, sd in ((-1.75, -0.95, 0.42, 91), (1.75, -0.95, 0.42, 92), (-2.0, 0.6, 0.4, 93), (2.0, 0.6, 0.4, 94)):
        p.add(lathe_at([(0.2, 0), (0.2, 0.06), (0.12, 0.1), (0.11, 0.5), (0.19, 0.6)], x, y, 0.15, 12), CREAM)
        bouquet(p, x, y, 0.95, r, 42, 0.13, sd)
    for x, y in ((-0.95, -1.75), (0.95, -1.75), (0, -2.0)):
        lantern(p, x, y, 0.2, 0.85)
    return p


def gate():
    """Two stone pillars with open iron leaves; the road passes between them along y."""
    p = Part()
    for s in (-1, 1):
        x = s * 3.35
        p.add(box(x, 0, 0, 1.0, 1.0, 0.35, 0.35), "#e8cfa4", jitter=0.1)
        p.add(box(x, 0, 0.35, 0.82, 0.82, 2.5, 0.4), "#f0d9b0", jitter=0.1)
        p.add(box(x, 0, 2.85, 1.08, 1.08, 0.16, 0.35, True), "#f9e8c8")
        p.add(lathe_at([(0.2, 0), (0.12, 0.1), (0.3, 0.34), (0.38, 0.5), (0.34, 0.52)], x, 0, 3.01, 14), "#f9e8c8")
        bouquet(p, x, 0, 3.72, 0.55, 70, 0.15, 100 + s)
        q = np.random.default_rng(110 + s)
        pl = []
        for _ in range(110):
            z = q.uniform(0.1, 2.9)
            pl.append((x + 0.32 * math.sin(z * 2.4) + q.normal(0, 0.1), -0.45, z, q.normal(0, 0.4), -1, 0.3))
        p.merge(flowers(pl, 0.12, 120 + s, leaves=1.4))
        p.add(tube([(x, -0.42, 2.45), (x, -0.8, 2.5), (x, -0.8, 2.36)], 0.025, 5), "#5b4636")
        lantern(p, x, -0.8, 1.86, 0.72)
        # The leaf stands open along the road.
        for k in range(9):
            y = 0.5 + k * 0.23
            h = 1.75 + 0.55 * math.sin(k / 8 * math.pi * 0.5)
            p.add(tube([(x - s * 0.33, y, 0.15), (x - s * 0.33, y, h)], 0.021, 5), "#4d4039")
        for z in (0.25, 1.1):
            p.add(tube([(x - s * 0.33, 0.45, z), (x - s * 0.33, 2.4, z)], 0.026, 5), "#4d4039")
        c = [(x - s * 0.33, 0.45 + 1.95 * t, 1.75 + 0.55 * math.sin(t * math.pi * 0.5)) for t in np.linspace(0, 1, 9)]
        p.add(tube(c, 0.028, 5), "#4d4039")
    return p


def post():
    """A garden lamp with a small wreath."""
    p = Part()
    p.add(lathe([(0.17, 0), (0.17, 0.08), (0.07, 0.16), (0.045, 0.4), (0.04, 2.1), (0.08, 2.16), (0.03, 2.22)], 9), "#5a4639")
    p.add(lathe_at([(0.06, 0), (0.15, 0.08), (0.17, 0.32), (0.1, 0.4)], 0, 0, 2.2, 8), "#ffe9b4", glow=WARM * 30)
    p.spark(0, 0, 2.4, 1.7)
    p.add(lathe_at([(0.22, 0), (0.1, 0.14), (0.02, 0.2), (0.02, 0.28), (0, 0.3)], 0, 0, 2.58, 8), "#5a4639")
    q = np.random.default_rng(130)
    p.merge(flowers([(0.09 * math.cos(a) * 1.4, 0.09 * math.sin(a) * 1.4, 1.95 + q.normal(0, 0.09), math.cos(a), math.sin(a), 0.3) for a in q.uniform(0, TAU, 14)], 0.085, 131, leaves=1.2))
    return p


def wreath():
    """The ring of roses that hangs over the road. Lies in the xz plane around the origin."""
    p, q = Part(), np.random.default_rng(140)
    R = 1.6
    a = np.linspace(0, TAU, 61)
    p.add(tube(np.stack([R * np.cos(a), 0 * a, R * np.sin(a)], 1), 0.13, 8, False), "#6d8a45", jitter=0.35)
    pl = []
    for _ in range(300):
        t, b = q.uniform(0, TAU), q.uniform(0, TAU)
        r = 0.19 + 0.07 * math.sin(t * 5 + 1) + 0.13 * smooth(0.9, 0.0, abs(((t + math.pi / 2 + math.pi) % TAU) - math.pi))
        c = np.array([math.cos(t), 0, math.sin(t)])
        n = c * math.cos(b) + np.array([0, -1.0, 0]) * math.sin(b)
        pl.append((*(c * R + n * r), *n))
    p.merge(flowers(pl, 0.155, 141, leaves=1.2))
    for _ in range(70):
        t = q.uniform(0, TAU)
        c = np.array([math.cos(t), 0, math.sin(t)])
        d = c * q.choice([1, 1, -0.6]) + np.array([-math.sin(t), 0, math.cos(t)]) * q.uniform(0.5, 1.2) + [0, q.normal(0, 0.3), 0]
        d /= np.linalg.norm(d)
        s = c * (R + 0.12 * q.normal())
        e = s + d * q.uniform(0.35, 0.65)
        p.add(tube([s, (s + e) / 2 + c * 0.05, e], [0.012, 0.034, 0.005], 4, False), ["#8fa758", "#b9c77c", "#6d8a45"][q.integers(3)])
    return p


def balloon(stripes):
    """A hot-air balloon, 7 m tall, the basket hangs at z = 0."""
    p = Part()
    cols = [lin(c) for c in stripes]

    def skin(v):
        a = (np.arctan2(v[:, 1], v[:, 0]) / TAU * 16 + 32.001).astype(int) % len(cols)
        c = np.array(cols)[a]
        band = ((v[:, 2] > 3.7) & (v[:, 2] < 4.25))[:, None]
        return np.where(band, lin("#fff3dc"), c)

    prof = [(0.42, 1.55), (0.62, 1.95), (1.15, 2.7), (1.72, 3.5), (2.02, 4.2), (2.08, 4.9), (1.85, 5.7), (1.3, 6.35), (0.6, 6.75), (0.0, 6.85)]
    v, f = lathe(prof, 48, lambda a, h: 1 - 0.045 * np.abs(np.cos(a * 8)) ** 6)
    # Each stripe keeps its own points, otherwise the colours run into each other.
    f = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
    mid = v[f].mean(1)
    seam = np.repeat((np.arctan2(mid[:, 1], mid[:, 0]) / TAU * 16 + 32).astype(int) % 16, 3)
    key = f.ravel() * 16 + seam
    uniq, inv = np.unique(key, return_inverse=True)
    vv, st = v[uniq // 16], uniq % 16
    c = np.array(cols)[st % len(cols)]
    band = ((vv[:, 2] > 3.7) & (vv[:, 2] < 4.25))[:, None]
    p.add((vv, inv.reshape(-1, 3)), np.where(band, lin("#fff3dc"), c), glow=lambda v: WARM * (0.9 * smooth(6.2, 1.6, v[:, 2]))[:, None])
    p.add(box(0, 0, 0, 0.62, 0.62, 0.5, 0.2, True), "#a8713f", jitter=0.25)
    p.add(tube([(-0.32, -0.32, 0.5), (0.32, -0.32, 0.5), (0.32, 0.32, 0.5), (-0.32, 0.32, 0.5), (-0.32, -0.32, 0.5)], 0.035, 5), "#7a4b2a")
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.add(tube([(sx * 0.3, sy * 0.3, 0.5), (sx * 0.31, sy * 0.31, 1.6)], 0.011, 4, False), "#7a4b2a")
    q = np.random.default_rng(150)
    p.merge(flowers([(0.33 * math.cos(a) * 1.25, 0.33 * math.sin(a) * 1.25, 0.46 + 0.05 * math.sin(a * 6), math.cos(a), math.sin(a), 0.4) for a in np.linspace(0, TAU, 26)], 0.075, 151, leaves=0.7))
    return p


def balloon_a():
    return balloon(["#f2a7a0", "#fff1dc", "#e8807c", "#fff1dc"])


def balloon_b():
    return balloon(["#f3c56f", "#fff1dc", "#c69ad0", "#fff1dc"])


def sky_lantern():
    """A paper lantern that rises into the night."""
    p = Part()
    p.add(lathe([(0.2, 0), (0.21, 0.02), (0.29, 0.3), (0.3, 0.5), (0.2, 0.66), (0.0, 0.7)], 10), "#ffd9a0", glow=lambda v: np.array([1, 0.5, 0.16]) * (0.6 + 2.6 * smooth(0.65, 0.0, v[:, 2]))[:, None])
    return p


def farm():
    """A small house for the far slopes."""
    from villa import hip, plaster
    p = Part()
    p.add(box(0, 0, -1.5, 9, 6, 5, 1.6), plaster)
    hip(p, -4.5, 4.5, -3, 3, 3.5, 1.7, 0.4, 3, True)
    p.add(box(6, 0.6, -1.5, 3.4, 3.4, 8.2, 1.6), plaster)
    hip(p, 4.3, 7.7, -1.1, 2.3, 6.7, 1.0, 0.3, 3, True)
    for x, z in ((-2.7, 0.9), (0, 0.9), (2.7, 0.9), (6, 4.2)):
        y = -3.02 if x < 5 else -1.12
        p.add(patch((x - 0.45, y, z), (0.9, 0, 0), (0, 0, 1.3), 0.7), "#6d6252", glow=WARM * 7)
    return p


def silk_beam():
    """Two rose-covered posts with a bar; the page hangs the living silk on it."""
    p, q = Part(), np.random.default_rng(160)
    W, H = 4.6, 5.2
    for s in (-1, 1):
        p.add(box(s * W / 2, 0, 0, 0.18, 0.18, H, 0.45), "#b98a5c", jitter=0.1)
        bouquet(p, s * W / 2, -0.05, 0.36, 0.55, 60, 0.15, 162 + s)
        pl = []
        for _ in range(76):
            z, a = q.uniform(0.4, H), q.uniform(0, TAU)
            pl.append((s * W / 2 + 0.15 * math.cos(a), 0.15 * math.sin(a), z, math.cos(a), math.sin(a), 0.3))
        p.merge(flowers(pl, 0.12, 165 + s, leaves=1.5))
        lantern(p, s * (W / 2 + 0.75), -0.6, 0.0, 1.1)
    p.add(tube([(-W / 2 - 0.3, 0, H), (0, 0, H + 0.03), (W / 2 + 0.3, 0, H)], 0.075, 8), "#a87a4f")
    pl = []
    for _ in range(230):
        x, a = q.uniform(-W / 2 - 0.2, W / 2 + 0.2), q.uniform(-0.6, math.pi + 0.6)
        r = 0.16 + 0.1 * (0.5 + 0.5 * math.sin(x * 2.4))
        pl.append((x, -r * math.cos(a), H + 0.05 + r * math.sin(a), 0.2 * q.normal(), -math.cos(a), math.sin(a)))
    p.merge(flowers(pl, 0.15, 168, leaves=1.3))
    for k in range(3):
        x0 = -W / 2 + k * W / 3
        bulbs(p, sag((x0, -0.12, H + 0.45), (x0 + W / 3, -0.12, H + 0.45), 0.3), 7)
    return p
