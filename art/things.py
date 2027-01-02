"""
One thing from his world for every page that had nothing but words on it.

    meters    Songs: the two meters of a studio desk. The needles are left out,
              because on the page they move.
    lens      Gallery
    horn      News: a brass speaking trumpet
    flutes    Enquiry: two glasses, filled. The bubbles that rise are the page's.
    opera     A concert: the glasses one takes to the theatre
    key       Privacy
    mirror    The admin: a dressing-room mirror. His photograph goes in it, and
              as many of its ten bulbs are lit as things on the site are ready.
    quill     The admin: the pen that stands for changing a text
    fork, picks, baton, pen
              About: small things lying on the paper, with their own shadow

Most are photographed twice from the same spot with the light in two places.
The page lays one over the other and changes how much of each is seen, and the
light travels over the metal the way it would if one walked around the thing.

    blender -b --factory-startup -P art/things.py -- <folder> [samples]
    node art/things.mjs <the same folder>

ONLY=lens,key makes just those, SCALE=0.4 a quick look. FONTS is a folder with
the site's typefaces as .ttf files. Everything is in centimetres.
"""

import json
import math
import os
import sys
from math import cos, pi, radians, sin

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Euler, Matrix, Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0]) if argv else os.getcwd()
SAMPLES = int(argv[1]) if len(argv) > 1 else 160
SCALE = float(os.environ.get("SCALE", 1))
FONTS = os.environ.get("FONTS", "")
WARM, PALE, COLD = (1.0, 0.80, 0.58), (1.0, 0.93, 0.84), (0.72, 0.80, 1.0)


# ---------- materials ----------


def shader(name, **inputs):
    """A Principled material, and its nodes for whoever wants to add to it."""
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    node = made.node_tree.nodes["Principled BSDF"]
    for key, value in inputs.items():
        socket = node.inputs[key.replace("_", " ")]
        socket.default_value = (*value, 1) if isinstance(value, tuple) and len(value) == 3 else value
    return made, made.node_tree, node


def link(tree, a, out, b, into):
    tree.links.new(a.outputs[out], b.inputs[into])


def noise(tree, scale, detail=4.0, stretch=(1, 1, 1)):
    at = tree.nodes.new("ShaderNodeTexCoord")
    turn = tree.nodes.new("ShaderNodeMapping")
    turn.inputs["Scale"].default_value = stretch
    made = tree.nodes.new("ShaderNodeTexNoise")
    made.inputs["Scale"].default_value, made.inputs["Detail"].default_value = scale, detail
    link(tree, at, "Object", turn, "Vector")
    link(tree, turn, "Vector", made, "Vector")
    return made


def between(tree, source, low, high, out="Fac", start=0.35, end=0.65):
    made = tree.nodes.new("ShaderNodeMapRange")
    made.inputs["From Min"].default_value, made.inputs["From Max"].default_value = start, end
    made.inputs["To Min"].default_value, made.inputs["To Max"].default_value = low, high
    link(tree, source, out, made, "Value")
    return made


def metal(name, colour, rough=0.16, worn=0.14, dark=0.35, stretch=(1, 1, 1), scale=2.2):
    """Polished by hand for years: uneven in the shine, darker where no cloth gets."""
    made, tree, node = shader(name, Base_Color=colour, Metallic=1.0)
    link(tree, between(tree, noise(tree, scale, 8, stretch), rough, rough + worn), "Result", node, "Roughness")
    deep = tree.nodes.new("ShaderNodeAmbientOcclusion")
    deep.inputs["Distance"].default_value = 0.5
    mix = tree.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value = (*[c * dark for c in colour], 1)
    mix.inputs[7].default_value = (*colour, 1)
    link(tree, deep, "AO", mix, 0)
    tree.links.new(mix.outputs[2], node.inputs["Base Color"])
    dents = tree.nodes.new("ShaderNodeBump")
    dents.inputs["Strength"].default_value, dents.inputs["Distance"].default_value = 0.02, 0.02
    link(tree, noise(tree, scale * 0.6, 2), "Fac", dents, "Height")
    link(tree, dents, "Normal", node, "Normal")
    return made


def pane(name, tint=(1, 1, 1), strength=1.0, ior=1.5):
    """Thin glass: what is behind it, and on top whatever it mirrors."""
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    tree = made.node_tree
    tree.nodes.clear()
    out, mix = tree.nodes.new("ShaderNodeOutputMaterial"), tree.nodes.new("ShaderNodeMixShader")
    clear, shine = tree.nodes.new("ShaderNodeBsdfTransparent"), tree.nodes.new("ShaderNodeBsdfAnisotropic")
    shine.inputs["Color"].default_value, shine.inputs["Roughness"].default_value = (*tint, 1), 0.02
    edge, much = tree.nodes.new("ShaderNodeFresnel"), tree.nodes.new("ShaderNodeMath")
    edge.inputs["IOR"].default_value = ior
    much.operation, much.inputs[1].default_value, much.use_clamp = "MULTIPLY", strength, True
    link(tree, edge, "Fac", much, 0)
    link(tree, much, "Value", mix, 0)
    tree.links.new(clear.outputs[0], mix.inputs[1])
    tree.links.new(shine.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], out.inputs[0])
    return made


def glow(name, colour, strength):
    made, _, node = shader(name, Base_Color=(0, 0, 0), Emission_Color=colour, Emission_Strength=strength)
    return made


BRASS, CHAMPAGNE, STEEL = (0.86, 0.69, 0.45), (0.84, 0.70, 0.49), (0.62, 0.61, 0.60)


def lacquer(name="Lacquer", colour=(0.006, 0.005, 0.0055), rough=0.07):
    return shader(name, Base_Color=colour, Roughness=rough, Coat_Weight=1.0, Coat_Roughness=0.03)[0]


# ---------- shapes ----------


def rounded(points, radius=0.05, steps=5, closed=False):
    """The same outline with its corners taken off: a sharp edge catches no light."""
    made, n = [], len(points)
    for i, point in enumerate(points):
        if not closed and i in (0, n - 1):
            made.append(point)
            continue
        here, before, after = Vector(point), Vector(points[i - 1]), Vector(points[(i + 1) % n])
        a, b = before - here, after - here
        if a.length < 1e-6 or b.length < 1e-6:
            continue
        reach = min(radius, a.length * 0.48, b.length * 0.48)
        start, stop = here + a.normalized() * reach, here + b.normalized() * reach
        for k in range(steps + 1):
            t = k / steps
            made.append(tuple(start.lerp(here, t).lerp(here.lerp(stop, t), t)))
    return made


def keep(name, bm, material, sharp=32):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.shade_smooth()
    mesh.set_sharp_from_angle(angle=radians(sharp))
    made = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(made)
    made.data.materials.append(material)
    return made


def skin(name, rings, material, closed=False, sharp=32):
    """Rings of points joined one to the next; a ring of one point is a tip."""
    bm = bmesh.new()
    rows = [[bm.verts.new(p) for p in ring] for ring in rings]
    for a, b in zip(rows, rows[1:] + (rows[:1] if closed else [])):
        n = max(len(a), len(b))
        if n == 1:
            continue
        for i in range(n):
            j = (i + 1) % n
            corners = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            bm.faces.new(list(dict.fromkeys(corners)))
    return keep(name, bm, material, sharp)


def lathe(name, profile, material, turns=192, closed=False, wave=None, sharp=32):
    """Turned on a lathe around Z. `wave` changes the radius around the way."""
    def ring(r, z):
        if r < 1e-5:
            return [(0, 0, z)]
        return [
            (cos(a) * (r + (wave(a, z) if wave else 0)), sin(a) * (r + (wave(a, z) if wave else 0)), z)
            for a in (2 * pi * i / turns for i in range(turns))
        ]

    return skin(name, [ring(r, z) for r, z in profile], material, closed, sharp)


def knurl(name, radius, low, high, teeth, depth, material):
    """A ring with a grip cut into it, every tooth of it there."""
    def wave(a, z):
        edge = min(1, max(0, min(z - low, high - z) / 0.12))
        return -depth * edge * (1 if (a * teeth / (2 * pi)) % 1 < 0.42 else 0)

    steps = [low, low + 0.06, low + 0.12, high - 0.12, high - 0.06, high]
    return lathe(name, [(radius - depth * 1.4, low)] + [(radius, z) for z in steps] + [(radius - depth * 1.4, high)],
                 material, turns=teeth * 7, wave=wave, sharp=24)


def loop(w, h, r, z=0.0, n=10):
    """A rectangle with round corners, as a ring of points."""
    r = max(0.001, min(r, w / 2, h / 2))
    return [
        (sx * (w / 2 - r) + cos(a) * r, sy * (h / 2 - r) + sin(a) * r, z)
        for sx, sy, start in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 3 * pi / 2))
        for a in (start + pi / 2 * k / n for k in range(n + 1))
    ]


def frame(name, w, h, r, profile, material):
    """A moulding carried round a rectangle: (how far outwards, how high)."""
    return skin(name, [loop(w + 2 * d, h + 2 * d, r + d, z) for d, z in profile], material, closed=True)


def slab(name, w, h, deep, r, material, edge=0.08):
    """A plate with round corners and eased edges, its face at z = 0."""
    profile = rounded([(-1, 0), (0, 0), (0, -deep), (-1, -deep)], edge)
    bm = bmesh.new()
    rows = [[bm.verts.new(p) for p in loop(w + 2 * d, h + 2 * d, r + d, z)] for d, z in profile[1:-1]]
    for a, b in zip(rows, rows[1:]):
        for i in range(len(a)):
            j = (i + 1) % len(a)
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(rows[0])
    bm.faces.new(rows[-1][::-1])
    return keep(name, bm, material)


def ball(name, radius, material, at=(0, 0, 0), detail=5):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=radius)
    made = keep(name, bm, material, sharp=180)
    made.location = at
    return made


def rod(name, points, radius, material, section=None, smooth=True, taper=None):
    """A bent rod. `section` is its cut, for one that is not round."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions, curve.resolution_u, curve.bevel_resolution = "3D", 24, 8
    line = curve.splines.new("BEZIER" if smooth else "POLY")
    spots = line.bezier_points if smooth else line.points
    spots.add(len(points) - 1)
    for i, (spot, p) in enumerate(zip(spots, points)):
        spot.co = p if smooth else (*p, 1)
        if smooth:
            spot.handle_left_type = spot.handle_right_type = "AUTO"
        if taper:
            spot.radius = taper[i]
    if section:
        cut = bpy.data.curves.new(name + " cut", "CURVE")
        cut.dimensions = "2D"
        edge = cut.splines.new("POLY")
        edge.points.add(len(section) - 1)
        for spot, p in zip(edge.points, section):
            spot.co = (p[0], p[1], 0, 1)
        edge.use_cyclic_u = True
        shape = bpy.data.objects.new(name + " cut", cut)
        bpy.context.collection.objects.link(shape)
        shape.hide_render = True
        curve.bevel_mode, curve.bevel_object = "OBJECT", shape
    else:
        curve.bevel_depth = radius
    curve.use_fill_caps = True
    made = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(made)
    made.data.materials.append(material)
    if section:
        bpy.context.view_layer.update()
        solid = bpy.data.meshes.new_from_object(made.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(made)
        solid.shade_smooth()
        solid.set_sharp_from_angle(angle=radians(32))
        made = bpy.data.objects.new(name, solid)
        bpy.context.collection.objects.link(made)
    return made


def words(text, size, material, font="prata-latin", at=(0, 0, 0), turn=(0, 0, 0), deep=0.004):
    curve = bpy.data.curves.new(text, "FONT")
    curve.body, curve.size, curve.extrude = text, size, deep
    curve.align_x, curve.align_y = "CENTER", "CENTER"
    for file in os.listdir(FONTS) if FONTS else []:
        if file.lower().startswith(font.lower()) and file.lower().endswith(".ttf"):
            curve.font = bpy.data.fonts.load(os.path.join(FONTS, file), check_existing=True)
            break
    made = bpy.data.objects.new(text, curve)
    bpy.context.collection.objects.link(made)
    made.location, made.rotation_euler = at, turn
    made.data.materials.append(material)
    return made


def put(things, at=(0, 0, 0), turn=(0, 0, 0)):
    """Moves a finished thing as a whole."""
    bpy.context.view_layer.update()
    move = Matrix.Translation(at) @ Euler([radians(a) for a in turn]).to_matrix().to_4x4()
    for one in things:
        one.matrix_world = move @ one.matrix_world
    return things


# ---------- the studio ----------


def lamp(name, at, to, size, colour, power, only=None, shines=True):
    """A soft lamp. `only` is the picture it is lit for; without it, for all."""
    data = bpy.data.lights.new(name, "AREA")
    data.shape, (data.size, data.size_y) = "RECTANGLE", size
    data.color, data.energy = colour, power
    made = bpy.data.objects.new(name, data)
    made.location = at
    made.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    made.visible_camera, made.visible_glossy = False, shines
    made["only"] = only or ""
    bpy.context.collection.objects.link(made)
    return made


def backdrop(at, to, reach, colour, strength):
    """A glow behind something of glass, seen only through the glass."""
    made, tree, node = shader("Backdrop", Base_Color=(0, 0, 0), Emission_Color=colour)
    where, far = tree.nodes.new("ShaderNodeTexCoord"), tree.nodes.new("ShaderNodeVectorMath")
    far.operation = "LENGTH"
    fade = tree.nodes.new("ShaderNodeMapRange")
    fade.interpolation_type = "SMOOTHSTEP"
    fade.inputs["From Min"].default_value, fade.inputs["From Max"].default_value = 0, reach
    fade.inputs["To Min"].default_value, fade.inputs["To Max"].default_value = strength, 0
    link(tree, where, "Object", far, 0)
    link(tree, far, "Value", fade, "Value")
    link(tree, fade, "Result", node, "Emission Strength")
    card = slab("Backdrop", reach * 2, reach * 2, 0.1, 1, made)
    card.location = at
    card.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("Z", "Y").to_euler()
    card.visible_camera = card.visible_glossy = card.visible_diffuse = card.visible_shadow = False
    return card


def hall(strength=0.05, colour=(0.10, 0.085, 0.09)):
    world = bpy.data.worlds.new("Hall")
    world.use_nodes = True
    back = world.node_tree.nodes["Background"].inputs
    back["Color"].default_value, back["Strength"].default_value = (*colour, 1), strength
    bpy.context.scene.world = world


def floor(rough=0.16):
    """Black lacquer, which gives the thing back upside down and dimmer."""
    made, tree, node = shader("Floor", Base_Color=(0.0055, 0.0045, 0.005), Specular_IOR_Level=0.42)
    link(tree, between(tree, noise(tree, 0.12, 3), rough, rough + 0.03), "Result", node, "Roughness")
    return slab("Floor", 6000, 6000, 1, 1, made)


def camera(at, to, lens=90, blur=None, focus=None, flat=None):
    data = bpy.data.cameras.new("Camera")
    made = bpy.data.objects.new("Camera", data)
    made.location = at
    made.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    data.lens, data.clip_end = lens, 2000
    if flat:
        data.type, data.ortho_scale = "ORTHO", flat
    if blur:
        data.dof.use_dof, data.dof.aperture_fstop = True, blur
        data.dof.focus_distance = (Vector(focus or to) - Vector(at)).length
    bpy.context.collection.objects.link(made)
    bpy.context.scene.camera = made
    return made


def take(name, size, light="", look="AgX - Medium High Contrast"):
    scene = bpy.context.scene
    for one in scene.objects:
        if one.type == "LIGHT":
            one.hide_render = one["only"] not in ("", light)
    scene.render.engine, scene.cycles.device = "CYCLES", "CPU"
    scene.cycles.samples, scene.cycles.use_denoising = SAMPLES, True
    scene.cycles.use_adaptive_sampling, scene.cycles.adaptive_threshold = True, 0.015
    scene.cycles.max_bounces, scene.cycles.transparent_max_bounces = 14, 24
    scene.cycles.transmission_bounces = 14
    scene.cycles.caustics_reflective = scene.cycles.caustics_refractive = False
    scene.cycles.sample_clamp_indirect = 6
    scene.render.threads_mode, scene.render.threads = "FIXED", int(os.environ.get("THREADS", 8))
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = (round(n * SCALE) for n in size)
    scene.view_settings.view_transform, scene.view_settings.look = "AgX", look
    scene.render.image_settings.file_format, scene.render.image_settings.color_mode = "PNG", "RGBA"
    scene.render.filepath = os.path.join(OUT, f"{name}{'-' + light if light else ''}.png")
    bpy.ops.render.render(write_still=True)


def silhouette(name, size):
    """Only what the thing covers, without the floor: see things.mjs."""
    scene = bpy.context.scene
    scene.objects["Floor"].hide_render = True
    global SAMPLES
    many, SAMPLES = SAMPLES, 12
    take(name, size, "shape")
    SAMPLES = many


def spot(point):
    """Where a point of the scene is in the picture, from its top left corner."""
    bpy.context.view_layer.update()
    at = world_to_camera_view(bpy.context.scene, bpy.context.scene.camera, Vector(point))
    return [round(at.x, 5), round(1 - at.y, 5)]


# ---------- the things ----------

# Where the needle stands for each number, as degrees from straight up.
DIAL = ((-20, -47), (-10, -33), (-7, -24), (-5, -15.5), (-3, -4.5), (-2, 2.5), (-1, 10.5), (0, 19.5), (1, 28.5), (2, 37.5), (3, 47))


def meters():
    hall(0.10)
    floor(0.12)
    face, tree, node = shader("Face", Base_Color=(0.060, 0.054, 0.053), Metallic=0.9)
    link(tree, between(tree, noise(tree, 6, 3, (0.15, 30, 1)), 0.26, 0.48), "Result", node, "Roughness")
    bright, ink, red = metal("Bezel", CHAMPAGNE, 0.10, 0.08), shader("Ink", Base_Color=(0.02, 0.014, 0.012))[0], shader("Red", Base_Color=(0.42, 0.018, 0.014))[0]
    dark = shader("Felt", Base_Color=(0.004, 0.004, 0.004), Roughness=0.9)[0]

    # The card is lit from under its lower edge, so it is brightest there.
    card, tree, node = shader("Card", Base_Color=(0.80, 0.69, 0.50), Roughness=0.75)
    at, far, fade = (tree.nodes.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeVectorMath", "ShaderNodeMapRange"))
    far.operation, far.inputs[1].default_value = "DISTANCE", (0, -3.4, 0)
    fade.inputs["From Min"].default_value, fade.inputs["From Max"].default_value = 0.5, 7.6
    fade.inputs["To Min"].default_value, fade.inputs["To Max"].default_value = 1.0, 0.16
    fade.interpolation_type = "SMOOTHSTEP"
    link(tree, at, "Object", far, 0)
    link(tree, far, "Value", fade, "Value")
    power = tree.nodes.new("ShaderNodeMath")
    power.operation, power.name = "MULTIPLY", "Lamp"
    link(tree, fade, "Result", power, 0)
    link(tree, power, "Value", node, "Emission Strength")
    node.inputs["Emission Color"].default_value = (1.0, 0.50, 0.17, 1)

    body = [slab("Body", 25, 11.6, 9, 0.5, lacquer(), 0.18), slab("Plate", 24.2, 10.8, 0.3, 0.3, face, 0.05)]
    body[1].location.z = 0.22
    pivots = []
    for x in (-5.9, 5.9):
        one = [
            frame("Bezel", 10.0, 7.4, 0.5, rounded([(0, -0.3), (0, 0.62), (0.16, 0.74), (0.62, 0.5), (0.62, -0.3)], 0.09, closed=True), bright),
            frame("Well", 9.7, 7.1, 0.4, [(0, -0.5), (0, 0.5), (0.3, 0.5), (0.3, -0.5)], dark),
            slab("Card", 10, 7.4, 0.1, 0.4, card),
            slab("Glass", 10.1, 7.5, 0.02, 0.5, pane("Glass", strength=0.8), 0.005),
        ]
        one[2].location.z, one[3].location.z = -0.16, 0.5
        pivot, radius = (0, -3.3), 5.35
        for start, stop, much, paint in ((-47, 19.5, 0.035, ink), (19.5, 47, 0.10, red)):
            line = [(pivot[0] + sin(radians(a)) * radius, pivot[1] + cos(radians(a)) * radius, -0.15) for a in (start + (stop - start) * k / 40 for k in range(41))]
            one.append(rod("Arc", line, 0, paint, section=[(-much / 2, -0.005), (much / 2, -0.005), (much / 2, 0.005), (-much / 2, 0.005)], smooth=False))
        for value, angle in DIAL:
            a, paint = radians(angle), red if value > 0 else ink
            ends = [(pivot[0] + sin(a) * r, pivot[1] + cos(a) * r, -0.15) for r in (radius, radius + 0.34)]
            one.append(rod("Mark", ends, 0.022, paint, smooth=False))
            one.append(words(str(abs(value)), 0.50, paint, "golos-latin", (pivot[0] + sin(a) * (radius + 0.70), pivot[1] + cos(a) * (radius + 0.70), -0.15), (0, 0, -a), 0.002))
        one.append(words("VU", 0.95, ink, "prata-latin", (0, -0.35, -0.15), deep=0.002))
        hub = lathe("Hub", rounded([(0, 0.34), (1.5, 0.34), (1.62, 0), (1.62, -0.1)], 0.1), lacquer("Hub", rough=0.3), 96)
        hub.location = (pivot[0], pivot[1] - 0.35, -0.1)
        one.append(hub)
        put(one, (x, 0.15, 0.50))
        pivots.append((x + pivot[0], 0.15 + pivot[1], 0.50 + 0.1))
        body += one
    for x in (-11.75, 0, 11.75):
        for y in (-4.9, 4.9):
            screw = lathe("Screw", rounded([(0, 0.11), (0.2, 0.11), (0.26, 0.02), (0.26, 0)], 0.03), bright, 48)
            slot = slab("Slot", 0.42, 0.05, 0.05, 0.01, dark, 0.004)
            slot.location.z, slot.rotation_euler.z = 0.113, 0.6 + x + y
            body += put([screw, slot], (x, y, 0.24))

    # Standing up, and turned a little to one side.
    turn = (90, 0, 24)
    put(body, (0, 0, 5.8), turn)
    eye = camera((6, -98, 19), (0.6, 0, 5.2), 118)
    lamp("Key", (-46, -40, 52), (0, 0, 4), (44, 34), WARM, 52000)
    lamp("Edge", (52, 6, 20), (4, 0, 6), (8, 46), PALE, 16000)
    lamp("Over", (4, -4, 48), (0, 0, 6), (54, 16), PALE, 22000)
    lamp("Front", (30, -90, 60), (0, 0, 5), (50, 14), PALE, 9000)
    lamp("Glow", (0, -26, 1.5), (0, 0, 4), (20, 3), (1, 0.6, 0.28), 900, "on", shines=False)
    for light, much in (("off", 0.10), ("on", 1.9)):
        power.inputs[1].default_value = much
        take("meters", (1400, 820), light)
    silhouette("meters", (1400, 820))

    # How the page has to lean a needle so that it lies in this dial.
    move = Matrix.Translation((0, 0, 5.8)) @ Euler([radians(a) for a in turn]).to_matrix().to_4x4()
    found = []
    for p in pivots:
        here, right, up = (Vector(spot(move @ (Vector(p) + Vector(d)))) for d in ((0, 0, 0), (1, 0, 0), (0, 1, 0)))
        found.append({"at": list(here), "right": list(right - here), "up": list(up - here)})
    with open(os.path.join(OUT, "meters.json"), "w") as file:
        json.dump(found, file)


def lens():
    hall(0.05)
    floor()
    black, tree, node = shader("Anodised", Base_Color=(0.012, 0.0115, 0.012), Metallic=0.4)
    link(tree, between(tree, noise(tree, 40, 2), 0.34, 0.44), "Result", node, "Roughness")
    grip = shader("Grip", Base_Color=(0.010, 0.0095, 0.010), Roughness=0.42)[0]
    bright, white, felt = metal("Ring", CHAMPAGNE, 0.12), shader("White", Base_Color=(0.78, 0.74, 0.68))[0], shader("Felt", Base_Color=(0.003, 0.003, 0.003), Roughness=0.85)[0]
    steel = metal("Mount", STEEL, 0.18)

    parts = [
        lathe("Mount", rounded([(2.4, 0), (3.1, 0), (3.1, 0.5), (3.3, 0.5), (3.3, 0.9)], 0.05), steel),
        lathe("Base", rounded([(3.2, 0.8), (3.75, 0.8), (3.75, 1.5), (3.6, 1.6)], 0.07), black),
        knurl("Stops", 3.85, 1.6, 2.5, 60, 0.11, grip),
        lathe("Scale", rounded([(3.6, 2.5), (3.82, 2.5), (3.82, 3.5), (3.6, 3.5)], 0.05), black),
        lathe("Line", rounded([(3.5, 3.5), (3.88, 3.5), (3.88, 3.66), (3.5, 3.66)], 0.03), bright),
        lathe("Distance", rounded([(3.6, 3.66), (3.95, 3.66), (4.12, 4.1), (4.12, 5.1), (3.9, 5.1)], 0.06), black),
        knurl("Focus", 4.28, 5.12, 7.6, 84, 0.13, grip),
        lathe("Front", rounded([(3.9, 7.6), (4.16, 7.6), (4.16, 8.5), (4.22, 8.6), (4.22, 9.5), (3.98, 9.5), (3.98, 8.9)], 0.05), black),
        lathe("Name", rounded([(3.98, 8.95), (3.15, 8.62), (3.1, 8.2)], 0.05), black),
        lathe("Inside", [(3.1, 8.3), (2.9, 7.2), (2.9, 7.0), (2.6, 6.9), (2.55, 6.0), (2.3, 5.95), (2.2, 4.8), (2.05, 4.75), (2.0, 3.2), (0, 3.2)], felt),
        lathe("Gold", rounded([(3.12, 8.28), (3.12, 8.5), (3.02, 8.5), (2.98, 8.2)], 0.03), bright),
    ]
    # Filter thread: fine rings inside the front edge.
    for k in range(7):
        parts.append(lathe("Thread", [(3.98, 8.95 + k * 0.07), (3.93, 8.985 + k * 0.07), (3.98, 9.02 + k * 0.07)], black))
    for text, angle in zip("16 11 8 5.6 4 2.8 2 1.4".split(), range(-63, 64, 18)):
        parts.append(on_ring(text, 0.52, 3.83, 3.0, angle, white))
    for text, angle in zip("∞ 10 5 3 2 1.5 1 0.7".split(), range(-70, 71, 20)):
        parts.append(on_ring(text, 0.52, 4.13, 4.6, angle, white if text != "∞" else bright))
    for k, letter in enumerate("GEORGI PEEV  ·  1:1.4  ·  50 mm  ·  "):
        a = radians(90 + 46 - k * 10.0)
        parts.append(words(letter, 0.42, white, "golos-latin", (cos(a) * 3.56, sin(a) * 3.56, 8.80), (0, 0, a - pi / 2), 0.004))

    # The iris, nine blades of it, half closed.
    blade = metal("Blade", (0.16, 0.15, 0.15), 0.32, 0.1)
    for k in range(9):
        bm = bmesh.new()
        outline = [(1.05 + 1.9 * (1 - cos(t)) * 0.55, -2.1 + 4.2 * t / pi) for t in (pi * i / 24 for i in range(25))] + [(2.3, 2.1), (2.3, -2.1)]
        bm.faces.new([bm.verts.new((x, y, 0)) for x, y in outline])
        one = keep("Blade", bm, blade)
        one.rotation_euler, one.location = (0, radians(3.2), 2 * pi * k / 9), (0, 0, 5.3 + k * 0.006)
        parts.append(one)

    # Three pieces of coated glass. Each gives a lamp back in a colour of its own.
    for z, r, bulge, tint, much in ((8.05, 3.05, 0.62, (0.62, 0.42, 1.0), 2.6), (7.1, 2.75, -0.5, (0.30, 0.86, 0.80), 2.4), (6.1, 2.4, 0.55, (1.0, 0.66, 0.34), 2.0)):
        cap = [(r * sin(pi / 2 * k / 40), z + bulge * cos(pi / 2 * k / 40)) for k in range(41)]
        parts.append(lathe("Glass", cap, pane("Coating", tint, much), sharp=180))

    put(parts, (0.4, 1.5, 4.26), (90, 0, -36))
    camera((-3.4, -66, 14), (-1.3, -2.0, 4.0), 118, 7, (-4.5, -5.5, 4.3))
    lamp("Fill", (-20, -60, 46), (0, 0, 4), (44, 22), PALE, 6400)
    lamp("Back", (20, 46, 30), (0, 0, 5), (50, 8), PALE, 5200)
    lamp("Left", (-46, -34, 30), (0, 0, 4), (16, 34), WARM, 15000, "left")
    lamp("Right", (34, -52, 26), (0, 0, 4), (16, 34), WARM, 15000, "right")
    lamp("Top", (-6, -14, 46), (0, 0, 4), (30, 12), PALE, 9000)
    lamp("Front glass", (-58, -50, 10), (0, 0, 4), (8, 26), WARM, 9000, "right")
    for light in ("left", "right"):
        take("lens", (1300, 900), light)
    silhouette("lens", (1300, 900))


def on_ring(text, size, radius, z, angle, paint):
    """Engraved on the side of something round, read from in front."""
    a = radians(angle - 90 + 36)
    made = words(text, size, paint, "golos-latin", deep=0.012)
    made.matrix_world = Matrix.Translation((cos(a) * radius, sin(a) * radius, z)) @ Matrix.Rotation(a + pi / 2, 4, "Z") @ Matrix.Rotation(pi / 2, 4, "X")
    bpy.context.view_layer.update()
    return made


def horn():
    hall(0.06)
    floor()
    brass, dark = metal("Brass", BRASS, 0.12, 0.05), metal("Old brass", (0.62, 0.45, 0.25), 0.20, 0.06)
    steps = [k / 60 for k in range(61)]
    flare = [(1.05 + 1.9 * t + 4.6 * t**5.5, 30 * t) for t in steps]
    satin = metal("Satin", BRASS, 0.30, 0.05)
    parts = [
        lathe("Bell", flare, brass, sharp=50),
        lathe("Inside", [(r - 0.09, z) for r, z in flare], satin, sharp=50),
        lathe("Rim", [(7.5 + 0.17 * cos(a), 30 + 0.17 * sin(a)) for a in (2 * pi * k / 24 for k in range(24))], brass, closed=True),
        lathe("Mouth", rounded([(0.8, 0.6), (1.1, 0.6), (1.2, 0), (1.9, -0.9), (2.1, -1.0), (2.1, -1.25), (1.8, -1.25), (0.9, -0.2)], 0.1), dark),
    ]
    for z in (3.0, 3.5, 13.5, 14.0, 24.4):
        t = z / 30
        r = 1.05 + 1.9 * t + 4.6 * t**5.5
        parts.append(lathe("Band", rounded([(r - 0.05, z - 0.14), (r + 0.1, z - 0.14), (r + 0.1, z + 0.14), (r - 0.05, z + 0.14)], 0.06), dark))
    strap = [(-0.45, -0.07), (0.45, -0.07), (0.5, 0), (0.45, 0.07), (-0.45, 0.07), (-0.5, 0)]
    parts.append(rod("Handle", [(0, 1.5, 6.0), (0, 3.6, 7.4), (0, 4.2, 10.5), (0, 3.9, 13.6), (0, 2.3, 15.4)], 0, dark, section=strap))
    put(parts, (9.5, 9, 2.02), (80.2, 0, -47))
    camera((-7, -92, 25), (-1.6, 0, 5.4), 92, 9, (-9, -8, 7))
    lamp("Fill", (-10, -70, 50), (0, 0, 4), (50, 20), PALE, 5200)
    lamp("Back", (34, 50, 34), (4, 0, 5), (60, 8), PALE, 6500)
    lamp("Left", (-58, -20, 42), (-4, 0, 6), (18, 44), WARM, 26000, "left")
    lamp("Right", (30, -56, 40), (0, 0, 6), (18, 44), WARM, 30000, "right")
    lamp("Into", (-64, -62, 16), (-8, -8, 7), (10, 30), WARM, 12000, "right")
    for light in ("left", "right"):
        take("horn", (1400, 820), light)
    silhouette("horn", (1400, 820))


def flutes():
    hall(0.05)
    floor(0.10)
    glass = shader("Crystal", Base_Color=(1, 1, 1), Roughness=0.0, IOR=1.52, Transmission_Weight=1.0)[0]
    wine, tree, node = shader("Wine", Base_Color=(1.0, 0.86, 0.56), Roughness=0.0, IOR=1.34, Transmission_Weight=1.0, Emission_Color=(1.0, 0.60, 0.20), Emission_Strength=0.045)
    air = shader("Air", Base_Color=(1, 1, 1), Roughness=0.0, IOR=0.75, Transmission_Weight=1.0)[0]
    outer = [(0, 0), (3.1, 0), (3.2, 0.06), (3.1, 0.14), (1.4, 0.34), (0.5, 0.7), (0.33, 1.6), (0.30, 4.5), (0.33, 7.2), (0.55, 8.1), (1.15, 9.3), (1.95, 11.6), (2.42, 14.4), (2.52, 16.6), (2.40, 19.4), (2.18, 22.0)]
    inner = [(2.10, 22.0), (2.32, 19.4), (2.43, 16.6), (2.33, 14.4), (1.85, 11.7), (1.0, 9.5), (0.35, 8.7), (0, 8.55)]
    full = 18.9

    def bend(points, n=10):
        """A smooth line through the points (Catmull-Rom)."""
        made = []
        for i in range(len(points) - 1):
            a, b, c, d = (Vector(points[min(max(j, 0), len(points) - 1)]) for j in (i - 1, i, i + 1, i + 2))
            for k in range(n):
                t = k / n
                made.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3)))
        return made + [points[-1]]

    def one(at, turn, seed):
        cup, hollow = bend(outer[2:]), bend(inner)
        shell = [(0, 0), (3.1, 0), (3.17, 0.02)] + cup + hollow
        # The wine reaches a hair into the glass, so that no air is between them.
        line = [(max(0, r + (0.012 if r > 0.02 else 0)), z) for r, z in reversed(hollow) if z <= full]
        level = line[-1][0]
        drink = line + [(level, full + 0.05), (level - 0.10, full), (level * 0.6, full - 0.02), (0, full - 0.02)]
        made = [lathe("Flute", shell, glass, 224, sharp=70), lathe("Drink", drink, wine, 224, sharp=50)]
        # Foam along the edge, and a few threads of bubbles caught on their way.
        import random
        dice = random.Random(seed)
        for _ in range(150):
            a, r = dice.uniform(0, 2 * pi), level - abs(dice.gauss(0.10, 0.07))
            made.append(ball("Foam", dice.uniform(0.02, 0.06), air, (cos(a) * r, sin(a) * r, full - 0.02), 2))
        for _ in range(5):
            x, y = dice.uniform(-0.8, 0.8), dice.uniform(-0.8, 0.8)
            for k in range(13):
                z = 9.8 + k * 0.68 + dice.uniform(-0.1, 0.1)
                made.append(ball("Bubble", 0.022 + k * 0.0032, air, (x * (0.35 + k * 0.05), y * (0.35 + k * 0.05), z), 2))
        return put(made, at, turn)

    one((-3.3, 0.8, 0), (0, 0, 0), 4)
    one((3.1, -1.2, 0), (0, 0, 40), 9)
    camera((0, -98, 42), (0, 0, 10.4), 106, 9, (0, -1, 14))
    # Glass shows by its edges: two tall lamps behind it and a little to the sides.
    lamp("Back left", (-34, 30, 20), (0, 0, 12), (7, 50), WARM, 9000, "left")
    lamp("Back right", (36, 26, 20), (0, 0, 12), (7, 50), PALE, 3600, "left")
    lamp("Back right 2", (36, 26, 20), (0, 0, 12), (7, 50), WARM, 9000, "right")
    lamp("Back left 2", (-34, 30, 20), (0, 0, 12), (7, 50), PALE, 3600, "right")
    backdrop((0, 60, -14), (0, 0, 12), 34, (1, 0.60, 0.25), 0.55)
    lamp("Front", (-18, -60, 44), (0, 0, 10), (8, 26), PALE, 2600)
    for light in ("left",):
        take("flutes", (900, 1200), light)
    silhouette("flutes", (900, 1200))
    with open(os.path.join(OUT, "flutes.json"), "w") as file:
        json.dump([{"bottom": spot((x, y, 9.0)), "top": spot((x, y, full)), "left": spot((x - 2.2, y, 15)), "right": spot((x + 2.2, y, 15))} for x, y in ((-3.3, 0.8), (3.1, -1.2))], file)


def opera():
    hall(0.06)
    floor()
    brass = metal("Brass", BRASS, 0.11, 0.12)
    shell, tree, node = shader("Pearl", Roughness=0.16, Coat_Weight=1.0, Coat_Roughness=0.03, Specular_IOR_Level=0.8)
    veins = noise(tree, 0.55, 5, (1, 1, 2.6))
    veins.inputs["Distortion"].default_value = 2.4
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    for where, colour in ((0.30, (0.62, 0.56, 0.60)), (0.42, (0.86, 0.80, 0.74)), (0.50, (0.66, 0.78, 0.76)), (0.58, (0.90, 0.82, 0.80)), (0.70, (0.80, 0.68, 0.72))):
        stop = ramp.color_ramp.elements.new(where)
        stop.color = (*colour, 1)
    link(tree, veins, "Fac", ramp, "Fac")
    link(tree, ramp, "Color", node, "Base Color")
    black = shader("Inside", Base_Color=(0.004, 0.004, 0.004), Roughness=0.7)[0]

    parts = []
    for side in (-1, 1):
        tube = [
            lathe("Front", rounded([(1.85, 0.4), (1.95, 0.0), (2.18, 0.0), (2.26, 0.2), (2.22, 0.6), (2.06, 0.74)], 0.07), brass),
            lathe("Body", [(2.04 - 0.62 * t + 0.10 * sin(pi * t), 0.7 + 4.5 * t) for t in (k / 30 for k in range(31))], shell),
            lathe("Collar", rounded([(1.40, 5.15), (1.55, 5.15), (1.60, 5.35), (1.50, 5.55), (1.22, 5.6), (1.22, 6.5)], 0.06), brass),
            lathe("Eye", rounded([(1.22, 6.4), (1.44, 6.4), (1.66, 6.75), (1.70, 7.0), (1.58, 7.15), (0.95, 6.95), (0.9, 6.7)], 0.07), brass),
            lathe("Inside", [(1.9, 0.35), (1.7, 1.2), (1.3, 5.0), (0, 5.0)], black),
            lathe("Glass", [(1.88 * sin(pi / 2 * k / 30), 0.42 - 0.30 * cos(pi / 2 * k / 30)) for k in range(31)], pane("Coating", (0.66, 0.60, 1.0), 2.4), sharp=180),
        ]
        for k in range(9):
            z = 0.95 + k * 0.5
            if k in (0, 8):
                r = 2.04 - 0.62 * ((z - 0.7) / 4.5) + 0.10 * sin(pi * (z - 0.7) / 4.5)
                tube.append(lathe("Band", rounded([(r - 0.03, z - 0.09), (r + 0.06, z - 0.09), (r + 0.06, z + 0.09), (r - 0.03, z + 0.09)], 0.04), brass))
        parts += put(tube, (side * 2.55, 0, 0))
    for z, much in ((1.5, 0.34), (5.35, 0.28)):
        bridge = rod("Bridge", [(-2.4, 0, z), (-0.9, 0.38, z), (0, 0.46, z), (0.9, 0.38, z), (2.4, 0, z)], much * 0.55, brass, taper=[1.5, 1, 1.25, 1, 1.5])
        parts.append(bridge)
    parts += [
        lathe("Post", rounded([(0.0, 1.2), (0.3, 1.2), (0.3, 6.1), (0, 6.1)], 0.05), brass, 64),
        knurl("Wheel", 0.72, 3.1, 3.95, 34, 0.08, brass),
        lathe("Cap", rounded([(0, 6.35), (0.34, 6.35), (0.42, 6.1), (0.34, 5.9)], 0.06), brass, 64),
    ]
    for one in parts[-3:]:
        one.location.y += 0.46
    put(parts, (1.2, 2.6, 2.26), (90, 0, -30))
    camera((-4, -58, 19), (-0.5, -0.6, 1.9), 112, 8, (-2, -2, 2.5))
    lamp("Fill", (-6, -50, 40), (0, 0, 2), (36, 16), PALE, 2600)
    lamp("Back", (18, 34, 54), (0, 0, 2), (44, 7), PALE, 5200)
    lamp("Left", (-40, -14, 28), (0, 0, 2), (12, 30), WARM, 11000, "left")
    lamp("Right", (24, -38, 28), (0, 0, 2), (12, 30), WARM, 11000, "right")
    for light in ("left", "right"):
        take("opera", (1300, 860), light)
    silhouette("opera", (1300, 860))


def key():
    hall(0.06)
    floor()
    brass = metal("Brass", (0.80, 0.62, 0.38), 0.15, 0.06, 0.25)
    parts = []
    for a in (90, 210, 330):
        x, y = cos(radians(a)) * 1.12, sin(radians(a)) * 1.12
        ring = lathe("Bow", [(0.92 + 0.27 * cos(t), 0.24 * sin(t)) for t in (2 * pi * k / 28 for k in range(28))], brass, 128, closed=True)
        ring.location = (x, y, 0)
        parts.append(ring)
    parts.append(ball("Heart", 0.36, brass))
    shaft = lathe("Shaft", rounded([(0, 0), (0.44, 0), (0.62, 0.22), (0.62, 0.42), (0.44, 0.62), (0.52, 0.85), (0.34, 1.05), (0.30, 4.2), (0.42, 4.35), (0.42, 4.6), (0.30, 4.75), (0.30, 8.9), (0.38, 9.0), (0.38, 9.25), (0.22, 9.5), (0, 9.5)], 0.06), brass, 96)
    parts += put([shaft], (0, -1.55, 0), (90, 0, 0))
    bit = slab("Bit", 2.0, 2.1, 0.34, 0.06, brass, 0.05)
    bit.location = (1.15, -8.9, 0.17)
    for x, y, w, h in ((1.9, -8.45, 0.9, 0.24), (1.9, -9.35, 0.9, 0.24), (1.15, -8.9, 0.34, 0.34)):
        cut = slab("Cut", w, h, 1, 0.04, brass, 0.01)
        cut.location = (x, y, 0.5)
        take_away = bit.modifiers.new("Cut", "BOOLEAN")
        take_away.operation, take_away.object, take_away.solver = "DIFFERENCE", cut, "EXACT"
        cut.hide_render = True
    parts.append(bit)
    put(parts, (-2.6, 2.6, 0.30), (0, -4, 52))
    camera((-6, -46, 30), (0.5, 0.1, 0), 126, 8, (-1, 0, 0.3))
    lamp("Fill", (0, -40, 40), (0, 0, 0), (34, 16), PALE, 4200)
    lamp("Back", (14, 30, 40), (0, 0, 0), (40, 7), PALE, 3800)
    lamp("Left", (-32, 4, 22), (0, 0, 0), (10, 24), WARM, 7800, "left")
    lamp("Right", (26, -18, 24), (0, 0, 0), (10, 24), WARM, 7800, "right")
    for light in ("left", "right"):
        take("key", (1200, 800), light)
    silhouette("key", (1200, 800))


def mirror():
    """Seen straight from the front: the opening is where the photograph goes."""
    hall(0.10)
    wood, tree, node = shader("Ebony", Roughness=0.16, Coat_Weight=1.0, Coat_Roughness=0.05)
    grain = noise(tree, 1.1, 9, (1, 0.12, 1))
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.36, 0.68
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (0.010, 0.006, 0.005, 1), (0.060, 0.026, 0.018, 1)
    link(tree, grain, "Fac", ramp, "Fac")
    link(tree, ramp, "Color", node, "Base Color")
    gold = metal("Gold", CHAMPAGNE, 0.12, 0.1)
    W, H, BAND = 22.0, 24.0, 4.4
    frame("Wood", W, H, 1.0, rounded([(0, 0), (0, 1.0), (0.5, 1.25), (3.7, 1.25), (4.25, 0.8), (4.4, 0)], 0.16, closed=True), wood)
    frame("Bead", W, H, 1.0, rounded([(-0.12, 0.3), (-0.12, 1.12), (0.28, 1.4), (0.46, 1.1), (0.46, 0.3)], 0.12, closed=True), gold)
    frame("Edge", W + 8.3, H + 8.3, 5.15, rounded([(-0.14, 0), (-0.14, 0.98), (0.06, 1.0), (0.14, 0.8), (0.14, 0)], 0.06, closed=True), gold)

    # Ten bulbs, evenly along an arch: up one side, over the top and down.
    x, y, r = W / 2 + BAND / 2, H / 2 + BAND / 2, 3.2
    path = [(-x, -H / 2 + 1.2)] + [(-x + r - cos(a) * r, y - r + sin(a) * r) for a in (pi / 2 * k / 12 for k in range(13))]
    path += [(-px, py) for px, py in reversed(path)]
    lengths = [0]
    for a, b in zip(path, path[1:]):
        lengths.append(lengths[-1] + (Vector(b) - Vector(a)).length)
    spots = []
    for k in range(10):
        want = lengths[-1] * k / 9
        i = max(1, next((j for j, n in enumerate(lengths) if n >= want - 1e-6), len(path) - 1))
        t = (want - lengths[i - 1]) / (lengths[i] - lengths[i - 1])
        spots.append(tuple(Vector(path[i - 1]).lerp(Vector(path[i]), t)))
    milk, _, bulb = shader("Bulb", Base_Color=(0.86, 0.80, 0.72), Roughness=0.06, Coat_Weight=1.0, Emission_Color=(1.0, 0.56, 0.24))
    tree = milk.node_tree
    facing, warm = tree.nodes.new("ShaderNodeLayerWeight"), tree.nodes.new("ShaderNodeMath")
    facing.inputs["Blend"].default_value = 0.5
    shade = tree.nodes.new("ShaderNodeMapRange")
    shade.inputs["To Min"].default_value, shade.inputs["To Max"].default_value = 1.0, 0.05
    warm.operation = "MULTIPLY"
    link(tree, facing, "Facing", shade, "Value")
    link(tree, shade, "Result", warm, 0)
    link(tree, warm, "Value", bulb, "Emission Strength")
    for px, py in spots:
        lathe("Socket", rounded([(0, 1.2), (1.2, 1.2), (1.28, 1.5), (1.02, 1.9), (0.9, 2.1), (0, 2.1)], 0.1), gold, 96).location = (px, py, 0)
        ball("Bulb", 1.28, milk, (px, py, 3.1))
    camera((0, 0, 100), (0, 0, 0), flat=34)
    lamp("Key", (-30, 46, 60), (0, 0, 0), (40, 16), PALE, 30000)
    lamp("Side", (52, -10, 34), (0, 0, 0), (8, 50), WARM, 7000)
    # The camera looks along Z, so the longer side of the picture is its height.
    for light, much in (("off", 0.0), ("on", 5.0)):
        warm.inputs[1].default_value = much
        take("mirror", (1100, 1160), light)
    with open(os.path.join(OUT, "mirror.json"), "w") as file:
        json.dump({"bulbs": [spot((px, py, 3.1)) for px, py in spots], "glass": [spot((-W / 2, H / 2, 0)), spot((W / 2, -H / 2, 0))]}, file)


def paper(reach):
    """A sheet that is not in the picture, only the shadows on it are."""
    hall(0.30, (1.0, 0.96, 0.90))
    sheet = slab("Sheet", 300, 300, 1, 1, shader("Sheet", Base_Color=(0.9, 0.84, 0.75))[0])
    sheet.is_shadow_catcher = True
    camera((0, 0, 100), (0, 0, 0), flat=reach)
    lamp("Window", (-44, 34, 52), (0, 0, 0), (16, 16), (1, 0.95, 0.86), 42000)
    lamp("Sky", (30, -30, 60), (0, 0, 0), (40, 40), PALE, 5200)
    return sheet


def fork():
    paper(17)
    steel = metal("Steel", (0.70, 0.70, 0.71), 0.14, 0.12, 0.5)
    arm = [(p[0], p[1]) for p in loop(0.46, 0.56, 0.07, n=4)]
    bow = [(-0.92, 6.6, 0), (-0.92, 3, 0), (-0.92, 0.2, 0)] + [(cos(a) * 0.92, 0.2 + sin(a) * 0.92, 0) for a in (pi + pi * k / 12 for k in range(1, 12))] + [(0.92, 0.2, 0), (0.92, 3, 0), (0.92, 6.6, 0)]
    parts = [rod("Tines", bow, 0, steel, section=arm)]
    stem = lathe("Stem", rounded([(0, 0.2), (0.34, 0.2), (0.30, 0.8), (0.24, 4.3), (0.40, 4.55), (0.46, 4.9), (0.40, 5.25), (0, 5.4)], 0.08), steel, 64)
    parts += put([stem], (0, -0.62, 0), (90, 0, 0))
    parts.append(words("A 440", 0.40, shader("Engraved", Base_Color=(0.05, 0.05, 0.05))[0], "golos-latin", (0.0, -3.0, 0.27), (0, 0, pi / 2), 0.001))
    put(parts, (0.6, -0.4, 0.3), (0, 0, -38))
    take("fork", (900, 900))


def picks():
    paper(13)
    shell, tree, node = shader("Tortoiseshell", Roughness=0.10, Coat_Weight=1.0)
    spots = noise(tree, 0.9, 4)
    spots.inputs["Distortion"].default_value = 1.2
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.44, 0.60
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (0.030, 0.008, 0.004, 1), (0.36, 0.13, 0.025, 1)
    link(tree, spots, "Fac", ramp, "Fac")
    link(tree, ramp, "Color", node, "Base Color")
    black = shader("Black", Base_Color=(0.010, 0.009, 0.010), Roughness=0.28)[0]
    pearl = shader("Pearl", Base_Color=(0.92, 0.88, 0.82), Roughness=0.14, Coat_Weight=1.0)[0]
    gold = metal("Print", CHAMPAGNE, 0.2)

    def one(material, at, turn, tip, letters=None):
        outline = []
        for k in range(160):
            a = 2 * pi * k / 160
            r = 1.34 + 0.20 * cos(3 * a) + 0.035 * cos(6 * a)
            outline.append((cos(a) * r * 1.06, sin(a) * r))
        rings = [[(px * (1 - inset), py * (1 - inset), z) for px, py in outline] for inset, z in ((0.10, 0.0), (0.03, 0.012), (0.0, 0.045), (0.03, 0.078), (0.10, 0.09))]
        rings = [[(0, 0, 0)]] + rings + [[(0, 0, 0.092)]]
        made = [skin("Pick", rings, material, sharp=60)]
        if letters:
            made.append(words(letters, 0.80, gold, "prata-cyrillic", (-0.1, 0, 0.096), (0, 0, pi / 2), 0.004))
        return put(made, at, (tip, 0, turn))

    one(shell, (-2.0, 1.5, 0.02), 128, 0)
    one(pearl, (1.9, -1.7, 0.02), 12, 0)
    one(black, (0.35, 0.55, 0.16), 250, 2.2, "ГП")
    take("picks", (900, 900))


def baton():
    paper(30)
    white = shader("Painted", Base_Color=(0.80, 0.76, 0.69), Roughness=0.34)[0]
    wood, tree, node = shader("Rosewood", Roughness=0.22, Coat_Weight=0.8)
    grain = noise(tree, 1.6, 8, (3, 3, 0.25))
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.38, 0.66
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (0.030, 0.008, 0.005, 1), (0.20, 0.062, 0.030, 1)
    link(tree, grain, "Fac", ramp, "Fac")
    link(tree, ramp, "Color", node, "Base Color")
    parts = [
        lathe("Shaft", [(0, 29), (0.07, 28.9), (0.22, 5.0), (0.24, 4.0)], white, 48),
        lathe("Handle", [(0, 0), (0.34, 0.03), (0.72, 0.35), (0.86, 1.0), (0.74, 1.9), (0.48, 2.9), (0.36, 3.9), (0.33, 4.5), (0.26, 4.62), (0, 4.62)], wood, 96, sharp=70),
        lathe("Ring", rounded([(0.2, 4.55), (0.37, 4.55), (0.37, 4.75), (0.2, 4.75)], 0.04), metal("Ring", CHAMPAGNE, 0.12), 64),
    ]
    put(parts, (-10.2, -10.2, 0.86), (91.2, 0, 135))
    take("baton", (1000, 1000))


def pen():
    paper(17)
    put(fountain_pen(), (-4.7, -4.7, 0.74), (90.5, 0, 135))
    take("pen", (900, 900))


def quill():
    """The same pen on the desk, for the admin."""
    hall(0.06)
    floor()
    put(fountain_pen(), (-5.0, 2.6, 0.74), (90.5, 0, 62))
    camera((-5, -46, 27), (0.6, -0.2, 0.4), 104, 8, (-1, 0, 0.7))
    lamp("Fill", (0, -40, 44), (0, 0, 0), (46, 26), PALE, 9000)
    lamp("Back", (10, 32, 58), (0, 0, 0), (56, 24), PALE, 24000)
    lamp("Left", (-34, 2, 24), (0, 0, 0), (10, 26), WARM, 9000, "left")
    lamp("Right", (30, -14, 26), (0, 0, 0), (10, 26), WARM, 9000, "right")
    for light in ("left", "right"):
        take("quill", (1200, 800), light)
    silhouette("quill", (1200, 800))


def fountain_pen():
    black, gold = lacquer("Resin", (0.008, 0.006, 0.007), 0.05), metal("Gold", CHAMPAGNE, 0.10)
    parts = [
        lathe("Barrel", [(0, 0), (0.26, 0.03), (0.42, 0.25), (0.52, 0.9), (0.60, 2.5), (0.63, 6.5)], black, 96, sharp=60),
        lathe("Cap", rounded([(0.60, 6.5), (0.70, 6.5), (0.72, 9.5), (0.66, 12.4), (0.52, 13.1), (0.30, 13.3), (0, 13.34)], 0.12), black, 96, sharp=60),
    ]
    for z, r, tall in ((0.9, 0.53, 0.10), (6.55, 0.715, 0.10), (6.95, 0.725, 0.42), (7.55, 0.73, 0.10), (12.3, 0.675, 0.14)):
        parts.append(lathe("Ring", rounded([(r - 0.1, z), (r + 0.02, z), (r + 0.02, z + tall), (r - 0.1, z + tall)], 0.03), gold, 96))
    strap = [(-0.13, -0.035), (0.13, -0.035), (0.15, 0), (0.13, 0.035), (-0.13, 0.035), (-0.15, 0)]
    parts.append(rod("Clip", [(0, 0.62, 12.35), (0, 0.98, 12.1), (0, 0.96, 10.2), (0, 0.84, 8.5)], 0, gold, section=strap))
    parts.append(ball("Clip end", 0.15, gold, (0, 0.86, 8.45), 4))
    return parts


ALL = {one.__name__: one for one in (meters, lens, horn, flutes, opera, key, mirror, fork, picks, baton, pen, quill)}

for name in os.environ.get("ONLY", ",".join(ALL)).split(","):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ALL[name]()
