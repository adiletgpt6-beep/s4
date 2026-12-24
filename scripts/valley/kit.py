"""Geometry for the valley: everything is plain numpy, one colour and one lamp value per vertex."""
import math
import numpy as np

rng = np.random.default_rng(18)
TAU = math.tau


def lin(hex_or_rgb):
    """sRGB '#rrggbb' to linear light."""
    if isinstance(hex_or_rgb, str):
        h = hex_or_rgb.lstrip("#")
        c = np.array([int(h[i : i + 2], 16) for i in (0, 2, 4)]) / 255
    else:
        c = np.asarray(hex_or_rgb, float)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def smooth(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


_perm = np.random.default_rng(5).permutation(4096)


def _hash(i, j, k=0):
    return _perm[(_perm[(_perm[np.asarray(i) & 4095] + np.asarray(j)) & 4095] + np.asarray(k)) & 4095] / 4095.0


def noise(x, y, z=0.0):
    """Smooth value noise, -1 to 1."""
    x, y, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float), np.asarray(z, float))
    i, j, k = (np.floor(v).astype(int) for v in (x, y, z))
    u, v, w = (t * t * (3 - 2 * t) for t in (x - i, y - j, z - k))
    out = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                out = out + _hash(i + a, j + b, k + c) * (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w)
    return out * 2 - 1


def fbm(x, y, z=0.0, octaves=3):
    s, a = 0, 0.5
    for o in range(octaves):
        s = s + a * noise(np.asarray(x) * 2**o + 17 * o, np.asarray(y) * 2**o - 9 * o, np.asarray(z) * 2**o)
        a *= 0.5
    return s


class Part:
    """Vertices, triangles, albedo, glow (what shines at night), sway (what the wind moves).

    Roses and leaves are also remembered as copies of one model: Blender lights the real
    geometry, the page gets only their places and colours."""

    def __init__(self):
        self.v, self.f, self.c, self.e, self.w = [], [], [], [], []
        self.n = 0
        self.copies = []        # (model, first vertex, how many, matrix)
        self.sparks = []        # lamps that get a halo at night: x, y, z, size

    def add(self, geo, color="#ffffff", glow=None, sway=0.0, jitter=0.0, **_):
        v, f = geo
        v = np.asarray(v, float).reshape(-1, 3)
        f = np.asarray(f, int)
        if f.size == 0:
            return self
        if f.ndim == 2 and f.shape[1] == 4:
            f = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
        n = len(v)
        c = color(v) if callable(color) else np.tile(lin(color), (n, 1)) if isinstance(color, str) or np.ndim(color) == 1 else np.asarray(color)
        if jitter:
            c = c * (1 + jitter * noise(v[:, 0] * 2.3, v[:, 1] * 2.3, v[:, 2] * 2.3))[:, None]
        e = np.zeros((n, 3)) if glow is None else glow(v) if callable(glow) else np.tile(np.asarray(glow, float), (n, 1))
        w = sway(v) if callable(sway) else np.full(n, float(sway))
        self.v.append(v); self.f.append(f + self.n); self.c.append(c); self.e.append(e); self.w.append(w)
        self.n += n
        return self

    def copy(self, model, geo, m, color):
        """One more copy of a small model."""
        first = self.n
        self.add(move(geo, m), color)
        self.copies.append((model, first, len(geo[0]), m))
        return self

    def spark(self, x, y, z, size):
        self.sparks.append((x, y, z, size))
        return self

    def merge(self, other, m=None):
        """Adds another part, moved by the 4x4 matrix m."""
        for x, y, z, size in other.sparks:
            self.sparks.append((x, y, z, size) if m is None else (*(m @ np.array([x, y, z, 1.0]))[:3], size))
        v, f, c, e, w = other.arrays()
        for model, first, count, own in other.copies:
            self.copies.append((model, first + self.n, count, own if m is None else m @ own))
        if m is not None:
            v = v @ m[:3, :3].T + m[:3, 3]
        self.v.append(v); self.f.append(f + self.n); self.c.append(c); self.e.append(e); self.w.append(w)
        self.n += len(v)
        return self

    def arrays(self):
        if not self.v:
            return np.zeros((0, 3)), np.zeros((0, 3), int), np.zeros((0, 3)), np.zeros((0, 3)), np.zeros(0)
        return tuple(np.concatenate(a) for a in (self.v, self.f, self.c, self.e, self.w))


def place(x=0, y=0, z=0, turn=0.0, scale=1.0, tilt=0.0, lean=0.0):
    """Matrix: lean about x, tilt about y, turn about z, then scale and move."""
    sx, sy, sz = (scale,) * 3 if np.ndim(scale) == 0 else scale
    c, s = math.cos(turn), math.sin(turn)
    rz = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])
    c, s = math.cos(tilt), math.sin(tilt)
    ry = np.array([[c, 0, s], [0, 1.0, 0], [-s, 0, c]])
    c, s = math.cos(lean), math.sin(lean)
    rx = np.array([[1.0, 0, 0], [0, c, -s], [0, s, c]])
    m = np.eye(4)
    m[:3, :3] = rz @ ry @ rx @ np.diag([sx, sy, sz])
    m[:3, 3] = x, y, z
    return m


def move(geo, m):
    v, f = geo
    return np.asarray(v) @ m[:3, :3].T + m[:3, 3], f


def join(*geos):
    vs, fs, n = [], [], 0
    for v, f in geos:
        f = np.asarray(f)
        if f.ndim == 2 and f.shape[1] == 4:
            f = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
        vs.append(np.asarray(v)); fs.append(f + n); n += len(v)
    return np.concatenate(vs), np.concatenate(fs)


def sheet(fn, nu, nv, flip=False, wrap=False):
    """A surface fn(u, v) -> (x, y, z), both 0..1. With wrap the two ends in u are one seam."""
    u, v = np.meshgrid(np.linspace(0, 1, nu, endpoint=not wrap), np.linspace(0, 1, nv), indexing="ij")
    p = np.stack(np.broadcast_arrays(*fn(u, v)), -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(nu if wrap else nu - 1), np.arange(nv - 1), indexing="ij")
    i, j = i.ravel(), j.ravel()
    a, b = i * nv + j, ((i + 1) % nu) * nv + j
    f = np.stack([a, b, b + 1, a + 1], 1)
    return p, f[:, ::-1] if flip else f


def patch(p, du, dv, step=0.4):
    """A flat rectangle from corner p along du and dv, facing du x dv."""
    p, du, dv = (np.asarray(a, float) for a in (p, du, dv))
    nu = max(2, int(np.linalg.norm(du) / step) + 1)
    nv = max(2, int(np.linalg.norm(dv) / step) + 1)
    return sheet(lambda u, v: tuple((p + du * u[..., None] + dv * v[..., None])[..., k] for k in range(3)), nu, nv)


def box(x, y, z, sx, sy, sz, step=0.5, bottom=False):
    """Standing on z, centred in x and y."""
    a, b, c, d = x - sx / 2, x + sx / 2, y - sy / 2, y + sy / 2
    t = z + sz
    sides = [
        patch((a, c, z), (sx, 0, 0), (0, 0, sz), step),
        patch((b, c, z), (0, sy, 0), (0, 0, sz), step),
        patch((b, d, z), (-sx, 0, 0), (0, 0, sz), step),
        patch((a, d, z), (0, -sy, 0), (0, 0, sz), step),
        patch((a, c, t), (sx, 0, 0), (0, sy, 0), step),
    ]
    if bottom:
        sides.append(patch((a, d, z), (sx, 0, 0), (0, -sy, 0), step))
    return join(*sides)


def lathe(profile, seg=16, bump=None):
    """Turns [(radius, height), ...] about the z axis. bump(angle, height) scales the radius."""
    pr = np.asarray(profile, float)

    def fn(u, v):
        t = v * (len(pr) - 1)
        r, h = np.interp(t, np.arange(len(pr)), pr[:, 0]), np.interp(t, np.arange(len(pr)), pr[:, 1])
        a = u * TAU
        if bump is not None:
            r = r * bump(a, h)
        return r * np.cos(a), r * np.sin(a), h

    return sheet(fn, seg, len(pr), wrap=True)


def fine(profile, step):
    """The same outline with more points, so that a shadow on it stays small."""
    pr = [np.asarray(p, float) for p in profile]
    out = [pr[0]]
    for a, b in zip(pr, pr[1:]):
        n = max(1, math.ceil(np.linalg.norm(b - a) / step))
        out += [a + (b - a) * k / n for k in range(1, n + 1)]
    return out


def ball(x=0, y=0, z=0, rx=1.0, ry=None, rz=None, seg=12, rows=8, rough=0.0, freq=2.0, seed=0.0):
    ry, rz = rx if ry is None else ry, rx if rz is None else rz

    def fn(u, v):
        a, b = u * TAU, (v - 0.5) * math.pi
        dx, dy, dz = np.cos(a) * np.cos(b), np.sin(a) * np.cos(b), np.sin(b)
        k = 1 + (rough * noise(dx * freq + seed, dy * freq - seed, dz * freq + 3 * seed) if rough else 0)
        return x + rx * dx * k, y + ry * dy * k, z + rz * dz * k

    return sheet(fn, seg, rows, wrap=True)


def tube(path, radius, seg=8, caps=True):
    """A round tube along a list of points. radius may change along the way."""
    p = np.asarray(path, float)
    r = np.broadcast_to(np.asarray(radius, float), (len(p),))
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
    n = np.zeros_like(p)
    ref = np.array([0, 0, 1.0]) if abs(t[0][2]) < 0.9 else np.array([1.0, 0, 0])
    for i in range(len(p)):
        ref = ref - t[i] * ref.dot(t[i])
        ref /= np.linalg.norm(ref) + 1e-9
        n[i] = ref
    b = np.cross(t, n)
    a = np.arange(seg) * TAU / seg
    v = (p[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * n[:, None] + np.sin(a)[None, :, None] * b[:, None])).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(len(p) - 1), np.arange(seg), indexing="ij")
    i, j = i.ravel(), j.ravel()
    k = (j + 1) % seg
    f = np.stack([i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j], 1)
    out = (v, f)
    if caps:
        ends = []
        for idx, flip in ((0, True), (len(p) - 1, False)):
            ring = v[idx * seg : idx * seg + seg]
            tri = np.array([[seg, m, (m + 1) % seg] for m in range(seg)])
            ends.append((np.vstack([ring, p[idx]]), tri[:, ::-1] if flip else tri))
        out = join(out, *ends)
    return out


def curve(points, n=24):
    """A smooth line (Catmull-Rom) through the points."""
    p = np.asarray(points, float)
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for t in np.linspace(0, len(p) - 1, n):
        i = min(int(t), len(p) - 2)
        u = t - i
        a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u**2 + (3 * b - a - 3 * c + d) * u**3))
    return np.array(out)


def loft(sections, seg=28, power=2.6, caps=True):
    """A body from superelliptic slices: (y, half width, z low, z high, power)."""
    rings = []
    a = np.arange(seg) * TAU / seg
    for s in sections:
        y, w, lo, hi = s[:4]
        k = 2 / (s[4] if len(s) > 4 else power)
        x = w * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** k
        z = (lo + hi) / 2 + (hi - lo) / 2 * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** k
        rings.append(np.stack([x, np.full(seg, y), z], 1))
    v = np.concatenate(rings)
    i, j = np.meshgrid(np.arange(len(rings) - 1), np.arange(seg), indexing="ij")
    i, j = i.ravel(), j.ravel()
    k = (j + 1) % seg
    f = np.stack([i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k, i * seg + k], 1)
    out = (v, f)
    if caps:
        ends = []
        for idx, flip in ((0, False), (len(rings) - 1, True)):
            ring = rings[idx]
            tri = np.array([[seg, m, (m + 1) % seg] for m in range(seg)])
            ends.append((np.vstack([ring, ring.mean(0)]), tri[:, ::-1] if flip else tri))
        out = join(out, *ends)
    return out


def arched(width, height, holes, step=0.35, thick=0.0):
    """A wall in the xz plane facing -y, x from 0 to width. holes: (x centre, width, z sill, z top, round?)."""
    nx, nz = max(2, round(width / step)) + 1, max(2, round(height / step)) + 1
    X, Z = np.meshgrid(np.linspace(0, width, nx), np.linspace(0, height, nz), indexing="ij")
    cx, cz = (X[:-1, :-1] + X[1:, 1:]) / 2, (Z[:-1, :-1] + Z[1:, 1:]) / 2
    keep = np.ones_like(cx, bool)
    P = np.stack([X, Z], -1).reshape(-1, 2)
    outlines = []
    for hx, w, lo, hi, rnd in holes:
        r = w / 2
        spring = hi - r if rnd else hi
        if rnd:
            ang = np.linspace(0, math.pi, 13)
            top = np.stack([hx + r * np.cos(ang), spring + r * np.sin(ang)], 1)
        else:
            top = np.array([[hx + r, hi], [hx, hi], [hx - r, hi]])
        line = np.vstack([[hx + r, lo], np.linspace([hx + r, lo], [hx + r, spring], 6)[1:-1], top, np.linspace([hx - r, spring], [hx - r, lo], 6)[1:-1], [hx - r, lo]])
        outlines.append(line)
        inside = (abs(cx - hx) < r) & (cz > lo) & ((cz < spring) | (rnd & ((cx - hx) ** 2 + (cz - spring) ** 2 < r * r)))
        keep &= ~inside
        # The jagged edge of the hole is drawn to its true outline.
        idx = np.arange(nx * nz).reshape(nx, nz)
        used = np.zeros(nx * nz, bool)
        for ox, oz in ((0, 0), (1, 0), (0, 1), (1, 1)):
            used[idx[ox : ox + nx - 1, oz : oz + nz - 1][inside]] = True
        outer = np.zeros(nx * nz, bool)
        for ox, oz in ((0, 0), (1, 0), (0, 1), (1, 1)):
            outer[idx[ox : ox + nx - 1, oz : oz + nz - 1][~inside]] = True
        rim = used & outer
        dense = np.concatenate([np.linspace(line[i], line[i + 1], 12) for i in range(len(line) - 1)] + [np.linspace(line[-1], line[0], 24)])
        for q in np.where(rim)[0]:
            if P[q, 1] <= lo + 1e-6 and lo <= 1e-6:
                P[q, 0] = hx + math.copysign(r, P[q, 0] - hx)
                continue
            P[q] = dense[np.argmin(((dense - P[q]) ** 2).sum(1))]
    idx = np.arange(nx * nz).reshape(nx, nz)
    a, b, c, d = idx[:-1, :-1][keep], idx[1:, :-1][keep], idx[1:, 1:][keep], idx[:-1, 1:][keep]
    geo = [(np.stack([P[:, 0], np.zeros(len(P)), P[:, 1]], 1), np.stack([a, b, c, d], 1))]
    if thick:
        for line in outlines:
            v = np.concatenate([np.stack([line[:, 0], np.full(len(line), y), line[:, 1]], 1) for y in (0, thick)])
            n = len(line)
            k = np.arange(n - 1)
            geo.append((v, np.stack([k + 1, k + n + 1, k + n, k], 1)))
    return join(*geo), outlines


def compact(geo):
    """Drops vertices that no triangle uses."""
    v, f = geo
    used, inv = np.unique(np.asarray(f).ravel(), return_inverse=True)
    return np.asarray(v)[used], inv.reshape(np.asarray(f).shape)


def shade(lo, hi, z0, z1):
    """Colour from lo at height z0 to hi at height z1."""
    a, b = lin(lo), lin(hi)
    return lambda v: a + (b - a) * smooth(z0, z1, v[:, 2])[:, None]
