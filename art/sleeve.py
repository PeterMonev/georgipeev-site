"""
A record and its sleeve, for the shelf of songs.

The two are photographed straight from the front and separately, because on the
page they move separately: the record slides out of the sleeve, and the sleeve
carries a different cover for every song. So this makes three pictures:

    sleeve-record.webp   the black part of a record, lit from four sides
    sleeve-label.webp    the paper in the middle of it, which is what turns
    sleeve-light.webp    a printed sleeve without the print

Two things about real records make this honest. The grooves are the same all
the way round, so when a record turns its light stands still: only the label is
seen to move, and only the label has to be turned by the page. And a cover is
cardboard first and a picture second: what makes it a thing is the light on it,
the rubbed edges, the ring the record has pressed through from inside. All of
that is in sleeve-light.webp, as a transparent sheet to lay over any picture.

    blender -b -P art/sleeve.py -- client/public/art 128

The record, its vinyl and its label come from turntable.py, so that the one on
the shelf and the one on the home page are the same object.
"""

import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT_DIR = os.path.abspath(argv[0]) if argv else os.getcwd()
SAMPLES = int(argv[1]) if len(argv) > 1 else 128
# Pixels across, for the largest each of them is shown on a sharp screen. A
# smaller SCALE makes a quick look possible while changing the lights.
SCALE = float(os.environ.get("SCALE", 1))
RECORD_PX, LABEL_PX, SLEEVE_PX = (round(n * SCALE) for n in (1040, 440, 760))
ONLY = os.environ.get("ONLY", "record,label,sleeve").split(",")

# turntable.py reads the same command line, and would take these for its own.
sys.argv = sys.argv[:1]
sys.path.insert(0, os.environ.get("DECK", os.path.dirname(os.path.abspath(__file__))))
import turntable as deck  # noqa: E402

# A 12" sleeve is 315 mm across, for a record of 300. The page needs the same
# two numbers: see Sleeve.module.css.
SLEEVE = 3.15
HALF = SLEEVE / 2


def lamp(name, around, above, size, colour, power, far=9.0, shines=True, lights=True):
    """A soft lamp at a compass point (degrees, 0 is to the right) and height."""
    a, h = math.radians(around), math.radians(above)
    at = Vector((math.cos(a) * math.cos(h), math.sin(a) * math.cos(h), math.sin(h))) * far
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "RECTANGLE"
    data.size, data.size_y = size
    data.color, data.energy = colour, power
    light = bpy.data.objects.new(name, data)
    light.location = at
    light.rotation_euler = (-at).to_track_quat("-Z", "Y").to_euler()
    light.visible_camera = False
    light.visible_glossy, light.visible_diffuse = shines, lights
    bpy.context.collection.objects.link(light)


def room():
    """
    The same stage as in the film, seen from above the record.

    The lamps that shine in the vinyl hang close to the camera: looking
    straight down, a groove only mirrors what is nearly overhead.
    """
    for name, around, above, colour, power in (
        ("Fan", 128, 70, (1.0, 0.86, 0.74), 260),
        ("Amber", 28, 62, (1.0, 0.42, 0.13), 420),
        ("Pink", 232, 60, (1.0, 0.14, 0.38), 360),
        ("Violet", 318, 60, (0.40, 0.16, 1.0), 560),
    ):
        # Kept off the paper: four colours on cream add up to a tired pink.
        lamp(name, around, above, (0.5, 2.3), colour, power, lights=False)
    lamp("Paper", 110, 48, (3.0, 3.0), (1.0, 0.90, 0.78), 1250, shines=False)

    world = bpy.data.worlds.new("Hall")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.10, 0.06, 0.13, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.10
    bpy.context.scene.world = world


def photograph(name, width, pixels, view="AgX"):
    """A picture straight down, width across, and its pixels as an array."""
    scene = bpy.context.scene
    camera = bpy.data.objects.get("Camera")
    if camera is None:
        camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
        bpy.context.collection.objects.link(camera)
        camera.location = (0, 0, 8)
        camera.data.type = "ORTHO"
        scene.camera = camera
    camera.data.ortho_scale = width

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    scene.cycles.caustics_reflective = scene.cycles.caustics_refractive = False
    scene.render.threads_mode = "FIXED"
    scene.render.threads = int(os.environ.get("THREADS", 6))
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = pixels
    scene.view_settings.view_transform = view
    scene.view_settings.look = "AgX - Medium High Contrast" if view == "AgX" else "None"

    # Numbers that are to be calculated with are kept as they are; a picture
    # that is only to be looked at goes through the film of the camera first.
    raw = view != "AgX"
    scene.render.image_settings.file_format = "OPEN_EXR" if raw else "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    path = os.path.join(OUT_DIR, f"_{name}.{'exr' if raw else 'png'}")
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)

    image = bpy.data.images.load(path)
    image.colorspace_settings.name = "Non-Color"
    data = np.empty(pixels * pixels * 4, dtype=np.float32)
    image.pixels.foreach_get(data)
    bpy.data.images.remove(image)
    os.remove(path)
    return data.reshape(pixels, pixels, 4)


def save(name, data, quality=86):
    """Writes the pixels as a WebP with transparency."""
    height, width = data.shape[:2]
    image = bpy.data.images.new(name, width, height, alpha=True)
    image.colorspace_settings.name = "sRGB"
    image.alpha_mode = "STRAIGHT"
    image.pixels.foreach_set(np.clip(data, 0, 1).astype(np.float32).ravel())
    image.filepath_raw = os.path.join(OUT_DIR, name + ".webp")
    image.file_format = "WEBP"
    image.save(quality=quality)
    print(f"[sleeve] {name} {os.path.getsize(image.filepath_raw) // 1024} KB", flush=True)


def record():
    """The disc from turntable.py, laid on its own in front of the camera."""
    z = deck.RECORD_Z
    r, hole = deck.R_RECORD, deck.R_HOLE
    disc = deck.lathe(
        "Record",
        [
            (r, z - 0.018), (r, z - 0.006), (r - 0.010, z + 0.004), (r - 0.050, z + 0.004), (r - 0.062, z),
            (0.515, z), (0.490, z + 0.003), (0.470, z + 0.003), (0.458, z), (hole, z),
        ],
        720,
        24.0,
    )
    deck.paint(disc, deck.vinyl())
    # From here one groove is finer than a pixel: only its sheen is seen.
    bpy.data.materials["Vinyl"].node_tree.nodes["Closeness"].outputs[0].default_value = 0.0


def label():
    """The paper in the middle. The same words as on the record in the film."""
    fonts = {
        name: bpy.data.fonts.load(os.path.join(deck.FONTS, file))
        for name, file in (("prata", "prata-cyrillic.ttf"), ("figures", "prata-latin.ttf"), ("golos", "golos-cyrillic.ttf"))
    }
    ink = deck.ink()
    z = deck.RECORD_Z + 0.0022
    rim = deck.R_LABEL
    deck.paint(deck.lathe("Label", [(deck.R_HOLE + 0.004, z), (rim - 0.002, z), (rim, z - 0.002)], 256), deck.paper())
    z += 0.0004
    for inner, outer in ((0.4185, 0.4215), (0.4075, 0.4085), (0.066, 0.068)):
        deck.paint(deck.lathe("Rule", [(inner, z), (outer, z)], 256), ink)
    deck.lettering("Who", "Георги Пеев", 0.100, (0, 0.175, z), fonts["prata"], ink)
    deck.lettering("Stereo", "СТЕРЕО", 0.030, (0, 0.300, z), fonts["golos"], ink, 1.35)
    deck.lettering("Side", "СТРАНА", 0.026, (-0.245, 0.030, z), fonts["golos"], ink, 1.25)
    deck.lettering("SideA", "А", 0.120, (-0.245, -0.055, z), fonts["prata"], ink)
    deck.lettering("SpeedIs", "ОБОРОТИ", 0.026, (0.245, 0.030, z), fonts["golos"], ink, 1.25)
    deck.lettering("Speed", "33", 0.108, (0.245, -0.055, z), fonts["figures"], ink)
    deck.lettering("Small", "ПЕСНИ НА СЦЕНА  ·  ЖИВИ МУЗИКАНТИ", 0.027, (0, 0, z), fonts["golos"], ink, 1.25, arc=0.345)


def cardboard():
    """
    A sleeve that has been on a shelf and off it again.

    The record inside presses a shallow ring through the front; the board is
    never quite flat; and where hands and other sleeves have rubbed it, along
    the edges and on that ring, the print has gone and the paper shows.
    Returns the three materials the one sheet is photographed in.
    """

    def shape(n):
        place = n.place()
        r, _, x, y = n.radius(place)
        ring = n.ramp(n.math("ABSOLUTE", n.math("SUBTRACT", r, 1.47)), 0.0, 0.07, 1.0, 0.0)
        # Pressed harder here than there: nobody ever stacked records evenly.
        ring = n.math("MULTIPLY", ring, n.ramp(n.noise(place, 1.1, 3.0), 0.36, 0.66, 0.05, 1.0))
        inside = n.ramp(r, 1.40, 1.50, 1.0, 0.0)
        edge = n.math("SUBTRACT", HALF, n.math("MAXIMUM", n.math("ABSOLUTE", x), n.math("ABSOLUTE", y)))
        sag = n.noise(place, 0.75, 2.0)
        tooth = n.noise(place, 130.0, 3.0, 0.7)
        # The fold at the spine, a few millimetres in from the left.
        fold = n.ramp(n.math("ABSOLUTE", n.math("SUBTRACT", n.math("ADD", x, HALF), 0.085)), 0.0, 0.018, 1.0, 0.0)
        height = n.math("ADD", n.math("MULTIPLY", ring, 0.16), n.math("MULTIPLY", inside, 0.20))
        height = n.math("SUBTRACT", height, n.math("MULTIPLY", fold, 0.55))
        # The edge is turned over a little, as it is on anything folded.
        height = n.math("ADD", height, n.ramp(edge, 0.0, 0.022, -0.7, 0.0))
        normal = n.bump(height, 0.020, 0.8)
        normal = n.bump(sag, 0.10, 0.6, normal)
        return place, ring, edge, tooth, n.bump(tooth, 0.0008, 0.30, normal)

    board = deck.Nodes("Board")
    *_, normal = shape(board)
    board.set(Base_Color=(0.8, 0.8, 0.8, 1), Roughness=0.9, Specular_IOR_Level=0.0, Normal=normal)

    film = deck.Nodes("Film")
    place, *_, normal = shape(film)
    touched = film.ramp(film.noise(place, 1.6, 6.0, 0.6), 0.35, 0.80, 0.33, 0.40)
    film.set(Base_Color=(0, 0, 0, 1), Roughness=touched, IOR=1.46, Normal=normal)

    worn = deck.Nodes("Worn")
    place, ring, edge, tooth, _ = shape(worn)
    coarse, fine = worn.noise(place, 7.0, 9.0, 0.72), worn.noise(place, 55.0, 6.0, 0.75)
    grit = worn.math("ADD", worn.math("MULTIPLY", coarse, 0.62), worn.math("MULTIPLY", fine, 0.38))
    along_edge = worn.math("MULTIPLY", worn.ramp(edge, 0.0, 0.022, 1.0, 0.0), worn.ramp(grit, 0.47, 0.66))
    # Not all the way round: where it was held, and where it was pulled from.
    along_edge = worn.math("MULTIPLY", along_edge, worn.ramp(worn.noise(place, 1.9, 3.0), 0.46, 0.66, 0.0, 0.85))
    on_ring = worn.math("MULTIPLY", worn.math("MULTIPLY", ring, worn.ramp(grit, 0.52, 0.66)), 0.34)
    amount = worn.math("MAXIMUM", along_edge, on_ring)
    white = worn.new("ShaderNodeCombineColor", Red=amount, Green=amount, Blue=amount).outputs[0]
    worn.set(Base_Color=(0, 0, 0, 1), Specular_IOR_Level=0.0, Emission_Color=white, Emission_Strength=1.0)

    return board.mat, film.mat, worn.mat


def sleeve():
    """
    The sheet of light: what the page lays over a cover to make it cardboard.

    One sheet has to do two jobs at once. Light falling on print multiplies it,
    and light shining off the film on top is added to it. Written as a layer
    with transparency, "times S, plus G" is the colour G / (1 - S) at the
    opacity 1 - S, which every browser can draw without any blending modes.
    """
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=HALF)
    sheet = deck.add("Sleeve", bm)
    board, film, worn = cardboard()

    lamp("Window", 122, 52, (3.6, 3.6), (1.0, 0.95, 0.90), 900)
    lamp("Across", 24, 30, (1.2, 3.0), (1.0, 0.86, 0.78), 260)
    lamp("Sheen", 116, 74, (2.2, 5.0), (1.0, 0.94, 0.90), 300, lights=False)

    shots = {}
    for name, mat in (("board", board), ("film", film), ("worn", worn)):
        deck.paint(sheet, mat)
        shots[name] = photograph(name, SLEEVE, SLEEVE_PX, view="Raw")

    curve = lambda v: np.clip(v, 0, 1) ** (1 / 2.2)
    lit = shots["board"][..., :3].mean(axis=2)
    middle = np.median(lit)
    # The brightest part of the board is taken as full light, so that a cover
    # is never made paler than it was, only shaded where it turns away.
    shade = np.clip(curve(lit / (np.percentile(lit, 99.0))), 0, 1)
    shine = curve(shots["film"][..., :3]) * 0.34
    gone = np.clip(shots["worn"][..., 0], 0, 1)
    paper = np.array([0.90, 0.85, 0.78])

    keeps = (1 - gone) * shade
    opacity = np.clip(1 - keeps, 0.0, 1)
    adds = paper[None, None] * (gone * shade)[..., None] + shine
    # Where the film shines on a fully lit board there is nothing to hide
    # behind, so the layer takes as much opacity as the shine needs.
    opacity = np.maximum(opacity, np.minimum(adds.max(axis=2), 1))
    colour = adds / np.maximum(opacity, 1e-4)[..., None]
    print(f"[sleeve] light {middle:.3f} shade {shade.min():.2f}..{shade.mean():.2f} shine {shine.mean():.3f} worn {gone.mean():.3f}")
    # The colour may be coarse, it is nearly the same everywhere. The opacity is
    # what one sees, and Blender always writes it without loss: squeezed, its
    # slow gradients break into patches like a map.
    save("sleeve-light", np.dstack([colour, opacity]), 55)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    if "record" in ONLY:
        deck.clear_scene()
        room()
        record()
        save("sleeve-record", photograph("record", 2 * deck.R_RECORD, RECORD_PX), 82)
    if "label" in ONLY:
        deck.clear_scene()
        room()
        label()
        save("sleeve-label", photograph("label", 2 * deck.R_LABEL, LABEL_PX), 84)
    if "sleeve" in ONLY:
        deck.clear_scene()
        bpy.context.scene.world = bpy.data.worlds.new("Dark")
        sleeve()


main()
