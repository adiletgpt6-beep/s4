"""Contact sheet of several models: python sheet_of.py out.png name:turn:height:distance:aim ..."""
import importlib, math, sys, os
import numpy as np
import bpy
from stage import reset, mesh, sunlight, camera, picture, lamp

out, mood, *names = sys.argv[1:]
from PIL import Image
tiles = []
for i, one in enumerate(names):
    mod, fn, turn, high, far, aim = one.split(":")
    s = reset(28)
    part = getattr(importlib.import_module(mod), fn)()
    from stage import material
    mesh(fn, part, material("m", glow=1.0 if mood == "night" else 0.02))
    me = bpy.data.meshes.new("floor"); me.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
    ob = bpy.data.objects.new("floor", me); m = bpy.data.materials.new("floor"); m.use_nodes = True
    next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value = (0.24, 0.3, 0.09, 1); me.materials.append(m); s.collection.objects.link(ob)
    sunlight(mood)
    a, b, far, aim = math.radians(float(turn)), math.radians(float(high)), float(far), float(aim)
    camera((far * math.sin(a) * math.cos(b), -far * math.cos(a) * math.cos(b), aim + far * math.sin(b)), (0, 0, aim), 38)
    f = f"{out}.{i}.png"; picture(f, 460, 560); tiles.append(Image.open(f).convert("RGB")); print(fn, part.n)
w = Image.new("RGB", (460 * len(tiles), 560))
for i, t in enumerate(tiles): w.paste(t, (460 * i, 0))
w.save(out)
for i in range(len(tiles)): os.remove(f"{out}.{i}.png")
