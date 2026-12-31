# The machine

The website-as-a-machine is seven trays and twelve fronts, modelled in code and
photographed one at a time by the same flat camera. Because the camera is flat
(orthographic), lifting a tray on the site is just sliding its picture up.

You need Python with `bpy` (Blender as a package: `pip install bpy`) and Pillow
with AVIF. Everything happens in a working folder, `$MACHINE` (default
`/tmp/mach`), which needs two things in it first:

- `tex/p0.png` to `p5.png`: the six photographs in the photo tray, about 900 wide
  and 1.35 times as wide as they are tall, cropped from `public/demos/`.
- `f/x900.ttf`: Sofia Sans Extra Condensed at weight 900, from Google Fonts.

Then:

    python3 scripts/machine/run.py                                    # about a minute each
    python3 scripts/machine/encode.py $MACHINE/parts public/machine
    python3 scripts/machine/shadow.py public/machine

The websites on the fronts are not in the pictures. The page lays the real still
(`public/sites/`) on the glass with a CSS matrix (`src/components/machine/tray.css`),
so a changed model website only needs new stills. If the camera, the tray height or
the size of the glass changes, `run.py` prints the corners and the step to put in
`tray.css` and `tray.tsx`. Front colours are `FRONTS` in `scene.py`.
