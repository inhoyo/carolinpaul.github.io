"""Wool pieces that are not in shapes.py: "hallo"/"hello" written by the thread, the harp string, the hero strand.

Run: blender -b --factory-startup -P greeting.py -- <output folder> [strand | test]
Convert the PNGs with greeting_webp.py. Paths come from strokes.py, yarn and lights from thread.py.
"""
import os
import sys

here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
with open(os.path.join(here, "shapes.py"), encoding="utf-8") as source:
    code = source.read()
exec(code.split("SHAPES = [")[0].replace("os.path.abspath(__file__)", repr(os.path.join(here, "shapes.py"))))
from strokes import spline as smooth_path, word


def lay(pts, amount, offset=0.02, turns=3.2):
    """Put yarn and fibres along pts; `amount` is how much of N is used."""
    global FIBRES
    curve.splines.clear()
    for strand in plies(pts, offset=offset, turns_per_unit=turns):
        s = curve.splines.new("POLY")
        s.points.add(len(strand) - 1)
        for point, v in zip(s.points, strand):
            point.co = (v.x, v.y, v.z, 1.0)
    hairs.splines.clear()
    FIBRES = [f for f in POOL if f[0] < amount]
    for triple in fuzz(pts):
        s = hairs.splines.new("POLY")
        s.points.add(2)
        for point, v, radius in zip(s.points, triple, (1.0, 0.7, 0.15)):
            point.co = (v.x, v.y, v.z, 1.0)
            point.radius = radius


def shoot(name, width, height, view):
    scene.render.resolution_x, scene.render.resolution_y = width, height
    camera.lens = 26.0 * 36 / view
    scene.render.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True)
    print("FRAME", name, flush=True)


EVERY = list(FIBRES)

# the string: straight, seen close
POOL = EVERY[:1500]
lay([Vector(((i / N - 0.5) * 4.6, 0, 0)) for i in range(N + 1)], N)
shoot("string.png", 1400, 70, 4.2)

# the hero strand, in pixels of a 1440 x 700 opening
POOL = EVERY[:9000]
hero = smooth_path([(-460, 560), (-300, 600), (-120, 575), (60, 600), (240, 640), (420, 655), (560, 640), (636, 588), (612, 520),
                    (546, 512), (510, 566), (548, 630), (660, 652), (850, 652), (1010, 636), (1130, 560), (1215, 420), (1300, 275),
                    (1420, 180), (1560, 165), (1720, 185), (1900, 130)])
lay(resample(hero, 1 / 160, (720, 380)), N, turns=2.8)
shoot("strand.png", 3200, 960, 14.0)

if "strand" in ARGS:
    sys.exit()

# the greeting, written frame by frame
POOL = EVERY[:5200]
for name in ("hallo", "hello"):
    os.makedirs(os.path.join(OUT, name), exist_ok=True)
    path = [(x, -y) for x, y in word(name)]
    middle = (max(p[0] for p in path) + min(p[0] for p in path)) / 2
    full = resample(path, 0.62, (middle, -1.14))
    for index in ([12, COUNT - 1] if TEST else range(COUNT)):
        cut = max(8, int((index + 1) / COUNT * N))
        lay(full[:cut + 1], cut)
        shoot(f"{name}/{index:03d}.png", 1200, 420, 5.4)
