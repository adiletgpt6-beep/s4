"""The restaurant: a Tuscan villa with an arcade, a tower and roses. Its front faces -y at y = 0."""
from kit import *
from plants import flowers

WALL, TRIM, TILE = "#f1cfa0", "#fff0d6", "#c4663c"
WARM = np.array([1.0, 0.56, 0.2])


def plaster(v):
    n = fbm(v[:, 0] / 2.2, v[:, 2] / 1.6 + v[:, 1] / 3, 4)
    k = np.clip(0.5 + 0.85 * n, 0, 1)[:, None]
    return lin("#e6b683") * (1 - k) + lin("#f9e2bb") * k


def tiles(v):
    n = noise(v[:, 0] * 3.1, v[:, 1] * 3.1, v[:, 2] * 5)
    k = np.clip(0.5 + 0.6 * n, 0, 1)[:, None]
    return lin("#a94e30") * (1 - k) + lin("#e0885a") * k


def slope(a, b, c, d, wave=0.36, depth=0.075, rows=7):
    """One side of a roof with rows of round tiles. a-b is the eaves, d-c the ridge above it."""
    a, b, c, d = (np.asarray(p, float) for p in (a, b, c, d))
    n = np.cross(b - a, d - a)
    n /= np.linalg.norm(n)
    w = np.linalg.norm(b - a)
    cols = max(4, int(w / wave) * 3 + 1)

    def fn(u, v):
        lo, hi = a + (b - a) * u[..., None], d + (c - d) * u[..., None]
        x = lo + (hi - lo) * v[..., None]
        k = np.abs(np.sin((x - a) @ ((b - a) / w) * math.pi / wave))
        step = 0.05 * (1 - (v * (rows - 1) * 1.0) % 1.0)
        x = x + n * (depth * k + step)[..., None]
        return x[..., 0], x[..., 1], x[..., 2]

    return sheet(fn, cols, rows)


def hip(p, x0, x1, y0, y1, z, h, over=0.55, rows=7, back=False):
    x0, x1, y0, y1 = x0 - over, x1 + over, y0 - over, y1 + over
    d = min(x1 - x0, y1 - y0) / 2
    if x1 - x0 >= y1 - y0:
        r0, r1 = (x0 + d, (y0 + y1) / 2, z + h), (x1 - d, (y0 + y1) / 2, z + h)
    else:
        r0, r1 = ((x0 + x1) / 2, y0 + d, z + h), ((x0 + x1) / 2, y1 - d, z + h)
    A, B, C, D = (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)
    if x1 - x0 >= y1 - y0:
        sides = [(A, B, r1, r0), (B, C, r1, r1), (D, A, r0, r0), (C, D, r0, r1)]
    else:
        sides = [(A, B, r0, r0), (B, C, r1, r0), (D, A, r0, r1), (C, D, r1, r1)]
    for k, s in enumerate(sides):
        if k == 3 and not back:
            p.add(slope(*s, wave=1.2, depth=0, rows=3), tiles)
        else:
            p.add(slope(*s, rows=rows), tiles)
    for a, b in ((r0, r1), (A, r0), (B, r1 if x1 - x0 >= y1 - y0 else r0)):
        p.add(tube(np.linspace(a, b, 9) + [0, 0, 0.1], 0.13, 6), tiles)
    # The eaves throw a shadow on the wall.
    p.add(box((x0 + x1) / 2, (y0 + y1) / 2, z - 0.16, x1 - x0 - 0.1, y1 - y0 - 0.1, 0.16, 0.7, True), "#8a5a36")


def window(p, x, y, z, w, h, lit=1.0, shutters=True, round_top=False):
    """On a wall that faces -y."""
    glass = patch((x - w / 2, y + 0.12, z), (w, 0, 0), (0, 0, h), 0.35)
    p.add(glass, "#6d7f92", glow=WARM * 5.5 * lit)
    for dx in (-w / 2, 0, w / 2):
        p.add(box(x + dx, y + 0.08, z, 0.07, 0.07, h, 0.6), TRIM)
    for dz in (0, 0.5, 1):
        p.add(box(x, y + 0.08, z + dz * (h - 0.06), w, 0.07, 0.06, 0.6), TRIM)
    p.add(box(x, y - 0.06, z - 0.16, w + 0.36, 0.28, 0.14, 0.5), TRIM)
    p.add(box(x, y - 0.03, z + h + 0.02, w + 0.3, 0.16, 0.16, 0.5), TRIM)
    if shutters:
        for s in (-1, 1):
            g = box(0, 0, 0, w * 0.5, 0.07, h, 0.35)
            p.add(move(g, place(x + s * (w * 0.76 + 0.02), y - 0.09, z, s * 0.16)), "#8aa27c", jitter=0.12)


def balustrade(p, a, b, z, h=0.85, gap=0.36):
    a, b = np.asarray(a, float), np.asarray(b, float)
    n = max(2, int(np.linalg.norm(b - a) / gap))
    d = (b - a) / np.linalg.norm(b - a)
    turn = math.atan2(d[1], d[0])
    mid, w = (a + b) / 2, np.linalg.norm(b - a)
    for zz, t in ((z, 0.12), (z + h - 0.12, 0.13)):
        p.add(move(box(0, 0, 0, w, 0.24, t, 0.6, True), place(mid[0], mid[1], zz, turn)), "#fbeed6")
    post = lathe([(0.06, 0), (0.1, 0.14), (0.05, 0.3), (0.09, 0.46), (0.06, 0.6)], 6)
    for i in range(n):
        q = a + (b - a) * (i + 0.5) / n
        p.add(move(post, place(q[0], q[1], z + 0.12)), "#fbeed6")


def pot(p, x, y, z, s=1.0, seed=0):
    p.add(move(lathe([(0.24, 0), (0.3, 0.05), (0.4, 0.55), (0.46, 0.62), (0.44, 0.7), (0.34, 0.7)], 12), place(x, y, z, 0, s)), "#c97a4e", jitter=0.1)
    q = np.random.default_rng(40 + seed)
    p.add(ball(x, y, z + 0.95 * s, 0.5 * s, 0.5 * s, 0.42 * s, 9, 6, 0.3, 3, seed), "#6f8f48", jitter=0.3)
    pl = []
    for _ in range(24):
        a, b = q.uniform(0, TAU), q.uniform(-0.1, 1.5)
        n = np.array([math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b)])
        pl.append((x + n[0] * 0.52 * s, y + n[1] * 0.52 * s, z + 0.97 * s + n[2] * 0.44 * s, *n))
    p.merge(flowers(pl, 0.12 * s, seed, leaves=0.4, model="bud"))


def villa():
    p = Part()
    W, D, H, G = 17.0, 9.0, 7.6, 3.95      # width, depth, height, height of the arcade
    X0 = -W / 2
    # Ground floor: five arches, the middle one is the entrance.
    holes = [(1.9 + i * 3.3, 2.25, 0.0, 3.25, True) for i in range(5)]
    wall, _ = arched(W, G, holes, 0.33, 0.55)
    p.add(move(compact(wall), place(X0, 0, 0)), plaster)
    for i, (hx, w, lo, hi, _) in enumerate(holes):
        x = X0 + hx
        a = np.linspace(0, math.pi, 17)
        r = w / 2 + 0.09
        line = np.vstack([[x + r, -0.05, 0], [x + r, -0.05, 1.0], np.stack([x + r * np.cos(a), np.full(17, -0.05), hi - w / 2 + r * np.sin(a)], 1), [x - r, -0.05, 1.0], [x - r, -0.05, 0]])
        p.add(tube(line, 0.13, 6), TRIM)
        p.add(box(x, -0.14, hi + 0.0, 0.34, 0.2, 0.42, 0.3), TRIM)
    # Behind the arches: a deep loggia with a lit back wall.
    p.add(patch((X0, 2.6, 0), (W, 0, 0), (0, 0, G), 0.55), "#f2c98d")
    p.add(patch((X0, 0.55, G - 0.05), (0, 2.1, 0), (W, 0, 0), 0.8), "#d9a56c")
    for i in range(5):
        x = X0 + holes[i][0]
        if i != 2:
            window(p, x, 2.48, 0.7, 1.3, 2.0, 1.5, False)
        # A lantern in every arch.
        p.add(tube([(x, 1.2, G - 0.1), (x, 1.2, 2.86)], 0.02, 4, False), "#5a3c28")
        p.add(lathe_at([(0.02, 0), (0.15, 0.06), (0.17, 0.34), (0.05, 0.46), (0.0, 0.5)], x, 1.2, 2.4), "#ffd894", glow=WARM * 26)
        p.spark(x, 1.0, 2.6, 1.5)
    # First floor.
    up = [(1.9 + i * 3.3, 1.35, 1.0, 2.75, False) for i in range(5)]
    wall, _ = arched(W, H - G, up, 0.36, 0.2)
    p.add(move(compact(wall), place(X0, 0, G)), plaster)
    p.add(box(0, 0.02, G - 0.12, W + 0.3, 0.42, 0.24, 0.6), TRIM)
    for hx, w, lo, hi, _ in up:
        window(p, X0 + hx, 0, G + lo, w, hi - lo, 0.9)
    # The other walls.
    p.add(patch((-X0, 0, 0), (0, D, 0), (0, 0, H), 0.8), plaster)
    p.add(patch((X0, D, 0), (0, -D, 0), (0, 0, H), 0.8), plaster)
    p.add(patch((-X0, D, 0), (-W, 0, 0), (0, 0, H), 2.5), plaster)
    hip(p, X0, -X0, 0, D, H, 2.5)
    # Tower on the right, a lower wing on the left.
    tx, tw, th = 10.6, 4.6, 12.2
    wall, _ = arched(tw, th, [(tw / 2, 1.3, 8.7, 10.9, True), (tw / 2, 1.0, 4.9, 6.7, True)], 0.42, 0.3)
    p.add(move(compact(wall), place(tx - tw / 2, 0.9, 0)), plaster)
    for z, h in ((8.7, 2.2), (4.9, 1.8)):
        p.add(patch((tx - 0.7, 1.25, z), (1.4, 0, 0), (0, 0, h), 0.4), "#7a6a55", glow=WARM * 4)
    p.add(patch((tx + tw / 2, 0.9, 0), (0, tw, 0), (0, 0, th), 0.9), plaster)
    p.add(patch((tx - tw / 2, 0.9 + tw, 0), (0, -tw, 0), (0, 0, th), 0.9), plaster)
    p.add(box(tx, 0.92 + tw / 2, 8.0, tw + 0.28, tw + 0.28, 0.2, 0.7), TRIM)
    hip(p, tx - tw / 2, tx + tw / 2, 0.9, 0.9 + tw, th, 1.7, 0.5)
    lx, lw, lh = -11.6, 6.2, 5.2
    wall, _ = arched(lw, lh, [(1.7, 1.25, 1.0, 2.9, True), (4.5, 1.25, 1.0, 2.9, True)], 0.4, 0.25)
    p.add(move(compact(wall), place(lx - lw / 2, 1.4, 0)), plaster)
    for dx in (1.7, 4.5):
        p.add(patch((lx - lw / 2 + dx - 0.7, 1.66, 0.9), (1.4, 0, 0), (0, 0, 2.1), 0.4), "#7a6a55", glow=WARM * 4.5)
    p.add(patch((lx - lw / 2, 8, 0), (0, -6.6, 0), (0, 0, lh), 0.9), plaster)
    hip(p, lx - lw / 2, lx + lw / 2, 1.4, 8, lh, 1.7, 0.5)
    # Chimneys.
    for x in (-4.5, 5.2):
        p.add(box(x, 4, H + 1.0, 0.8, 0.8, 1.9, 0.5), plaster)
        p.add(box(x, 4, H + 2.9, 1.1, 1.1, 0.16, 0.5, True), tiles)
    # Terrace: three steps, a balustrade, pots with roses.
    for i in range(3):
        p.add(box(0, -2.4 + i * 0.4, -0.3 + i * 0.16, 7.4 - i * 0.5, 5.2, 0.17, 0.6), "#f0dcb8", jitter=0.08)
    balustrade(p, (-8.6, -4.3), (-3.9, -4.3), 0.0)
    balustrade(p, (3.9, -4.3), (8.6, -4.3), 0.0)
    for k, (x, y) in enumerate(((-3.6, -4.4), (3.6, -4.4), (-8.7, -4.4), (8.7, -4.4), (-1.75, -0.75), (1.75, -0.75))):
        pot(p, x, y, 0.15, 1.15 if k < 4 else 0.85, k)
    # Roses climb over the arcade and around the tower.
    q = np.random.default_rng(3)
    pl = []
    for i in range(620):
        x = q.uniform(X0 + 0.2, -X0 - 0.2)
        wave = 0.5 + 0.5 * math.sin(x * 0.9 + 1.1) * math.sin(x * 0.37)
        z = G - 0.1 + q.normal(0, 0.2 + 0.3 * wave)
        if abs(x) < 3.9 and z > G - 0.25:       # room for the sign
            z = G - 0.45 + q.normal(0, 0.12)
        pl.append((x, -0.13 - q.uniform(0, 0.16), z, q.normal(0, 0.45), -1, q.normal(0.25, 0.4)))
    for x0 in (X0 + 0.35, -X0 - 0.35, X0 + 3.55, -X0 - 3.55):
        for i in range(105):
            z = q.uniform(0, G)
            pl.append((x0 + 0.24 * math.sin(z * 2.2 + x0) + q.normal(0, 0.15), -0.12 - q.uniform(0, 0.12), z, q.normal(0, 0.5), -1, q.normal(0.2, 0.4)))
    for i in range(170):
        z = q.uniform(0, 8.2)
        pl.append((tx - 1.7 + 0.55 * math.sin(z * 0.9) + q.normal(0, 0.2 + 0.03 * z), 0.8 - q.uniform(0, 0.12), z, q.normal(0, 0.5), -1, q.normal(0.2, 0.4)))
    p.merge(flowers(pl, 0.17, 9, leaves=1.0, model="bud"))
    return p


def lathe_at(profile, x, y, z, seg=8):
    return move(lathe(profile, seg), place(x, y, z))


def doors():
    """Two leaves of the entrance, each hinged at x = 0; opened by the page."""
    p = Part()
    w, h = 1.06, 3.1
    r = 1.06
    xs, zs = np.meshgrid(np.linspace(0, w, 7), np.linspace(0, 1, 15), indexing="ij")
    tops = (h - r) + np.sqrt(np.maximum(0, r * r - (r - xs) ** 2 + 1e-9))
    v = np.stack([xs, np.zeros_like(xs), zs * tops], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(6), np.arange(14), indexing="ij")
    i, j = i.ravel(), j.ravel()
    f = np.stack([i * 15 + j, (i + 1) * 15 + j, (i + 1) * 15 + j + 1, i * 15 + j + 1], 1)
    p.add((v, f), "#8a4f2c", jitter=0.2)
    p.add((v + [0, 0.09, 0], f[:, ::-1]), "#6e3d22", jitter=0.2)
    for z, hh in ((0.25, 0.9), (1.35, 0.75)):
        p.add(box(w / 2, -0.03, z, w * 0.66, 0.06, hh, 0.3), "#a5673d")
    p.add(ball(w - 0.14, -0.08, 1.2, 0.05, seg=6, rows=4), "#ffd27a")
    return p
