"""A quick look at one model: python look.py car:car out.png [turn] [height] [distance] [target z] [size]"""
import importlib, sys, math
import numpy as np
import bpy
from stage import reset, mesh, sunlight, camera, picture

name, out, *rest = sys.argv[1:]
turn, high, far, aim = (float(v) for v in (rest + ["-35", "18", "9", "1"][len(rest):])[:4])
reset(48)
for i, one in enumerate(name.split("+")):
    mod, fn = one.split(":")
    part = getattr(importlib.import_module(mod), fn)()
    print(fn, part.n, "точек")
    mesh(fn, part, live=mod == "car")
floor = bpy.data.meshes.new("floor")
floor.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)])
ob = bpy.data.objects.new("floor", floor)
m = bpy.data.materials.new("floor"); m.use_nodes = True
next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value = (0.42, 0.36, 0.2, 1)
floor.materials.append(m)
bpy.context.scene.collection.objects.link(ob)
sunlight("evening")
a, b = math.radians(turn), math.radians(high)
camera((far * math.sin(a) * math.cos(b), -far * math.cos(a) * math.cos(b), aim + far * math.sin(b)), (0, 0, aim), 32)
picture(out, 720, 720)
