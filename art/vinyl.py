"""
Renders the hero object of the site: a 12" vinyl record, straight from above.

Why from above, when the record is shown tilted on the page: seen down its own
axis the record is a perfect circle, so the browser can tilt it with rotateX
and spin it with rotateZ and the shape stays truthful. A tilted render could
not be spun -- the ellipse would wobble. So Blender supplies the object and the
material, and the page supplies the tilt and the turn, on the compositor, for
free.

For the same reason the lighting here is built around the axis rather than
coming from one side: a side-lit highlight would travel with the image as it
spins. The one directional highlight on the page is a CSS layer that stays put
while the record turns underneath it.

Run (about four minutes on the processor):

    blender -b -P art/vinyl.py -- client/public/art 1400 128

Arguments: output folder, pixel size, samples. Writes vinyl.webp (and
vinyl-small.webp at half size) with a transparent background.
"""

import math
import os
import sys

import bmesh
import bpy

# ---------------------------------------------------------------- arguments

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT_DIR = argv[0] if argv else "."
SIZE = int(argv[1]) if len(argv) > 1 else 1400
SAMPLES = int(argv[2]) if len(argv) > 2 else 128

# Lamp power in watts. Tuned by eye against the dark page behind the record:
# the vinyl has to stay black, with the light only riding on the grooves.
TOP_W = float(os.environ.get("TOP_W", 12.0))
SKY_W = float(os.environ.get("SKY_W", 2.0))
EDGE_W = float(os.environ.get("EDGE_W", 3.0))
SKY_H = float(os.environ.get("SKY_H", 0.14))
# A dim warm dome. Paper takes light from the whole sky and goes bright;
# polished vinyl only mirrors, so it barely moves. That difference is what
# makes the cream label read against the black -- not a brighter lamp.
WORLD_W = float(os.environ.get("WORLD_W", 0.0))

# ------------------------------------------------------- the real record, mm
# Measurements of a 12" LP. The label diameter is 30% of the record's, which is
# both what the real object measures and the proportion approved for the site:
# the black mass with the grooves has to dominate, or the record reads as a
# cream button.

MM = 0.001  # Blender works in metres; the record is measured in millimetres.

R_DISC = 150.0  # 300 mm across
R_LABEL = 45.0  # 90 mm across = 30% of the record
R_HOLE = 3.6  # the spindle hole
R_RIM_IN = 145.0  # where the raised outer rim begins
R_LAND = 51.0  # smooth ring between label and first groove
R_GROOVE_OUT = 143.5  # outermost groove
THICK = 1.9
RIDGE = 0.22  # how far the outer rim and the label ledge stand proud


def clear_scene():
    """Start from an empty file: the script must give the same result twice."""
    bpy.ops.wm.read_factory_settings(use_empty=True)


def revolve(name, profile, segments=512):
    """
    Build a solid of revolution from a (radius, height) outline.

    A record is a lathed object -- every feature is a step in its cross
    section -- so describing that cross section once and spinning it is both
    shorter and more accurate than stacking cylinders and cutting holes.
    """
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    verts = [bm.verts.new((r * MM, 0.0, z * MM)) for r, z in profile]
    for a, b in zip(verts, verts[1:]):
        bm.edges.new((a, b))

    bmesh.ops.spin(
        bm,
        geom=bm.verts[:] + bm.edges[:],
        axis=(0.0, 0.0, 1.0),
        cent=(0.0, 0.0, 0.0),
        dvec=(0.0, 0.0, 0.0),
        angle=2.0 * math.pi,
        steps=segments,
        use_merge=True,
    )
    # One micrometre. The obvious 0.1 mm is a trap at this scale: around the
    # spindle hole two neighbouring points of the turn are 44 um apart, so a
    # coarser threshold welds the whole middle of the record into slivers.
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    mesh.shade_smooth()
    return obj


def sharpen(obj, degrees):
    """Keep the lathe steps as edges; smooth everything flatter than this."""
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(degrees))
    obj.select_set(False)


def build_record():
    """
    The cross section, from the spindle hole outwards and over the top:

        hole wall -> label ledge -> land -> groove field -> raised rim ->
        outer edge -> back face

    The two raised ridges (around the label and at the outer edge) are real:
    they are what a stacked record rests on, so the grooves never touch.
    """
    top = THICK / 2.0
    bottom = -THICK / 2.0

    profile = [
        (R_HOLE, bottom),
        (R_HOLE, top),
        (R_LABEL + 1.2, top),  # the label sits in here
        (R_LABEL + 2.6, top + RIDGE),  # ledge around the label
        (R_LAND, top + RIDGE * 0.35),
        (R_GROOVE_OUT, top + RIDGE * 0.3),  # the groove field
        (R_RIM_IN, top + RIDGE),  # raised rim
        (R_DISC - 0.9, top + RIDGE),
        (R_DISC, top - 0.35),  # rounded outer edge
        (R_DISC, bottom + 0.35),
        (R_DISC - 0.9, bottom),
        (R_HOLE, bottom),
    ]
    disc = revolve("Record", profile)

    # Sharpen the lathe steps: smooth shading alone would smear the rim and the
    # label ledge into a soft slope and the record would lose its edges. Angles
    # above 35 degrees stay as creases, everything flatter is smoothed.
    sharpen(disc, 35.0)

    label = revolve(
        "Label",
        [
            (R_HOLE, THICK / 2.0 + 0.01),
            (R_LABEL, THICK / 2.0 + 0.01),
            (R_LABEL, THICK / 2.0 - 0.04),
        ],
    )
    return disc, label


def radius_node(nt, source="Object"):
    """The distance from the spindle, in metres: a record's one coordinate."""
    nodes, links = nt.nodes, nt.links
    coord = nodes.new("ShaderNodeTexCoord")
    sep = nodes.new("ShaderNodeSeparateXYZ")
    links.new(coord.outputs[source], sep.inputs["Vector"])
    flat = nodes.new("ShaderNodeCombineXYZ")
    links.new(sep.outputs["X"], flat.inputs["X"])
    links.new(sep.outputs["Y"], flat.inputs["Y"])
    dot = nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    links.new(flat.outputs["Vector"], dot.inputs[0])
    links.new(flat.outputs["Vector"], dot.inputs[1])
    root = nodes.new("ShaderNodeMath")
    root.operation = "SQRT"
    links.new(dot.outputs["Value"], root.inputs[0])
    return root


def vinyl_material():
    """
    Black vinyl: nearly black, glossy, with the grooves cut in as a bump.

    The grooves are a bump pattern rather than geometry on purpose. Real groove
    pitch is about a tenth of a millimetre -- finer than a pixel at any size
    this picture is shown at -- so modelling it would buy nothing but moire.
    The pattern here runs a little coarser, so it resolves cleanly and still
    reads as a record.
    """
    mat = bpy.data.materials.new("Vinyl")
    mat.use_nodes = True
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.003, 0.003, 0.0035, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.05
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.6

    radius = radius_node(nt)

    # One cycle every 0.72 mm.
    scaled = nodes.new("ShaderNodeMath")
    scaled.operation = "MULTIPLY"
    scaled.inputs[1].default_value = 2.0 * math.pi / (0.72 * MM)
    links.new(radius.outputs["Value"], scaled.inputs[0])

    wave = nodes.new("ShaderNodeMath")
    wave.operation = "SINE"
    links.new(scaled.outputs["Value"], wave.inputs[0])

    # Grooves only in the groove field: flat land, flat ledge, flat rim.
    inner = nodes.new("ShaderNodeMath")
    inner.operation = "GREATER_THAN"
    inner.inputs[1].default_value = R_LAND * MM
    links.new(radius.outputs["Value"], inner.inputs[0])

    outer = nodes.new("ShaderNodeMath")
    outer.operation = "LESS_THAN"
    outer.inputs[1].default_value = R_GROOVE_OUT * MM
    links.new(radius.outputs["Value"], outer.inputs[0])

    field = nodes.new("ShaderNodeMath")
    field.operation = "MULTIPLY"
    links.new(inner.outputs["Value"], field.inputs[0])
    links.new(outer.outputs["Value"], field.inputs[1])

    masked = nodes.new("ShaderNodeMath")
    masked.operation = "MULTIPLY"
    links.new(wave.outputs["Value"], masked.inputs[0])
    links.new(field.outputs["Value"], masked.inputs[1])

    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = float(os.environ.get("GROOVE", 0.9))
    bump.inputs["Distance"].default_value = 0.05 * MM  # real grooves are this deep
    links.new(masked.outputs["Value"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    # The gaps between tracks: a few wider, duller bands, the way a record
    # shows where one song ends.
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 0.9
    noise.inputs["Detail"].default_value = 1.0
    radial = nodes.new("ShaderNodeCombineXYZ")
    bands = nodes.new("ShaderNodeMath")
    bands.operation = "MULTIPLY"
    bands.inputs[1].default_value = 60.0
    links.new(radius.outputs["Value"], bands.inputs[0])
    links.new(bands.outputs["Value"], radial.inputs["X"])
    links.new(radial.outputs["Vector"], noise.inputs["Vector"])

    rough = nodes.new("ShaderNodeMapRange")
    rough.inputs["From Min"].default_value = 0.35
    rough.inputs["From Max"].default_value = 0.65
    rough.inputs["To Min"].default_value = 0.035
    rough.inputs["To Max"].default_value = 0.075
    links.new(noise.outputs["Fac"], rough.inputs["Value"])
    links.new(rough.outputs["Result"], bsdf.inputs["Roughness"])

    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def label_material():
    """
    The label: cream paper, matte, with the printed rings a label carries.

    Cream and black are the colours of the object itself. The site's orange is
    light here, never paint -- it arrives as a reflection, not as a coat.
    """
    mat = bpy.data.materials.new("Label")
    mat.use_nodes = True
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.86, 0.80, 0.70, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.72

    radius = radius_node(nt)

    # Two printed rings, at 62% and 88% of the label.
    ring_mix = nodes.new("ShaderNodeMixRGB")
    ring_mix.blend_type = "MIX"
    ring_mix.inputs["Color1"].default_value = (0.86, 0.80, 0.70, 1.0)
    ring_mix.inputs["Color2"].default_value = (0.13, 0.10, 0.11, 1.0)

    rings = nodes.new("ShaderNodeMath")
    rings.operation = "MULTIPLY"
    rings.inputs[1].default_value = 2.0 * math.pi / (1.0 * MM)
    links.new(radius.outputs["Value"], rings.inputs[0])

    band = nodes.new("ShaderNodeMath")
    band.operation = "SINE"
    links.new(rings.outputs["Value"], band.inputs[0])

    # Keep the ink to two thin rings rather than a stripey label.
    near = nodes.new("ShaderNodeMapRange")
    near.clamp = True
    near.inputs["From Min"].default_value = R_LABEL * MM * 0.86
    near.inputs["From Max"].default_value = R_LABEL * MM * 0.885
    near.inputs["To Min"].default_value = 0.0
    near.inputs["To Max"].default_value = 1.0
    links.new(radius.outputs["Value"], near.inputs["Value"])

    far = nodes.new("ShaderNodeMapRange")
    far.clamp = True
    far.inputs["From Min"].default_value = R_LABEL * MM * 0.905
    far.inputs["From Max"].default_value = R_LABEL * MM * 0.93
    far.inputs["To Min"].default_value = 1.0
    far.inputs["To Max"].default_value = 0.0
    links.new(radius.outputs["Value"], far.inputs["Value"])

    ring = nodes.new("ShaderNodeMath")
    ring.operation = "MULTIPLY"
    links.new(near.outputs["Result"], ring.inputs[0])
    links.new(far.outputs["Result"], ring.inputs[1])
    links.new(ring.outputs["Value"], ring_mix.inputs["Fac"])
    links.new(ring_mix.outputs["Color"], bsdf.inputs["Base Color"])

    # Paper tooth, so the label is not a flat fill next to the glossy vinyl.
    paper = nodes.new("ShaderNodeTexNoise")
    paper.inputs["Scale"].default_value = 2600.0
    paper.inputs["Detail"].default_value = 2.0
    paper_bump = nodes.new("ShaderNodeBump")
    paper_bump.inputs["Strength"].default_value = 0.05
    paper_bump.inputs["Distance"].default_value = 0.01 * MM
    links.new(paper.outputs["Fac"], paper_bump.inputs["Height"])
    links.new(paper_bump.outputs["Normal"], bsdf.inputs["Normal"])

    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def hide_from_camera(light):
    """
    Keep the lamp out of the picture but in the reflections.

    Cycles renders a light object straight into the frame when the camera can
    see it, and the soft disk above the record covers the whole shot. What is
    wanted from these lamps is only what the vinyl mirrors of them.
    """
    light.visible_camera = False


def reflection_sky():
    """
    What the record is looking at.

    Seen straight down, a flat glossy surface mirrors only what is directly
    above it, point for point -- lamps off to the side changed the reading by
    one part in 255. So the light is not a lamp here but a ceiling: a disc hung
    over the record, black except for two glowing bands, which the vinyl
    mirrors as two bands at exactly the same radii. The grooves blur them into
    the sheen a record has.

    Painting the light as a ring also means it survives the spin: a circle
    turned about its centre is the same circle.
    """
    mesh = bpy.data.meshes.new("Sky")
    sky = bpy.data.objects.new("Sky", mesh)
    bpy.context.collection.objects.link(sky)

    bm = bmesh.new()
    bmesh.ops.create_circle(bm, cap_ends=True, radius=0.4, segments=192)
    bm.to_mesh(mesh)
    bm.free()
    sky.location = (0.0, 0.0, SKY_H)
    sky.visible_camera = False
    # It hangs between the label and the lamp above, and would keep that lamp
    # from ever reaching the paper.
    sky.visible_shadow = False

    mat = bpy.data.materials.new("SkyLight")
    mat.use_nodes = True
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    emit = nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = SKY_W

    radius = radius_node(nt)
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "LINEAR"
    # Positions are the radius in metres divided by 0.4, the disc's own radius.
    stops = [
        (0.000, (0.004, 0.002, 0.005)),
        (0.105, (0.006, 0.002, 0.006)),  # dark inside the amber band
        (0.165, (1.00, 0.52, 0.17)),  # amber band, over the inner grooves
        (0.230, (0.010, 0.003, 0.010)),
        (0.290, (0.95, 0.26, 0.62)),  # pink
        (0.330, (0.62, 0.22, 0.98)),  # violet, near the rim
        (0.390, (0.006, 0.002, 0.007)),
        (1.000, (0.002, 0.001, 0.003)),
    ]
    ramp.color_ramp.elements[0].position = stops[0][0]
    ramp.color_ramp.elements[0].color = (*stops[0][1], 1.0)
    ramp.color_ramp.elements[1].position = stops[-1][0]
    ramp.color_ramp.elements[1].color = (*stops[-1][1], 1.0)
    for pos, colour in stops[1:-1]:
        element = ramp.color_ramp.elements.new(pos)
        element.color = (*colour, 1.0)

    scale = nodes.new("ShaderNodeMath")
    scale.operation = "DIVIDE"
    scale.inputs[1].default_value = 0.4
    links.new(radius.outputs["Value"], scale.inputs[0])
    links.new(scale.outputs["Value"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], emit.inputs["Color"])
    links.new(emit.outputs["Emission"], out.inputs["Surface"])
    mesh.materials.append(mat)


def light_the_axis():
    """
    Everything that lights the record, all of it built around its axis so the
    picture can be spun on the page without the light appearing to travel.

    The record itself stays black; the site's amber, pink and violet arrive as
    light, never as paint.
    """
    reflection_sky()

    world = bpy.data.worlds.new("Sky")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.42, 0.26, 0.40, 1.0)
    bg.inputs["Strength"].default_value = WORLD_W
    bpy.context.scene.world = world

    # One soft disk overhead for the paper label alone.
    #
    # Measured: with this lamp mirrored by the vinyl, the groove field read
    # 108/255 -- a grey record. Taken out of the glossy rays it lights the
    # matte label and leaves the black alone. So the lamp stays, but only the
    # paper may see it.
    key = bpy.data.lights.new("Top", "AREA")
    key.shape = "DISK"
    key.size = 0.9
    # Warm enough to turn white paper cream; the vinyl has no colour to take.
    key.color = (1.0, 0.88, 0.74)
    key.energy = TOP_W
    top = bpy.data.objects.new("Top", key)
    top.location = (0.0, 0.0, 0.52)
    top.visible_camera = False
    top.visible_glossy = False
    bpy.context.collection.objects.link(top)

    # A low circle of small lamps, only to pick out the rounded outer edge.
    for i in range(8):
        angle = 2.0 * math.pi * i / 8
        light = bpy.data.lights.new(f"Edge{i}", "AREA")
        light.shape = "DISK"
        light.size = 0.3
        light.color = (1.0, 0.42, 0.26)
        light.energy = EDGE_W / 8.0
        obj = bpy.data.objects.new(f"Edge{i}", light)
        obj.location = (0.40 * math.cos(angle), 0.40 * math.sin(angle), 0.10)
        obj.rotation_euler = (math.radians(76.0), 0.0, angle + math.pi / 2.0)
        obj.visible_camera = False
        bpy.context.collection.objects.link(obj)


def main():
    clear_scene()
    scene = bpy.context.scene

    disc, label = build_record()
    disc.data.materials.append(vinyl_material())
    label.data.materials.append(label_material())

    if os.environ.get("INSPECT"):
        for ob in (disc, label):
            d = ob.dimensions
            print(f"[inspect] {ob.name}: {len(ob.data.polygons)} faces, "
                  f"{d.x*1000:.1f} x {d.y*1000:.1f} x {d.z*1000:.1f} mm, "
                  f"materials={[m.name for m in ob.data.materials]}")
            for m in ob.data.materials:
                nt = m.node_tree
                out = [n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"] if nt else []
                linked = bool(out and out[0].inputs["Surface"].is_linked)
                print(f"[inspect]   {m.name}: use_nodes={m.use_nodes} "
                      f"nodes={len(nt.nodes) if nt else None} surface_linked={linked}")
        return

    light_the_axis()

    cam_data = bpy.data.cameras.new("Cam")
    cam_data.type = "ORTHO"
    # A little air around the record so the glow is not clipped.
    cam_data.ortho_scale = R_DISC * 2.08 * MM
    cam = bpy.data.objects.new("Cam", cam_data)
    cam.location = (0.0, 0.0, 0.9)
    cam.rotation_euler = (0.0, 0.0, 0.0)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam

    scene.render.engine = "CYCLES"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    # The processor, deliberately: the graphics card is busy with other work on
    # this machine, and this scene is small.
    scene.cycles.device = "CPU"
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 10

    scene.render.film_transparent = True
    scene.render.resolution_x = SIZE
    scene.render.resolution_y = SIZE
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 82
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"

    os.makedirs(OUT_DIR, exist_ok=True)
    scene.render.filepath = os.path.join(OUT_DIR, "vinyl.webp")
    bpy.ops.render.render(write_still=True)
    print(f"[vinyl] wrote {scene.render.filepath}")

    # The phone-sized copy, from the same render settings at half the pixels.
    scene.render.resolution_x = SIZE // 2
    scene.render.resolution_y = SIZE // 2
    scene.render.filepath = os.path.join(OUT_DIR, "vinyl-small.webp")
    bpy.ops.render.render(write_still=True)
    print(f"[vinyl] wrote {scene.render.filepath}")


main()
