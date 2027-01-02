"""
How everything in the film of the turntable moves from one picture to the next.

    blender -b --factory-startup -P art/motion.py -- <folder> ride wide 1600x900

The film has about a hundred pictures, and a screen shows that many in less
than a second. Laying two of them over each other shows everything twice, so
the page moves the things in them instead, and for that it has to know where
each one goes. Nothing is rendered here: a thin net of rays is sent out from
the camera, and what each of them meets is followed to where it is in the next
picture and where it was in the one before.

Out comes motion-<shape>.bin: for every picture, for every knot of the net from
the top left, four 32 bit numbers -- to the next picture x and y, to the one
before x and y -- in parts of the frame. film.mjs packs it for the page.
"""
import array
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import turntable as film  # noqa: E402

NET = {"wide": (128, 72), "tall": (72, 128)}[film.SHAPE]
FAR = 60.0  # where a ray that meets nothing is taken to end


def belongs_to(obj, parent):
    while obj is not None:
        if obj == parent:
            return True
        obj = obj.parent
    return False


def turn_of(name, at, turned):
    """
    How far a part of the record seems to turn when it turns this far.

    The label does what it does. The vinyl is the same all the way round and
    what is seen on it is the light, which stays. And the dots on the rim stand
    so close that the eye takes each for its nearest neighbour.
    """
    if name.startswith("Record") or name.startswith("Mat"):
        return 0.0
    if math.hypot(at.x, at.y) < film.R_LABEL + 0.01:
        return turned
    step = 360.0 / (120 if at.z < 0.144 else 132)
    return (turned + step / 2) % step - step / 2


def nearest(net, row, column, across, down):
    """
    The movement at a knot, or that of a nearer thing right beside it.

    The net is coarse and its knots are joined smoothly, so an edge would be
    torn between what is in front of it and what is behind. Letting the nearer
    thing reach one knot further moves its edge with it in one piece, and what
    is stretched instead is the background, which is out of focus.
    """
    far, name, goes = net[row * across + column]
    for y in range(max(0, row - 1), min(down, row + 2)):
        for x in range(max(0, column - 1), min(across, column + 2)):
            other = net[y * across + x]
            if other[1] != name and other[0] < far * 0.97:
                far, goes = other[0], other[2]
    return goes


def main():
    film.clear_scene()
    deck = film.build()
    film.set_the_stage()
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = film.WIDTH, film.HEIGHT
    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    bpy.context.collection.objects.link(camera)
    scene.camera = camera

    length = film.RIDE_LENGTH
    across, down = NET

    def stand(i):
        t = i / (length - 1)
        film.pose(deck, camera, t, film.spin_at(t, length))
        bpy.context.view_layer.update()

    views, arms, turns = [], [], []
    for i in range(length):
        stand(i)
        see = camera.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(), x=film.WIDTH, y=film.HEIGHT)
        views.append((see @ camera.matrix_world.inverted()).copy())
        arms.append(deck["arm"].matrix_world.copy())
        turns.append(film.spin_at(i / (length - 1), length))

    def seen(i, point):
        p = views[i] @ Vector((*point, 1.0))
        return (0.5 + 0.5 * p.x / p.w, 0.5 - 0.5 * p.y / p.w) if p.w > 1e-4 else None

    numbers = array.array("f")
    for i in range(length):
        stand(i)
        graph = bpy.context.evaluated_depsgraph_get()
        eye, back = camera.matrix_world.translation.copy(), views[i].inverted()
        net = []
        for row in range(down):
            for column in range(across):
                u, v = (column + 0.5) / across, (row + 0.5) / down
                end = back @ Vector((2 * u - 1, 1 - 2 * v, 0.5, 1.0))
                ray = (Vector(end.xyz) / end.w - eye).normalized()
                hit, at, _, _, obj, _ = scene.ray_cast(graph, eye, ray)
                if not hit:
                    at = eye + ray * FAR
                held = hit and belongs_to(obj.original, deck["arm"])
                spun = hit and belongs_to(obj.original, deck["spin"])
                goes = []
                for other in (i + 1, i - 1):
                    there = at
                    if not 0 <= other < length:
                        goes.extend((0.0, 0.0))
                        continue
                    if held:
                        there = arms[other] @ arms[i].inverted() @ at
                    elif spun:
                        angle = turn_of(obj.name, at, turns[other] - turns[i])
                        there = Matrix.Rotation(-math.radians(angle), 4, "Z") @ at
                    to = seen(other, there)
                    goes.extend((to[0] - u, to[1] - v) if to else (0.0, 0.0))
                net.append(((at - eye).length, obj.name if hit else "", goes))
        for row in range(down):
            for column in range(across):
                numbers.extend(nearest(net, row, column, across, down))

    with open(os.path.join(film.OUT_DIR, f"motion-{film.SHAPE}.bin"), "wb") as file:
        numbers.tofile(file)
    print(f"[motion] {film.SHAPE} {length} pictures, {across} by {down}", flush=True)


if __name__ == "__main__":
    main()
