"""Compress what greeting.py rendered into assets/wool/.

Run from the repository root: python tools/greeting_webp.py <render folder>
"""
import os
import sys

from PIL import Image

source, out = sys.argv[1], os.path.join('assets', 'wool')


def save(name, dest, width, quality, turn=False):
    image = Image.open(os.path.join(source, name)).convert('RGBA')
    image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    if turn:
        image = image.rotate(90, expand=True)
    path = os.path.join(out, dest)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    image.save(path, quality=quality, alpha_quality=60, method=6)
    return os.path.getsize(path)


print('string', save('string.png', 'string.webp', 1200, 70, True) // 1024, 'KB')
print('strand', save('strand.png', 'strand.webp', 2600, 62) // 1024, 'KB')
for word in ('hallo', 'hello'):
    print(word, sum(save(f'{word}/{i:03d}.png', f'{word}/{i:03d}.webp', 1000, 45) for i in range(36)) // 1024, 'KB')
