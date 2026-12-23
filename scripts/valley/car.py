"""The newlyweds' cream cabriolet. It looks along +y, its wheels stand on z = 0. The page lights it live,
so here glow means: how glossy (r), how metallic (g) and how strongly the night lamps shine (b)."""
from kit import *
from plants import flowers

PAINT, LEATHER, CHROME, WHITE = "#f4e3c2", "#9a5136", "#e9e2d2", "#fffaf0"
GLOSS, METAL, MATTE, SATIN = (0.85, 0, 0), (1, 1, 0), (0, 0, 0), (0.3, 0, 0)
WHEELS = [(-0.72, 1.24), (0.72, 1.24), (-0.72, -1.22), (0.72, -1.22)]
RADIUS = 0.34


def body():
    # y, half width, bottom, shoulder, crown, is the cabin open here
    slices = [
        (-2.06, 0.34, 0.42, 0.56, 0.02, 0), (-2.02, 0.5, 0.36, 0.64, 0.05, 0), (-1.9, 0.62, 0.31, 0.72, 0.08, 0), (-1.65, 0.7, 0.28, 0.8, 0.12, 0),
        (-1.35, 0.74, 0.27, 0.86, 0.14, 0), (-1.08, 0.76, 0.26, 0.9, 0.13, 0), (-0.96, 0.765, 0.26, 0.91, 0.1, 0), (-0.94, 0.765, 0.26, 0.91, 0, 1),
        (-0.6, 0.775, 0.26, 0.9, 0, 1), (-0.1, 0.78, 0.26, 0.88, 0, 1), (0.4, 0.77, 0.26, 0.9, 0, 1), (0.42, 0.77, 0.26, 0.9, 0.06, 0),
        (0.62, 0.755, 0.26, 0.9, 0.1, 0), (0.95, 0.71, 0.26, 0.88, 0.13, 0), (1.3, 0.64, 0.27, 0.84, 0.14, 0), (1.62, 0.55, 0.3, 0.77, 0.13, 0),
        (1.84, 0.44, 0.33, 0.68, 0.1, 0), (1.94, 0.32, 0.38, 0.6, 0.06, 0),
    ]
    side = [(0.0, 0.0), (0.6, 0.0), (0.88, 0.05), (0.98, 0.2), (1.0, 0.42), (0.995, 0.62), (0.97, 0.8), (0.92, 0.93), (0.87, 1.0)]
    top = [0.81, 0.79, 0.6, 0.35, 0.0, -0.35, -0.6, -0.79, -0.81]
    rings = []
    for y, w, lo, hi, crown, cabin in slices:
        ring = [(x * w, y, lo + z * (hi - lo)) for x, z in side]
        for k, u in enumerate(top):
            z = hi + crown * (1 - (abs(u) / 0.87) ** 2.4)
            if cabin and 0 < k < len(top) - 1:
                z = 0.42
            ring.append((u * w, y, z))
        ring += [(-x * w, y, lo + z * (hi - lo)) for x, z in side[::-1][:-1]]
        rings.append(ring)
    v = np.array(rings)
    n, m = v.shape[:2]
    i, j = np.meshgrid(np.arange(n - 1), np.arange(m), indexing="ij")
    i, j = i.ravel(), j.ravel()
    k = (j + 1) % m
    f = np.stack([i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j], 1)
    v = v.reshape(-1, 3)
    ends = []
    for row, flip in ((0, 1), (n - 1, 0)):
        ring = v[row * m : row * m + m]
        tri = np.array([[m, a, (a + 1) % m] for a in range(m)])
        ends.append((np.vstack([ring, ring.mean(0)]), tri[:, ::-1] if flip else tri))
    return join((v, f[:, ::-1]), *ends)


def fender(side, y, front):
    """A round arch over a wheel that runs out towards the doors."""

    def fn(u, v):
        a = (-0.1 + 1.2 * u) * math.pi
        tail = smooth(0.62, 1.0, u if front else 1 - u)
        nose = smooth(0.35, 0.0, u if front else 1 - u)
        across = np.interp(v, [0, 0.12, 0.3, 0.5, 0.75, 1], [0.0, 0.055, 0.1, 0.115, 0.09, 0.05])
        r = 0.4 + across + 0.07 * tail - 0.02 * nose
        x = np.interp(v, [0, 0.12, 0.3, 0.5, 0.75, 1], [0.885, 0.915, 0.88, 0.79, 0.66, 0.5])
        x = x - 0.1 * tail * (1 - v) - 0.05 * nose * (1 - v)
        yy = y + r * np.cos(a) * 1.06 + (-0.16 if front else 0.16) * tail
        zz = RADIUS + r * np.sin(a) * 1.02
        return side * x, yy, np.maximum(zz, 0.2)

    return sheet(fn, 25, 9, flip=side > 0)


def rim(points, r=0.022, seg=6):
    return tube(curve(points, max(8, len(points) * 4)), r, seg)


def head(p, x, y, z, hair, bride=False, lean=0.0):
    skin = "#f3c8a6"
    m = place(x, y, z, 0, 1, lean)
    p.add(move(tube([(0, 0, -0.16), (0, 0.01, -0.02)], 0.05, 8), m), skin, glow=MATTE)
    p.add(move(ball(0, 0.015, 0.09, 0.098, 0.112, 0.128, 18, 12), m), skin, glow=(0.12, 0, 0))
    # A happy face: closed eyes, a smile, warm cheeks.
    for k in (-1, 1):
        p.add(move(tube([(k * 0.04 + d, 0.126 - 6 * (k * 0.04 + d) ** 2, 0.098 + h) for d, h in ((-0.018, 0), (-0.009, 0.009), (0, 0.012), (0.009, 0.009), (0.018, 0))], 0.0034, 4), m), "#3c211a", glow=MATTE)
        p.add(move(ball(k * 0.056, 0.1, 0.064, 0.017, 0.012, 0.012, 8, 5), m), "#f09c88", glow=MATTE)
        p.add(move(ball(k * 0.098, 0.005, 0.085, 0.014, 0.02, 0.026, 6, 5), m), skin, glow=MATTE)
    p.add(move(tube([(d, 0.124 - 5 * d * d, 0.03 + h) for d, h in ((-0.026, 0.01), (-0.013, 0.002), (0, 0), (0.013, 0.002), (0.026, 0.01))], 0.0038, 4), m), "#c0504a", glow=MATTE)
    p.add(move(ball(0, 0.128, 0.07, 0.011, 0.013, 0.012, 6, 5), m), skin, glow=MATTE)

    # The hair dips under the skin where the face is, so its edge is a clean line.
    def cap(u, v):
        a, b = u * TAU, (v - 0.5) * math.pi
        dx, dy, dz = np.cos(a) * np.cos(b), np.sin(a) * np.cos(b), np.sin(b)
        line = 0.52 + (0.28 * np.abs(dx) if bride else 0.12 * dx)
        face = smooth(0.05, 0.3, dy) * smooth(line + 0.08, line - 0.12, dz)
        low = smooth(-0.45, -0.75, dz) if not bride else smooth(-0.5, -0.8, dz)
        k = 1.13 - 0.3 * face - 0.3 * low
        if not bride:
            k = k + 0.09 * smooth(0.3, 0.9, dz) * (1 + 0.5 * np.sin(dx * 9 + 2 * dy))
        return 0.098 * dx * k, 0.005 + 0.112 * dy * k, 0.09 + 0.128 * dz * k

    p.add(move(sheet(cap, 26, 18, wrap=True), m), hair, glow=(0.4, 0, 0), jitter=0.12)
    if bride:
        p.add(move(ball(0, -0.13, 0.12, 0.07, 0.062, 0.066, 12, 9, 0.16, 4), m), hair, glow=(0.4, 0, 0), jitter=0.2)
        pl = [(0.106 * math.sin(a), 0.012 + 0.03 * math.cos(a), 0.15 + 0.075 * math.cos(a), math.sin(a), 0.1, 0.4 + math.cos(a)) for a in np.linspace(-1.75, 1.75, 11)]
        p.merge(flowers(pl, 0.028, 4, ["#ffffff", "#f8c9bf", "#fff1e0"], leaves=0.3, model="bud"), m)


def couple():
    p = Part()
    # The groom drives, the bride leans on his shoulder and holds her bouquet up into the wind.
    gx, bx, y = -0.32, 0.27, -0.42
    chest = loft([(-0.13, 0.1, 0.46, 0.98), (-0.09, 0.2, 0.44, 1.02), (0.02, 0.235, 0.44, 1.03), (0.1, 0.19, 0.44, 1.0), (0.13, 0.09, 0.47, 0.95)], 16, 2.6)
    p.add(move(chest, place(gx, y, 0)), "#33374f", glow=SATIN)
    # White shirt, a rose in the buttonhole.
    p.add(move(loft([(0.11, 0.05, 0.8, 0.99, 2), (0.142, 0.03, 0.72, 0.98, 1.4)], 10), place(gx, y, 0)), WHITE, glow=MATTE)
    p.merge(flowers([(gx - 0.11, y + 0.125, 0.92, -0.3, 1, 0.3)], 0.032, 2, ["#fff6ea"], leaves=1))
    p.add(rim([(gx - 0.2, y, 0.95), (gx - 0.25, y + 0.2, 0.74), (gx - 0.13, y + 0.46, 0.86)], 0.055, 8), "#33374f", glow=SATIN)
    p.add(rim([(gx + 0.2, y, 0.95), (gx + 0.23, y + 0.2, 0.74), (gx + 0.12, y + 0.46, 0.86)], 0.055, 8), "#33374f", glow=SATIN)
    p.add(ball(gx - 0.12, y + 0.48, 0.87, 0.045, seg=8, rows=6), "#f0c3a0", glow=MATTE)
    p.add(ball(gx + 0.12, y + 0.48, 0.87, 0.045, seg=8, rows=6), "#f0c3a0", glow=MATTE)
    p.add(move(lathe([(0.075, 0), (0.07, 0.05)], 10), place(gx, y, 1.0)), WHITE, glow=MATTE)
    head(p, gx, y + 0.01, 1.17, "#2b1c17")
    p.add(move(loft([(-0.1, 0.09, 0.46, 0.92), (-0.07, 0.155, 0.44, 0.96), (0.02, 0.17, 0.44, 0.97), (0.1, 0.12, 0.44, 0.92)], 16, 2.4), place(bx, y, 0)), WHITE, glow=SATIN)
    p.add(ball(bx, y + 0.12, 0.52, 0.3, 0.33, 0.2, 14, 8, 0.2, 3), WHITE, glow=SATIN)
    p.add(rim([(bx + 0.13, y, 0.92), (bx + 0.27, y + 0.03, 1.08), (bx + 0.3, y + 0.05, 1.4)], 0.037, 8), "#f0c3a0", glow=MATTE)
    p.add(rim([(bx - 0.13, y, 0.91), (bx - 0.24, y + 0.1, 0.85), (bx - 0.36, y + 0.06, 0.98)], 0.037, 8), "#f0c3a0", glow=MATTE)
    head(p, bx - 0.05, y, 1.13, "#5a3423", True)
    q = np.random.default_rng(8)
    pl = []
    for _ in range(26):
        n = q.normal(0, 1, 3) + [0, 0, 0.7]
        n /= np.linalg.norm(n)
        pl.append((bx + 0.3 + 0.1 * n[0], y + 0.05 + 0.1 * n[1], 1.5 + 0.085 * n[2], *n))
    p.merge(flowers(pl, 0.05, 11, ["#f6b6ae", "#fff6ea", "#e98d86"], leaves=0.7, model="bud"))
    for a in np.linspace(-0.6, 0.6, 4):
        p.add(rim([(bx + 0.3, y + 0.05, 1.44), (bx + 0.3 + 0.1 * a, y - 0.03, 1.34), (bx + 0.3 + 0.2 * a, y - 0.12, 1.2 + 0.05 * a)], 0.008, 4), "#f4c9bd", glow=SATIN)
    return p


def veil():
    """The veil: x and z are the place on the head, y how far out it flies (0 to 1)."""
    p = Part()

    def fn(u, v):
        w = 0.11 + 0.26 * v ** 0.8
        x = (u - 0.5) * 2 * w
        return x + 0.22, -0.55 - 1.75 * v, 1.31 - 0.26 * v + 0.05 * np.cos((u - 0.5) * 3.1) * (1 - v)

    p.add(sheet(fn, 13, 19), WHITE, glow=SATIN, sway=lambda v: smooth(-0.6, -2.3, v[:, 1]))
    return p


def car():
    p = Part()
    shell = body()
    floor = lin("#5e3423")

    def paint(v):
        c = np.tile(lin(PAINT), (len(v), 1))
        inside = (v[:, 2] < 0.5) & (np.abs(v[:, 0]) < 0.64) & (v[:, 1] > -0.95) & (v[:, 1] < 0.41) & (v[:, 2] > 0.4)
        c[inside] = floor
        return c

    p.add(shell, paint, glow=GLOSS)
    # Fenders and running boards.
    for s in (-1, 1):
        for y, back in ((1.24, 1), (-1.22, 0)):
            p.add(fender(s, y, back), PAINT, glow=GLOSS)
        p.add(box(s * 0.76, 0.0, 0.25, 0.2, 1.5, 0.05, 0.3, True), PAINT, glow=GLOSS)
        p.add(rim([(s * 0.86, -0.72, 0.31), (s * 0.87, 0, 0.31), (s * 0.86, 0.72, 0.31)], 0.012, 5), CHROME, glow=METAL)
        # A chrome line along the side, a door handle, a mirror.
        p.add(rim([(s * 0.735, -1.0, 0.83), (s * 0.755, -0.4, 0.82), (s * 0.755, 0.3, 0.82), (s * 0.69, 0.95, 0.8), (s * 0.55, 1.55, 0.72)], 0.012, 5), CHROME, glow=METAL)
        p.add(rim([(s * 0.775, -0.42, 0.75), (s * 0.8, -0.36, 0.75), (s * 0.775, -0.28, 0.75)], 0.014, 5), CHROME, glow=METAL)
        p.add(rim([(s * 0.72, 0.42, 0.9), (s * 0.86, 0.46, 1.03)], 0.012, 5), CHROME, glow=METAL)
        p.add(ball(s * 0.88, 0.46, 1.05, 0.065, 0.035, 0.05, 10, 7), CHROME, glow=METAL)
        # Headlights.
        p.add(move(lathe([(0.0, -0.2), (0.075, -0.17), (0.125, -0.06), (0.135, 0.02), (0.125, 0.04)], 16), place(s * 0.6, 1.7, 0.68, 0, 1, -math.pi / 2)), CHROME, glow=METAL)
        p.add(move(lathe([(0.122, 0.03), (0.09, 0.065), (0.04, 0.08), (0.0, 0.083)], 16), place(s * 0.6, 1.7, 0.68, 0, 1, -math.pi / 2)), "#fff6dc", glow=(1, 0, 1))
        # Rear lamps.
        p.add(ball(s * 0.63, -1.83, 0.62, 0.05, 0.05, 0.075, 10, 7), "#d8322a", glow=(1, 0, 0.8))
        p.add(ball(s * 0.63, -1.8, 0.62, 0.062, 0.045, 0.09, 10, 7), CHROME, glow=METAL)
    # Bumpers and the grille.
    for y, z, w, b in ((2.02, 0.42, 0.74, 0.16), (-2.15, 0.44, 0.76, -0.16)):
        p.add(rim([(-w, y - b * 1.9, z), (-w * 0.8, y - b * 0.4, z), (0, y + b * 0.1, z), (w * 0.8, y - b * 0.4, z), (w, y - b * 1.9, z)], 0.045, 8), CHROME, glow=METAL)
        for s in (-1, 1):
            p.add(ball(s * 0.36, y - b * 0.02, z + 0.02, 0.036, 0.05, 0.1, 8, 6), CHROME, glow=METAL)
    for k in range(5):
        x = (k - 2) * 0.075
        p.add(rim([(x, 1.99, 0.42), (x, 1.955 + 0.0 * k, 0.6 - 0.02 * abs(k - 2)), (x * 0.9, 1.86, 0.73 - 0.02 * abs(k - 2))], 0.012, 5), CHROME, glow=METAL)
    p.add(rim([(0, 1.86, 0.79), (0, 1.3, 0.985), (0, 0.62, 1.005)], 0.011, 5), CHROME, glow=METAL)
    # Cabin: a bench of leather, doors inside, dashboard, wheel, windscreen.
    p.add(loft([(-0.98, 0.52, 0.5, 0.98, 4), (-0.9, 0.64, 0.42, 1.06, 4), (-0.74, 0.645, 0.42, 1.05, 4), (-0.66, 0.6, 0.45, 0.96, 4)], 26), LEATHER, glow=SATIN, jitter=0.06)
    p.add(loft([(-0.72, 0.6, 0.42, 0.58, 5), (-0.3, 0.63, 0.42, 0.62, 5), (-0.12, 0.6, 0.42, 0.56, 5)], 22), LEATHER, glow=SATIN, jitter=0.06)
    for k in range(-4, 5):
        p.add(rim([(k * 0.14, -0.645, 0.62), (k * 0.14, -0.66, 0.95), (k * 0.14, -0.78, 1.07), (k * 0.14, -0.94, 1.02)], 0.011, 4), "#7e3f2a", glow=SATIN)
    p.add(loft([(0.24, 0.6, 0.72, 0.86, 4), (0.3, 0.655, 0.68, 0.94, 4), (0.46, 0.67, 0.68, 0.96, 4)], 22), "#7e3f2a", glow=GLOSS)
    a = np.linspace(0, TAU, 21)
    ring = np.stack([0.155 * np.cos(a), 0.155 * np.sin(a), 0 * a], 1)
    p.add(move(tube(ring, 0.014, 6, False), place(-0.32, 0.08, 0.9, 0, 1, 0.95)), "#fff2d8", glow=GLOSS)
    p.add(rim([(-0.32, 0.09, 0.9), (-0.32, 0.3, 0.78)], 0.018, 6), CHROME, glow=METAL)
    screen = [(-0.665, 0.5, 0.9), (-0.63, 0.36, 1.2), (-0.52, 0.32, 1.29), (0, 0.34, 1.32), (0.52, 0.32, 1.29), (0.63, 0.36, 1.2), (0.665, 0.5, 0.9)]
    p.add(rim(screen, 0.022, 7), CHROME, glow=METAL)
    p.add(rim([(-0.665, 0.52, 0.91), (0, 0.62, 0.99), (0.665, 0.52, 0.91)], 0.018, 6), CHROME, glow=METAL)
    # The folded roof behind the bench.
    p.add(rim([(-0.72, -0.9, 0.95), (-0.6, -1.08, 1.02), (0, -1.16, 1.06), (0.6, -1.08, 1.02), (0.72, -0.9, 0.95)], 0.095, 9), "#c98f63", glow=SATIN, jitter=0.1)
    p.add(rim([(-0.72, -0.94, 1.02), (-0.58, -1.12, 1.1), (0, -1.2, 1.13), (0.58, -1.12, 1.1), (0.72, -0.94, 1.02)], 0.05, 7), "#b67c52", glow=SATIN, jitter=0.1)
    # Luggage rack with two suitcases.
    for x in (-0.36, 0, 0.36):
        p.add(rim([(x, -1.32, 1.02), (x, -1.62, 1.0), (x, -1.9, 0.9), (x, -1.98, 0.8)], 0.014, 5), CHROME, glow=METAL)
    for y, z in ((-1.36, 1.03), (-1.62, 1.01), (-1.88, 0.92)):
        p.add(rim([(-0.44, y, z), (0, y, z + 0.005), (0.44, y, z)], 0.014, 5), CHROME, glow=METAL)
    m = place(0, -1.6, 1.0, 0, 1, 0.13)
    p.add(move(box(-0.12, 0, 0.02, 0.58, 0.42, 0.2, 0.2, True), m), "#b4693f", glow=SATIN, jitter=0.08)
    p.add(move(box(-0.08, 0.02, 0.225, 0.46, 0.34, 0.16, 0.2, True), m), "#e8c793", glow=SATIN, jitter=0.08)
    for x, z, w, h, d in ((-0.3, 0.02, 0.035, 0.206, 0.43), (0.06, 0.02, 0.035, 0.206, 0.43), (-0.22, 0.225, 0.03, 0.166, 0.35), (0.06, 0.225, 0.03, 0.166, 0.35)):
        p.add(move(box(x, 0.0 if d > 0.4 else 0.02, z, w, d + 0.01, h, 0.3, True), m), "#7b4227", glow=SATIN)
    # Roses: a garland over the tail, a bunch on the bonnet, a bow at the back.
    q = np.random.default_rng(21)
    pl = []
    for t in np.linspace(0, 1, 74):
        x = (t - 0.5) * 1.34
        sag = 0.13 * math.cos((t * 3 % 1 - 0.5) * math.pi)
        y0 = -1.98 + 0.42 * abs(x / 0.67) ** 2.6
        pl.append((x + q.normal(0, 0.02), y0 - 0.06 + q.normal(0, 0.02), 0.83 - sag * 0.75 + q.normal(0, 0.022), x * 0.8, -1, 0.7))
    for _ in range(26):
        n = q.normal(0, 1, 3) * [1, 1, 0.4] + [0, 0, 0.8]
        n /= np.linalg.norm(n)
        pl.append((0.44 + 0.17 * n[0], -1.52 + 0.16 * n[1], 1.05 + 0.12 * n[2], *n))
    for _ in range(18):
        n = q.normal(0, 1, 3) * [1, 1, 0.4] + [0, 0, 0.8]
        n /= np.linalg.norm(n)
        pl.append((0.13 * n[0], 1.5 + 0.14 * n[1], 0.94 + 0.07 * n[2], *n))
    p.merge(flowers(pl, 0.054, 31, leaves=0.7, model="bud"))
    for s in (-1, 1):
        loop = [(0, -2.12, 0.62), (s * 0.12, -2.15, 0.71), (s * 0.23, -2.13, 0.66), (s * 0.15, -2.13, 0.59), (0, -2.12, 0.62)]
        p.add(ribbon(loop, 0.07), "#fff3e2", glow=SATIN)
        p.add(ribbon([(0, -2.12, 0.62), (s * 0.08, -2.17, 0.5), (s * 0.15, -2.16, 0.36), (s * 0.13, -2.2, 0.24)], 0.06), "#fff3e2", glow=SATIN)
        # White ribbons from the bonnet to the mirrors.
        p.add(rim([(0, 1.86, 0.8), (s * 0.3, 1.2, 0.965), (s * 0.62, 0.5, 0.925)], 0.012, 4), WHITE, glow=SATIN)
    # The number plate is written by the page.
    p.add(box(0, -2.2, 0.36, 0.46, 0.02, 0.14, 0.12, True), WHITE, glow=GLOSS)
    p.merge(couple())
    return p


def rolling():
    """The whole car with its wheels, for pictures only."""
    p = car()
    for x, y in WHEELS:
        p.merge(wheel(), place(x + (0.06 if x > 0 else -0.06), y, RADIUS, 0 if x > 0 else math.pi))
    return p.merge(veil())


def ribbon(points, width):
    """A flat band standing on its edge, seen from both sides."""
    c = curve(points, len(points) * 5)
    up = np.array([0, 0.25, 1.0])
    v = np.concatenate([c - up * width / 2, c + up * width / 2])
    n = len(c)
    k = np.arange(n - 1)
    f = np.stack([k, k + 1, k + n + 1, k + n], 1)
    return join((v, f), (v + [0, 0.004, 0], f[:, ::-1]))


def wheel():
    """Axis along x, centre at the origin; the outside looks to +x."""
    p = Part()
    m = place(0, 0, 0, 0, 1, 0, 0)
    m[:3, :3] = np.array([[0, 0, 1.0], [1.0, 0, 0], [0, 1.0, 0]])
    p.add(move(lathe([(0.2, -0.08), (0.3, -0.085), (0.335, -0.05), (0.34, 0.0), (0.335, 0.05), (0.31, 0.082)], 22), m), "#2a2422", glow=(0.15, 0, 0))
    p.add(move(lathe([(0.31, 0.082), (0.29, 0.092), (0.215, 0.092)], 22), m), "#fff7e8", glow=SATIN)
    p.add(move(lathe([(0.215, 0.092), (0.2, 0.06), (0.13, 0.06), (0.11, 0.1), (0.06, 0.125), (0.0, 0.13)], 22), m), CHROME, glow=METAL)
    for k in range(8):
        a = k * TAU / 8
        p.add(ball(0.066, 0.165 * math.cos(a), 0.165 * math.sin(a), 0.012, 0.022, 0.022, 6, 4), "#6b4b3a", glow=MATTE)
    return p
