"""
The film at the top of the home page: a real turntable, on a real stage.

Everything here is path traced -- every reflection, shadow and blur is worked
out from the light, the way a camera would have caught it. That takes this
machine half a minute a frame and a visitor's phone nothing at all: the page
receives finished pictures and only chooses which one to show.

Two shots, each in two shapes (wide for a computer, tall for a phone):

    loop    one turn of the record at its true 33 1/3 a minute, 45 frames at
            25 a second, seamless. What the page shows before anyone scrolls.
    ride    the camera comes down to the needle, follows the groove, rises
            above the record and goes in through the label. Scrolling plays it.

    blender -b -P art/turntable.py -- <folder> ride wide 1600x900 64

Every frame is its own PNG, so a run that is stopped picks up where it was:
frames already in the folder are skipped. ride.json says where the label is in
each frame, for the page to open its window exactly there.

Sizes are a real deck's, in units of 100 mm. The spindle is the origin.
"""

import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT_DIR = os.path.abspath(argv[0]) if argv else os.getcwd()
SHOT = argv[1] if len(argv) > 1 else "ride"
SHAPE = argv[2] if len(argv) > 2 else "wide"
WIDTH, HEIGHT = (int(v) for v in (argv[3] if len(argv) > 3 else "1600x900").split("x"))
SAMPLES = int(argv[4]) if len(argv) > 4 else 64

# Which frames to make: "0-95", or every eighth with "0-95:8". All by default.
FRAMES = os.environ.get("FRAMES")
THREADS = int(os.environ.get("THREADS", 12))
# The site's own two typefaces, as .ttf files. Blender does not read woff2.
FONTS = os.environ.get("FONTS", os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts"))

LOOP_LENGTH = 45
RIDE_LENGTH = {"wide": 96, "tall": 76}[SHAPE]

# ------------------------------------------------------------ the real thing

R_RECORD = 1.5
R_LABEL = 0.45  # 30% of the record, as in vinyl.py and for the same reason
R_HOLE = 0.036

PLINTH = (4.5, 3.6, 0.44)
PLINTH_AT = (0.38, 0.0)
TOP = 0.0  # the top face of the plinth is the zero of height
RECORD_Z = 0.27  # the playing surface
FLOOR_Z = -0.72

LEFT, RIGHT = PLINTH_AT[0] - PLINTH[0] / 2, PLINTH_AT[0] + PLINTH[0] / 2
FRONT, BACK = -PLINTH[1] / 2, PLINTH[1] / 2

# The arm of a real deck does not reach the spindle, it reaches 15 mm past it.
# That overhang is what keeps the needle near the tangent of the groove.
PIVOT = (1.85, 1.10)
ARM_Z = 0.52
# How the headshell hangs off the end of the arm.
SHELL_AT = (1.94, -0.078)
SHELL_TURN = math.degrees(math.atan2(-0.135, 0.40))


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add(name, bm, smooth=35.0):
    """Turns a bmesh into an object, creased where it bends sharply."""
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.shade_smooth()
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(smooth))
    obj.select_set(False)
    return obj


def lathe(name, profile, segments=96, smooth=35.0):
    """A solid of revolution from a (radius, height) outline."""
    bm = bmesh.new()
    verts = [bm.verts.new((r, 0.0, z)) for r, z in profile]
    for a, b in zip(verts, verts[1:]):
        bm.edges.new((a, b))
    bmesh.ops.spin(
        bm,
        geom=bm.verts[:] + bm.edges[:],
        axis=(0, 0, 1),
        cent=(0, 0, 0),
        angle=2 * math.pi,
        steps=segments,
        use_merge=True,
    )
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return add(name, bm, smooth)


def box(name, size, at, corner=0.0, edge=0.02, corner_steps=10):
    """
    A box whose upright corners are round and whose edges are softened.

    Nothing made by hand has a perfectly sharp edge, and a softened one is the
    only part of a dark box that catches light -- it is what draws its shape.
    """
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if corner > 0:
        upright = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-4]
        bmesh.ops.bevel(
            bm, geom=upright, offset=corner, segments=corner_steps, profile=0.5, affect="EDGES"
        )
    if edge > 0:
        flat = [
            e
            for e in bm.edges
            if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5
            and len(e.link_faces) == 2
            and e.calc_face_angle(0) > math.radians(60)
        ]
        bmesh.ops.bevel(bm, geom=flat, offset=edge, segments=3, profile=0.5, affect="EDGES")
    bmesh.ops.translate(bm, vec=at, verts=bm.verts)
    return add(name, bm, 40.0)


def tube(name, points, radius, sides=18, steps=14):
    """A pipe along a smooth curve, closed at both ends."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = sides // 4
    curve.resolution_u = steps
    curve.use_fill_caps = True
    line = curve.splines.new("BEZIER")
    line.bezier_points.add(len(points) - 1)
    for p, co in zip(line.bezier_points, points):
        p.co = co
        p.handle_left_type = p.handle_right_type = "AUTO"
    temp = bpy.data.objects.new(name + "Curve", curve)
    bpy.context.collection.objects.link(temp)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(temp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(temp)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.shade_smooth()
    return obj


def paint(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj


def turn(obj, axis, degrees, at=(0, 0, 0)):
    """Turns and moves the mesh itself, so that the object keeps a clean origin."""
    obj.data.transform(Matrix.Translation(at) @ Matrix.Rotation(math.radians(degrees), 4, axis))
    return obj


def lettering(name, text, size, at, font, mat, spacing=1.0, turned=0.0, arc=None, signs=None):
    """
    Printed words, as flat shapes lying on a surface.

    Shapes and not a picture: the camera comes close enough to the label to
    count the pixels of anything else. With arc=(radius) the line is bent
    along the bottom of a circle, the way labels carry their small print.
    """
    curve = bpy.data.curves.new(name, "FONT")
    curve.body = text
    curve.size = size
    curve.space_character = spacing
    curve.align_x = "LEFT" if arc else "CENTER"
    curve.align_y = "CENTER"
    curve.font = font
    if signs:
        # The Cyrillic file holds letters and nothing else: a dot would come out
        # as an empty box. Blender takes a second font for bold, so everything
        # that is not Cyrillic is called bold and comes from the other file.
        curve.font_bold = signs
        for letter, shape in zip(text, curve.body_format):
            shape.use_bold = ord(letter) < 0x400
    curve.resolution_u = 6
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()

    path = None
    if arc:
        sweep = obj.dimensions.x / arc
        start = math.radians(270) - sweep / 2
        line = bpy.data.curves.new(name + "Path", "CURVE")
        line.dimensions = "2D"
        points = 60
        spline = line.splines.new("POLY")
        spline.points.add(points)
        for i, p in enumerate(spline.points):
            a = start + sweep * 1.04 * i / points
            p.co = (math.cos(a) * arc, math.sin(a) * arc, 0, 1)
        path = bpy.data.objects.new(name + "Path", line)
        bpy.context.collection.objects.link(path)
        curve.follow_curve = path
        bpy.context.view_layer.update()

    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(obj)
    if path:
        bpy.data.objects.remove(path)
    mesh.transform(Matrix.Translation(at) @ Matrix.Rotation(math.radians(turned), 4, "Z"))
    printed = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(printed)
    return paint(printed, mat)


# ---------------------------------------------------------------- materials


class Nodes:
    """A few words for building materials, so that what they are stays readable."""

    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.tree = self.mat.node_tree
        self.surface = self.tree.nodes["Principled BSDF"]

    def new(self, kind, **inputs):
        node = self.tree.nodes.new(kind)
        for key, value in inputs.items():
            self.put(node.inputs[key.replace("_", " ")], value)
        return node

    def put(self, socket, value):
        if isinstance(value, bpy.types.NodeSocket):
            self.tree.links.new(value, socket)
        else:
            socket.default_value = value

    def set(self, **inputs):
        for key, value in inputs.items():
            self.put(self.surface.inputs[key.replace("_", " ")], value)
        return self

    def math(self, operation, a, b=0.0, c=0.0):
        node = self.tree.nodes.new("ShaderNodeMath")
        node.operation = operation
        for socket, value in zip(node.inputs, (a, b, c)):
            self.put(socket, value)
        return node.outputs[0]

    def ramp(self, value, low, high, to_low=0.0, to_high=1.0):
        """Where value goes from low to high, smoothly from one number to another."""
        node = self.tree.nodes.new("ShaderNodeMapRange")
        node.interpolation_type = "SMOOTHSTEP"
        for socket, v in zip(node.inputs, (value, low, high, to_low, to_high)):
            self.put(socket, v)
        return node.outputs[0]

    def noise(self, vector, scale, detail=2.0, rough=0.5):
        node = self.new("ShaderNodeTexNoise", Vector=vector, Scale=scale, Detail=detail, Roughness=rough)
        return node.outputs["Fac"] if "Fac" in node.outputs else node.outputs[0]

    def mix(self, factor, a, b):
        node = self.tree.nodes.new("ShaderNodeMix")
        node.data_type = "RGBA"
        self.put(node.inputs[0], factor)
        self.put(node.inputs[6], a)
        self.put(node.inputs[7], b)
        return node.outputs[2]

    def bump(self, height, distance, strength=1.0, normal=None):
        node = self.new("ShaderNodeBump", Height=height, Distance=distance, Strength=strength)
        if normal:
            self.put(node.inputs["Normal"], normal)
        return node.outputs[0]

    def place(self):
        return self.new("ShaderNodeTexCoord").outputs["Object"]

    def radius(self, place):
        split = self.new("ShaderNodeSeparateXYZ", Vector=place)
        x, y = split.outputs[0], split.outputs[1]
        r = self.math("SQRT", self.math("ADD", self.math("MULTIPLY", x, x), self.math("MULTIPLY", y, y)))
        return r, self.math("ARCTAN2", y, x), x, y

    def around(self):
        """The direction a lathe or a groove runs in."""
        node = self.new("ShaderNodeTangent")
        node.direction_type = "RADIAL"
        node.axis = "Z"
        return node.outputs[0]

    def dust(self, place, scale, amount):
        """Specks: the cells of a fine grid, of which only a few are occupied."""
        cells = self.new("ShaderNodeTexVoronoi", Vector=place, Scale=scale)
        lucky = self.new("ShaderNodeSeparateColor", Color=cells.outputs["Color"])
        near = self.math("LESS_THAN", cells.outputs["Distance"], self.math("MULTIPLY", lucky.outputs[1], 0.2))
        return self.math("MULTIPLY", near, self.math("LESS_THAN", lucky.outputs[0], amount))


INK = (0.035, 0.022, 0.032, 1)
CREAM = (0.80, 0.70, 0.54, 1)


def vinyl():
    """
    Black, and only black: everything seen in it is light.

    The grooves do two different things. From afar they are too fine to see and
    what one sees is their sheen, a blur along one direction only, which is an
    anisotropic surface. Up close they are grooves, cut here as a bump whose
    walls waver, because that wavering is the music.
    """
    n = Nodes("Vinyl")
    place = n.place()
    r, angle, x, y = n.radius(place)

    cut = n.math("MULTIPLY", n.ramp(r, 0.60, 0.604), n.ramp(r, 1.436, 1.44, 1.0, 0.0))
    # Between two songs the groove hurries on, and the land shines there.
    for gap in (0.79, 0.985, 1.13, 1.305):
        cut = n.math("MULTIPLY", cut, n.ramp(n.math("ABSOLUTE", n.math("SUBTRACT", r, gap)), 0.0035, 0.0065))

    round_the_disc = n.new("ShaderNodeCombineXYZ", X=n.math("MULTIPLY", r, 190.0), Y=n.math("MULTIPLY", angle, 46.0))
    waver = n.math("MULTIPLY", n.noise(round_the_disc.outputs[0], 1.0, 3.0), 2.6)
    wave = n.math("SINE", n.math("ADD", n.math("MULTIPLY", r, 2 * math.pi / 0.0052), waver))
    closeness = n.new("ShaderNodeValue")
    closeness.name = "Closeness"
    grooves = n.bump(n.math("MULTIPLY", wave, cut), 0.0011, n.math("MULTIPLY", closeness.outputs[0], 1.0))

    # Loud passages are cut wider than quiet ones; one sees it as rings.
    rings = n.new("ShaderNodeCombineXYZ", X=n.math("MULTIPLY", r, 34.0))
    loud = n.noise(rings.outputs[0], 1.0, 5.0, 0.68)
    rough = n.ramp(loud, 0.32, 0.68, 0.14, 0.23)
    rough = n.math("ADD", n.math("MULTIPLY", rough, cut), n.math("MULTIPLY", n.math("SUBTRACT", 1.0, cut), 0.075))
    # Somebody has held it: faint dull patches, and a hairline here and there.
    rough = n.math("ADD", rough, n.ramp(n.noise(place, 2.4, 6.0, 0.62), 0.52, 0.80, 0.0, 0.07))

    dust = n.dust(place, 62.0, 0.050)
    fine = n.dust(place, 150.0, 0.035)
    dust = n.math("MAXIMUM", dust, fine)

    n.set(
        Base_Color=n.mix(dust, (0.0028, 0.0027, 0.0030, 1), (0.20, 0.18, 0.17, 1)),
        Roughness=n.math("MAXIMUM", rough, n.math("MULTIPLY", dust, 0.9)),
        Anisotropic=n.math("MULTIPLY", cut, 0.95),
        Tangent=n.around(),
        # A quarter turn: light is scattered across the grooves, not along them.
        # Without it the bright fan lies where no record has ever had one.
        Anisotropic_Rotation=0.25,
        IOR=1.54,
        Normal=n.bump(dust, 0.004, 0.5, grooves),
    )
    return n.mat


def paper():
    """Uncoated stock: a tooth, a little yellowing towards the edge."""
    n = Nodes("Paper")
    place = n.place()
    r, *_ = n.radius(place)
    fibres = n.noise(place, 420.0, 4.0, 0.7)
    stain = n.math("MULTIPLY", n.noise(place, 5.0, 4.0), n.ramp(r, 0.1, 0.46))
    n.set(
        Base_Color=n.mix(stain, CREAM, (0.62, 0.51, 0.37, 1)),
        Roughness=n.ramp(fibres, 0.3, 0.7, 0.62, 0.80),
        Normal=n.bump(fibres, 0.0016, 0.55),
    )
    return n.mat


def ink(name="Ink", colour=INK, rough=0.5):
    return Nodes(name).set(Base_Color=colour, Roughness=rough).mat


def lacquer():
    """Black piano lacquer: a mirror that is never quite flat or quite clean."""
    n = Nodes("Lacquer")
    place = n.place()
    dust = n.math("MAXIMUM", n.dust(place, 46.0, 0.045), n.dust(place, 120.0, 0.03))
    wiped = n.new("ShaderNodeMapping", Vector=place, Scale=(1.2, 9.0, 1.2), Rotation=(0, 0, 0.5))
    haze = n.ramp(n.noise(wiped.outputs[0], 2.0, 7.0, 0.7), 0.42, 0.85, 0.055, 0.19)
    n.set(
        Base_Color=n.mix(dust, (0.006, 0.0052, 0.0066, 1), (0.16, 0.145, 0.14, 1)),
        Roughness=n.math("MAXIMUM", haze, n.math("MULTIPLY", dust, 0.9)),
        IOR=1.52,
        Normal=n.bump(n.noise(place, 26.0, 2.0), 0.0009, 0.35),
    )
    return n.mat


def steel(name, colour, rough, smudge=0.10, lathe_marks=False):
    """Metal that has been touched. Turned parts also keep the lathe's rings."""
    n = Nodes(name)
    place = n.place()
    touched = n.ramp(n.noise(place, 3.4, 7.0, 0.66), 0.45, 0.85, 0.0, smudge)
    n.set(Base_Color=(*colour, 1), Metallic=1.0, Roughness=n.math("ADD", touched, rough))
    if lathe_marks:
        r, _, x, y = n.radius(place)
        split = n.new("ShaderNodeSeparateXYZ", Vector=place).outputs[2]
        rings = n.new("ShaderNodeCombineXYZ", X=n.math("MULTIPLY", n.math("ADD", r, split), 260.0))
        n.set(
            Anisotropic=0.82,
            Tangent=n.around(),
            Normal=n.bump(n.noise(rings.outputs[0], 1.0, 3.0), 0.0006, 0.5),
        )
    return n.mat


def plastic(name, colour, rough, grain=0.0):
    n = Nodes(name)
    place = n.place()
    n.set(Base_Color=(*colour, 1), Roughness=n.ramp(n.noise(place, 5.0, 6.0, 0.6), 0.3, 0.8, rough, rough + 0.12))
    if grain:
        n.set(Normal=n.bump(n.noise(place, 240.0, 2.0), 0.002, grain))
    return n.mat


def glow(name, colour, power):
    n = Nodes(name)
    return n.set(Base_Color=(0, 0, 0, 1), Emission_Color=(*colour, 1), Emission_Strength=power).mat


def boards():
    """The stage itself: black paint over planks, walked on for years."""
    n = Nodes("Boards")
    place = n.place()
    planks = n.new("ShaderNodeTexBrick", Vector=place, Scale=0.55, Mortar_Size=0.011, Brick_Width=5.2, Row_Height=0.62)
    planks.inputs["Color1"].default_value = (0.2, 0.2, 0.2, 1)
    planks.inputs["Color2"].default_value = (0.9, 0.9, 0.9, 1)
    seam = planks.outputs["Fac"]
    each = n.new("ShaderNodeSeparateColor", Color=planks.outputs["Color"]).outputs[0]
    grain = n.new("ShaderNodeMapping", Vector=place, Scale=(0.55, 9.0, 1.0))
    wood = n.noise(grain.outputs[0], 5.0, 9.0, 0.60)
    worn = n.ramp(n.noise(place, 0.9, 8.0, 0.7), 0.50, 0.74)
    n.set(
        Base_Color=n.mix(worn, (0.0075, 0.0055, 0.0085, 1), (0.030, 0.021, 0.022, 1)),
        Roughness=n.math("ADD", n.ramp(wood, 0.3, 0.75, 0.19, 0.30), n.math("MULTIPLY", each, 0.09)),
        Normal=n.bump(n.math("SUBTRACT", n.math("MULTIPLY", wood, 0.10), n.math("MULTIPLY", seam, 1.0)), 0.02, 0.5),
    )
    return n.mat


# ------------------------------------------------------------------ the deck


def build():
    black = lacquer()
    chrome = steel("Chrome", (0.80, 0.78, 0.76), 0.055, 0.14)
    satin = steel("Satin", (0.62, 0.61, 0.61), 0.22, 0.08)
    turned = steel("Turned", (0.70, 0.69, 0.69), 0.20, 0.06, lathe_marks=True)
    gun = steel("Gun", (0.060, 0.056, 0.064), 0.26, 0.10)
    gun_turned = steel("GunTurned", (0.085, 0.080, 0.088), 0.24, 0.08, lathe_marks=True)
    rubber = plastic("Rubber", (0.010, 0.010, 0.011), 0.62, 0.5)
    ivory = plastic("Ivory", (0.66, 0.58, 0.47), 0.30)
    dark = ink()
    screen = ink("Screen", (0.60, 0.54, 0.46, 1), 0.55)

    prata = bpy.data.fonts.load(os.path.join(FONTS, "prata-cyrillic.ttf"))
    prata_latin = bpy.data.fonts.load(os.path.join(FONTS, "prata-latin.ttf"))
    golos = bpy.data.fonts.load(os.path.join(FONTS, "golos-cyrillic.ttf"))
    golos_latin = bpy.data.fonts.load(os.path.join(FONTS, "golos-latin.ttf"))

    # ---- the plinth, and what stands still on it
    paint(box("Plinth", PLINTH, (*PLINTH_AT, TOP - PLINTH[2] / 2), corner=0.26, edge=0.045, corner_steps=20), black)

    for x in (LEFT + 0.5, RIGHT - 0.5):
        for y in (FRONT + 0.45, BACK - 0.45):
            foot = lathe("Foot", [(0, FLOOR_Z), (0.27, FLOOR_Z), (0.29, -0.70), (0.25, -0.44), (0, -0.44)], 64)
            paint(turn(foot, "Z", 0, (x, y, 0)), rubber)

    px, py = PIVOT
    for name, profile, mat in (
        ("Plate", [(0, 0.075), (0.37, 0.075), (0.395, 0.066), (0.405, 0.050), (0.41, 0.0)], gun_turned),
        ("Tower", [(0, 0.37), (0.185, 0.37), (0.205, 0.352), (0.212, 0.22), (0.226, 0.21), (0.232, 0.075)], gun_turned),
        ("Ring", [(0.236, 0.112), (0.244, 0.106), (0.244, 0.092), (0.236, 0.086), (0.20, 0.086), (0.20, 0.112), (0.236, 0.112)], chrome),
    ):
        paint(turn(lathe(name, profile, 128), "Z", 0, (px, py, 0)), mat)
    for i in range(3):
        a = math.radians(40 + i * 120)
        screw((px + math.cos(a) * 0.318, py + math.sin(a) * 0.318, 0.074), 0.030, 25 + i * 50, satin, dark)

    # The rest the arm lies in when nobody is listening, and its clip.
    rest = px - 0.235, py - 1.0
    paint(turn(lathe("RestPost", [(0, 0.40), (0.030, 0.40), (0.036, 0.392), (0.036, 0.03), (0.07, 0.02), (0.075, 0.0)], 40), "Z", 0, (*rest, 0)), gun)
    paint(tube("RestClip", [(rest[0] - 0.05, rest[1], 0.50), (rest[0] - 0.045, rest[1], 0.43), (rest[0], rest[1], 0.405), (rest[0] + 0.045, rest[1], 0.43), (rest[0] + 0.05, rest[1], 0.50)], 0.013), chrome)

    # The little lever that raises and lowers the arm.
    paint(tube("Lever", [(px + 0.30, py - 0.20, 0.05), (px + 0.36, py - 0.36, 0.20), (px + 0.38, py - 0.56, 0.24)], 0.015), chrome)
    paint(turn(lathe("LeverTip", [(0, 0), (0.024, 0), (0.028, 0.01), (0.028, 0.10), (0.024, 0.11), (0, 0.11)], 32), "X", 80, (px + 0.379, py - 0.545, 0.237)), rubber)

    # Start and stop, the two speeds, and the lamp that lights the rim dots.
    paint(box("Button", (0.46, 0.34, 0.07), (LEFT + 0.50, FRONT + 0.36, 0.03), corner=0.045, edge=0.014, corner_steps=8), satin)
    lettering("Start", "СТАРТ · СТОП", 0.042, (LEFT + 0.50, FRONT + 0.255, 0.0655), golos, dark, 1.12, signs=golos_latin)
    for i, speed in enumerate(("33", "45")):
        at = LEFT + 0.90 + i * 0.235
        paint(box("Speed" + speed, (0.17, 0.11, 0.05), (at, FRONT + 0.245, 0.018), corner=0.02, edge=0.010, corner_steps=5), gun)
        lettering("Print" + speed, speed, 0.055, (at, FRONT + 0.245, 0.0436), golos_latin, screen)
    paint(turn(lathe("Pillar", [(0, 0.20), (0.105, 0.20), (0.122, 0.19), (0.128, 0.178), (0.130, 0.02), (0.145, 0.012), (0.147, 0.0)], 96), "Z", 0, (LEFT + 0.42, FRONT + 0.93, 0)), gun_turned)
    paint(box("Lamp", (0.03, 0.085, 0.038), (LEFT + 0.545, FRONT + 0.955, 0.125), edge=0.008), glow("LampGlow", (1.0, 0.30, 0.07), 22.0))

    sx, sy = RIGHT - 0.42, FRONT + 0.80
    paint(box("SliderTrack", (0.05, 1.0, 0.004), (sx, sy, 0.002), corner=0.022, edge=0, corner_steps=6), rubber)
    paint(box("SliderKnob", (0.25, 0.13, 0.085), (sx, sy, 0.052), corner=0.022, edge=0.016, corner_steps=6), satin)
    paint(box("SliderMark", (0.25, 0.008, 0.002), (sx, sy, 0.095), edge=0), dark)
    for i in range(17):
        long = i % 4 == 0
        paint(box("Tick", (0.075 if long else 0.042, 0.006, 0.0012), (sx - 0.20 + (0.0 if long else 0.016), sy - 0.44 + i * 0.055, 0.0006), edge=0), screen)
    for i, mark in enumerate(("+8", "+4", "0", "-4", "-8")):
        lettering("Pitch", mark, 0.052, (sx - 0.30, sy - 0.44 + i * 0.22, 0.0012), golos_latin, screen)

    lettering("Name", "Георги Пеев", 0.118, (1.42, FRONT + 0.235, 0.0012), prata, screen)

    # ---- what turns
    spin = bpy.data.objects.new("Spin", None)
    bpy.context.collection.objects.link(spin)
    turning = []

    turning.append(paint(
        lathe("Platter", [(0, 0.03), (1.44, 0.03), (1.535, 0.06), (1.555, 0.085), (1.555, 0.205), (1.535, 0.222), (1.515, 0.226), (1.50, 0.232), (0, 0.232)], 320, 30.0),
        turned,
    ))
    turning.append(paint(rim_dots(), ivory))
    turning.append(paint(
        lathe("Mat", [(0, 0.2335), (1.47, 0.2335), (1.475, 0.2325)], 160), plastic("Felt", (0.012, 0.011, 0.012), 0.85, 0.9)
    ))

    record = lathe(
        "Record",
        [
            (R_HOLE, RECORD_Z - 0.030), (R_RECORD - 0.012, RECORD_Z - 0.030), (R_RECORD, RECORD_Z - 0.018),
            (R_RECORD, RECORD_Z - 0.006), (R_RECORD - 0.010, RECORD_Z + 0.004), (R_RECORD - 0.050, RECORD_Z + 0.004),
            (R_RECORD - 0.062, RECORD_Z), (0.515, RECORD_Z), (0.490, RECORD_Z + 0.003), (0.470, RECORD_Z + 0.003),
            (0.458, RECORD_Z), (R_HOLE, RECORD_Z),
        ],
        512,
        24.0,
    )
    turning.append(paint(record, vinyl()))

    on_label = RECORD_Z + 0.0022
    stock = paper()
    turning.append(paint(
        lathe("Label", [(R_HOLE + 0.004, on_label), (R_LABEL, on_label), (R_LABEL + 0.002, RECORD_Z - 0.001)], 256), stock
    ))
    for inner, outer in ((0.4185, 0.4215), (0.4075, 0.4085), (0.066, 0.068)):
        turning.append(paint(lathe("Rule", [(inner, on_label + 0.0004), (outer, on_label + 0.0004)], 256), dark))
    z = on_label + 0.0004
    turning += [
        lettering("Who", "Георги Пеев", 0.100, (0, 0.175, z), prata, dark),
        lettering("Stereo", "СТЕРЕО", 0.030, (0, 0.300, z), golos, dark, 1.35),
        lettering("Side", "СТРАНА", 0.026, (-0.245, 0.030, z), golos, dark, 1.25),
        lettering("SideA", "А", 0.120, (-0.245, -0.055, z), prata, dark),
        lettering("SpeedIs", "ОБОРОТИ", 0.026, (0.245, 0.030, z), golos, dark, 1.25),
        lettering("Speed", "33", 0.108, (0.245, -0.055, z), prata_latin, dark),
        lettering("Small", "ПЕСНИ НА СЦЕНА  ·  ЖИВИ МУЗИКАНТИ", 0.027, (0, 0, z), golos, dark, 1.25, arc=0.345, signs=golos_latin),
    ]
    for part in turning:
        part.parent = spin

    paint(lathe("Spindle", [(0, 0.40), (0.010, 0.398), (0.022, 0.386), (0.032, 0.362), (0.034, 0.34), (0.034, 0.2)], 64), chrome)

    return {"spin": spin, "arm": build_arm(chrome, gun, gun_turned, satin, ivory, dark)}


def screw(at, radius, degrees, metal, slot):
    """A machine screw, each one stopped at its own angle as they always are."""
    head = lathe("Screw", [(0, 0.016), (radius * 0.86, 0.016), (radius, 0.010), (radius, 0.0)], 40)
    cut = box("Slot", (radius * 1.7, radius * 0.24, 0.002), (0, 0, 0.0158), edge=0)
    parts = []
    for part, mat in ((head, metal), (cut, slot)):
        parts.append(paint(turn(part, "Z", degrees, at), mat))
    return parts


def rim_dots():
    """Two rows of dots round the platter: under the lamp they seem to stand still."""
    dots = bmesh.new()
    for row, z in enumerate((0.115, 0.172)):
        count = 132 if row else 120
        for i in range(count):
            a = 2 * math.pi * i / count
            nx, ny = math.cos(a), math.sin(a)
            bmesh.ops.create_uvsphere(
                dots, u_segments=12, v_segments=8, radius=0.0155,
                matrix=Matrix.Translation((nx * 1.553, ny * 1.553, z)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Diagonal((0.45, 1, 1, 1)),
            )
    return add("Dots", dots, 80)


def build_arm(chrome, gun, gun_turned, satin, ivory, dark):
    """The arm, drawn along +X from its pivot; the shots turn and tilt it."""
    on_shell = lambda part: turn(part, "Z", SHELL_TURN, (*SHELL_AT, 0))

    parts = [
        paint(tube("Wand", [(-0.10, 0, 0), (0.75, 0, 0), (1.18, 0.085, 0), (1.56, 0.060, 0), (1.90, -0.060, 0)], 0.032, 32, 32), chrome),
        paint(turn(lathe("Hub", [(0, -0.17), (0.10, -0.17), (0.115, -0.155), (0.115, 0.155), (0.10, 0.17), (0, 0.17)], 72), "X", 90), satin),
        paint(lathe("Yoke", [(0.150, -0.045), (0.185, -0.045), (0.192, -0.035), (0.192, 0.035), (0.185, 0.045), (0.150, 0.045), (0.150, -0.045)], 96), chrome),
        paint(tube("Stem", [(-0.08, 0, 0), (-0.60, 0, 0)], 0.045, 32), chrome),
        paint(turn(turn(lathe("Nut", [(0, 0), (0.049, 0), (0.054, 0.006), (0.054, 0.04), (0.050, 0.044), (0.050, 0.05), (0.054, 0.054), (0.054, 0.13), (0.049, 0.138), (0, 0.138)], 64), "Y", 90), "Z", SHELL_TURN, (1.872, -0.050, 0)), satin),
        paint(turn(lathe("Weight", [(0, 0), (0.165, 0), (0.180, 0.012), (0.182, 0.020), (0.182, 0.080), (0.174, 0.088), (0.174, 0.104), (0.182, 0.112), (0.182, 0.262), (0.168, 0.276), (0.09, 0.276), (0.085, 0.262), (0, 0.262)], 96), "Y", -90, (-0.30, 0, 0)), gun_turned),
        paint(on_shell(box("Shell", (0.46, 0.185, 0.026), (0.27, 0, 0.012), corner=0.040, edge=0.008, corner_steps=8)), gun),
        paint(on_shell(tube("Lift", [(0.40, 0.085, 0.012), (0.43, 0.18, 0.012), (0.435, 0.26, 0.055)], 0.0085, 20, 16)), chrome),
        paint(on_shell(box("Cartridge", (0.235, 0.140, 0.150), (0.325, 0, -0.077), corner=0.014, edge=0.008, corner_steps=4)), ivory),
        paint(on_shell(box("Clip", (0.150, 0.105, 0.056), (0.372, 0, -0.178), corner=0.012, edge=0.010, corner_steps=4)), dark),
    ]
    for y in (-0.048, 0.048):
        for piece in screw((0.285, y, 0.024), 0.022, 35 if y > 0 else 110, satin, dark):
            parts.append(on_shell(piece))

    # Four fine wires, each its own colour, from the cartridge into the arm.
    for i, colour in enumerate(((0.55, 0.03, 0.03), (0.03, 0.10, 0.40), (0.03, 0.30, 0.08), (0.70, 0.66, 0.60))):
        y = -0.045 + i * 0.030
        wire = tube("Wire", [(0.208, y, -0.062), (0.150, y * 1.1, -0.085), (0.075, y * 0.8, -0.045), (0.035, y * 0.45, -0.012)], 0.0055, 12, 12)
        parts.append(paint(on_shell(wire), plastic(f"Wire{i}", colour, 0.35)))

    # The cantilever reaches forward and down; the diamond at its end is what
    # touches, so its point is exactly at the height of the groove.
    down = RECORD_Z - ARM_Z
    tip = 0.452
    parts.append(paint(on_shell(tube("Cantilever", [(0.395, 0, -0.196), (0.425, 0, -0.211), (0.456, 0, down + 0.026)], 0.0058, 16, 8)), satin))
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.0008, radius2=0.0066, depth=0.030)
    bmesh.ops.translate(bm, vec=(tip, 0, down + 0.015), verts=bm.verts)
    diamond = Nodes("Diamond").set(Base_Color=(0.9, 0.86, 0.8, 1), Roughness=0.03, IOR=2.4, Transmission_Weight=0.7).mat
    parts.append(paint(on_shell(add("Diamond", bm, 80)), diamond))

    arm = bpy.data.objects.new("Arm", None)
    bpy.context.collection.objects.link(arm)
    arm.location = (*PIVOT, ARM_Z)
    for part in parts:
        part.parent = arm

    a = math.radians(SHELL_TURN)
    arm["tip"] = (SHELL_AT[0] + tip * math.cos(a), SHELL_AT[1] + tip * math.sin(a))
    return arm


def arm_angle(arm, radius):
    """How far to turn the arm for the needle to stand over the groove at radius."""
    d = math.hypot(*PIVOT)
    reach = math.hypot(*arm["tip"])
    between = math.acos((d * d + reach * reach - radius * radius) / (2 * d * reach))
    return math.atan2(-PIVOT[1], -PIVOT[0]) + between - math.atan2(arm["tip"][1], arm["tip"][0])


def needle(arm, radius):
    """Where on the record the needle then is."""
    a = arm_angle(arm, radius) + math.atan2(arm["tip"][1], arm["tip"][0])
    reach = math.hypot(*arm["tip"])
    return Vector((PIVOT[0] + reach * math.cos(a), PIVOT[1] + reach * math.sin(a), RECORD_Z))


# ----------------------------------------------------------------- the stage


def set_the_stage():
    """
    A dark hall after the sound check.

    The lamps behind are real lamps, a long way off: what turns them into soft
    discs is the lens. Amber, pink and violet are the site's own colours, and
    they only ever arrive here as light.
    """
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=60.0)
    bmesh.ops.translate(bm, vec=(0, 20, FLOOR_Z), verts=bm.verts)
    paint(add("Floor", bm), boards())

    amber, pink, violet, white = (1.0, 0.40, 0.11), (1.0, 0.13, 0.36), (0.38, 0.12, 1.0), (1.0, 0.80, 0.60)
    lamps = []
    # A truss of lamps across the back, a lower one behind it, and side towers.
    for i in range(11):
        lamps.append((-15 + i * 3.0, 24, 9.6 + 0.25 * math.sin(i * 1.7), 0.30, (violet, amber, pink)[i % 3], 60))
    for i in range(14):
        lamps.append((-19 + i * 2.9, 33, 5.4 + 0.3 * math.sin(i * 2.3), 0.24, (amber, white, violet, amber)[i % 4], 46))
    # And one high above, out of the picture: it is seen only in the floor.
    for i in range(8):
        lamps.append((-14 + i * 4.0, 23, 15.5 + (i % 3) * 1.6, 0.55, (violet, pink, violet, amber)[i % 4], 70))
    for side in (-1, 1):
        for i in range(4):
            lamps.append((side * (11.5 + i * 0.5), 15 + i * 2.2, 2.0 + i * 1.9, 0.20, (pink, amber)[i % 2], 50))
    for i in range(9):
        lamps.append((-13 + i * 3.3, 40, 1.1 + 0.4 * math.cos(i * 1.9), 0.13, (white, amber, pink)[i % 3], 30))
    for i, (x, y, z, size, colour, power) in enumerate(lamps):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=size)
        bmesh.ops.translate(bm, vec=(x, y, z), verts=bm.verts)
        paint(add(f"Par{i}", bm, 80), glow(f"Par{i}", colour, power))

    for name, at, aim, size, colour, power in (
        # A large soft source up behind the left shoulder does the real work.
        # It is split in two, because vinyl mirrors a lamp this size over its
        # whole face and goes grey: one half only lights, the other only shines.
        ("Key", (-4.6, 4.6, 5.4), (0.2, 0, 0.2), (3.4, 1.5), (1.0, 0.84, 0.70), 520),
        ("KeyShine", (-4.6, 4.6, 5.4), (0.2, 0, 0.2), (3.4, 1.5), (1.0, 0.84, 0.70), 130),
        # Straight across from the camera, and narrow. It is what opens the
        # fan of light over the grooves that everybody knows a record by.
        ("Fan", (2.7, 5.8, 4.3), (0.0, 0, 0.27), (0.30, 1.8), (1.0, 0.82, 0.68), 62),
        # The same for the end of the ride, when the camera looks straight down
        # and every lamp at the side has stopped reaching it.
        ("Above", (1.1, 2.3, 7.0), (0.0, 0, 0.27), (0.5, 1.5), (1.0, 0.66, 0.48), 150),
        ("AboveCool", (-2.4, -0.7, 7.0), (0.0, 0, 0.27), (1.5, 0.4), (0.56, 0.26, 1.0), 130),
        ("Warm", (6.2, 3.4, 2.5), (1.0, 0, 0.2), (0.8, 2.4), (1.0, 0.50, 0.24), 190),
        ("Cool", (-6.0, 1.0, 2.2), (-0.4, 0, 0.1), (0.7, 2.6), (0.46, 0.22, 1.0), 210),
        ("Front", (1.5, -7.5, 5.2), (0.3, 0, 0), (3.0, 0.8), (1.0, 0.72, 0.62), 120),
    ):
        data = bpy.data.lights.new(name, "AREA")
        data.shape = "RECTANGLE"
        data.size, data.size_y = size
        data.color, data.energy = colour, power
        light = bpy.data.objects.new(name, data)
        light.location = at
        light.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
        light.visible_camera = False
        light.visible_glossy = name != "Key"
        light.visible_diffuse = name != "KeyShine"
        bpy.context.collection.objects.link(light)

    # A trace of a real room, so that no reflection is ever empty.
    world = bpy.data.worlds.new("Hall")
    world.use_nodes = True
    tree = world.node_tree
    sky = tree.nodes.new("ShaderNodeTexEnvironment")
    sky.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path("LOCAL"), "datafiles", "studiolights", "world", "interior.exr"))
    tint = tree.nodes.new("ShaderNodeMix")
    tint.data_type, tint.blend_type = "RGBA", "MULTIPLY"
    tint.inputs[0].default_value = 1.0
    tint.inputs[7].default_value = (0.70, 0.46, 0.86, 1)
    tree.links.new(sky.outputs[0], tint.inputs[6])
    tree.links.new(tint.outputs[2], tree.nodes["Background"].inputs["Color"])
    tree.nodes["Background"].inputs["Strength"].default_value = 0.05
    bpy.context.scene.world = world


# ------------------------------------------------------------- the two shots


def between(keys, t):
    """
    A smooth value through the keys [(time, value), ...].

    Monotone cubic: it eases through every key and never swings past one, so
    the camera does not wander off and come back.
    """
    times = [k[0] for k in keys]
    values = [k[1] for k in keys]
    if t <= times[0]:
        return values[0]
    if t >= times[-1]:
        return values[-1]
    steps = [b - a for a, b in zip(times, times[1:])]
    slopes = [(b - a) / h for a, b, h in zip(values, values[1:], steps)]
    bends = [0.0]
    for i in range(1, len(keys) - 1):
        if slopes[i - 1] * slopes[i] <= 0:
            bends.append(0.0)
        else:
            w1, w2 = 2 * steps[i] + steps[i - 1], steps[i] + 2 * steps[i - 1]
            bends.append((w1 + w2) / (w1 / slopes[i - 1] + w2 / slopes[i]))
    bends.append(0.0)
    i = max(j for j in range(len(steps)) if times[j] <= t)
    h, s = steps[i], (t - times[i]) / steps[i]
    return (
        (1 + 2 * s) * (1 - s) ** 2 * values[i]
        + s * (1 - s) ** 2 * h * bends[i]
        + s * s * (3 - 2 * s) * values[i + 1]
        + s * s * (s - 1) * h * bends[i + 1]
    )


# Each row: time, how much the aim is on the needle, aim x y z otherwise, how
# far round (degrees, 0 is from the front), how high, how far, the field of
# view across the longer side, the shift of the frame, the width of the lens.
WIDE = [
    (0.00, 0.0, (0.55, 0.0, 0.0), -26.0, 31.0, 9.4, 34.0, (-0.150, 0.020), 0.55),
    (0.15, 0.6, (0.60, -0.1, 0.1), -6.0, 23.0, 5.2, 31.0, (-0.110, 0.000), 0.70),
    (0.30, 1.0, (0.00, 0.0, 0.0), 16.0, 12.5, 2.35, 27.0, (-0.150, -0.050), 0.85),
    (0.56, 1.0, (0.00, 0.0, 0.0), -34.0, 8.5, 1.95, 27.0, (-0.160, -0.060), 0.80),
    (0.72, 0.15, (0.10, 0.0, 0.27), -18.0, 46.0, 4.6, 30.0, (0.000, 0.000), 0.50),
    (0.84, 0.0, (0.00, 0.0, 0.27), 0.0, 89.9, 5.6, 32.0, (0.000, 0.000), 0.90),
    (1.00, 0.0, (0.00, 0.0, 0.27), 0.0, 89.9, 1.35, 32.0, (0.000, 0.000), 0.90),
]
TALL = [
    (0.00, 0.0, (0.35, 0.0, 0.0), -24.0, 40.0, 10.6, 42.0, (0.000, -0.150), 0.60),
    (0.15, 0.6, (0.40, -0.1, 0.1), -6.0, 27.0, 6.2, 38.0, (0.000, -0.120), 0.75),
    (0.30, 1.0, (0.00, 0.0, 0.0), 14.0, 14.0, 2.9, 36.0, (0.000, -0.110), 0.90),
    (0.56, 1.0, (0.00, 0.0, 0.0), -30.0, 10.0, 2.5, 36.0, (0.000, -0.120), 0.85),
    (0.72, 0.15, (0.10, 0.0, 0.27), -16.0, 48.0, 6.0, 38.0, (0.000, 0.000), 0.55),
    (0.84, 0.0, (0.00, 0.0, 0.27), 0.0, 89.9, 7.4, 40.0, (0.000, 0.000), 0.90),
    (1.00, 0.0, (0.00, 0.0, 0.27), 0.0, 89.9, 1.35, 40.0, (0.000, 0.000), 0.90),
]

NEEDLE_RADIUS = [(0.0, 1.405), (0.22, 1.405), (0.58, 1.345), (0.60, 1.345), (0.74, 1.74), (1.0, 1.74)]
NEEDLE_LIFT = [(0.0, 0.050), (0.10, 0.050), (0.225, 0.0), (0.575, 0.0), (0.615, 0.050), (0.73, 0.050), (0.77, 0.012), (1.0, 0.012)]


def pose(deck, camera, t, turned):
    """Puts the arm, the record and the camera where they are at time t."""
    arm, keys = deck["arm"], WIDE if SHAPE == "wide" else TALL

    radius = between(NEEDLE_RADIUS, t)
    arm.rotation_euler = (0.0, -between(NEEDLE_LIFT, t), arm_angle(arm, radius))
    deck["spin"].rotation_euler.z = -math.radians(turned)

    track = lambda pick: between([(k[0], pick(k)) for k in keys], t)
    on_needle = track(lambda k: k[1])
    fixed = Vector([track(lambda k, i=i: k[2][i]) for i in range(3)])
    point = needle(arm, radius)
    aim = fixed.lerp(point + Vector((0, 0, 0.05)), on_needle)

    around, above, far = math.radians(track(lambda k: k[3])), math.radians(track(lambda k: k[4])), track(lambda k: k[5])
    offset = Vector((math.sin(around) * math.cos(above), -math.cos(around) * math.cos(above), math.sin(above))) * far
    camera.location = aim + offset
    camera.rotation_euler = (-offset).to_track_quat("-Z", "Y").to_euler()

    lens = camera.data
    lens.sensor_fit = "HORIZONTAL" if SHAPE == "wide" else "VERTICAL"
    lens.angle = math.radians(track(lambda k: k[6]))
    lens.shift_x, lens.shift_y = track(lambda k: k[7][0]), track(lambda k: k[7][1])
    lens.dof.use_dof = True
    lens.dof.aperture_fstop = track(lambda k: k[8])
    lens.dof.aperture_blades = 9
    # Sharp where one is looking: the needle when it is near, the record before.
    sharp = Vector((0.15, -0.55, RECORD_Z)).lerp(point, min(1.0, on_needle * 1.3)) if above < 1.2 else Vector((0, 0, RECORD_Z))
    forward = (-offset).normalized()
    lens.dof.focus_distance = (sharp - camera.location).dot(forward)

    # From afar the groove is finer than a pixel and would only shimmer.
    closeness = bpy.data.materials["Vinyl"].node_tree.nodes["Closeness"].outputs[0]
    closeness.default_value = max(0.0, min(1.0, (3.6 - far) / 1.6)) if above < 1.0 else 0.0


def spin_at(t, frames):
    """
    How far the record has turned. It plays at a steady pace and comes to rest
    as the camera arrives above it, with the label the right way up.
    """
    steady, rest = 0.62, 0.88
    eased = (rest - steady) / 2
    # Whole turns from end to end, about eleven degrees a frame.
    turns = round((steady + eased) * frames * 11.0 / 360.0)
    per_frame = 360.0 * turns / ((steady + eased) * frames)
    if t < steady:
        so_far = t
    elif t < rest:
        s = (t - steady) / (rest - steady)
        so_far = steady + (rest - steady) * (s - s * s / 2)
    else:
        so_far = steady + eased
    return so_far * frames * per_frame


def label_in_frame(scene, camera):
    """The label's centre and radius, as parts of the height of the frame."""
    from bpy_extras.object_utils import world_to_camera_view

    see = lambda p: world_to_camera_view(scene, camera, Vector(p))
    middle, edge = see((0, 0, RECORD_Z)), see((R_LABEL, 0, RECORD_Z))
    ratio = WIDTH / HEIGHT
    return [round(middle.x * ratio, 4), round(1 - middle.y, 4), round(abs(edge.x - middle.x) * ratio, 4)]


def frame_the_record(scene, camera):
    """Limits the rendering to a box round the platter, and writes it down."""
    from bpy_extras.object_utils import world_to_camera_view

    seen = []
    for i in range(72):
        a = 2 * math.pi * i / 72
        for z in (0.03, 0.30):
            seen.append(world_to_camera_view(scene, camera, Vector((math.cos(a) * 1.56, math.sin(a) * 1.56, z))))
    render = scene.render
    render.use_border, render.use_crop_to_border = True, False
    margin = 0.006
    render.border_min_x = max(0.0, min(p.x for p in seen) - margin)
    render.border_max_x = min(1.0, max(p.x for p in seen) + margin)
    render.border_min_y = max(0.0, min(p.y for p in seen) - margin)
    render.border_max_y = min(1.0, max(p.y for p in seen) + margin)
    box = [
        math.ceil(render.border_min_x * WIDTH) + 1, math.ceil((1 - render.border_max_y) * HEIGHT) + 1,
        math.floor(render.border_max_x * WIDTH) - 1, math.floor((1 - render.border_min_y) * HEIGHT) - 1,
    ]
    with open(os.path.join(OUT_DIR, f"loop-{SHAPE}.json"), "w", encoding="utf-8") as file:
        json.dump({"frames": LOOP_LENGTH, "box": box}, file)


def main():
    clear_scene()
    deck = build()
    set_the_stage()

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    cycles = scene.cycles
    cycles.device = "CPU"
    cycles.samples = SAMPLES
    cycles.use_adaptive_sampling = True
    cycles.adaptive_threshold = 0.03
    cycles.use_denoising = True
    cycles.max_bounces, cycles.glossy_bounces, cycles.diffuse_bounces = 7, 5, 2
    cycles.sample_clamp_indirect = 6.0
    cycles.caustics_reflective = cycles.caustics_refractive = False
    scene.render.use_persistent_data = True
    scene.render.threads_mode = "FIXED"
    scene.render.threads = THREADS
    scene.render.resolution_x, scene.render.resolution_y = WIDTH, HEIGHT
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = float(os.environ.get("EXPOSURE", 0.3))

    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    bpy.context.collection.objects.link(camera)
    scene.camera = camera

    length = LOOP_LENGTH if SHOT == "loop" else RIDE_LENGTH
    wanted = range(length)
    if FRAMES:
        span, _, step = FRAMES.partition(":")
        first, _, last = span.partition("-")
        wanted = range(int(first), int(last or first) + 1, int(step or 1))

    folder = os.path.join(OUT_DIR, f"{SHOT}-{SHAPE}")
    os.makedirs(folder, exist_ok=True)

    if SHOT == "ride":
        places = []
        for i in range(length):
            pose(deck, camera, i / (length - 1), 0.0)
            bpy.context.view_layer.update()
            places.append(label_in_frame(scene, camera))
        with open(os.path.join(OUT_DIR, f"ride-{SHAPE}.json"), "w", encoding="utf-8") as file:
            json.dump({"frames": length, "label": places}, file)

    if SHOT == "loop":
        # Only the record moves, so only the record is rendered again. The rest
        # of each picture is black, and film.mjs lays it over the first frame.
        pose(deck, camera, 0.0, 0.0)
        bpy.context.view_layer.update()
        frame_the_record(scene, camera)

    for i in wanted:
        target = os.path.join(folder, f"{i:03d}.png")
        if os.path.exists(target):
            continue
        if SHOT == "loop":
            # The first frame of the ride and every frame of the loop are the
            # same picture but for the turn of the record.
            pose(deck, camera, 0.0, 360.0 * i / LOOP_LENGTH)
        else:
            t = i / (length - 1)
            pose(deck, camera, t, spin_at(t, length))
        # Rendered under another name and renamed when whole, so that a run cut
        # short never leaves half a picture behind to be skipped next time.
        scene.render.filepath = os.path.join(folder, f"_{os.getpid()}.png")
        bpy.ops.render.render(write_still=True)
        os.replace(scene.render.filepath, target)
        print(f"[turntable] {SHOT} {SHAPE} {i}", flush=True)


if __name__ == "__main__":
    main()
