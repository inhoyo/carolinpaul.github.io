"""Compress the frames rendered by thread.py into assets/thread/.

Run from the repository root: python tools/thread_webp.py <render folder>
"""
import glob
import os
import sys

from PIL import Image

source = sys.argv[1]
for cut, width in (('wide', 1350), ('tall', 720)):
    out = os.path.join('assets', 'thread', cut)
    os.makedirs(out, exist_ok=True)
    total = 0
    for f in sorted(glob.glob(os.path.join(source, cut, '*.png'))):
        image = Image.open(f).convert('RGBA')
        image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
        dest = os.path.join(out, os.path.basename(f)[:-4] + '.webp')
        image.save(dest, quality=55, alpha_quality=45, method=6)
        total += os.path.getsize(dest)
    print(cut, round(total / 1024 / 1024, 2), 'MB')
