"""Outlines of the invitation's own figures for the golden date: python digits.py folder"""
import json, sys
import numpy as np
import pathops                                  # pip install skia-pathops: joins overlapping strokes
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import RecordingPen

font = TTFont("../../node_modules/@fontsource/cormorant-infant/files/cormorant-infant-latin-700-normal.woff2")
glyphs, names = font.getGlyphSet(), font.getBestCmap()
unit = 1 / 640
out = {}


def curve(points, n):
    """A Bézier curve of any degree without its first point."""
    t = np.linspace(0, 1, n + 1)[1:, None]
    p = [np.array(q, float) for q in points]
    while len(p) > 1:
        p = [a * (1 - t) + b * t for a, b in zip(p, p[1:])]
    return [tuple(q) for q in p[0]]


for ch in "0123456789.":
    shape = pathops.Path()
    glyphs[names[ord(ch)]].draw(shape.getPen(glyphSet=glyphs))
    shape.simplify(fix_winding=True, keep_starting_points=False)
    pen = RecordingPen()
    shape.draw(pen)
    loops, here = [], None
    for op, pts in pen.value:
        if op == "moveTo":
            loops.append([pts[0]])
        elif op == "lineTo":
            loops[-1].append(pts[0])
        elif op == "curveTo":
            loops[-1] += curve((here, *pts), 7)
        elif op == "qCurveTo":
            q = [np.array(p, float) for p in pts]
            a = here
            for k in range(len(q) - 1):
                b = q[-1] if k == len(q) - 2 else (q[k] + q[k + 1]) / 2
                loops[-1] += curve((a, q[k], b), 4)
                a = b
        if pts:
            here = pts[-1]
    clean = []
    for l in loops:
        l = [p for i, p in enumerate(l) if np.hypot(*np.subtract(p, l[i - 1])) > 1.5]
        clean.append([round(float(c) * unit, 3) for p in l for c in p])
    out[ch] = {"w": round(font["hmtx"][names[ord(ch)]][0] * unit, 3), "loops": clean}
json.dump(out, open(f"{sys.argv[1]}/digits.json", "w"), separators=(",", ":"))
print("цифры", {k: len(v["loops"]) for k, v in out.items()})
