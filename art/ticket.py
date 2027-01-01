"""
The ticket on the concerts pages: a sheet of real card, seen from above.

Only the paper is a picture. What is printed on it is ordinary text that the
page lays over it, because every concert has its own. That is why the camera
here looks straight down without perspective: wherever the card curls, a word
still falls exactly where it would have been printed.

The ticket is two pieces that meet at the perforation, so that the page can
tear the stub off. The holes are real holes and the card has a real thickness;
both are what a flat rectangle with a shadow never has.

    blender -b -P art/ticket.py -- <absolute output folder>

Four pieces -- wide-body, wide-stub, tall-body, tall-stub -- each as the WebP
the page uses and as the PNG it was made from. A piece whose PNG is already in
the folder is only packed again; delete the PNG to have it rendered. All four
take about five minutes on six processor threads.

Sizes are in centimetres. Each picture is its piece plus MARGIN on every side,
which is the room its shadow needs: TicketCard.module.css repeats the numbers.
"""

import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0]) if argv else os.getcwd()
SAMPLES = int(os.environ.get("SAMPLES", 64))
SCALE = float(os.environ.get("SCALE", 1.0))
THREADS = int(os.environ.get("THREADS", 6))
ONLY = os.environ.get("ONLY")

MARGIN = 1.6
THICK = 0.042
HOLE = 0.062  # radius of one perforation
STEP = 0.235  # from one hole to the next
NOTCH = 0.34  # the half circles at the two ends of the perforation

# The whole ticket, where it is cut and along which axis, the middle of the
# stamped record with the radius of its label and of its rim, the lamp for the
# foil (how far behind the record, how strong), and pixels per centimetre.
# y grows upwards; the origin is the lower left corner of the whole ticket.
SHAPES = {
    "wide": dict(size=(23.0, 9.6), cut=("x", 15.8), rings=(19.4, 4.8), label=1.62, rim=3.05, foil=(0.30, 3.4), px=100),
    "tall": dict(size=(10.0, 17.0), cut=("y", 5.6), rings=(7.05, 2.8), label=1.16, rim=2.12, foil=(0.36, 1.9), px=90),
}


# -------------------------------------------------------------------- shape


def outline(shape, piece):
    """The edge of one piece, counter-clockwise, every hole and corner in it."""
    w, h = shape["size"]
    axis, at = shape["cut"]
    long = h if axis == "x" else w

    # The perforation, drawn once along its own line: u runs along the cut and
    # v across it, v > 0 being the side this piece is on.
    line = []
    arc = lambda cu, r, a0, a1, n: [(cu + r * math.cos(a), r * math.sin(a)) for a in np.linspace(a0, a1, n)]
    line += arc(0.0, NOTCH, math.pi / 2, 0.0, 14)
    count = int((long - 2 * NOTCH - 0.1) // STEP)
    first = (long - (count - 1) * STEP) / 2
    for i in range(count):
        line += arc(first + i * STEP, HOLE, math.pi, 0.0, 9)
    line += arc(long, NOTCH, math.pi, math.pi / 2, 14)

    r = 0.16
    corner = lambda cx, cy, a: [(cx + r * math.cos(t), cy + r * math.sin(t)) for t in np.linspace(a, a + math.pi / 2, 7)]
    if axis == "x" and piece == "body":
        edge = [(at - v, u) for u, v in line]
        rest = corner(r, h - r, math.pi / 2) + corner(r, r, math.pi)
    elif axis == "x":
        edge = [(at + v, u) for u, v in reversed(line)]
        rest = corner(w - r, r, -math.pi / 2) + corner(w - r, h - r, 0)
    elif piece == "body":  # the body is above the stub
        rest = corner(w - r, h - r, 0) + corner(r, h - r, math.pi / 2)
        edge = [(u, at + v) for u, v in line]
    else:
        edge = [(u, at - v) for u, v in reversed(line)]
        rest = corner(r, r, math.pi) + corner(w - r, r, -math.pi / 2)

    # A straight side needs corners along it as well, or it cannot bend with
    # the rest and the card creases beside it.
    path = edge + rest
    fine = []
    for (ax, ay), (bx, by) in zip(path, path[1:] + path[:1]):
        parts = max(1, math.ceil(math.hypot(bx - ax, by - ay) / 0.25))
        fine += [(ax + (bx - ax) * i / parts, ay + (by - ay) * i / parts) for i in range(parts)]
    return fine


def box(shape, piece):
    w, h = shape["size"]
    axis, at = shape["cut"]
    if axis == "x":
        return (0, 0, at, h) if piece == "body" else (at, 0, w, h)
    return (0, at, w, h) if piece == "body" else (0, 0, w, at)


def lift(shape, x, y):
    """
    How far the card stands off the table. It has been in a pocket: it rises
    towards its free ends, one corner more than the rest, and lies flat along
    the perforation, where both pieces have to agree.
    """
    w, h = shape["size"]
    axis, at = shape["cut"]
    along, across, end = (x, y / h, w) if axis == "x" else (y, x / w, h)
    far = (along - at) / (end - at) if along > at else (at - along) / at
    ease = far * far * (3 - 2 * far)
    z = 0.46 * ease * (0.55 + 0.45 * math.sin(2.3 * across + (0.4 if along > at else 1.9)))
    z += 0.05 * math.sin(x * 0.42 + 0.7) * math.sin(y * 0.55 + 0.3) * ease
    # The dog-eared corner: top left, where a thumb has been.
    reach = math.hypot(x, h - y)
    if reach < 3.4:
        z += 0.36 * (1 - reach / 3.4) ** 2
    return z + 0.03


def card(shape, piece, mat):
    points = [Vector(p) for p in outline(shape, piece)]
    edges = [(i, (i + 1) % len(points)) for i in range(len(points))]
    # A grid of points inside the edge, so that the card has somewhere to bend.
    x0, y0, x1, y1 = box(shape, piece)
    for x in np.arange(x0 + 0.33, x1 - 0.2, 0.25):
        for y in np.arange(y0 + 0.33, y1 - 0.2, 0.25):
            points.append(Vector((x, y)))
    # Triangles that respect every hole. The simpler fills closed some of them.
    found, _, faces, *_ = delaunay_2d_cdt(points, edges, [], 1, 1e-6)

    bm = bmesh.new()
    verts = [bm.verts.new((p.x, p.y, 0)) for p in found]
    for face in faces:
        bm.faces.new([verts[i] for i in face])
    bm.normal_update()
    if bm.faces and next(iter(bm.faces)).normal.z < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)

    mesh = bpy.data.meshes.new(piece)
    uv = bm.loops.layers.uv.new("print")
    w, h = shape["size"]
    for face in bm.faces:
        face.smooth = True
        for loop in face.loops:
            loop[uv].uv = (loop.vert.co.x / w, loop.vert.co.y / h)
    for v in bm.verts:
        v.co.z = lift(shape, v.co.x, v.co.y)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(piece, mesh)
    bpy.context.collection.objects.link(obj)
    thick = obj.modifiers.new("Card", "SOLIDIFY")
    thick.thickness, thick.offset = THICK, -1
    thick.use_even_offset = False
    # A cut edge is sharp. Without this the card is shaded like a cushion.
    split = obj.modifiers.new("Edges", "EDGE_SPLIT")
    split.split_angle = math.radians(38)
    mesh.materials.append(mat)
    return obj


# ------------------------------------------------------------------- printing


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def plates(shape):
    """
    What is printed on every ticket, as two plates: ink and foil.

    A record stamped in foil, and its grooves running on across the card in a
    tint so pale that text can lie over it, the way tickets carry a pattern
    that a photocopier cannot hold.
    """
    w, h = shape["size"]
    px = 190
    x = (np.arange(int(w * px)) + 0.5) / px
    y = (np.arange(int(h * px)) + 0.5) / px
    X, Y = np.meshgrid(x, y)
    cx, cy = shape["rings"]
    r = np.hypot(X - cx, Y - cy)
    soft = 1.1 / px
    label, rim = shape["label"], shape["rim"]

    rings = lambda step, width: 1 - smooth(width / 2 - soft, width / 2 + soft, np.abs((r / step + 0.5) % 1 - 0.5) * step)
    on_disc = smooth(label - soft, label + soft, r) * (1 - smooth(rim - soft, rim + soft, r))
    foil = rings(0.074, 0.040) * on_disc
    for part in (0.30, 0.56, 0.80):  # between the songs
        # Exactly one line left out: half a line would look like a misprint.
        gap = round((label + (rim - label) * part) / 0.074) * 0.074
        foil *= smooth(0.045, 0.052, np.abs(r - gap))
    for at, width in ((label, 0.045), (rim, 0.075)):
        foil = np.maximum(foil, 1 - smooth(width / 2 - soft, width / 2 + soft, np.abs(r - at)))

    far = math.hypot(w, h) * 0.95
    ink = rings(0.196, 0.030) * smooth(rim + 0.12, rim + 0.3, r) * 0.20 * (1 - smooth(rim, far, r)) ** 1.4

    # A double rule round each piece, stopping short of the perforation.
    for piece in ("body", "stub"):
        x0, y0, x1, y1 = box(shape, piece)
        for inset, width, strength in ((0.42, 0.028, 0.85), (0.52, 0.014, 0.6)):
            d = np.minimum.reduce([X - x0 - inset, x1 - inset - X, Y - y0 - inset, y1 - inset - Y])
            ink = np.maximum(ink, (1 - smooth(width / 2 - soft, width / 2 + soft, np.abs(d))) * strength)

    image = bpy.data.images.new("Plates", len(x), len(y), float_buffer=True, is_data=True)
    pixels = np.zeros((len(y), len(x), 4), dtype=np.float32)
    pixels[..., 0], pixels[..., 1], pixels[..., 3] = ink, foil, 1
    image.pixels.foreach_set(pixels.ravel())
    image.pack()
    return image


def stock(shape):
    mat = bpy.data.materials.new("Stock")
    mat.use_nodes = True
    tree, n = mat.node_tree, mat.node_tree.nodes
    link = tree.links.new
    paper = n["Principled BSDF"]

    place = n.new("ShaderNodeTexCoord").outputs["Object"]

    def noise(scale, detail=4.0, rough=0.6, stretch=(1, 1, 1)):
        turn = n.new("ShaderNodeMapping")
        turn.inputs["Scale"].default_value = stretch
        turn.inputs["Rotation"].default_value = (0, 0, 0.5)
        link(place, turn.inputs[0])
        t = n.new("ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = scale
        t.inputs["Detail"].default_value = detail
        t.inputs["Roughness"].default_value = rough
        link(turn.outputs[0], t.inputs["Vector"])
        return t.outputs[0]

    def ranged(value, a, b, c, d):
        m = n.new("ShaderNodeMapRange")
        m.interpolation_type = "SMOOTHSTEP"
        for s, v in zip(m.inputs, (value, a, b, c, d)):
            if isinstance(v, bpy.types.NodeSocket):
                link(v, s)
            else:
                s.default_value = v
        return m.outputs[0]

    def mixed(factor, a, b):
        m = n.new("ShaderNodeMix")
        m.data_type = "RGBA"
        for s, v in ((m.inputs[0], factor), (m.inputs[6], a), (m.inputs[7], b)):
            if isinstance(v, bpy.types.NodeSocket):
                link(v, s)
            else:
                s.default_value = v
        return m.outputs[2]

    def bump(height, distance, strength, under=None):
        b = n.new("ShaderNodeBump")
        b.inputs["Distance"].default_value = distance
        b.inputs["Strength"].default_value = strength
        link(height, b.inputs["Height"])
        if under:
            link(under, b.inputs["Normal"])
        return b.outputs[0]

    # Felt-finished card: a soft tooth one can feel, long fibres in it, and
    # the cloudiness paper shows because no two handfuls of pulp are alike.
    tooth, fibre, cloud = noise(9.0, 5, 0.62), noise(7.0, 6, 0.7, (1, 7, 1)), noise(0.55, 4, 0.55)
    tone = mixed(ranged(cloud, 0.3, 0.7, 0, 1), (0.80, 0.745, 0.645, 1), (0.755, 0.685, 0.575, 1))
    tone = mixed(ranged(fibre, 0.60, 0.78, 0, 0.5), tone, (0.62, 0.50, 0.38, 1))

    plate = n.new("ShaderNodeTexImage")
    plate.image = plates(shape)
    plate.interpolation = "Cubic"
    uv = n.new("ShaderNodeUVMap")
    uv.uv_map = "print"
    link(uv.outputs[0], plate.inputs[0])
    split = n.new("ShaderNodeSeparateColor")
    link(plate.outputs[0], split.inputs[0])
    ink, foil = split.outputs[0], split.outputs[1]

    link(mixed(ink, tone, (0.055, 0.022, 0.050, 1)), paper.inputs["Base Color"])
    paper.inputs["Roughness"].default_value = 0.78
    paper.inputs["Specular IOR Level"].default_value = 0.32
    rough = bump(fibre, 0.012, 0.45, bump(tooth, 0.026, 0.6))
    # The stamp presses the card down where the foil goes on.
    link(bump(foil, -0.012, 0.9, rough), paper.inputs["Normal"])

    metal = n.new("ShaderNodeBsdfPrincipled")
    metal.inputs["Base Color"].default_value = (0.90, 0.70, 0.53, 1)
    metal.inputs["Metallic"].default_value = 1.0
    metal.inputs["Roughness"].default_value = 0.24
    link(bump(tooth, 0.006, 0.18), metal.inputs["Normal"])
    both = n.new("ShaderNodeMixShader")
    link(foil, both.inputs[0])
    link(paper.outputs[0], both.inputs[1])
    link(metal.outputs[0], both.inputs[2])
    link(both.outputs[0], n["Material Output"].inputs["Surface"])
    return mat


# --------------------------------------------------------------------- light


def lights(shape):
    """One lamp low over the left shoulder; colour comes in from the far side."""
    w, h = shape["size"]
    middle = Vector((w / 2, h / 2, 0))
    reach = max(w, h)
    # Nearly above the rings and a little behind them, which is where a lamp
    # has to be for the foil to catch it in one bright arc.
    over = (Vector((*shape["rings"], 0)) - middle) / reach + Vector((0.0, shape["foil"][0], 1.20))
    for at, size, colour, power in (
        ((-0.70, 0.85, 0.50), 0.22, (1.0, 0.95, 0.88), 14.0),
        ((0.95, 0.10, 0.40), 0.35, (1.0, 0.42, 0.46), 1.5),
        ((0.10, -1.05, 0.50), 0.45, (0.66, 0.48, 1.0), 2.0),
        (over, 0.16, (1.0, 0.86, 0.72), shape["foil"][1]),
    ):
        data = bpy.data.lights.new("Lamp", "AREA")
        data.shape = "DISK"
        data.size = size * reach
        data.color = colour
        data.energy = power * reach * reach
        lamp = bpy.data.objects.new("Lamp", data)
        lamp.location = middle + Vector(at) * reach
        lamp.rotation_euler = (middle - lamp.location).to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(lamp)


def clear():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()


def pack(png, name, smaller=False):
    """The picture as the page gets it; the wide ones, which a screen with
    ordinary pixels would only shrink, also smaller."""
    for suffix, scale in (("", 1), ("-small", 0.6)) if smaller else (("", 1),):
        image = bpy.data.images.load(png)
        image.pixels[0]  # the file is only read when somebody asks for a pixel
        if scale != 1:
            image.scale(round(image.size[0] * scale), round(image.size[1] * scale))
        image.filepath_raw = os.path.join(OUT, f"ticket-{name}{suffix}.webp")
        image.file_format = "WEBP"
        image.save(quality=50)
        bpy.data.images.remove(image)


def main():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    scene.render.threads_mode = "FIXED"
    scene.render.threads = THREADS
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = float(os.environ.get("EXPOSURE", 0.0))

    world = bpy.data.worlds.new("Room")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.20, 0.13, 0.24, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.42
    scene.world = world

    for name, shape in SHAPES.items():
        if ONLY and ONLY != name:
            continue
        clear()
        mat = stock(shape)
        lights(shape)

        table = bmesh.new()
        bmesh.ops.create_grid(table, x_segments=1, y_segments=1, size=80)
        mesh = bpy.data.meshes.new("Table")
        table.to_mesh(mesh)
        floor = bpy.data.objects.new("Table", mesh)
        floor.is_shadow_catcher = True
        bpy.context.collection.objects.link(floor)

        pieces = {piece: card(shape, piece, mat) for piece in ("body", "stub")}
        camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
        camera.data.type = "ORTHO"
        bpy.context.collection.objects.link(camera)
        scene.camera = camera

        for piece, obj in pieces.items():
            png = os.path.join(OUT, f"{name}-{piece}.png")
            if os.path.exists(png):
                pack(png, f"{name}-{piece}", smaller=name == "wide")
                continue
            for other in pieces.values():
                other.hide_render = other is not obj
            x0, y0, x1, y1 = box(shape, piece)
            w, h = x1 - x0 + 2 * MARGIN, y1 - y0 + 2 * MARGIN
            camera.location = ((x0 + x1) / 2, (y0 + y1) / 2, 30)
            camera.data.ortho_scale = max(w, h)
            scene.render.resolution_x = round(w * shape["px"] * SCALE)
            scene.render.resolution_y = round(h * shape["px"] * SCALE)
            scene.render.filepath = png
            bpy.ops.render.render(write_still=True)
            pack(png, f"{name}-{piece}", smaller=name == "wide")
            print(f"[ticket] {name} {piece}", flush=True)


main()
