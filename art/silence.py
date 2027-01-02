"""
The picture on the page that is not there.

The needle has run past the last song and stands on the bare ring before the
label, where a record has no groove and there is nothing to hear. It is the
same deck, the same hall and the same lamps as the film on the home page:
everything is built by turntable.py, and only the camera is this script's own.

    blender -b -P art/silence.py -- <folder> 1500x1200 96
"""

import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT_DIR = os.path.abspath(argv[0]) if argv else os.getcwd()
WIDTH, HEIGHT = (int(v) for v in (argv[1] if len(argv) > 1 else "1500x1200").split("x"))
SAMPLES = int(argv[2]) if len(argv) > 2 else 96

# turntable.py reads the same command line for shots of its own; it is given
# none, so that it only lends its workshop.
sys.argv = sys.argv[:1]
sys.path.insert(0, os.environ.get("DECK", os.path.dirname(os.path.abspath(__file__))))
import turntable as deck  # noqa: E402

# Between the end of the groove (0.60) and the edge of the label (0.45).
SILENCE = 0.545

# Where the camera stands, in degrees: 0 is from the front, minus to the left.
AROUND, ABOVE, FAR = -40.0, 19.0, 2.3
# The record stopped where it stopped, but the name can still be read.
TURNED = -24.0


def place(made, camera):
    arm = made["arm"]
    arm.rotation_euler = (0.0, 0.0, deck.arm_angle(arm, SILENCE))
    made["spin"].rotation_euler.z = math.radians(TURNED)

    point = deck.needle(arm, SILENCE)
    aim = point + Vector((0, 0, 0.07))
    a, h = math.radians(AROUND), math.radians(ABOVE)
    offset = Vector((math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), math.sin(h))) * FAR
    camera.location = aim + offset
    camera.rotation_euler = (-offset).to_track_quat("-Z", "Y").to_euler()

    lens = camera.data
    lens.angle = math.radians(29.0)
    lens.shift_x, lens.shift_y = -0.155, 0.02
    lens.dof.use_dof = True
    lens.dof.aperture_fstop = 1.0
    lens.dof.aperture_blades = 9
    lens.dof.focus_distance = (point - camera.location).dot((-offset).normalized())

    bpy.data.materials["Vinyl"].node_tree.nodes["Closeness"].outputs[0].default_value = 0.9


def main():
    deck.clear_scene()
    made = deck.build()
    deck.set_the_stage()

    scene = bpy.context.scene
    render, cycles = scene.render, scene.cycles
    render.engine = "CYCLES"
    cycles.device = "CPU"
    cycles.samples = SAMPLES
    cycles.use_adaptive_sampling, cycles.adaptive_threshold = True, 0.02
    cycles.use_denoising = True
    cycles.max_bounces, cycles.glossy_bounces, cycles.diffuse_bounces = 7, 5, 2
    cycles.sample_clamp_indirect = 6.0
    cycles.caustics_reflective = cycles.caustics_refractive = False
    render.threads_mode, render.threads = "FIXED", int(os.environ.get("THREADS", 6))
    render.resolution_x, render.resolution_y = WIDTH, HEIGHT
    render.image_settings.file_format, render.image_settings.color_mode = "PNG", "RGB"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.3

    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    bpy.context.collection.objects.link(camera)
    scene.camera = camera
    place(made, camera)

    render.filepath = os.path.join(OUT_DIR, "silence.png")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
