"""Light for the things that move: the car's soft shade, balloons, lanterns, doors; the shade
between the petals of a rose; and which points of the sets hide under roses and pearls.
python small.py folder"""
import sys
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import car, feast, plants, villa, stage, scene, land
from kit import *

folder = sys.argv[1]
keep = {}


def bake(ob, kind, spp, **more):
    bpy.ops.object.select_all(action="DESELECT")
    a = ob.data.color_attributes.new("bake", "FLOAT_COLOR", "POINT")
    ob.data.color_attributes.active_color = a
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    s = bpy.context.scene
    s.cycles.samples = spp
    s.render.bake.target = "VERTEX_COLORS"
    bpy.ops.object.bake(type=kind, **more)
    d = np.empty(len(ob.data.vertices) * 4, np.float32)
    ob.data.color_attributes["bake"].data.foreach_get("color", d)
    return d.reshape(-1, 4)[:, :3].copy()


# The car under an even sky.
stage.reset(64)
stage.world((1, 1, 1), (1, 1, 1), 1.0)
white = stage.material("white", albedo="none")
for n in white.node_tree.nodes:
    if n.type == "BSDF_DIFFUSE":
        for l in list(n.inputs[0].links):
            white.node_tree.links.remove(l)
        n.inputs[0].default_value = (0.55, 0.55, 0.55, 1)
shell = stage.mesh("car", car.car(), white)
floor = bpy.data.meshes.new("floor")
floor.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)])
floor.materials.append(white)
bpy.context.scene.collection.objects.link(bpy.data.objects.new("floor", floor))
for x, y in car.WHEELS:
    w = Part().merge(car.wheel(), place(x + (0.06 if x > 0 else -0.06), y, car.RADIUS, 0 if x > 0 else math.pi))
    stage.mesh("w", w, white)
a = bake(shell, "DIFFUSE", 128, pass_filter={"DIRECT", "INDIRECT"})
keep["car"] = np.clip(a / np.percentile(a, 97), 0, 1)

for mood in ("evening", "night"):
    for name, make in (("balloon_a", feast.balloon_a), ("balloon_b", feast.balloon_b), ("sky_lantern", feast.sky_lantern), ("doors", villa.doors)):
        stage.reset(64)
        ob = stage.mesh(name, make(), stage.material("m", glow=1.0 if mood == "night" else 0.03, twosided=0.45 if name.startswith("b") else 0))
        stage.sunlight(mood)
        if name == "doors" and mood == "night":
            stage.lamp(0.5, -2.5, 2.4, 90, 0.3)
        keep[f"{mood}/{name}"] = bake(ob, "COMBINED", 128)
# Petals under a bright sky, seen from above. A little light comes through them.
for name, make in plants.FINE.items():
    s = stage.reset(96)
    stage.world((1, 1, 1), (0.3, 0.3, 0.3), 1.0)
    v, f = make()
    f = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) if f.shape[1] == 4 else f
    a = bake(stage.mesh(name, Part().add((v, f[:, ::-1] if name.startswith("rose") else f), (0.86, 0.86, 0.86)), stage.material("m", twosided=0.4)), "COMBINED", 160).mean(1)
    keep["tone/" + name] = np.clip(a / np.percentile(a, 92), 0, 1.12)


def hidden(part):
    """Points that something small covers: nobody sees them, but they would draw black streaks to their neighbours."""
    v, f, *_ = part.arrays()
    tree = BVHTree.FromPolygons(v.tolist(), f.tolist())
    n = np.zeros_like(v)
    c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3):
        np.add.at(n, f[:, k], c)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    own = np.ones(len(v), bool)
    for _, first, count, _ in part.copies:
        own[first : first + count] = False
    d = np.random.default_rng(1).normal(size=(12, 3))
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    out = np.zeros(len(v), np.uint8)
    for i in np.where(own)[0]:
        o = Vector(v[i] + n[i] * 0.004)
        hits = sum(tree.ray_cast(o, Vector(r), 0.14)[0] is not None for r in (d + n[i] * 1.02))
        out[i] = hits >= 9
    return out


for name, (part, _) in scene.sets().items():
    keep["hidden/" + name] = hidden(part)
    print(name, int(keep["hidden/" + name].sum()), "из", part.n, flush=True)
np.savez_compressed(f"{folder}/car.npz", **keep)
