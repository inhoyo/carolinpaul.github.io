"""Wool thread for the scroll scene: a knot that comes undone into one calm strand.

Run: blender -b --factory-startup -P thread.py -- <output folder> [test]
Writes wide/ and tall/ PNG frames; convert them to WebP for assets/thread/.
"""
import math
import os
import sys
import time

import random

import bpy
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT = ARGS[0]
TEST = "test" in ARGS
FRAMES = 72
# name, pixel size, width of the calm strand, size of the knot, camera lens
CUTS = [("wide", 1800, 660, 11.6, 1.0, 85), ("tall", 900, 680, 7.0, 0.92, 150)]
TAU = math.tau
N = 2600


def clamp(v):
    return max(0.0, min(1.0, v))


def smooth(t):
    return t * t * (3 - 2 * t)


def centre(q, span, size):
    """Same shape as the flat line on the site, with depth added to the knot."""
    pts = []
    for i in range(N + 1):
        s = i / N
        k = smooth(clamp((q - s * 0.45) / 0.55))
        knot = size * Vector((
            2.5 * (0.68 * math.sin(TAU * 5 * s) + 0.32 * math.sin(TAU * 11 * s + 1)),
            1.3 * (0.68 * math.sin(TAU * 3 * s + 0.5) + 0.32 * math.cos(TAU * 8 * s)),
            1.75 * (0.66 * math.cos(TAU * 7 * s) + 0.34 * math.sin(TAU * 13 * s)),
        ))
        calm = Vector(((s - 0.5) * span, 0.0, math.sin(s * TAU * 2) * 0.42))
        pts.append(knot.lerp(calm, k))
    return pts


def plies(pts, count=3, offset=0.021, turns_per_unit=2.6):
    """Twist thinner strands around the centre line so it reads as yarn."""
    out = [[] for _ in range(count)]
    length = 0.0
    normal = None
    for i, p in enumerate(pts):
        tangent = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if normal is None:
            normal = tangent.orthogonal().normalized()
        else:
            normal = (normal - tangent * normal.dot(tangent)).normalized()
        binormal = tangent.cross(normal)
        if i:
            length += (p - pts[i - 1]).length
        for j in range(count):
            a = TAU * (length * turns_per_unit + j / count)
            out[j].append(p + (normal * math.cos(a) + binormal * math.sin(a)) * offset)
    return out


rng = random.Random(7)
# Stray fibres, fixed to their spot on the thread so they do not flicker between frames.
FIBRES = [(rng.randrange(N), rng.random(), rng.random() * TAU, rng.uniform(-1, 1),
           rng.uniform(0.035, 0.085), rng.random() * TAU) for _ in range(26000)]


def fuzz(pts):
    frames, normal = [], None
    for i, p in enumerate(pts):
        tangent = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if normal is None:
            normal = tangent.orthogonal().normalized()
        else:
            normal = (normal - tangent * normal.dot(tangent)).normalized()
        frames.append((tangent, normal, tangent.cross(normal)))
    for i, t, angle, lean, length, curl in FIBRES:
        tangent, n, b = frames[i]
        root = pts[i].lerp(pts[i + 1], t)
        out = n * math.cos(angle) + b * math.sin(angle)
        side = n * math.cos(angle + 1.5) + b * math.sin(angle + 1.5)
        start = root + out * 0.028
        mid = start + (out * 0.6 + tangent * lean + side * 0.4 * math.sin(curl)) * length * 0.55
        end = mid + (out * 0.35 + tangent * lean * 0.7 + side * math.cos(curl)) * length * 0.55
        yield start, mid, end


def srgb(hex_colour):
    def lin(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(lin(int(hex_colour[i:i + 2], 16)) for i in (0, 2, 4)) + (1.0,)


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

material = bpy.data.materials.new("yarn")
material.use_nodes = True
nodes = material.node_tree.nodes
bsdf = nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = srgb("e2afca")
bsdf.inputs["Roughness"].default_value = 0.9
bsdf.inputs["Sheen Weight"].default_value = 1.0
# fine fibre texture
noise = nodes.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value = 45
bump = nodes.new("ShaderNodeBump")
bump.inputs["Strength"].default_value = 0.35
bump.inputs["Distance"].default_value = 0.03
coord = nodes.new("ShaderNodeTexCoord")
links = material.node_tree.links
links.new(coord.outputs["Object"], noise.inputs["Vector"])
links.new(noise.outputs["Fac"], bump.inputs["Height"])
links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

curve = bpy.data.curves.new("thread", "CURVE")
curve.dimensions = "3D"
curve.bevel_depth = 0.024
curve.bevel_resolution = 3
curve.use_fill_caps = True
curve.materials.append(material)
thread = bpy.data.objects.new("thread", curve)
scene.collection.objects.link(thread)

hairs = bpy.data.curves.new("fuzz", "CURVE")
hairs.dimensions = "3D"
hairs.bevel_depth = 0.0028
hairs.bevel_resolution = 0
hairs.materials.append(material)
fibres = bpy.data.objects.new("fuzz", hairs)
scene.collection.objects.link(fibres)

camera = bpy.data.cameras.new("cam")
camera.lens = 85
camera.dof.use_dof = True
camera.dof.focus_distance = 26.0
camera.dof.aperture_fstop = 0.35
cam = bpy.data.objects.new("cam", camera)
cam.location = (0, -26.0, 0)
cam.rotation_euler = (math.radians(90), 0, 0)
scene.collection.objects.link(cam)
scene.camera = cam


def area(name, location, energy, size, colour):
    light = bpy.data.lights.new(name, "AREA")
    light.energy, light.size, light.color = energy, size, colour
    obj = bpy.data.objects.new(name, light)
    obj.location = location
    obj.rotation_euler = (-Vector(location)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(obj)


area("key", (-6, -7, 6), 900, 5, (1.0, 0.93, 0.88))
area("fill", (7, -8, -2), 220, 8, (0.85, 0.82, 1.0))
area("rim", (3, 5, 4), 700, 3, (1.0, 0.75, 0.85))

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
background = world.node_tree.nodes["Background"]
background.inputs["Color"].default_value = srgb("6a4a63")
background.inputs["Strength"].default_value = 0.6

scene.render.engine = "CYCLES"
scene.cycles.samples = 48
scene.cycles.use_denoising = True
prefs = bpy.context.preferences.addons["cycles"].preferences
for kind in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
    try:
        prefs.compute_device_type = kind
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            scene.cycles.device = "GPU"
            break
    except TypeError:
        continue
print("DEVICE", scene.cycles.device)
scene.render.film_transparent = True  # laid over the exact page colour afterwards
scene.view_settings.view_transform = "Standard"
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"

for name, width, height, span, size, lens in CUTS:
    folder = os.path.join(OUT, name)
    os.makedirs(folder, exist_ok=True)
    scene.render.resolution_x, scene.render.resolution_y = width, height
    camera.lens = lens if name == "wide" else 138
    for index in ([0, 40, FRAMES - 1] if TEST else range(FRAMES)):
        q = index / (FRAMES - 1)
        pts = centre(q, span, size)
        curve.splines.clear()
        for strand in plies(pts):
            spline = curve.splines.new("POLY")
            spline.points.add(len(strand) - 1)
            for point, v in zip(spline.points, strand):
                point.co = (v.x, v.y, v.z, 1.0)
        hairs.splines.clear()
        for triple in fuzz(pts):
            spline = hairs.splines.new("POLY")
            spline.points.add(2)
            for point, v, radius in zip(spline.points, triple, (1.0, 0.7, 0.15)):
                point.co = (v.x, v.y, v.z, 1.0)
                point.radius = radius
        # the whole thing turns slowly and comes to rest
        turn = math.radians(38) * (1 - smooth(q))
        thread.rotation_euler = fibres.rotation_euler = (0, 0, turn)
        scene.render.filepath = os.path.join(folder, f"{index:03d}.png")
        start = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"FRAME {name} {index} {time.time() - start:.1f}s", flush=True)
