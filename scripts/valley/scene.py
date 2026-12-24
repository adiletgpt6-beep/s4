"""Puts the valley together: what stands where. The page reads the same numbers from public/valley/plan.json."""
from kit import *
import land, plants, villa, feast
from land import along, heading, height, road_z, to_road, STOPS, HOUSE, TOP, LENGTH

# From here the guest looks at each stop: x, y. The sets turn their faces to these places.
VIEWS = [(9.0, 33.0), (-7.5, 58.5), (8.5, 84.0), (-6.5, 108.5), (0.5, 127.0)]
WREATH = -9.0                # the ring of roses hangs over the road here (y)
SILK = (-15.0, 171.0)       # the bar with the silk stands in the garden to the left of the house


def facing(x, y, vx, vy):
    """Turn that makes a set at (x, y) look at (vx, vy)."""
    return math.atan2(vx - x, -(vy - y))


def near(q, a, b):
    """Distance from a place to the line between two others."""
    a, b, q = (np.asarray(v, float) for v in (a, b, q))
    t = np.clip((q - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1.15)
    return float(np.linalg.norm(q - a - (b - a) * t))


def z_at(x, y):
    return float(height(np.array([x]), np.array([y]))[0])


def sets():
    out = {}
    for name, (x, y), (vx, vy) in zip(("welcome", "ceremony", "dinner", "concert", "cake"), STOPS, VIEWS):
        out[name] = (getattr(feast, name)(), place(x, y, z_at(x, y) - 0.02, facing(x, y, vx, vy)))
    out["villa"] = (villa.villa(), place(0, HOUSE, TOP))
    s = LENGTH - 26
    x, y = along(s)
    out["gate"] = (feast.gate(), place(x, y, float(road_z(s)), heading(s) - math.pi / 2))
    x, y = SILK
    out["silk"] = (feast.silk_beam(), place(x, y, z_at(x, y), 0.0))
    lamps = Part()
    one = feast.post()
    for s in np.concatenate([np.arange(30, LENGTH - 30, 17.5), np.arange(LENGTH - 23, LENGTH - 2, 5.2)]):
        c, a = along(s), heading(s)
        for side in ((-1, 1) if s > LENGTH - 30 else (1 if int(s) % 2 else -1,)):
            q = c + np.array([-math.sin(a), math.cos(a)]) * side * 3.3
            if any(near(q, a_, b_) < 3.4 for a_, b_ in zip(STOPS, VIEWS)):
                continue                        # it would stand in front of the picture
            lamps.merge(one, place(q[0], q[1], z_at(*q)))
    out["lamps"] = (lamps, np.eye(4))
    out["wreath"] = (feast.wreath(), place(0, WREATH, float(road_z(WREATH + 34)) + 3.05))
    far = Part()
    house = feast.farm()
    for x, y, t in ((-52, 66, 0.5), (58, 92, -0.6), (-66, 128, 0.7), (74, 38, -0.9), (62, 150, -0.4)):
        far.merge(house, place(x, y, z_at(x, y), t, 0.9))
    out["farms"] = (far, np.eye(4))
    return out


# Warm lamps nobody sees: name of the set, x, y, z in its own metres, watts.
GLOWS = [("welcome", -1.9, -2.6, 2.6, 150), ("welcome", 1.9, -2.8, 2.2, 130), ("ceremony", 0, -1.6, 2.6, 170), ("ceremony", 0, -4.6, 2.2, 110),
         ("dinner", -1.4, -0.2, 2.7, 150), ("dinner", 1.4, -0.2, 2.7, 150), ("dinner", 0, -3.4, 2.4, 120), ("concert", 0, -0.9, 3.2, 190), ("concert", 0, -3.6, 1.6, 120),
         ("cake", -1.7, -2.4, 2.8, 170), ("cake", 1.8, -2.2, 1.9, 130), ("cake", 0, 0.9, 4.6, 90), ("gate", 0, -1.6, 2.7, 190), ("silk", -2.2, 2.0, 2.4, 240), ("silk", 2.2, 2.0, 2.4, 240),
         ("silk", 0, -2.6, 2.2, 150), ("villa", 0, -6.5, 2.5, 260), ("villa", -6.5, -5.2, 2.2, 200), ("villa", 6.5, -5.2, 2.2, 200), ("villa", 10.6, -2.2, 3.4, 180), ("villa", -11.6, -1.6, 2.6, 160)]


# Small plants, and where one of each stands in the open: its light becomes the light of all.
OPEN = {"vine": (34, 74), "lavender": (12, -6), "poppy": (6, 30), "tuft": (6, 30), "daisy": (6, 30)}


def open_one(spots, kind, v):
    x, y = OPEN[kind]
    return min((w for w in spots[kind] if w[0] == v), key=lambda w: abs(w[2] - y) + abs(abs(w[1]) - x))


def lights():
    where = {name: m for name, (_, m) in sets().items()}
    out = []
    for name, x, y, z, power in GLOWS:
        p = where[name] @ np.array([x, y, z, 1.0])
        out.append((name, *p[:3], power))
    return out


def woods():
    """Plants: name -> list of (variant, x, y, z, turn, size)."""
    q = np.random.default_rng(33)
    out = {k: [] for k in ("cypress", "olive", "bush", "vine", "lavender", "poppy", "tuft", "daisy")}

    def put(kind, x, y, size, turn=None, variants=3, sink=0.05):
        out[kind].append((int(q.integers(variants)), x, y, z_at(x, y) - sink, q.uniform(0, TAU) if turn is None else turn, size))

    # The alley to the house and groups behind every stop.
    for y in np.arange(134.5, 160, 4.6):
        for s in (-1, 1):
            x = along(np.interp(y, land._r[:, 1], land._l))[0] + s * 6.1
            if land.free(x, y, 4.2, 0.95):
                put("cypress", x, y, 1.02 + 0.1 * q.random())
    for (x, y), (vx, vy) in zip(STOPS, VIEWS):
        d = np.array([x - vx, y - vy])
        d /= np.linalg.norm(d)
        n = np.array([-d[1], d[0]])
        for a, b, s in ((5.6, -4.3, 1.0), (6.4, -2.3, 1.22), (6.9, 2.4, 1.3), (5.7, 4.5, 1.05), (8.5, 0.3, 1.45)):
            px, py = np.array([x, y]) + d * a + n * b
            if land.free(px, py, 3.6, 0.6):
                put("cypress", px, py, s)
        for a, b in ((3.5, -5.8), (3.7, 5.9), (0.4, 5.7), (-0.2, -5.9)):
            px, py = np.array([x, y]) + d * a + n * b
            if land.free(px, py, 3.3, 0.6):
                put("bush", px, py, 1.1 + 0.4 * q.random())
    # Around the house.
    for x, y, s in ((-19, 176, 1.25), (-21.5, 180, 1.4), (17.5, 175, 1.2), (20, 179, 1.45), (-9, 190, 1.5), (4, 191, 1.6), (12, 189, 1.35), (-22, 169, 1.1), (18.5, 168.5, 1.1)):
        put("cypress", x, y, s)
    for x in (-13, -10.6, 9.8, 12.2, 14.6):
        put("bush", x, 173.6 if x > 0 else 175.6, 1.0 + 0.3 * q.random())
    # The slopes.
    land.rng = np.random.default_rng(7)
    for x, y in land.scatter(74, (-74, 74, 18, 205), 7, 5.0, 1.5, weight=lambda x, y: 0.25 + 0.75 * (abs(x) > 24)):
        put("cypress", x, y, q.uniform(0.8, 1.35))
    for x, y in land.scatter(52, (-60, 60, 24, 200), 6.5, 6.5, 1.5, weight=lambda x, y: 0.9 * (abs(x) > 12) * (1 - 0.8 * float(land.vineyard(np.array([x]), np.array([y]))[0]))):
        put("olive", x, y, q.uniform(0.85, 1.35))
    for x, y in land.scatter(90, (-34, 34, 26, 172), 3.6, 2.2, 1.15):
        put("bush", x, y, q.uniform(0.5, 1.15))
    for x, y in land.scatter(330, (-22, 22, 24, 160), 2.7, 0.7, 0.95, weight=lambda x, y: 1.0 * (to_road(np.array([x]), np.array([y]))[0][0] < 9)):
        put("poppy", x, y, q.uniform(0.7, 1.1), sink=0)
    for x, y in land.scatter(620, (-22, 22, 22, 162), 2.55, 0.42, 0.9, weight=lambda x, y: 1.0 * (to_road(np.array([x]), np.array([y]))[0][0] < 7)):
        put("tuft", x, y, q.uniform(0.8, 1.5), sink=0)
    # Flowers around every stop and between it and the guest, and along the road.
    wide = lambda x, y: to_road(np.array([x]), np.array([y]))[0][0] > 2.45
    for (x, y), (vx, vy) in zip(STOPS, VIEWS):
        d = np.array([x - vx, y - vy])
        far = np.linalg.norm(d)
        d /= far
        n = np.array([-d[1], d[0]])
        done = []
        for k in range(900):
            if len(done) >= 104:
                break
            if k % 3:
                t = q.uniform(0.1, 0.76)
                c = np.array([vx, vy]) + d * far * t + n * q.uniform(-1, 1) * (1.2 + 3.4 * t)
            else:
                a, r = q.uniform(0, TAU), q.uniform(3.0, 4.6)
                c = np.array([x + r * math.cos(a), y + r * math.sin(a)])
            aisle = (c - np.array([x, y])) @ n
            if not wide(*c) or any(np.hypot(*(c - o)) < 0.46 for o in done) or (np.hypot(*(c - np.array([x, y]))) < 2.95) or (y == STOPS[1][1] and abs(aisle) < 1.95 and np.hypot(*(c - np.array([x, y]))) < 6.4):
                continue
            done.append(c)
            put(("daisy", "daisy", "tuft", "poppy", "daisy", "tuft")[len(done) % 6], *c, q.uniform(0.8, 1.25), sink=0)
    for x, y in land.scatter(300, (-22, 22, 22, 160), 2.6, 0.6, 0.9, weight=lambda x, y: 1.0 * (to_road(np.array([x]), np.array([y]))[0][0] < 7.5)):
        put("daisy", x, y, q.uniform(0.75, 1.2), sink=0)
    for x, y, t, s in land.vines():
        put("vine", x, y, s, t)
    for x, y, t, s in land.rows_of_lavender():
        put("lavender", x, y, s, t, sink=0.02)
    return out


def models():
    return {
        "cypress": [plants.cypress(k + 1) for k in range(3)],
        "olive": [plants.olive(k + 1) for k in range(3)],
        "bush": [plants.bush(1), plants.bush(2, "#7d9a4d", "#c2c874"), plants.bush(3, "#5f8042", "#97b060")],
        "vine": [plants.vine(k + 1) for k in range(3)],
        "lavender": [plants.lavender(k + 1) for k in range(3)],
        "poppy": [plants.poppy(k) for k in range(3)],
        "tuft": [plants.tuft(k) for k in range(3)],
        "daisy": [plants.daisy(k) for k in range(3)],
    }
