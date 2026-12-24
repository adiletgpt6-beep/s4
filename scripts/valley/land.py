"""The road, the ground and everything that grows in rows. Metres, y points to the restaurant, z is up."""
from kit import *
from kit import _hash

# The way of the car. Five bends, a stop of the wedding day at each of them, then the alley.
KNOTS = [(0, -34), (0, -18), (0, 0), (0, 16), (2.5, 28), (11, 39), (11, 49), (1, 57), (-10, 65), (-11.5, 75), (-2, 83),
         (10, 90.5), (11.5, 100), (2, 108), (-9, 115), (-10, 124), (-2, 132), (0, 140), (0, 150), (0, 163)]
HOUSE = 176.0          # the facade
TOP = 25.0             # height of the plateau
_r = curve(KNOTS, 900)
_l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(_r, axis=0), axis=1))])
LENGTH = float(_l[-1])


def along(s):
    """A point of the road s metres from its beginning."""
    return np.stack([np.interp(s, _l, _r[:, 0]), np.interp(s, _l, _r[:, 1])], -1)


def heading(s):
    d = along(np.asarray(s) + 0.6) - along(np.asarray(s) - 0.6)
    return np.arctan2(d[..., 1], d[..., 0])


ROAD = along(np.linspace(0, LENGTH, 460))


def to_road(x, y):
    """Distance to the middle of the road and the nearest point of it."""
    p = np.stack([np.ravel(x), np.ravel(y)], 1).astype(float)
    best, at = np.full(len(p), 1e9), np.zeros(len(p), int)
    for k in range(0, len(p), 4000):
        d = ((p[k : k + 4000, None] - ROAD[None]) ** 2).sum(2)
        at[k : k + 4000] = d.argmin(1)
        best[k : k + 4000] = np.sqrt(d.min(1))
    return best.reshape(np.shape(x)), at.reshape(np.shape(x))


# Level places beside the road: x, y, radius.
STOPS = [(19.0, 45.5), (-19.5, 71.5), (19.5, 97.0), (-18.0, 121.0), (12.5, 139.0)]
PADS = [(x, y, 5.6) for x, y in STOPS]


def rise(y):
    return TOP * smooth(8, 152, y)


def wild(x, y):
    """The hills without the road."""
    ax = np.abs(x)
    side = 17 * smooth(20, 78, ax) * (1 - 0.45 * smooth(120, 185, y)) - 5 * smooth(150, 230, y) * smooth(10, 60, ax)
    back = -9 * smooth(205, 260, y)
    return rise(y) + side + back + 3.4 * fbm(np.asarray(x) / 31, np.asarray(y) / 31) * smooth(6, 26, ax) + 0.7 * fbm(np.asarray(x) / 7, np.asarray(y) / 7, 3)


_rz = wild(ROAD[:, 0], ROAD[:, 1])
_k = np.ones(41) / 41
_rz = np.convolve(np.pad(_rz, 20, mode="edge"), _k, "valid")
_rz[ROAD[:, 1] > 152] = TOP


def road_z(s):
    return np.interp(s, np.linspace(0, LENGTH, 460), _rz)


def height(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float)
    z = wild(x, y)
    # Around the house the ground is level.
    k = smooth(150, 160, y) * (1 - smooth(196, 214, y)) * (1 - smooth(24, 36, np.abs(x)))
    z = z * (1 - k) + TOP * k
    for px, py, r in PADS:
        d = np.hypot(x - px, y - py)
        _, at = to_road(np.array([px]), np.array([py]))
        k = 1 - smooth(r * 0.75, r * 1.7, d)
        z = z * (1 - k) + (_rz[at[0]] + 0.15) * k
    d, at = to_road(x, y)
    k = 1 - smooth(2.7, 9.5, d)
    return z * (1 - k) + _rz[at] * k


# What grows where. Everything is a function of the place, so the ground and the plants agree.
def lavender(x, y):
    return smooth(4.4, 5.2, np.abs(x)) * (1 - smooth(23, 26, np.abs(x) + 2 * noise(y / 9, 1))) * smooth(-30, -26, y) * (1 - smooth(23, 27, y + 2.5 * noise(x / 6, 7)))


def wheat(x, y):
    a = smooth(-0.1, 0.12, noise(np.asarray(x) / 27 + 3.1, np.asarray(y) / 33 + 1.7))
    return a * smooth(22, 28, np.abs(x)) * (1 - smooth(112, 124, y))


def vineyard(x, y):
    return (1 - wheat(x, y)) * smooth(25, 28, np.abs(x)) * smooth(26, 34, y) * (1 - smooth(140, 150, y))


# The ground is one picture. It is sharp near the road and coarse far away.
X_EDGE, Y0, Y1, SPREAD = 96.0, -46.0, 262.0, 6.0
_ky = np.array([Y0, -36.0, 180.0, Y1])
_kv = np.concatenate([[0], np.cumsum(np.diff(_ky) * [0.3, 1.0, 0.3])])
_kv = _kv / _kv[-1]


def to_uv(x, y):
    return 0.5 + 0.5 * np.arcsinh(SPREAD * np.asarray(x) / X_EDGE) / math.asinh(SPREAD), np.interp(y, _ky, _kv)


def from_uv(u, v):
    return X_EDGE / SPREAD * np.sinh((2 * np.asarray(u) - 1) * math.asinh(SPREAD)), np.interp(v, _kv, _ky)


def ground_colour(x, y, fine=True):
    n = fbm(x / 5, y / 5, 1)
    m = fbm(x / 1.7, y / 1.7, 5)
    k = np.clip(0.5 + 0.9 * n, 0, 1)[..., None]
    grass = lin("#7f9d47") * (1 - k) + lin("#c6c068") * k
    grass = grass * (1 + 0.24 * m)[..., None]
    if fine:                                       # blades, clover and small flowers
        b = fbm(x * 2.1, y * 2.1, 9, 3)
        grass = grass * (1 + 0.42 * b)[..., None]
        f = smooth(0.62, 0.8, noise(x * 3.1, y * 3.1, 4)) * smooth(-0.1, 0.35, n)
        grass = grass * (1 - 0.7 * f[..., None]) + lin("#f3ead0") * 0.7 * f[..., None]
    lav = lavender(x, y)[..., None]
    row = 0.5 + 0.5 * np.cos((np.abs(x) - 5.3) / 1.25 * TAU)
    soil = lin("#a98a66") * (1 - 0.5 * row[..., None]) + lin("#6d5a83") * 0.5 * row[..., None]
    grass = grass * (1 - lav) + soil * lav
    wh = wheat(x, y)[..., None]
    comb = 1 + 0.2 * np.sin(x * 2.1 + y * 0.4) + (0.22 * fbm(x * 2.6, y * 0.9, 3) if fine else 0)
    grass = grass * (1 - wh) + lin("#e6ba58") * comb[..., None] * wh
    vi = 0.6 * vineyard(x, y)[..., None]
    grass = grass * (1 - vi) + lin("#b98e58") * vi
    d, _ = to_road(x, y)
    ragged = d + 0.45 * m + (0.22 * fbm(x * 1.9, y * 1.9, 6) if fine else 0)
    # Dust with two tracks and a green strip in the middle.
    t = np.interp(d, [0, 0.28, 0.6, 0.95, 1.35, 1.75, 2.3], [0.42, 0.5, 0.9, 1.0, 0.92, 0.72, 0.5])
    dust = lin("#b89a62") + (lin("#f6dfb2") - lin("#b89a62")) * np.clip(t + 0.22 * m, 0, 1)[..., None]
    if fine:
        peb = smooth(0.45, 0.75, noise(x * 5.3, y * 5.3, 2))
        dust = dust * (1 - 0.2 * peb + 0.16 * fbm(x * 3.3, y * 3.3, 12))[..., None]
        strip = smooth(0.42, 0.12, d + 0.3 * fbm(x * 2.4, y * 2.4, 8))[..., None]
        dust = dust * (1 - 0.55 * strip) + grass * 0.55 * strip
    edge = smooth(3.3, 1.9, ragged)[..., None]
    out = grass * (1 - edge) + dust * edge
    yard = smooth(157, 161, y) * (1 - smooth(196, 204, y)) * (1 - smooth(17, 21, np.abs(x) + 1.5 * m))
    stone = lin("#e4cda2") * (1 + 0.12 * m)[..., None]
    if fine:                                       # paving in front of the house
        jx, jy = np.abs(((x + 0.6 * np.floor(y / 1.1)) / 1.2) % 1 - 0.5), np.abs((y / 1.1) % 1 - 0.5)
        joint = np.maximum(smooth(0.43, 0.5, jx), smooth(0.42, 0.5, jy))
        slab = _hash(np.floor((x + 0.6 * np.floor(y / 1.1)) / 1.2 + 0.5).astype(int), np.floor(y / 1.1 + 0.5).astype(int))
        stone = stone * (0.93 + 0.14 * slab - 0.22 * joint)[..., None]
    out = out * (1 - yard[..., None]) + stone * yard[..., None]
    return np.clip(out, 0.004, 0.97)


def ground():
    p = Part()
    xs = np.concatenate([np.linspace(-96, -30, 17)[:-1], np.linspace(-30, 30, 56), np.linspace(30, 96, 17)[1:]])
    ys = np.concatenate([np.linspace(-46, -36, 6)[:-1], np.linspace(-36, 200, 214), np.linspace(200, 262, 16)[1:]])
    X, Y = np.meshgrid(xs, ys, indexing="ij")
    v = np.stack([X, Y, height(X, Y)], -1).reshape(-1, 3)
    nx, ny = X.shape
    i, j = np.meshgrid(np.arange(nx - 1), np.arange(ny - 1), indexing="ij")
    i, j = i.ravel(), j.ravel()
    p.add((v, np.stack([i * ny + j, (i + 1) * ny + j, (i + 1) * ny + j + 1, i * ny + j + 1], 1)), ground_colour(v[:, 0], v[:, 1], False))
    return p


def ridges():
    """Hills behind the valley and the snowy Ala-Too on the horizon."""
    p = Part()

    def ridge(r, x0, x1, base, top, n, rows, rough, colour, seed):
        def fn(u, v):
            x = x0 + (x1 - x0) * u
            h = 0.5 + 0.5 * fbm(x / rough + seed, seed * 3.1, octaves=5)
            crest = base + (top - base) * np.clip(h, 0.05, 1.15)
            z = base - 25 + (crest - base + 25) * v
            y = r + (1 - v) * -0.55 * (top - base) + 9 * fbm(x / 23 + seed, v * 3 + seed)
            z = z + (1 - v) * v * 0.3 * (top - base) * fbm(x / (rough * 0.33) + seed, v * 4, 2 + seed)
            return x, y, z
        g = sheet(fn, n, rows)
        p.add(g, colour)

    def hill(a, b, z0, z1):
        return lambda v: (lin(a) + (lin(b) - lin(a)) * smooth(z0, z1, v[:, 2] + 9 * noise(v[:, 0] / 17, v[:, 2] / 11))[:, None]) * (1 + 0.2 * noise(v[:, 0] / 9, v[:, 2] / 6))[:, None]

    ridge(300, -260, 260, 0, 46, 90, 9, 70, hill("#7f9a55", "#a9ae62", 5, 40), 1.3)
    ridge(420, -380, 380, 0, 84, 90, 9, 95, hill("#7d9a78", "#9db07d", 10, 70), 4.1)
    ridge(600, -520, 520, 10, 128, 90, 9, 120, hill("#7a93a0", "#93a6a4", 10, 110), 7.7)

    # The Ala-Too: a true mountain range, its shadows come from its own shape.
    def crest(x, y):
        s, a, f, w = 0, 1.0, 1 / 330, 1.0
        for o in range(6):
            n = (1 - np.abs(noise(x * f + 11.3 * o, y * f * 1.25 + 4.7 * o, 1.5))) ** 2
            s = s + a * w * n
            w = np.clip(n * 1.5, 0, 1)
            a, f = a * 0.5, f * 2.05
        return s / 1.55

    def range_(u, v):
        x = -1250 + 2500 * u
        y = 720 + 520 * v ** 0.9 + 60 * noise(x / 210, 2.2)
        up = smooth(0.0, 0.92, v) ** 1.25
        peak = 0.74 + 0.42 * np.exp(-((x + 150) / 190) ** 2) + 0.3 * np.exp(-((x - 330) / 170) ** 2) + 0.2 * np.exp(-((x + 640) / 200) ** 2)
        return x, y, -30 + 470 * up * peak * (0.28 + 0.72 * crest(x, y))

    def snow(v):
        x, y, z = v.T
        n = fbm(x / 34, y / 34 + z / 25, 2, 4)
        k = smooth(105, 215, z + 95 * n)[:, None]
        rock = lin("#6f7ba0") + (lin("#9aa0b4") - lin("#6f7ba0")) * np.clip(0.5 + n, 0, 1)[:, None]
        return rock * (1 - k) + lin("#fdfbff") * k

    p.add(sheet(range_, 250, 34), snow)
    return p


def vines():
    """Rows of vines along the slopes: places and turns."""
    out = []
    for side in (-1, 1):
        for ax in np.arange(27.5, 62, 3.4):
            for y in np.arange(30, 146, 2.35):
                x = side * (ax + 1.6 * math.sin(y / 17 + ax))
                if vineyard(np.array([x]), np.array([y]))[0] < 0.6 or rng.random() < 0.05:
                    continue
                dx = 1.6 / 17 * math.cos(y / 17 + ax) * side
                out.append((x, y, math.atan2(1, dx), rng.uniform(0.85, 1.15)))
    return np.array(out)


def rows_of_lavender():
    out = []
    for side in (-1, 1):
        for ax in np.arange(5.3, 24, 1.25):
            for y in np.arange(-27, 27, 0.86):
                x = side * ax + 0.1 * rng.normal()
                if lavender(np.array([x]), np.array([y]))[0] < 0.5:
                    continue
                out.append((x, y + 0.1 * rng.normal(), rng.uniform(0, TAU), rng.uniform(0.8, 1.2)))
    return np.array(out)


def free(x, y, gap=3.4, pads=1.0, house=True):
    """Is there room for a tree?"""
    d = to_road(np.array([x]), np.array([y]))[0][0]
    if d < gap:
        return False
    if any(math.hypot(x - a, y - b) < r * pads for a, b, r in PADS):
        return False
    return not (house and abs(x) < 19 and y > 158)


def scatter(n, area, gap, near, pads=1.0, tries=60, weight=None):
    out = []
    for _ in range(n * tries):
        if len(out) >= n:
            break
        x, y = rng.uniform(area[0], area[1]), rng.uniform(area[2], area[3])
        if not free(x, y, gap, pads) or any((x - a) ** 2 + (y - b) ** 2 < near**2 for a, b in out):
            continue
        if weight is not None and rng.random() > weight(x, y):
            continue
        out.append((x, y))
    return out
