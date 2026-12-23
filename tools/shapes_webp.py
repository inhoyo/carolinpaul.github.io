"""Compress the frames rendered by shapes.py into assets/shapes/.

Run from the repository root: python tools/shapes_webp.py <render folder>
"""
import glob
import os
import sys

from PIL import Image

source = sys.argv[1]
for name, width in (('note', 480), ('mail', 420)):
    out = os.path.join('assets', 'shapes', name)
    os.makedirs(out, exist_ok=True)
    total = 0
    for f in sorted(glob.glob(os.path.join(source, name, '*.png'))):
        image = Image.open(f).convert('RGBA')
        image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
        dest = os.path.join(out, os.path.basename(f)[:-4] + '.webp')
        image.save(dest, quality=60, alpha_quality=55, method=6)
        total += os.path.getsize(dest)
    print(name, round(total / 1024 / 1024, 2), 'MB')
