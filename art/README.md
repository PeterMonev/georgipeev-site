# art

The 3D objects on the site, as Blender scripts.

Every picture under `client/public/art/` is produced by a script in here and by
nothing else. No `.blend` file is kept: a binary nobody can read a diff of
would quietly become the only copy of the work. The script is the source, so a
change to the record is a change to a reviewable file, and anyone with Blender
can rebuild the picture byte for byte.

## Why pictures and not 3D in the browser

A real 3D scene in the page would mean a WebGL library, a few hundred kilobytes
of JavaScript, and a phone's graphics chip kept busy for as long as the page is
open. What the site needs is one object, lit well, that turns. So Blender does
the hard part once, at build time, and the page moves the result with CSS
transforms — which the browser hands to its compositor, off the main thread.

The cost on the page is one picture: **52 KB** at 1400 px, **17 KB** at 700 px
for phones, chosen by `srcset`. No code at all.

## Re-rendering

```
blender -b -P art/vinyl.py -- <absolute output folder> 1400 96
```

The output folder must be an absolute path — Blender resolves a relative one
against its own working directory, not the shell's. Rendering takes about a
minute and a half on ten processor threads; it deliberately avoids the graphics
card, which is usually busy with other work on this machine.

Knobs, all as environment variables, all tuned by measuring the result rather
than by eye: `SKY_W` (how bright the ceiling the record mirrors is), `SKY_H`
(how low it hangs, which decides how crisp the bands are), `TOP_W` (the lamp
for the paper label), `EDGE_W`, `GROOVE` (groove depth), `WORLD_W`.

`INSPECT=1` prints the built meshes and materials instead of rendering — the
quickest way to tell a geometry problem from a lighting one.

## vinyl.py

A 12" record, rendered straight down its own axis so the page can tilt and
turn it honestly. The sizes are a real LP's, in millimetres; the label is 30%
of the record across, which is both what the object measures and the proportion
that reads on a page. It is black vinyl and cream paper — the site's amber,
pink and violet reach it only as light.

Two measurements worth keeping:

- Seen from straight above, a flat glossy surface mirrors only what is directly
  above it. Lamps off to the side changed the record by one part in 255. That
  is why the light here is a painted ceiling, not a lamp rig.
- The ceiling decides how black the record is. At `SKY_W` 9 its grooves
  averaged 57/255 and read as plum; at 2 they average about 20, which is black
  next to the page behind it.
- The big soft lamp overhead is mirrored by the vinyl across its whole face and
  turned the record grey, 108/255. Taken out of the glossy rays it lights the
  paper label and leaves the black alone.
