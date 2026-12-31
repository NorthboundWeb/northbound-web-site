"""python3 encode.py PARTS OUT: every rendered part as AVIF and WebP at three widths."""
import sys, os
from PIL import Image
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
for f in sorted(os.listdir(src)):
    if not f.endswith('.png') or f.startswith('tmp'): continue
    n = f[:-4]; last = f'{out}/{n}-480.webp'
    if os.path.exists(last) and os.path.getmtime(last) >= os.path.getmtime(f'{src}/{f}'): continue
    im = Image.open(f'{src}/{f}').convert('RGBA')
    for w in (1440, 960, 480):
        x = im.resize((w, round(982 * w / 1440)), Image.LANCZOS)
        x.save(f'{out}/{n}-{w}.avif', quality=62, speed=4); x.save(f'{out}/{n}-{w}.webp', quality=82, method=6)
# the spanner is used on its own, so its empty space comes off
if os.path.exists(f'{src}/spanner.png'):
    im = Image.open(f'{src}/spanner.png').convert('RGBA'); im = im.crop(im.getbbox()); print('spanner', im.size)
    for w in (1200, 720):
        x = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        x.save(f'{out}/spanner-{w}.avif', quality=62, speed=4); x.save(f'{out}/spanner-{w}.webp', quality=82, method=6)
