"""One-line paths for the wool greeting and the strand in the hero. No Blender needed.

Units: x-height 1, baseline 0, y up. Run it to print the SVG path data and draw a preview.
"""


def spline(points, steps=14):
    """Smooth curve through all points (centripetal enough for handwriting)."""
    p = [points[0]] + points + [points[-1]]
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1], p[i], p[i + 1], p[i + 2]
        for s in range(steps):
            t = s / steps
            out.append(tuple(
                0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t
                       + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    out.append(points[-1])
    return out


H = [(-1.5, .35), (-.95, .12), (-.45, .22), (.02, .75), (.42, 1.6), (.42, 2.12), (.22, 2.28), (.06, 1.95), (.03, 1.0), (.02, .04),
     (.1, .55), (.36, .97), (.62, .92), (.7, .6), (.7, .22), (.86, .0), (1.08, .14)]
A = [(1.32, .62), (1.62, .98), (1.92, .9), (1.6, .99), (1.3, .72), (1.24, .3), (1.48, .0), (1.78, .22), (1.97, .86),
     (1.96, .3), (2.12, .0), (2.34, .15)]
E = [(1.42, .36), (1.7, .62), (1.72, .9), (1.52, 1.0), (1.3, .76), (1.28, .3), (1.52, .0), (1.84, .15)]
L = [(.3, .8), (.56, 1.6), (.56, 2.12), (.37, 2.28), (.22, 1.95), (.19, 1.0), (.21, .28), (.38, .0), (.6, .15)]
O = [(.3, .7), (.62, 1.0), (.32, .84), (.2, .42), (.46, .0), (.82, .2), (.88, .7), (.66, 1.0), (.62, .78), (.95, .7),
     (1.4, .86), (1.95, .62), (2.6, .5), (3.2, .68)]


def shift(points, dx):
    return [(x + dx, y) for x, y in points]


def word(name):
    middle = A if name == 'hallo' else E
    at = middle[-1][0]
    points = H + middle + shift(L, at) + shift(L, at + .6) + shift(O, at + 1.2)
    return [(x + .24 * y, y) for x, y in spline(points)]


if __name__ == '__main__':
    import sys
    from PIL import Image, ImageDraw
    sheet = Image.new('RGB', (1300, 900), '#6d2c4c')
    pen = ImageDraw.Draw(sheet)
    for row, name in enumerate(('hallo', 'hello')):
        path = word(name)
        pen.line([(230 + x * 120, 380 + row * 420 - y * 120) for x, y in path], fill='#e8c4d6', width=14, joint='curve')
        xs, ys = [x for x, _ in path], [y for _, y in path]
        d = 'M' + ' '.join(f'{(x + 1.6) * 60:.0f} {(2.45 - y) * 60:.0f}' for x, y in path[::4] + path[-1:])
        print(name, round(min(xs), 2), round(max(xs), 2), round(min(ys), 2), round(max(ys), 2))
        if len(sys.argv) > 2:
            print(d)
    if len(sys.argv) > 1:
        sheet.save(sys.argv[1])
