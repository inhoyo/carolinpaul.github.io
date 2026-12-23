"""Wool notes and envelope that wind themselves and turn to face the reader.

Run: blender -b --factory-startup -P shapes.py -- <output folder> [test]
Writes note/ and mail/ PNG frames; convert them with shapes_webp.py.
Yarn, fibres, lights and camera are the ones in thread.py.
"""
import math
import os

from mathutils import Vector

here = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(here, "thread.py"), encoding="utf-8") as source:
    exec(source.read().split("for name, width, height, span, size, lens in CUTS:")[0])

COUNT = 36


def line(a, b):
    return [(a[0] + (b[0] - a[0]) * t / 60, a[1] + (b[1] - a[1]) * t / 60) for t in range(61)]


def bend(a, b, c):
    """Rounded corner from a to c, pulled towards b."""
    out = []
    for i in range(31):
        t = i / 30
        out.append(tuple((1 - t) ** 2 * a[k] + 2 * (1 - t) * t * b[k] + t * t * c[k] for k in (0, 1)))
    return out


def coil(cx, cy, rx, ry, tilt, turns, start):
    """Yarn wound into a solid oval, from the middle outwards, ending at angle `start`."""
    out = []
    steps = int(turns * 90)
    c, s = math.cos(tilt), math.sin(tilt)
    for i in range(steps + 1):
        t = i / steps
        r = 0.08 + 0.92 * min(1.0, t * 1.12)
        a = start - TAU * turns * (1 - t)
        x, y = rx * r * math.cos(a), ry * r * math.sin(a)
        out.append((cx + x * c - y * s, cy + x * s + y * c))
    return out


def note():
    """Two joined notes, in the coordinates of the drawing on the page."""
    tilt = math.radians(-22)
    left = coil(44, 172, 30, 21, tilt, 6, 0.0)
    right = coil(148, 148, 30, 21, tilt, 6, 0.0)
    path = left + line(left[-1], (72, 42))
    # the beam is one strand going to and fro, filling a thick bar
    for i in range(5):
        a, b = (72, 42 + i * 6), (176, 18 + i * 6)
        ends = (a, b) if i % 2 == 0 else (b, a)
        path += line(path[-1], ends[0]) + line(*ends)
    path += line(path[-1], (176, 42)) + line((176, 42), right[-1]) + right[::-1]
    return path


def mail():
    path = (line((12, 26), (12, 92)) + bend((12, 92), (12, 102), (22, 102)) + line((22, 102), (138, 102))
            + bend((138, 102), (148, 102), (148, 92)) + line((148, 92), (148, 24))
            + bend((148, 24), (148, 14), (138, 14)) + line((138, 14), (22, 14))
            + bend((22, 14), (12, 14), (12, 26)))
    # the flap, with a small wound seal where it closes
    seal = coil(80, 68, 11, 11, 0.0, 4, -2.6)
    return path + line((12, 26), seal[-1]) + seal[::-1] + line(seal[0], (148, 24))


def resample(path, scale, centre_at):
    pts = [Vector(((x - centre_at[0]) * scale, 0.0, (centre_at[1] - y) * scale)) for x, y in path]
    lengths = [0.0]
    for a, b in zip(pts, pts[1:]):
        lengths.append(lengths[-1] + (b - a).length)
    out, j = [], 0
    for i in range(N + 1):
        d = lengths[-1] * i / N
        while j < len(pts) - 2 and lengths[j + 1] < d:
            j += 1
        span = lengths[j + 1] - lengths[j]
        p = pts[j].lerp(pts[j + 1], (d - lengths[j]) / span if span else 0.0)
        p.y = 0.07 * math.sin(d * 2.3)  # a little depth, so it is not flat when it turns
        out.append(p)
    return out


ALL_FIBRES = FIBRES[:7000]
SHAPES = [  # name, path, scale, centre, picture size, width of the view in scene units
    ("note", note(), 3.0 / 190, (95, 104), (640, 640), 3.7),
    ("mail", mail(), 3.0 / 150, (80, 58), (640, 460), 3.5),
]

for name, path, scale, centre_at, (width, height), view in SHAPES:
    folder = os.path.join(OUT, name)
    os.makedirs(folder, exist_ok=True)
    scene.render.resolution_x, scene.render.resolution_y = width, height
    camera.lens = 26.0 * 36 / view
    full = resample(path, scale, centre_at)
    for index in ([COUNT // 3, COUNT - 1] if TEST else range(COUNT)):
        q = (index + 1) / COUNT
        cut = max(8, int(q * N))
        pts = full[:cut + 1]
        curve.splines.clear()
        for strand in plies(pts, offset=0.02, turns_per_unit=3.2):
            spline = curve.splines.new("POLY")
            spline.points.add(len(strand) - 1)
            for point, v in zip(spline.points, strand):
                point.co = (v.x, v.y, v.z, 1.0)
        hairs.splines.clear()
        FIBRES = [f for f in ALL_FIBRES if f[0] < cut]
        for triple in fuzz(pts):
            spline = hairs.splines.new("POLY")
            spline.points.add(2)
            for point, v, radius in zip(spline.points, triple, (1.0, 0.7, 0.15)):
                point.co = (v.x, v.y, v.z, 1.0)
                point.radius = radius
        turn = math.radians(62) * (1 - smooth(q))
        thread.rotation_euler = fibres.rotation_euler = (0, 0, -turn)
        scene.render.filepath = os.path.join(folder, f"{index:03d}.png")
        bpy.ops.render.render(write_still=True)
        print(f"FRAME {name} {index}", flush=True)
