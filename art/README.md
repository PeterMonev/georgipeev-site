# art

The 3D objects on the site, as Blender scripts.

Every picture under `client/public/art/` is produced by a script in here and by
nothing else. No `.blend` file is kept: a binary nobody can read a diff of
would quietly become the only copy of the work. The script is the source, so a
change to the record is a change to a reviewable file, and anyone with Blender
can rebuild the picture byte for byte.

## Why pictures and not 3D in the browser

A real 3D scene in the page would mean a WebGL library, a phone's graphics chip
kept busy for as long as the page is open, and a result everybody recognises as
a computer's. What makes an object look photographed -- light that bounces, soft
shadows, a lens that blurs what is near and far -- is exactly what there is no
time for sixty times a second. So Blender does the hard part once, ahead of
time, tracing the light the way it really travels, and the page only chooses
which finished picture to show.

## turntable.py, motion.py and film.mjs: the home page

The film at the top of the home page is played by scrolling. turntable.py
builds the deck at a real deck's sizes, lights it with the lamps of a dark
stage, and renders two strips, each framed twice, for wide screens and for
phones:

- `loop`, 45 pictures: one turn of the record, at its true 33 1/3
- `ride`, 96 or 76 pictures: down to the needle, along the groove, up over the
  record and into its label

```
blender -b -P art/turntable.py -- <absolute folder> ride wide 1600x900 40
blender -b -P art/turntable.py -- <absolute folder> ride tall 720x1280 40
blender -b -P art/turntable.py -- <absolute folder> loop wide 1600x900 40
blender -b -P art/turntable.py -- <absolute folder> loop tall 720x1280 40
blender -b --factory-startup -P art/motion.py -- <absolute folder> ride wide 1600x900
blender -b --factory-startup -P art/motion.py -- <absolute folder> ride tall 720x1280
npm install --no-save sharp
node art/film.mjs <the same folder>
```

Expect ten to twenty seconds a picture on a fast processor, about an hour for
everything. A run that is stopped goes on from where it was. `FONTS` has to point at a
folder with the site's typefaces as .ttf files, because Blender does not read
woff2; `FRAMES=0-95:8` renders every eighth picture, which is how to look at a
change before paying for all of it.

motion.py renders nothing and is done in a minute or so. It works out where
everything goes from each picture to the next, so that the page can move things
between two pictures instead of laying one over the other, which shows them
twice. It has to be run again whenever the ride changes.

film.mjs compresses the pictures into `client/public/art/film/<edition>` and writes
`client/src/features/home/film/*.json`, where the page reads how many there are
and where the label is in each, because a photograph opens out of it. Browsers
keep the pictures for a year, so a changed film gets a new edition: see the top
of film.mjs.

Three things learnt on the way:

- Vinyl scatters light across its grooves and not along them. Without the
  quarter turn of the anisotropy the bright fan lies where no record has one,
  and the eye notices at once without being able to say why.
- A large soft lamp mirrored by the whole face of a record turns it grey. The
  main light is therefore two: one that lights and does not shine, and a weaker
  one that shines and does not light.
- The label's small print needs a font with the sign as well as the letters: a
  missing one is drawn as an empty box, a screen wide in the last picture.

`node art/marks.mjs <the same folder>` cuts the phone's home screen icon and the
picture shown with a shared link out of the same film.

## ticket.py, sleeve.py and silence.py

Each says at its top what it makes, for which page, and how to run it:

- `ticket.py`: the paper of the ticket on the concerts pages, without its words
- `sleeve.py`: the record, its label and the light on the cardboard, for the
  shelf of songs
- `silence.py`: the needle past the end of the groove, for the page that does
  not exist

The last two build with what is in turntable.py, so the record is the same
object everywhere on the site.

## things.py and things.mjs: one thing for every other page

The meters of a studio desk, a lens, a brass horn, two glasses, a pair of
theatre glasses, a key, a pen, the mirror of a dressing room, and the small
things that lie on the paper of the About page. What each is for stands at the
top of things.py, and how the black floor becomes transparent in things.mjs.

```
blender -b --factory-startup -P art/things.py -- <absolute folder> 110
npm install --no-save sharp
node art/things.mjs <the same folder>
```

About a minute a picture on eight slow threads. `ONLY=lens,key` renders just
those and `SCALE=0.4` a quick look; `FONTS` as above, with digits and Latin
letters in `golos-latin.ttf` and `prata-latin.ttf`, and Cyrillic in
`prata-cyrillic.ttf`.

Nothing on these pictures moves by itself. The page lays one light over another
(`Thing.tsx`), leans its needles the way the camera saw the dials
(`Meters.tsx`), lets bubbles rise inside the glasses (`Flutes.tsx`) and lights
the bulbs of the mirror one by one (`Mirror.tsx`). Where the dials, the wine
and the bulbs are, things.py works out and things.mjs writes to
`client/src/components/things/things.json`.

## vinyl.py: the record seen from above

The pointer that follows the mouse, and the button back to the top.

### Re-rendering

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

### What it is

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
