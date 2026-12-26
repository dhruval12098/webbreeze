# Coconut palms as shapes (palms.glb), and pictures with a clear background for everything further away.
#   blender -b --factory-startup -P scripts/scene/plants.py -- <textures folder> <output folder> [glb|bank|shore|all]
import bpy, math, random, sys
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:]
TEX, OUT, WHAT = args[0], args[1], (args[2] if len(args) > 2 else 'all')
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


class Build:
    """Collects triangles with a colour for each corner point."""
    def __init__(self): self.v, self.f, self.c, self.uv = [], [], [], []
    def add(self, pts, faces, colour, uvs=None):
        k = len(self.v)
        self.v += [tuple(p) for p in pts]
        self.f += [tuple(i + k for i in f) for f in faces]
        self.c += list(colour) if isinstance(colour, list) else [colour] * len(pts)
        self.uv += uvs or [(0, 0)] * len(pts)
    def object(self, name, mat):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f)
        a = me.color_attributes.new('Color', 'BYTE_COLOR', 'POINT')
        for i, c in enumerate(self.c): a.data[i].color = (*c, 1)
        l = me.uv_layers.new(name='UVMap')
        for lp in me.loops: l.data[lp.index].uv = self.uv[lp.vertex_index]
        me.materials.append(mat)
        for p in me.polygons: p.use_smooth = True
        o = bpy.data.objects.new(name, me)
        scene.collection.objects.link(o)
        return o


def shade(c, k): return tuple(max(0, min(1, q * k)) for q in c)
def blend(a, b, t): return tuple(x * (1 - t) + y * t for x, y in zip(a, b))


def leaf_material():
    m = bpy.data.materials.new('leaf'); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    col = n.new('ShaderNodeVertexColor'); col.layer_name = 'Color'
    d, t, g, a, b = n.new('ShaderNodeBsdfDiffuse'), n.new('ShaderNodeBsdfTranslucent'), n.new('ShaderNodeBsdfGlossy'), n.new('ShaderNodeMixShader'), n.new('ShaderNodeMixShader')
    bright = n.new('ShaderNodeHueSaturation'); bright.inputs['Value'].default_value = 1.7; bright.inputs['Saturation'].default_value = 1.15
    l.new(col.outputs[0], d.inputs[0]); l.new(col.outputs[0], bright.inputs['Color']); l.new(bright.outputs[0], t.inputs[0])
    g.inputs['Roughness'].default_value = 0.35
    a.inputs[0].default_value, b.inputs[0].default_value = 0.42, 0.06
    l.new(d.outputs[0], a.inputs[1]); l.new(t.outputs[0], a.inputs[2]); l.new(a.outputs[0], b.inputs[1]); l.new(g.outputs[0], b.inputs[2])
    l.new(b.outputs[0], n.new('ShaderNodeOutputMaterial').inputs[0])
    return m


def bark_material():
    m = bpy.data.materials.new('bark'); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TEX}/bark.webp')
    l.new(t.outputs[0], n['Principled BSDF'].inputs['Base Color']); n['Principled BSDF'].inputs['Roughness'].default_value = 0.9
    return m


def dark_material():
    m = bpy.data.materials.new('inside'); m.use_nodes = True
    n = m.node_tree.nodes; n.clear()
    d = n.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (0.010, 0.022, 0.006, 1)
    m.node_tree.links.new(d.outputs[0], n.new('ShaderNodeOutputMaterial').inputs[0])
    return m


LEAF, BARK, DARK = leaf_material(), bark_material(), dark_material()
GREEN, YELLOW, BROWN = (0.075, 0.17, 0.028), (0.30, 0.30, 0.06), (0.24, 0.15, 0.065)


def frond(b, base, turn, up, length, rng, leaflets=30, dead=0.0, wide=1.0):
    """One palm leaf: a bending stem with narrow leaflets hanging from both sides."""
    flat = Vector((math.cos(turn), math.sin(turn), 0))
    side = Vector((-math.sin(turn), math.cos(turn), 0))
    droop = rng.uniform(1.25, 1.75) + dead * 0.6
    pts, angle, p = [], up, Vector(base)
    n = 12
    for i in range(n + 1):
        pts.append((p.copy(), angle))
        angle -= droop / n * (0.55 + 0.9 * i / n)
        p = p + (flat * math.cos(angle) + Vector((0, 0, 1)) * math.sin(angle)) * length / n
    twist = rng.uniform(-0.35, 0.35)
    tint = rng.uniform(0.75, 1.2)
    stem = blend(blend(GREEN, YELLOW, 0.55), BROWN, dead)
    for i in range(n):                                               # the stem, a flat ribbon with a ridge
        (p0, _), (p1, _) = pts[i], pts[i + 1]
        w0, w1 = 0.055 * (1 - i / n) + 0.008, 0.055 * (1 - (i + 1) / n) + 0.008
        b.add([p0 - side * w0, p0 + Vector((0, 0, w0)), p0 + side * w0, p1 - side * w1, p1 + Vector((0, 0, w1)), p1 + side * w1],
              [(0, 1, 4, 3), (1, 2, 5, 4)], stem)
    for i in range(leaflets):
        q = 0.13 + 0.87 * (i + rng.uniform(-0.2, 0.2)) / leaflets
        k = min(n - 1, int(q * n)); f = q * n - k
        p0 = pts[k][0].lerp(pts[k + 1][0], f)
        fwd = (pts[k + 1][0] - pts[k][0]).normalized()
        long = length * 0.235 * math.sin(math.pi * min(1, 0.16 + q * 0.80)) ** 0.7 * rng.uniform(0.85, 1.1)
        for s in (-1, 1):
            if rng.random() < 0.03 + dead * 0.2: continue
            out = (side * s * math.cos(twist) + fwd * (0.45 + 0.75 * q) + Vector((0, 0, 0.28 - 0.25 * q + s * twist * 0.5))).normalized()
            down = Vector((0, 0, -1))
            mid = p0 + out * long * 0.5 + down * long * (0.06 + 0.22 * dead)
            tip = p0 + out * long * 0.86 + down * long * rng.uniform(0.38, 0.62) * (1 + dead)
            w = fwd * 0.036 * wide * (length / 4.5)
            c = blend(blend(GREEN, YELLOW, max(0, rng.uniform(-0.35, 0.4)) + 0.12 * q), BROWN, dead)
            c = shade(c, tint * rng.uniform(0.8, 1.2))
            b.add([p0 - w * 0.6, p0 + w * 0.6, mid + w, mid - w, tip], [(0, 1, 2, 3), (3, 2, 4)], [shade(c, 0.6), shade(c, 0.6), c, c, blend(c, YELLOW, 0.35)])


def palm(leaves, trunk, foot, height, lean, turn, rng, detail=1.0, crown=1.0):
    """lean: how far the top is moved sideways, in metres. The trunk bends up again near the crown."""
    way = Vector((math.cos(turn), math.sin(turn), 0))
    foot = Vector(foot)
    n, sides = 12, 8
    centre = [foot + Vector((0, 0, height * i / n)) + way * lean * (i / n) ** (1.55 if lean < 3 else 1.25) for i in range(n + 1)]
    pts, uvs, faces = [], [], []
    for i, c in enumerate(centre):
        q = i / n
        r = 0.155 - 0.055 * q + 0.16 * math.exp(-q * 16) + (0.03 if i == n else 0)
        for k in range(sides + 1):
            a = 2 * math.pi * k / sides
            pts.append(c + Vector((math.cos(a) * r, math.sin(a) * r, 0))); uvs.append((k / sides, q * height / 1.5))
    for i in range(n):
        for k in range(sides):
            a = i * (sides + 1) + k
            faces.append((a, a + 1, a + sides + 2, a + sides + 1))
    trunk.add(pts, faces, [shade((1, 1, 1), 0.55 + 0.45 * min(1, i / 3)) for i in range(n + 1) for _ in range(sides + 1)], uvs)
    top = centre[-1]
    count = int(34 * min(1, 0.5 + detail / 2))
    for i in range(count):
        q = i / count
        up = 1.45 - 1.85 * q ** 0.85 + rng.uniform(-0.12, 0.12)
        frond(leaves, top + Vector((0, 0, 0.1)), i * 2.39996 + rng.uniform(-0.2, 0.2), up, rng.uniform(4.0, 5.0) * crown * (0.8 + 0.2 * min(1, q * 4)), rng,
              leaflets=int(34 * detail), dead=max(0, (q - 0.90) * 9), wide=1.0 / detail ** 0.7)
    for i in range(7):                                                # coconuts
        a = i * 0.9 + rng.random(); r = 0.13
        c = top + Vector((math.cos(a) * 0.3, math.sin(a) * 0.3, -0.18 - 0.14 * (i % 2)))
        ball = [c + Vector((0, 0, r * 1.15)), c - Vector((0, 0, r * 1.15))] + [c + Vector((math.cos(k * math.pi / 3) * r, math.sin(k * math.pi / 3) * r, 0)) for k in range(6)]
        leaves.add(ball, [(0, 2 + k, 2 + (k + 1) % 6) for k in range(6)] + [(1, 2 + (k + 1) % 6, 2 + k) for k in range(6)], blend((0.16, 0.20, 0.04), BROWN, rng.random() * 0.6))


def shrub(b, centre, size, rng, leaves=1600, leaf=0.17, colour=GREEN):
    """A leafy bush or small tree: leaves on the outside of several round clumps."""
    blobs = [(Vector(centre) + Vector((rng.uniform(-1, 1) * size[0], rng.uniform(-1, 1) * size[1], rng.uniform(0.15, 1) * size[2])), rng.uniform(0.35, 0.62) * min(size[0], size[2] * 0.8), rng.uniform(0.65, 1.25)) for _ in range(9)]
    for c, r, tone in blobs:                                          # a dark inside, so the sky does not shine through
        pts = [c + Vector((math.cos(a) * math.sin(e), math.sin(a) * math.sin(e), math.cos(e))) * r * rng.uniform(0.42, 0.66) for e in (0.3, 0.9, 1.5, 2.1, 2.8) for a in [k * math.pi / 5 for k in range(10)]]
        inside.add([Vector((q.x, q.y, max(-0.05, q.z))) for q in pts], [(i * 10 + k, i * 10 + (k + 1) % 10, i * 10 + 10 + (k + 1) % 10, i * 10 + 10 + k) for i in range(4) for k in range(10)] + [tuple(range(10))], shade(colour, 0.22))
    for _ in range(int(leaves * 1.9)):
        c, r, tone = rng.choices(blobs, [q[1] ** 2 for q in blobs])[0]
        d = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0.25, 1))).normalized()
        p = c + d * r * rng.uniform(0.5, 1.08)
        if p.z < 0: continue
        out = (d + Vector((rng.uniform(-0.7, 0.7), rng.uniform(-0.7, 0.7), rng.uniform(-0.9, 0.3)))).normalized()
        side = out.cross(Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), 1))).normalized()
        ln = leaf * rng.uniform(0.7, 1.4)
        k = shade(blend(colour, YELLOW, max(0, rng.uniform(-0.5, 0.35))), tone * rng.uniform(0.7, 1.3) * (0.55 + 0.6 * max(0, d.z + 0.4)))
        b.add([p, p + out * ln * 0.5 + side * ln * 0.25, p + out * ln, p + out * ln * 0.5 - side * ln * 0.25], [(0, 1, 2, 3)], k)


def banana(b, foot, height, rng):
    foot = Vector(foot)
    for i in range(6):
        a = 2 * math.pi * i / 6
        w = Vector((math.cos(a) * 0.1, math.sin(a) * 0.1, 0)); w2 = Vector((math.cos(a + 1.05) * 0.1, math.sin(a + 1.05) * 0.1, 0)); t = Vector((0, 0, height * 0.55))
        b.add([foot + w, foot + w2, foot + w2 * 0.7 + t, foot + w * 0.7 + t], [(0, 1, 2, 3)], (0.20, 0.22, 0.07))
    top = foot + Vector((0, 0, height * 0.55))
    for i in range(8):
        turn, up = i * 2.4 + rng.uniform(-0.3, 0.3), 1.35 - 0.12 * i
        flat, side = Vector((math.cos(turn), math.sin(turn), 0)), Vector((-math.sin(turn), math.cos(turn), 0))
        ln, p, ang = height * rng.uniform(0.6, 0.8), top.copy(), up
        n, tone, old = 16, rng.uniform(0.9, 1.5), None
        for k in range(n + 1):
            q = k / n
            w = 0.30 * height / 3 * math.sin(math.pi * min(1, 0.06 + q * 0.94)) ** 0.6
            c = shade(blend((0.10, 0.23, 0.035), YELLOW, 0.15 + 0.3 * q * rng.random()), tone)
            row = [p - side * w + Vector((0, 0, -w * rng.uniform(0.2, 0.75))), p, p + side * w + Vector((0, 0, -w * rng.uniform(0.2, 0.75)))]
            if old and k > 1:
                torn = rng.random() < 0.28
                pull = 0.35 if torn else 0
                b.add([old[0].lerp(old[1], pull), old[1], row[1], row[0]], [(0, 1, 2, 3)], c)
                b.add([old[1], old[2].lerp(old[1], pull), row[2], row[1]], [(0, 1, 2, 3)], shade(c, 0.85))
            old = row
            ang -= 0.135; p = p + (flat * math.cos(ang) + Vector((0, 0, math.sin(ang)))) * ln / n


def grass(b, x0, x1, y0, y1, count, tall, rng, hang=0.7):
    """Uneven tufts, some of them hanging over the edge towards the water."""
    waves = [(rng.uniform(0.5, 4.5), rng.uniform(0, 6.28)) for _ in range(5)]
    for _ in range(count):
        p = Vector((rng.uniform(x0, x1), rng.uniform(y0, y1), rng.uniform(-0.05, 0.1)))
        tuft = 0.55 + 0.5 * sum(math.sin(p.x * f + o) for f, o in waves) / 2.2
        if rng.random() > 0.35 + tuft: continue
        a, h = rng.uniform(0, 6.28), tall * rng.uniform(0.35, 1.3) * max(0.3, tuft)
        d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)) * 0.02
        c = shade(blend((0.11, 0.21, 0.035), YELLOW, rng.random() * 0.5), rng.uniform(0.7, 1.3))
        m, t = p + d * h * hang * 0.4 + Vector((0, 0, h * 0.65)), p + d * h * hang + Vector((0, 0, h * rng.uniform(0.75, 0.95)))
        b.add([p - s, p + s, m + s * 0.8, m - s * 0.8, t], [(0, 1, 2, 3), (3, 2, 4)], [shade(c, 0.35)] * 2 + [c, c, blend(c, YELLOW, 0.3)])


inside = Build()


def clear():
    global inside
    inside = Build()
    for o in list(scene.objects): bpy.data.objects.remove(o)


# ---------- near palms, as shapes ----------
def export():
    for name, h, lean, seed in (('leaning', 9.5, 4.6, 3), ('tall', 13.0, 1.3, 8), ('young', 5.6, 0.7, 12)):
        rng = random.Random(seed); lv, tr = Build(), Build()
        palm(lv, tr, (0, 0, 0), h, lean, 0, rng, detail=0.82)
        for o in (lv.object(f'{name}-leaves', LEAF), tr.object(f'{name}-trunk', BARK)):
            print('PART', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), 'triangles')
    for m in bpy.data.materials: m.node_tree.nodes.clear()
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/palms.glb', export_format='GLB', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_draco_mesh_compression_enable=True,
                              export_draco_mesh_compression_level=7, export_draco_position_quantization=12, export_draco_normal_quantization=8, export_draco_texcoord_quantization=10, export_draco_color_quantization=8, export_animations=False)


# ---------- pictures for the distance ----------
def picture(name, width, height, metres, samples=20):
    """Straight-on view, `metres` wide, bottom edge at the water line. The sun is behind and to the right, as on the page."""
    c = bpy.data.cameras.new('c'); c.type, c.ortho_scale = 'ORTHO', metres
    o = bpy.data.objects.new('c', c); scene.collection.objects.link(o); scene.camera = o
    o.location, o.rotation_euler = (0, -60, metres * height / width / 2), (math.pi / 2, 0, 0)
    for energy, turn, colour, angle in ((4.2, (math.radians(-66), 0, math.radians(-32)), (1.0, 0.72, 0.42), 0.05), (0.9, (math.radians(50), 0, math.radians(20)), (0.75, 0.86, 1.0), 1.0)):
        s = bpy.data.lights.new('s', 'SUN'); s.energy, s.color, s.angle = energy, colour, angle
        so = bpy.data.objects.new('s', s); so.rotation_euler = turn; scene.collection.objects.link(so)
    w = bpy.data.worlds.new('w'); w.use_nodes = True; scene.world = w
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.62, 0.74, 0.86, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.85
    r = scene.render
    r.engine, r.film_transparent, r.resolution_x, r.resolution_y = 'CYCLES', True, width, height
    scene.cycles.device, scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.max_bounces, scene.cycles.transparent_max_bounces = 'CPU', samples, False, 4, 4
    scene.view_settings.view_transform = 'Standard'
    r.image_settings.file_format, r.image_settings.color_mode, r.filepath = 'PNG', 'RGBA', f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)


def bank():
    """Three different pieces of river bank, 12 m each, side by side in one picture."""
    rng = random.Random(21); lv, tr = Build(), Build()
    x = -18
    shrub(lv, (x + 3.4, 1, 0), (2.4, 1.0, 2.6), rng, 5200, 0.17); shrub(lv, (x + 7.4, 0.4, 0), (1.9, 0.8, 1.5), rng, 3600, 0.13, (0.10, 0.20, 0.03))
    banana(lv, (x + 9.6, -0.3, 0), 3.9, rng); banana(lv, (x + 10.4, 0.6, 0), 3.0, rng); grass(lv, x + 0.4, x + 11.6, -1.2, 0.2, 7500, 1.05, rng)
    x = -6
    palm(lv, tr, (x + 3.0, 0.8, 0), 3.6, 0.5, 2.6, rng, 0.8, 0.72); shrub(lv, (x + 6.6, 0.6, 0), (2.6, 0.9, 1.9), rng, 5200, 0.15); shrub(lv, (x + 9.9, 0.8, 0), (1.4, 0.8, 3.4), rng, 4200, 0.2, (0.06, 0.15, 0.03))
    banana(lv, (x + 5.2, -0.5, 0), 2.7, rng); grass(lv, x + 0.4, x + 11.6, -1.2, 0.2, 7500, 1.2, rng)
    x = 6
    shrub(lv, (x + 2.2, 0.8, 0), (1.5, 0.8, 3.2), rng, 4200, 0.2, (0.085, 0.17, 0.028)); banana(lv, (x + 4.4, 0, 0), 4.3, rng); banana(lv, (x + 5.3, -0.4, 0), 3.4, rng); banana(lv, (x + 3.8, -0.7, 0), 2.6, rng)
    shrub(lv, (x + 8.6, 0.6, 0), (2.4, 0.9, 1.6), rng, 5000, 0.14); grass(lv, x + 0.4, x + 11.6, -1.2, 0.2, 7500, 0.7, rng)
    for k in range(3):
        x = -18 + 12 * k
        for q in (1.4, 3.6, 5.8, 8.0, 10.4):
            shrub(lv, (x + q + rng.uniform(-0.4, 0.4), 1.6, 0), (1.5, 0.5, rng.uniform(0.9, 2.4)), rng, 1900, 0.15, blend(GREEN, (0.12, 0.2, 0.05), rng.random()))
    lv.object('l', LEAF); tr.object('t', BARK); inside.object('i', DARK)
    picture('bank', 2304, 384, 36)


def shore():
    """The far treeline, 120 m wide."""
    rng = random.Random(5); lv, tr = Build(), Build()
    for i in range(40):
        x = -57 + i * 2.9 + rng.uniform(-1.6, 1.6)
        palm(lv, tr, (x, rng.uniform(-3, 9), 0), rng.uniform(9, 17), rng.uniform(0.3, 3.2), rng.uniform(0, 6.28), rng, 0.45)
    for i in range(62):
        x = -58 + i * 1.88 + rng.uniform(-1, 1)
        shrub(lv, (x, rng.uniform(-3, 3), 0), (rng.uniform(1.8, 3.4), 1.5, rng.choice((2.4, 3.2, 4.2, 5.6, 7.5))), rng, 1900, 0.34, blend(GREEN, (0.12, 0.2, 0.05), rng.random()))
    lv.object('l', LEAF); tr.object('t', BARK); inside.object('i', DARK)
    picture('shore', 2560, 448, 120)


if WHAT in ('bank', 'all'): bank(); clear()
if WHAT in ('shore', 'all'): shore(); clear()
if WHAT in ('glb', 'all'): export()
