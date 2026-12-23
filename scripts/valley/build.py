"""The valley in Blender with light, for pictures and for baking."""
import bpy
from mathutils import Matrix
from kit import *
import land, scene, stage


def assemble(mood, samples=32, only=None, plants_on=True, small_only=False):
    s = stage.reset(samples)
    glow = 1.0 if mood == "night" else 0.03
    mat = stage.material("vertex", glow=glow)
    leafy = stage.material("leafy", glow=0, twosided=0.35)
    obs = {}
    obs["ground"] = stage.mesh("ground", land.ground(), stage.material("ground"))
    obs["ridges"] = stage.mesh("ridges", land.ridges(), stage.material("ridges"))
    for name, (part, m) in scene.sets().items():
        if only and name not in only:
            continue
        world = Part().merge(part, m)
        obs[name] = stage.mesh(name, world, mat)
        obs[name]["part"] = name
        obs[name + ":part"] = world
    if plants_on:
        kinds = scene.models()
        col = s.collection
        for kind, spots in scene.woods().items():
            if small_only and kind in ("cypress", "olive", "bush"):
                continue
            meshes = [stage.mesh(f"{kind}{i}", p, leafy) for i, p in enumerate(kinds[kind])]
            for me in meshes:
                me.hide_render = True
            for v, x, y, z, t, k in spots:
                o = bpy.data.objects.new(kind, meshes[v].data)
                o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(t, 4, "Z") @ Matrix.Scale(k, 4)
                col.objects.link(o)
    stage.sunlight(mood)
    if mood == "night":
        for name, x, y, z, power in scene.lights():
            if not only or name in only:
                stage.lamp(x, y, z, power, 0.25)
    return obs
