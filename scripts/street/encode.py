"""Turns the rendered buildings (tiles/*.png) into the pictures the site uses.

  python3 encode.py TILES OUT

For each building and each light: AVIF and WebP at 480 and 720 wide. Then the
rooftops on their own, as one long strip per light, for the top of the other pages.
"""
import sys, os
from PIL import Image

ORDER = ['west', 'photographer', 'heating', 'bakery', 'barber', 'florist', 'yours', 'grooming', 'lashes', 'garage', 'tattoo', 'personal-trainer', 'electrician', 'windows', 'east']
LIGHTS = ['night', 'dusk', 'am', 'noon', 'pm']
src, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)

def fresh(a, b): return os.path.exists(b) and os.path.getmtime(b) >= os.path.getmtime(a)

for name in sorted(os.listdir(src)):
    if not name.endswith('.png') or '.tmp' in name: continue
    slug, light = name[:-4].rsplit('_', 1)
    path = f'{src}/{name}'
    if fresh(path, f'{out}/{slug}-{light}-480.webp'): continue
    im = Image.open(path).convert('RGBA')
    for w in (720, 480):
        x = im if w == 720 else im.resize((480, round(im.height * 480 / im.width)), Image.LANCZOS)
        x.save(f'{out}/{slug}-{light}-{w}.avif', quality=58, speed=4)
        x.save(f'{out}/{slug}-{light}-{w}.webp', quality=78, method=6)

for light in LIGHTS:
    tiles = [f'{src}/{s}_{light}.png' for s in ORDER]
    if not all(map(os.path.exists, tiles)): continue
    dst = f'{out}/roofs-{light}.webp'
    if fresh(max(tiles, key=os.path.getmtime), dst): continue
    w, cut = 300, None
    strip = None
    for i, t in enumerate(tiles):
        im = Image.open(t).convert('RGBA')
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        cut = round(im.height * .232)
        if strip is None: strip = Image.new('RGBA', (w * len(tiles), cut))
        strip.paste(im.crop((0, 0, w, cut)), (i * w, 0))
    strip.save(dst, quality=80, method=6)
    print(light, os.path.getsize(dst))
