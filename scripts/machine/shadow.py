"""python3 shadow.py OUT: the soft shadow the machine stands on, on a sheet 1.3 times the size of the other pictures."""
import math, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter
W, L, H = 6.0, 3.9, .5; AZ, EL = math.radians(30), math.radians(40); FW, FH = 7.7, 5.25
px = 720; w, h = round(px * 1.3), round(px * 1.3 * FH / FW)
def at(x, y, z=0):
    z -= H / 2; r = x * math.cos(AZ) + y * math.sin(AZ); u = -x * math.sin(AZ) * math.sin(EL) + y * math.cos(AZ) * math.sin(EL) + z * math.cos(EL)
    return w / 2 + r / FW * px, h / 2 - u / FW * px
def shape(grow, dx, dy):
    a, b, r = W / 2 + grow, L / 2 + grow, .5; p = []
    for cx, cy, s in ((a - r, b - r, 0), (-a + r, b - r, 90), (-a + r, -b + r, 180), (a - r, -b + r, 270)):
        for i in range(9):
            t = math.radians(s + 90 * i / 8); p.append(at(cx + r * math.cos(t) + dx, cy + r * math.sin(t) + dy))
    return p
m = Image.new('L', (w, h), 0)
for grow, dx, dy, blur, dark in ((-.1, .35, -.3, 30, 120), (.0, .06, -.06, 9, 130)):
    one = Image.new('L', (w, h), 0); ImageDraw.Draw(one).polygon(shape(grow, dx, dy), fill=dark); one = one.filter(ImageFilter.GaussianBlur(blur))
    m = ImageChops.lighter(m, one)
im = Image.new('RGBA', (w, h), (8, 32, 22, 0)); im.putalpha(m); im.save(f'{sys.argv[1]}/shadow.webp', quality=70, method=6); print(im.size, m.getextrema(), max(m.crop((0, 0, w, 2)).getextrema()), max(m.crop((0, h - 2, w, h)).getextrema()))
