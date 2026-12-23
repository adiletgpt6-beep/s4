"""Lights the valley and keeps the result: python bake.py evening|night folder [quality]
Everything heavy happens here; export.py turns the kept light into the files of the page."""
import sys, time
import numpy as np
import bpy
import build, land, scene, stage
from kit import *

mood, folder, *q = sys.argv[1:]
quality = float(q[0]) if q else 1.0
start = time.time()
say = lambda *a: print(f"[{time.time() - start:6.1f}]", *a, flush=True)


def real_trees():
    """Trees and bushes as one real mesh, so that each of them gets a light of its own."""
    kinds, spots = scene.models(), scene.woods()
    p = Part()
    for kind in ("cypress", "olive", "bush"):
        for v, x, y, z, t, k in spots[kind]:
            p.merge(kinds[kind][v], place(x, y, z, t, k))
    return p


def samples(ob, spots_of):
    """One copy of each small plant that stands in the open: its light becomes the light of the model."""


obs = build.assemble(mood, 32, small_only=True)
s = bpy.context.scene
trees = stage.mesh("trees", real_trees(), stage.material("treeleaf", twosided=0.35))
# Small plants: the light of a model is taken from one real copy in the open.
kinds, spots = scene.models(), scene.woods()
small = Part()
open_spots = {}
for kind in ("vine", "lavender", "poppy", "tuft"):
    for v in range(3):
        best = [w for w in spots[kind] if w[0] == v]
        pick = min(best, key=lambda w: abs(w[2] - {"vine": 74, "lavender": -6, "poppy": 30, "tuft": 30}[kind]) + abs(abs(w[1]) - {"vine": 34, "lavender": 12, "poppy": 6, "tuft": 6}[kind]))
        open_spots[(kind, v)] = pick
        _, x, y, z, t, k = pick
        small.merge(kinds[kind][v], place(x, y, z, t, k))
samples_ob = stage.mesh("samples", small, stage.material("sampleleaf", twosided=0.35))
# How much light arrives a little above the ground, for all the others.
gx, gy = np.linspace(-80, 80, 81), np.linspace(-40, 200, 121)
X, Y = np.meshgrid(gx, gy, indexing="ij")
P = np.stack([X, Y, land.height(X, Y) + 1.75], -1).reshape(-1, 3)
i, j = np.meshgrid(np.arange(80), np.arange(120), indexing="ij")
i, j = i.ravel(), j.ravel()
probe = Part().add((P, np.stack([i * 121 + j, (i + 1) * 121 + j, (i + 1) * 121 + j + 1, i * 121 + j + 1], 1)), "#ffffff")
probe_ob = stage.mesh("probe", probe, stage.material("probe"))
for flag in ("visible_shadow", "visible_diffuse", "visible_glossy", "visible_transmission", "visible_camera"):
    setattr(probe_ob, flag, False)
say("сцена собрана")


def bake(objects, kind, spp, **more):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        a = o.data.color_attributes.get("bake") or o.data.color_attributes.new("bake", "FLOAT_COLOR", "POINT")
        o.data.color_attributes.active_color = a
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    s.cycles.samples = max(4, int(spp * quality))
    s.render.bake.target = "VERTEX_COLORS"
    bpy.ops.object.bake(type=kind, **more)
    out = []
    for o in objects:
        d = np.empty(len(o.data.vertices) * 4, np.float32)
        o.data.color_attributes["bake"].data.foreach_get("color", d)
        out.append(d.reshape(-1, 4)[:, :3].copy())
    return out


keep = {}
names = [k for k in obs if ":" not in k and k != "ground"]
for name, col in zip(names, bake([obs[k] for k in names], "COMBINED", 192)):
    keep["set/" + name] = col
say("постройки готовы", sum(len(keep[k]) for k in keep))
for name, col in zip(("trees", "samples"), bake([trees, samples_ob], "COMBINED", 96)):
    keep[name] = col
keep["probe"], = bake([probe_ob], "DIFFUSE", 128, pass_filter={"DIRECT", "INDIRECT"})
say("деревья готовы")
np.savez_compressed(f"{folder}/{mood}.npz", **keep)

# The ground as a picture: only the light, its colours are painted later.
W, H = 1024, 2048
g = obs["ground"]
me = g.data
uv = me.uv_layers.new(name="uv")
co = np.empty(len(me.vertices) * 3, np.float32)
me.vertices.foreach_get("co", co)
co = co.reshape(-1, 3)
loops = np.empty(len(me.loops), np.int32)
me.loops.foreach_get("vertex_index", loops)
u, v = land.to_uv(co[loops, 0], co[loops, 1])
uv.data.foreach_set("uv", np.stack([u, v], 1).astype(np.float32).ravel())
img = bpy.data.images.new("light", W, H, float_buffer=True)
nt = me.materials[0].node_tree
node = nt.nodes.new("ShaderNodeTexImage")
node.image = img
nt.nodes.active = node
bpy.ops.object.select_all(action="DESELECT")
g.select_set(True)
bpy.context.view_layer.objects.active = g
s.cycles.samples = max(2, int(24 * quality))
s.render.bake.target = "IMAGE_TEXTURES"
s.render.bake.margin = 4
bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
a = np.empty(W * H * 4, np.float32)
img.pixels.foreach_get(a)
np.save(f"{folder}/{mood}-ground.npy", a.reshape(H, W, 4)[:, :, :3].astype(np.float16))
say("земля готова")
