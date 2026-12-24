"""Packs the lit valley for the page: python export.py folder ../../public/valley [--ground]
world.bin       geometry, colours for evening and night, places of the copies (gzip)
ground-*.webp   the ground, evening and night (only with --ground, and nothing else then)"""
import gzip, json, struct, sys, math
import numpy as np
from PIL import Image
import car as cars
import feast, land, plants, scene, stage, villa
from kit import *

light, out = sys.argv[1:3]
if "--ground" in sys.argv:
    import cv2
    H, W = 2048, 1024
    u, v = np.meshgrid((np.arange(W) + 0.5) / W, (np.arange(H) + 0.5) / H)
    x, y = land.from_uv(u, v)
    colour = np.concatenate([land.ground_colour(x[k : k + 256], y[k : k + 256]) for k in range(0, H, 256)])
    for mood in ("evening", "night"):
        a = np.load(f"{light}/{mood}-ground.npy").astype(np.float32)
        a = np.log(np.maximum(a, 1e-4))
        for _ in range(2):                      # single bright dots of too few rays
            a = np.stack([cv2.medianBlur(a[:, :, c], 5) for c in range(3)], -1)
        a = cv2.bilateralFilter(a, 9, 0.4, 2.6)
        rgb = stage.grade(np.exp(a) * colour, mood)[::-1]
        im = Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8))
        im.save(f"{out}/ground-{mood}.webp", quality=74, method=6)
    sys.exit()

E, N = (np.load(f"{light}/{m}.npz") for m in ("evening", "night"))
MOODS = (("evening", E), ("night", N))
AO = np.load(f"{light}/car.npz")
blob, book = bytearray(), {"sets": {}, "models": {}}
C = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1.0]])      # y up for the page


def turn(v):
    return np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)


def keep(a, kind):
    """Planes of differences pack far better than plain numbers."""
    a = np.asarray(a)
    a = a.reshape(len(a), -1)
    n, k = a.shape
    if kind == "u8":
        d = np.diff(a.astype(np.int64), axis=0, prepend=0) & 255
        raw = d.astype(np.uint8).T.tobytes()
    else:
        d = np.diff(a.astype(np.int64), axis=0, prepend=0)
        if kind == "index":
            d = np.where(d >= 0, d * 2, -d * 2 - 1)
        d = d & 0xFFFFFFFF if kind == "index" else d & 0xFFFF
        width = 4 if kind == "index" else 2
        raw = b"".join(((d >> (8 * b)) & 255).astype(np.uint8).T.tobytes() for b in range(width))
    at = len(blob)
    blob.extend(raw)
    return [kind, at, n, k]


def quantize(v, lo=None, size=None):
    lo = v.min(0) if lo is None else lo
    size = np.maximum(v.max(0) - lo, 1e-4) if size is None else size
    return np.round((v - lo) / size * 65535).astype(int), lo, size


def bytes_(c):
    return np.round(np.clip(c, 0, 1) * 255).astype(int)


def quaternion(m):
    m = m / np.cbrt(np.linalg.det(m))
    t = np.trace(m)
    if t > 0:
        s = math.sqrt(t + 1) * 2
        q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m)))
        j, k = (i + 1) % 3, (i + 2) % 3
        s = math.sqrt(max(1e-9, m[i, i] - m[j, j] - m[k, k] + 1)) * 2
        q = [0, 0, 0, (m[k, j] - m[j, k]) / s]
        q[i], q[j], q[k] = s / 4, (m[j, i] + m[i, j]) / s, (m[k, i] + m[i, k]) / s
    q = np.array(q)
    return q / np.linalg.norm(q) * (1 if q[3] >= 0 else -1)


def solid(v, f):
    """Without triangles that have no area."""
    a = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1)
    return f[a > 1e-10]


def tidy(f, used):
    """Numbers the points in the order in which the triangles ask for them."""
    order, seen = [], {}
    g = np.empty_like(f)
    for t in range(len(f)):
        for c in range(3):
            v = int(f[t, c])
            if v not in seen:
                seen[v] = len(order)
                order.append(v)
            g[t, c] = seen[v]
    return np.array(order), g


def grade(c, mood):
    return stage.grade(np.asarray(c, float), mood)


def cleaned(part, light_, hidden, least=0.3):
    """Points under roses and pearls take the light of their neighbours."""
    v, f, albedo, glow, _ = part.arrays()
    if hidden is None or not hidden.any():
        return light_
    base = np.maximum(albedo, 0.02)
    grey = lambda c: c @ [0.25, 0.65, 0.1]
    L = light_ / base
    known = hidden == 0
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    for _ in range(24):
        good = known[e[:, 1]] & ~known[e[:, 0]]
        if not good.any():
            break
        s, n = np.zeros_like(L), np.zeros(len(L))
        np.add.at(s, e[good, 0], L[e[good, 1]])
        np.add.at(n, e[good, 0], 1)
        new = n > 0
        L[new] = s[new] / n[new, None]
        known = known | new
    out = light_.copy()
    out[hidden > 0] = (L * base)[hidden > 0]
    # Deep between the flowers some light from the petals always remains.
    y, usual = grey(out / base), np.median(grey(light_ / base)[hidden == 0])
    weak = (y < least * usual) & (glow.max(1) <= 0)
    out[weak] = (out * (0.6 + 0.4 * y / usual)[:, None] + base * usual * np.array([1.0, 0.95, 0.9]) * (least - y / usual)[:, None])[weak]
    return out


def shine(c, glow, night):
    """What shines keeps its colour: golden windows, nearly white bulbs."""
    s = glow.max(1)
    k = smooth(0.8, 2.2, s)[:, None] * night
    hot = smooth(6, 46, s)[:, None]
    gold = np.array([1.0, 0.7, 0.31]) * (0.86 + 0.14 * smooth(2, 7, s))[:, None]
    return c * (1 - k) + (gold * (1 - hot) + np.array([1.0, 0.93, 0.74]) * hot) * k


def bright(c, tone):
    """The colour of a copy: the light of its brighter half, the inside of a rose does not count."""
    light_ = c / tone
    y = light_ @ [0.25, 0.65, 0.1]
    return light_[y >= np.quantile(y, 0.5)].mean(0)


def fresh(c, mood):
    """Roses stay rosy in the yellow light of the sun and the lamps."""
    c = np.asarray(c, float)
    y = (c @ [0.25, 0.65, 0.1])[:, None]
    cool = np.array([0.93, 1.0, 1.22]) if mood == "evening" else np.array([0.96, 1.0, 1.14])
    return np.clip(c * cool * 1.1 + 0.03 * y, 0, None)


def add_set(name, part, colours, pivot=(0, 0, 0)):
    """Own geometry with two colours for each point, and the copies of small models on it."""
    v, f, albedo, glow, _ = part.arrays()
    f = solid(v, f)
    colours = [colours[0], shine(colours[1], glow, 1.0)]
    v = v - np.asarray(pivot)
    own = np.ones(len(v), bool)
    groups = {}
    for model, first, count, m in part.copies:
        own[first : first + count] = False
        groups.setdefault(model, []).append((first, count, m))
    f = f[own[f].all(1)]
    order, f = tidy(f, own)
    p = turn(v[order])
    spots = np.array([turn(m[:3, 3] - np.asarray(pivot)) for g in groups.values() for _, _, m in g]).reshape(-1, 3)
    both = np.concatenate([p, spots]) if len(spots) else p
    lo, size = both.min(0), np.maximum(both.max(0) - both.min(0), 1e-4)
    entry = {"lo": lo.round(4).tolist(), "size": size.round(4).tolist(), "p": keep(quantize(p, lo, size)[0], "u16"), "i": keep(f.reshape(-1, 1), "index"),
             "a": keep(bytes_(colours[0][order]), "u8"), "b": keep(bytes_(colours[1][order]), "u8"), "copies": {}}
    if any(pivot):
        entry["pivot"] = turn(np.asarray(pivot, float)).round(4).tolist()
    for model, g in groups.items():
        g.sort(key=lambda c: (round(c[2][0, 3] / 1.5), c[2][2, 3]))
        tone = plants.MODELS[model][1]
        pos, rot, big, a, b = [], [], [], [], []
        for first, count, m in g:
            m = m.copy()
            m[:3, 3] -= np.asarray(pivot)
            w = C @ m @ C.T
            s = np.cbrt(np.linalg.det(w[:3, :3]))
            pos.append(w[:3, 3]); rot.append(quaternion(w[:3, :3])); big.append(s)
            a.append(bright(lights[0][name][first : first + count], tone))
            b.append(bright(lights[1][name][first : first + count], tone))
        for list_ in (a, b):
            # The same for the flowers that others cover.
            y = np.array(list_) @ [0.25, 0.65, 0.1]
            for i in np.flatnonzero(y < 0.45 * np.median(y)):
                list_[i] = list_[i] * (0.45 * np.median(y) / max(y[i], 1e-3)) ** 0.7
        top = max(big)
        entry["copies"][model] = {"n": len(g), "top": round(float(top), 5), "p": keep(quantize(np.array(pos), lo, size)[0], "u16"),
                                  "q": keep(np.round(np.array(rot) * 127).astype(int) + 128, "u8"), "s": keep(bytes_(np.array(big) / top), "u8"),
                                  "a": keep(bytes_(grade(fresh(a, "evening") if model != "leaf" else a, "evening")), "u8"), "b": keep(bytes_(grade(fresh(b, "night") if model != "leaf" else b, "night")), "u8")}
    book["sets"][name] = entry
    own_n = len(p)
    print(name.ljust(10), "точек", own_n, "треуг", len(f), "копий", {k: len(g) for k, g in groups.items()})


world = {name: Part().merge(part, m) for name, (part, m) in scene.sets().items()}
lights = [{name: np.maximum(d["set/" + name], 0) for name in world} for _, d in MOODS]
where = {name: m for name, (_, m) in scene.sets().items()}
for name, part in world.items():
    pivot = tuple(where[name][:3, 3]) if name in ("wreath", "welcome", "ceremony", "dinner", "concert", "cake", "gate", "silk", "villa") else (0, 0, 0)
    add_set(name, part, [grade(cleaned(part, lights[k][name], AO["hidden/" + name], 0.62 if name == "wreath" else 0.4), m) for k, (m, _) in enumerate(MOODS)], pivot)
r = land.ridges()
lights[0]["ridges"], lights[1]["ridges"] = E["set/ridges"], N["set/ridges"]


def snowy(v, f, c):
    """The Ala-Too in the evening. The baked sun shines from behind the guest and makes the range flat,
    so it gets a low sun of its own from the left: golden snow on one side of a crest, blue on the other."""
    n = np.zeros_like(v)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3):
        np.add.at(n, f[:, k], fn)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    n[n[:, 2] < 0] *= -1
    x, y, z = v.T
    rough = fbm(x / 34, y / 34 + z / 25, 2, 4)
    sun = np.array([-0.84, -0.2, 0.5])
    lit = smooth(0.02, 0.8, (n @ (sun / np.linalg.norm(sun))) + 0.16 * rough)[:, None]
    white = (smooth(70, 190, z + 70 * rough) * smooth(0.2, 0.42, n[:, 2] + 0.16 * rough + 0.0009 * (z - 200)))[:, None]
    tone = lambda a, b: np.array(a) * (1 - lit) + np.array(b) * lit
    snow = tone([0.60, 0.63, 0.88], [1.0, 0.945, 0.86])
    rock = tone([0.45, 0.45, 0.68], [0.84, 0.68, 0.63])
    # Down in the valleys lies the mist.
    out = (rock * (1 - white) + snow * white) * (0.93 + 0.07 * smooth(60, 260, z))[:, None]
    far = (y > 640)[:, None]
    return np.where(far, out, c)


rv, rf = r.arrays()[:2]
add_set("ridges", r, [snowy(rv, rf, grade(E["set/ridges"] * 0.72, "evening")), grade(N["set/ridges"], "night")])

# Small models that are copied.
better = {}
for name, make in plants.FINE.items():
    geo, tone = make(), AO["tone/" + name]
    tone = np.concatenate([tone, np.full(len(geo[0]) - len(tone), 0.5)])      # the bottom of the bud
    better[name] = geo, np.repeat(tone[:, None], 3, 1)
for name, (geo, tone) in {**plants.MODELS, **better}.items():
    part = Part().add(geo, tone)
    v, f, *_ = part.arrays()
    p, lo, size = quantize(turn(v))
    book["models"][name] = {"lo": lo.round(4).tolist(), "size": size.round(4).tolist(), "p": keep(p, "u16"), "i": keep(f.reshape(-1, 1), "index"), "a": keep(bytes_(tone ** (1 / 2.2) / 1.1), "u8")}

# Trees and bushes: every one has colours of its own.
kinds, spots = scene.models(), scene.woods()
at = 0
book["trees"], book["plants"] = {}, {}
count = lambda k: [kinds[k][w[0]].n for w in spots[k]]
starts = {}
for kind in ("cypress", "olive", "bush"):
    for n, w in enumerate(spots[kind]):
        starts[(kind, n)] = at
        at += kinds[kind][w[0]].n
for kind in ("cypress", "olive", "bush"):
    for v in range(3):
        part = kinds[kind][v]
        mine = [(n, w) for n, w in enumerate(spots[kind]) if w[0] == v]
        mine.sort(key=lambda t: t[1][2])
        pv, f, _, _, sway = part.arrays()
        order, f = tidy(f, None)
        p, lo, size = quantize(turn(pv[order]))
        ca, cb = [], []
        for n, w in mine:
            s = starts[(kind, n)]
            ca.append(grade(E["trees"][s : s + part.n][order], "evening")); cb.append(grade(N["trees"][s : s + part.n][order], "night"))
        book["trees"][f"{kind}{v}"] = {"lo": lo.round(4).tolist(), "size": size.round(4).tolist(), "p": keep(p, "u16"), "i": keep(f.reshape(-1, 1), "index"), "w": keep(bytes_(sway[order]), "u8"),
            "at": [[round(float(x), 2) for x in (w[1], w[3], -w[2], w[4], w[5])] for _, w in mine], "a": keep(bytes_(np.concatenate(ca)), "u8"), "b": keep(bytes_(np.concatenate(cb)), "u8")}
        print(kind, v, part.n, "×", len(mine))

# Small plants share the light of one of them; the place adds shade or lamplight.
gx, gy = np.linspace(-80, 80, 81), np.linspace(-40, 200, 121)
probe = [np.maximum(d["probe"], 1e-4).reshape(81, 121, 3) for _, d in MOODS]


def felt(k, x, y):
    i, j = np.clip((np.asarray(x) + 80) / 2, 0, 79.99), np.clip((np.asarray(y) + 40) / 2, 0, 119.99)
    a, b = i.astype(int), j.astype(int)
    u, v = (i - a)[:, None], (j - b)[:, None]
    g = probe[k]
    return (g[a, b] * (1 - u) + g[a + 1, b] * u) * (1 - v) + (g[a, b + 1] * (1 - u) + g[a + 1, b + 1] * u) * v


at = 0
for kind in scene.OPEN:
    for v in range(3):
        part = kinds[kind][v]
        pick = scene.open_one(spots, kind, v)
        pv, f, _, _, sway = part.arrays()
        order, f = tidy(f, None)
        p, lo, size = quantize(turn(pv[order]))
        mine = sorted((w for w in spots[kind] if w[0] == v), key=lambda w: w[2])
        xy = np.array([[w[1], w[2]] for w in mine])
        shade_ = [np.clip(felt(k, xy[:, 0], xy[:, 1]) / felt(k, [pick[1]], [pick[2]]), 0.05, 2.5) ** (1 / 2.2) / 1.52 for k in (0, 1)]
        a = grade(E["samples"][at : at + part.n][order], "evening"); b = grade(N["samples"][at : at + part.n][order], "night")
        far = {}
        if hasattr(plants, kind + "_far"):              # a simpler shape with the same light
            o = getattr(plants, kind + "_far")(v)
            ov, of, oc, _, osway = o.arrays()
            _, _, pc, _, _ = part.arrays()
            od, of = tidy(of, None)
            colours = []
            for data, mood in ((E, "evening"), (N, "night")):
                light_ = np.maximum(data["samples"][at : at + part.n], 0) / np.maximum(pc, 0.02)
                d2 = ((ov[od][:, None] - pv[None]) ** 2).sum(2)
                k = np.exp(-d2 / 0.02) + 1e-9
                colours.append(grade((k @ light_) / k.sum(1, keepdims=True) * oc[od], mood))
            op, olo, osize = quantize(turn(ov[od]))
            far = {"far": {"lo": olo.round(4).tolist(), "size": osize.round(4).tolist(), "p": keep(op, "u16"), "i": keep(of.reshape(-1, 1), "index"), "w": keep(bytes_(osway[od]), "u8"), "a": keep(bytes_(colours[0]), "u8"), "b": keep(bytes_(colours[1]), "u8")}}
        at += part.n
        w = np.array([[w[1], w[3], -w[2], w[4] % TAU, w[5]] for w in mine])
        wp, wlo, wsize = quantize(w)
        book["plants"][f"{kind}{v}"] = {"lo": lo.round(4).tolist(), "size": size.round(4).tolist(), "p": keep(p, "u16"), "i": keep(f.reshape(-1, 1), "index"), "w": keep(bytes_(sway[order]), "u8"), "a": keep(bytes_(a), "u8"), "b": keep(bytes_(b), "u8"),
            "at": keep(wp, "u16"), "from": wlo.round(4).tolist(), "span": wsize.round(4).tolist(), "sa": keep(bytes_(shade_[0]), "u8"), "sb": keep(bytes_(shade_[1]), "u8"), **far}
        print(kind, v, part.n, "×", len(mine))

# The ground and its height.
g = land.ground()
v, f, *_ = g.arrays()
p, lo, size = quantize(turn(v))
d = np.concatenate([land.to_road(v[k : k + 4000, 0], v[k : k + 4000, 1])[0] for k in range(0, len(v), 4000)])
book["ground"] = {"lo": lo.round(4).tolist(), "size": size.round(4).tolist(), "p": keep(p, "u16"), "i": keep(f.reshape(-1, 1), "index"), "d": keep(bytes_(d[:, None] / 8), "u8")}
hx, hy = np.arange(-60, 61, 2.0), np.arange(-46, 211, 2.0)
HX, HY = np.meshgrid(hx, hy, indexing="ij")
hz = land.height(HX, HY)
book["height"] = {"x": [-60, 2, len(hx)], "y": [-46, 2, len(hy)], "lo": round(float(hz.min()), 3), "size": round(float(np.ptp(hz)), 3), "z": keep(np.round((hz - hz.min()) / np.ptp(hz) * 65535).astype(int).reshape(-1, 1), "u16")}
book["uv"] = {"edge": land.X_EDGE, "spread": land.SPREAD, "ky": land._ky.tolist(), "kv": land._kv.round(6).tolist()}

# Moving things: the car is lit live, so it brings normals, its own shade and what it is made of.
def normals(v, f):
    n = np.zeros_like(v)
    c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3):
        np.add.at(n, f[:, k], c)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)


book["live"] = {}
ao = AO
for name, part in (("car", cars.car()), ("wheel", cars.wheel()), ("veil", cars.veil())):
    v, f, c, m, sway = part.arrays()
    n = normals(v, f)
    order, f = tidy(f, None)
    p, lo, size = quantize(turn(v[order]))
    c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - 0.055)
    shade_ = ao[name][order, :1] if name in ao else np.ones((len(order), 1))
    entry = {"lo": lo.round(4).tolist(), "size": size.round(4).tolist(), "p": keep(p, "u16"), "i": keep(f.reshape(-1, 1), "index"), "n": keep(np.round(turn(n[order]) * 127).astype(int) + 128, "u8"),
             "c": keep(bytes_(c[order]), "u8"), "m": keep(bytes_(np.concatenate([m[order], shade_], 1)), "u8")}
    if sway.any():
        entry["w"] = keep(bytes_(sway[order]), "u8")
    book["live"][name] = entry
    print(name, len(order), len(f))
lights[0].update({k: np.maximum(ao["evening/" + k], 0) for k in ("balloon_a", "balloon_b", "sky_lantern", "doors")})
lights[1].update({k: np.maximum(ao["night/" + k], 0) for k in ("balloon_a", "balloon_b", "sky_lantern", "doors")})
for name, part in (("balloon_a", feast.balloon_a()), ("balloon_b", feast.balloon_b()), ("sky_lantern", feast.sky_lantern()), ("doors", villa.doors())):
    add_set(name, part, [grade(lights[k][name], m) for k, (m, _) in enumerate(MOODS)])

# Lamps with a halo, the road, places the camera must know.
glows = []
for name, part in world.items():
    for x, y, z, k in part.sparks:
        glows.append([list(book["sets"]).index(name), *(round(float(c), 2) for c in (x, z, -y, k))])
s = np.arange(0, land.LENGTH, 1.0)
xy, h = land.along(s), land.heading(s)
book["glows"] = glows
book["road"] = {"x": xy[:, 0].round(3).tolist(), "y": land.road_z(s).round(3).tolist(), "z": (-xy[:, 1]).round(3).tolist(), "turn": np.unwrap(h).round(4).tolist()}
book["places"] = {name: {"at": turn(where[name][:3, 3]).round(3).tolist(), "turn": round(math.atan2(where[name][1, 0], where[name][0, 0]), 4)} for name in where if name not in ("lamps", "farms")}
book["board"] = (C @ where["welcome"] @ feast.BOARD @ place(0, -0.106, 1.07) @ C.T).T.ravel().round(4).tolist()
book["views"] = [[round(float(c), 2) for c in (x, scene.z_at(x, y), -y)] for x, y in scene.VIEWS]
book["wheels"] = [[x + (0.06 if x > 0 else -0.06), cars.RADIUS, -y] for x, y in cars.WHEELS]
book["digits"] = json.load(open(f"{light}/digits.json"))

head = json.dumps(book, separators=(",", ":")).encode()
head += b" " * (-len(head) % 4)
data = struct.pack("<I", len(head)) + head + bytes(blob)
packed = gzip.compress(data, 9, mtime=0)
open(f"{out}/world.bin", "wb").write(packed)
print("мир:", len(data) // 1024, "КБ, сжато", len(packed) // 1024, "КБ; описание", len(head) // 1024, "КБ")
