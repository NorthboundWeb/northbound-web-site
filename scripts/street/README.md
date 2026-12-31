# The street

The street on the home and Work pages is one 3D model of thirteen shops and two
houses, built in code and rendered a building at a time in five lights (night,
dusk, morning, noon, late afternoon). `src/lib/day.ts` decides which two to mix.

You need Python with `bpy` (Blender as a package: `pip install bpy`) and Pillow
with AVIF. Everything happens in a working folder, `$STREET` (default
`/tmp/street`), which needs two things in it first:

- `tex/<slug>.png`: each model website's first screen on a computer, 1200 wide.
  Make them from `public/sites/<slug>-wide-1200.webp`.
- `f/<slug>.ttf` and `f/agent.ttf`: the lettering on each sign. All are open
  fonts from Google Fonts: agent Special Gothic Expanded One Regular, bakery Libre Caslon Display Regular, barber Alfa Slab One Regular, electrician Archivo SemiBold, florist Marcellus, garage Saira Condensed Bold, grooming Caprasimo Regular, heating Familjen Grotesk Regular, lashes Bodoni Moda Italic, personal-trainer Anton Regular, photographer EB Garamond Regular, tattoo IM FELL English Roman, windows Albert Sans Regular.

Then:

    python3 scripts/street/run.py                         # 80 pictures, about a minute each
    python3 scripts/street/encode.py $STREET/tiles public/street

When a model website changes, delete its five pictures from `tiles` and
`public/street`, make its new `tex` and run both again. The order of the shops is
`ORDER` in `scene.py` and `STREET` in `src/lib/street.ts`; keep them the same.
If the shopfront's shape changes, `geo.py` prints where the window and sign are
for `src/components/street/shop.css`.
