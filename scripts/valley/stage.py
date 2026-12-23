"""Blender does one thing here: it lights the numpy models. No .blend files, no add-ons."""
import math
import numpy as np
import bpy
from mathutils import Vector

# The sun stands low behind the guest's left shoulder: bright faces, long shadows that lead into the picture.
SUN = {"evening": (math.radians(-142), math.radians(21))}


def reset(samples=64):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = False
    s.cycles.max_bounces = 5
    s.cycles.diffuse_bounces = 4
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.view_settings.view_transform = "Standard"
    return s


def material(name, glow=0.0, albedo="albedo", twosided=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    col = nt.nodes.new("ShaderNodeVertexColor")
    col.layer_name = albedo
    dif = nt.nodes.new("ShaderNodeBsdfDiffuse")
    nt.links.new(col.outputs[0], dif.inputs[0])
    last = dif.outputs[0]
    if twosided:
        tr = nt.nodes.new("ShaderNodeBsdfTranslucent")
        nt.links.new(col.outputs[0], tr.inputs[0])
        mix = nt.nodes.new("ShaderNodeMixShader")
        mix.inputs[0].default_value = twosided
        nt.links.new(last, mix.inputs[1])
        nt.links.new(tr.outputs[0], mix.inputs[2])
        last = mix.outputs[0]
    if glow:
        e = nt.nodes.new("ShaderNodeVertexColor")
        e.layer_name = "glow"
        em = nt.nodes.new("ShaderNodeEmission")
        nt.links.new(e.outputs[0], em.inputs[0])
        em.inputs[1].default_value = glow
        add = nt.nodes.new("ShaderNodeAddShader")
        nt.links.new(last, add.inputs[0])
        nt.links.new(em.outputs[0], add.inputs[1])
        last = add.outputs[0]
    nt.links.new(last, out.inputs[0])
    return m


def mesh(name, part, mat=None, live=False):
    v, f, c, e, w = part.arrays() if hasattr(part, "arrays") else part
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(v))
    me.vertices.foreach_set("co", np.asarray(v, np.float32).ravel())
    me.loops.add(len(f) * 3)
    me.loops.foreach_set("vertex_index", np.asarray(f, np.int32).ravel())
    me.polygons.add(len(f))
    me.polygons.foreach_set("loop_start", np.arange(0, len(f) * 3, 3, dtype=np.int32))
    me.update(calc_edges=True)
    me.polygons.foreach_set("use_smooth", np.ones(len(f), bool))
    for key, val in (("albedo", c), ("glow", np.zeros_like(c) if live else e)):
        a = me.color_attributes.new(key, "FLOAT_COLOR", "POINT")
        a.data.foreach_set("color", np.concatenate([np.clip(val, 0, None), np.ones((len(v), 1))], 1).astype(np.float32).ravel())
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(mat or material(name))
    return ob


def world(top, low, strength):
    s = bpy.context.scene
    w = bpy.data.worlds.new("sky")
    s.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*low, 1)
    ramp.color_ramp.elements[1].color = (*top, 1)
    ramp.color_ramp.elements[1].position = 0.6
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    neg = nt.nodes.new("ShaderNodeMath")
    neg.operation = "MULTIPLY"
    neg.inputs[1].default_value = -1
    nt.links.new(geo.outputs["Incoming"], sep.inputs[0])
    nt.links.new(sep.outputs[2], neg.inputs[0])
    nt.links.new(neg.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = strength
    nt.links.new(bg.outputs[0], out.inputs[0])


def sunlight(mood):
    if mood == "evening":
        world((0.46, 0.55, 0.95), (1.0, 0.7, 0.58), 0.85)
        az, el = SUN["evening"]
        l = bpy.data.lights.new("sun", "SUN")
        l.energy, l.angle, l.color = 7.4, math.radians(1.6), (1.0, 0.68, 0.36)
        o = bpy.data.objects.new("sun", l)
        d = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)))
        o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(o)
    else:
        world((0.05, 0.1, 0.36), (0.17, 0.15, 0.42), 0.66)
        l = bpy.data.lights.new("moon", "SUN")
        l.energy, l.angle, l.color = 0.62, math.radians(3), (0.5, 0.66, 1.0)
        o = bpy.data.objects.new("moon", l)
        o.rotation_euler = Vector((0.6, 0.35, 0.72)).to_track_quat("Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(o)


def lamp(x, y, z, power, radius=0.12, color=(1.0, 0.56, 0.22)):
    l = bpy.data.lights.new("lamp", "POINT")
    l.energy, l.shadow_soft_size, l.color = power, radius, color
    o = bpy.data.objects.new("lamp", l)
    o.location = (x, y, z)
    bpy.context.scene.collection.objects.link(o)
    return o


def camera(pos, aim, fov=40):
    c = bpy.data.cameras.new("c")
    c.sensor_fit = "VERTICAL"
    c.angle = math.radians(fov)
    c.clip_end = 5000
    o = bpy.data.objects.new("c", c)
    o.location = pos
    o.rotation_euler = (Vector(aim) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o


def grade(rgb, mood="evening"):
    """Linear light to the colours of the screen: soft highlights, warm sun, clean shadows."""
    gain, sat = {"evening": (1.12, 1.16), "night": (1.55, 1.12)}[mood]
    x = np.clip(rgb, 0, None) * gain
    luma = (x * [0.25, 0.65, 0.1]).sum(-1, keepdims=True)
    x = np.clip(luma + (x - luma) * sat, 0, None)
    x = x * (1 + x / 9.0) / (1 + 0.62 * x)
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def picture(path, w, h, mood="evening"):
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.render.filepath = path + ".exr"
    s.render.image_settings.file_format = "OPEN_EXR"
    s.render.image_settings.color_depth = "16"
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path + ".exr")
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    a = grade(a.reshape(h, w, 4)[::-1, :, :3], mood)
    from PIL import Image
    import os
    Image.fromarray((a * 255 + 0.5).astype(np.uint8)).save(path)
    os.remove(path + ".exr")
    bpy.data.images.remove(im)
