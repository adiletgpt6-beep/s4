"""Pictures along the way, to judge the valley before baking: python views.py mood out.png view view ..."""
import sys, os
from PIL import Image
import build, scene, stage, land
from kit import *

mood, out, *names = sys.argv[1:]
W, H = 330, 714
build.assemble(mood, 24)


def chase(s, back=9, up=3.4, ahead=9):
    a, b = land.along(max(0, s - back)), land.along(s + ahead)
    return (*a, float(land.road_z(max(0, s - back))) + up), (*b, float(land.road_z(s + ahead)) + 1.2)


def stop(i, far=1.0):
    (x, y), (vx, vy) = land.STOPS[i], scene.VIEWS[i]
    z = scene.z_at(x, y)
    px, py = x + (vx - x) * far, y + (vy - y) * far
    return (px, py, max(scene.z_at(px, py) + 1.8, z + 1.9)), (x, y, z + 2.5)


tiles = []
for k, name in enumerate(names):
    if name.startswith("stop"):
        a, b = stop(int(name[4]), 0.85)
    elif name == "start":
        a, b = (0, -34, 7.5), (0, 20, 5.5)
    elif name == "house":
        a, b = (0, 151, land.TOP + 2.4), (0, 176, land.TOP + 5.2)
    elif name == "silk":
        a, b = (-11.5, 159.5, land.TOP + 2), (-15, 171, land.TOP + 2.4)
    elif name == "top":
        a, b = (0, 128, land.TOP + 22), (0, 176, land.TOP + 4)
    else:
        a, b = chase(float(name[1:]))
    stage.camera(a, b, 60)
    stage.picture(f"{out}.{k}.png", W, H, mood)
    tiles.append(Image.open(f"{out}.{k}.png").convert("RGB"))
    os.remove(f"{out}.{k}.png")
o = Image.new("RGB", (W * len(tiles), H))
for k, t in enumerate(tiles):
    o.paste(t, (W * k, 0))
o.save(out)
