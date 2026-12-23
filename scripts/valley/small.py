"""Light for the things that move: the car's soft shade, balloons, lanterns, doors; and the outlines of the digits.
python small.py folder"""
import json, sys
import numpy as np
import bpy
import car, feast, villa, stage, scene, land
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
np.savez_compressed(f"{folder}/car.npz", **keep)

# Digits of the invitation's own typeface as outlines, one unit high.
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
font = TTFont("../../node_modules/@fontsource/cormorant-infant/files/cormorant-infant-latin-700-normal.woff2")
glyphs, names = font.getGlyphSet(), font.getBestCmap()
pen = DecomposingRecordingPen(glyphs)
unit = 1 / 640
out = {}
for ch in "0123456789.":
    pen = DecomposingRecordingPen(glyphs)
    glyphs[names[ord(ch)]].draw(pen)
    loops, here = [], None
    for op, pts in pen.value:
        if op == "moveTo":
            loops.append([pts[0]]); here = pts[0]
        elif op == "lineTo":
            loops[-1].append(pts[0]); here = pts[0]
        elif op == "curveTo":
            a, b, c, d = map(np.array, (here, *pts))
            for t in np.linspace(0, 1, 8)[1:]:
                loops[-1].append(tuple(a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t**3))
            here = pts[-1]
        elif op == "qCurveTo":
            q = [np.array(p, float) for p in pts]
            start = np.array(here, float)
            for k in range(len(q) - 1):
                end = q[k + 1] if k == len(q) - 2 else (q[k] + q[k + 1]) / 2
                for t in np.linspace(0, 1, 5)[1:]:
                    loops[-1].append(tuple(start * (1 - t) ** 2 + 2 * q[k] * t * (1 - t) + end * t * t))
                start = end
            here = pts[-1]
    out[ch] = {"w": round(font["hmtx"][names[ord(ch)]][0] * unit, 3), "loops": [[round(float(c) * unit, 3) for p in l for c in p] for l in loops]}
json.dump(out, open(f"{folder}/digits.json", "w"), separators=(",", ":"))
print("цифры", {k: len(v["loops"]) for k, v in out.items()})
