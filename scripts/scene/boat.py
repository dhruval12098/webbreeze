# Models a kettuvallam, the Kerala houseboat: stitched dark hull, raised bow, woven barrel roof with arched windows.
#   blender -b --factory-startup -P scripts/scene/boat.py -- <textures folder> <boat.glb> [preview folder]
# Metres. x: length, bow at +x. z = 0 is the water line.
import bpy, bmesh, math, random, sys
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
TEX, OUT, PREVIEW = args[0], args[1], (args[2] if len(args) > 2 else None)
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---------- materials ----------
def material(name, texture=None, colour=(1, 1, 1), rough=0.6, metal=0.0, glow=None, bump=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    b.inputs['Roughness'].default_value, b.inputs['Metallic'].default_value = rough, metal
    b.inputs['Base Color'].default_value = (*colour, 1)
    if texture:
        t = n.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(f'{TEX}/{texture}.webp')
        l.new(t.outputs['Color'], b.inputs['Base Color'])
        k = n.new('ShaderNodeTexImage')
        k.image = bpy.data.images.load(f'{TEX}/{texture}-bumps.webp')
        k.image.colorspace_settings.name = 'Non-Color'
        nm = n.new('ShaderNodeNormalMap')
        nm.inputs['Strength'].default_value = bump
        l.new(k.outputs['Color'], nm.inputs['Color'])
        l.new(nm.outputs['Normal'], b.inputs['Normal'])
    if glow:
        b.inputs['Emission Color'].default_value = (*glow[0], 1)
        b.inputs['Emission Strength'].default_value = glow[1]
    return m


WEAVE = material('weave', 'weave', rough=0.72)
HULL = material('hull', 'hull', rough=0.34)
TEAK = material('teak', 'teak', rough=0.38)
BAMBOO = material('bamboo', colour=(0.42, 0.27, 0.11), rough=0.5)
ROPE = material('rope', colour=(0.30, 0.20, 0.10), rough=0.95)
RUBBER = material('rubber', colour=(0.018, 0.018, 0.02), rough=0.6)
CLOTH = material('cloth', colour=(0.78, 0.72, 0.62), rough=0.9)
BRASS = material('brass', colour=(0.72, 0.46, 0.16), rough=0.28, metal=1.0)
LAMP = material('lamp', colour=(1, 0.75, 0.4), glow=((1, 0.55, 0.2), 6.0))


# ---------- helpers ----------
def mesh(name, verts, faces, mat, uvs=None, smooth=True):
    """uvs: one (u, v) in metres for every vertex."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.materials.append(mat)
    layer = me.uv_layers.new(name='UVMap')
    if uvs:
        for loop in me.loops:
            layer.data[loop.index].uv = uvs[loop.vertex_index]
    for p in me.polygons:
        p.use_smooth = smooth
    me.update()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    return o


def grid(name, rows, mat, us, vs, flip=False, smooth=True):
    n = len(rows[0])
    verts = [p for r in rows for p in r]
    uv = [(us[i][j], vs[i][j]) for i in range(len(rows)) for j in range(n)]
    faces = []
    for i in range(len(rows) - 1):
        for j in range(n - 1):
            a, b, c, d = i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j
            faces.append((a, d, c, b) if flip else (a, b, c, d))
    return mesh(name, verts, faces, mat, uv, smooth)


def tube(name, points, radius, mat, sides=6, closed=False):
    """A round bar along points. radius: a number, or one for every point."""
    pts = [Vector(p) for p in points]
    n = len(pts)
    rs = radius if isinstance(radius, (list, tuple)) else [radius] * n
    verts, uvs, along, side = [], [], 0, None
    for i, p in enumerate(pts):
        a = pts[(i - 1) % n] if (closed or i) else p
        b = pts[(i + 1) % n] if (closed or i < n - 1) else p
        t = (b - a).normalized()
        if side is None:
            side = t.cross(Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))).normalized()
        side = (side - t * side.dot(t)).normalized()
        up = t.cross(side)
        along += (p - pts[i - 1]).length if i else 0
        for k in range(sides):
            ang = 2 * math.pi * k / sides
            verts.append(p + (side * math.cos(ang) + up * math.sin(ang)) * rs[i])
            uvs.append((along, k / sides * 2 * math.pi * rs[i]))
    faces = []
    for i in range(n if closed else n - 1):
        for k in range(sides):
            a, b = i * sides + k, i * sides + (k + 1) % sides
            c, d = ((i + 1) % n) * sides + (k + 1) % sides, ((i + 1) % n) * sides + k
            faces.append((a, b, c, d))
    if not closed:
        faces += [tuple(reversed(range(sides))), tuple((n - 1) * sides + k for k in range(sides))]
    return mesh(name, verts, faces, mat, uvs)


def box(name, centre, size, mat, turn=0.0, along='x', bevel=0.012):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * 0.3), segments=1, affect='EDGES')
    uv = bm.loops.layers.uv.new('UVMap')
    shift = random.random()
    for f in bm.faces:
        n = f.normal
        for lp in f.loops:
            x, y, z = lp.vert.co
            if along == 'z':
                lp[uv].uv = (z + shift, (y if abs(n.x) > 0.6 else x) + shift)
            elif along == 'y':
                lp[uv].uv = (y + shift, (z if abs(n.x) > 0.6 else x) + shift)
            else:
                lp[uv].uv = ((y if abs(n.x) > 0.6 else x) + shift, (y if abs(n.z) > 0.6 else z) + shift)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    o.location, o.rotation_euler = centre, (0, 0, turn)
    scene.collection.objects.link(o)
    return o


def ring(name, centre, big, small, mat, axis='y', sides=8, steps=22):
    pts = []
    for i in range(steps):
        a = 2 * math.pi * i / steps
        c, s = math.cos(a) * big, math.sin(a) * big
        pts.append(Vector(centre) + Vector((c, 0, s) if axis == 'y' else (0, c, s)))
    return tube(name, pts, small, mat, sides, closed=True)


# ---------- hull ----------
L = 10.2                       # half length
def beam(t): return 2.02 * (1 - abs(t) ** 3.0) ** 0.75 + 0.07
def sheer(t): return 0.80 + (1.35 if t > 0 else 0.95) * abs(t) ** 4.2
def keel(t): return -0.55 + (1.25 if t > 0 else 1.0) * abs(t) ** 6
def rake(t, z): return math.copysign(0.62 * abs(t) ** 9 * max(0, z - keel(t)), t)   # the ends lean outwards

rows, us, vs = [], [], []
N, M = 64, 22
for i in range(N + 1):
    t = -1 + 2 * i / N
    t = math.copysign(abs(t) ** 0.85, t)
    b, top, low = beam(t), sheer(t), keel(t)
    row, u, v, run, last = [], [], [], 0, None
    for j in range(M + 1):
        a = j / M * 2 - 1                              # -1 one gunwale, 0 keel, 1 the other
        s = abs(a)
        y = b * math.sin(min(1, s * 1.18) * math.pi / 2) ** 0.72 * (1.0 + 0.03 * s)
        z = low + (top - low) * s ** 2.1
        p = Vector((t * L + rake(t, z), math.copysign(y, a) if a else 0, z))
        run += (p - last).length if last else 0
        last = p
        row.append(p); u.append(t * L / 2.0); v.append(run)
    half = v[M // 2]
    rows.append(row); us.append(u); vs.append([abs(q - half) for q in v])
hull = grid('hull', rows, HULL, us, vs, flip=True)
mod = hull.modifiers.new('thick', 'SOLIDIFY'); mod.thickness, mod.offset = 0.07, 1

for side in (-1, 1):
    pts = [(t * L + rake(t, sheer(t)), side * (beam(t) * 1.03), sheer(t) + 0.03) for t in [math.copysign(abs(-1 + i / 24) ** 0.85, -1 + i / 24) for i in range(49)]]
    tube('gunwale', pts, 0.065, HULL, 6)
    low = [(x, y * 1.012, z - 0.30) for x, y, z in pts[3:-3]]
    tube('rubbing rope', low, 0.035, ROPE, 6)

# Raised, curled bow and stern
for d, hook in ((1, 1.0), (-1, 0.72)):
    keel_line = [(t * L, keel(t) - 0.02) for t in (d * 0.72, d * 0.80, d * 0.87, d * 0.93, d * 0.97)]
    top = sheer(d)
    end = [(d * L + rake(d, z) + d * 0.03, z) for z in [keel(d) + (top - keel(d)) * q for q in (0, 0.25, 0.5, 0.75, 1)]]
    x, z = end[-1]
    curl = [(x + d * hook * a, z + hook * b) for a, b in ((0.19, 0.30), (0.34, 0.62), (0.40, 0.95), (0.33, 1.22), (0.17, 1.36))]
    line = keel_line + end + curl
    rad = [0.05, 0.07, 0.09, 0.105, 0.115] + [0.12] * 5 + [0.115, 0.108, 0.10, 0.085, 0.04]
    tube('stem', [(px, 0, pz) for px, pz in line], rad, HULL, 8)
    for k in (10, 11):
        (px, pz), wide = line[k], rad[k] * 1.18
        tube('stem binding', [(px, 0, pz - 0.05), (px + d * 0.03, 0, pz + 0.05)], wide, BRASS if k == 11 else ROPE, 10)

# Decks
def deck(x0, x1, z, name):
    n = 14
    r, u, v = [], [], []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        b = beam(x / L) * 0.97
        r.append([Vector((x, y * b, z + 0.02 * (1 - y * y))) for y in (-1, -0.5, 0, 0.5, 1)])
        u.append([x / 1.4] * 5); v.append([y * b / 1.0 for y in (-1, -0.5, 0, 0.5, 1)])
    grid(name, r, TEAK, u, v, flip=True)
deck(-9.0, 9.1, 0.56, 'deck')
box('bow step', (8.75, 0, 0.72), (0.5, 1.2, 0.3), TEAK, along='y')

# ---------- roof ----------
def arch(w, h, base, n=30):
    """Cross-section of the barrel roof, from one side over the top to the other."""
    out = []
    for i in range(n + 1):
        a = math.pi * i / n
        c, s = math.cos(a), math.sin(a)
        out.append((w * math.copysign(abs(c) ** 0.62, c), base + h * s ** 0.74))
    return out


def shell(name, x0, x1, w, h, base, lift0=0.0, lift1=0.0, lean0=0.0, lean1=0.0, steps=None, windows=()):
    """One woven section. lift: how much an end rises. lean: how far its crown reaches out, like the peak of a cap."""
    steps = steps or max(6, int((x1 - x0) / 0.35))
    r, u, v = [], [], []
    for i in range(steps + 1):
        q = i / steps
        grow = 1 + lift1 * max(0, (q - 0.55) / 0.45) ** 2 + lift0 * max(0, (0.45 - q) / 0.45) ** 2
        prof = arch(w * (1 + (grow - 1) * 0.35), h * grow, base)
        row, uu, vv, run, last = [], [], [], 0, None
        for y, z in prof:
            crown = ((z - base) / (h * grow)) ** 2.2
            x = x0 + (x1 - x0) * q + crown * (lean1 * max(0, (q - 0.4) / 0.6) ** 1.5 - lean0 * max(0, (0.6 - q) / 0.6) ** 1.5)
            p = Vector((x, y, z))
            run += (Vector((0, y, z)) - last).length if last else 0
            last = Vector((0, y, z))
            row.append(p); uu.append(x / 1.0); vv.append(run / 1.0)
        r.append(row); us_ = uu; u.append(us_); v.append(vv)
    o = grid(name, r, WEAVE, u, v, flip=False)
    m = o.modifiers.new('thick', 'SOLIDIFY'); m.thickness, m.offset = 0.06, -1
    for wx in windows:
        cut = arch_cutter(wx)
        b = o.modifiers.new('window', 'BOOLEAN'); b.operation, b.solver, b.object = 'DIFFERENCE', 'EXACT', cut
    # Rolled, rope-bound edges and bamboo ribs
    for row, rad, mat in ((r[0], 0.055, BAMBOO), (r[-1], 0.065, BAMBOO)):
        tube('roof edge', row, rad, mat, 6)
        for k in range(2, len(row) - 2, 3):
            t = (row[k + 1] - row[k - 1]).normalized()
            tube('binding', [row[k] - t * 0.035, row[k] + t * 0.035], rad * 1.22, ROPE, 6)
    for i in range(2, steps - 1, 2):
        out = [p + Vector((0, p.y, max(0, p.z - base) * 0.8)).normalized() * 0.022 for p in r[i]]
        keep = [[]]
        for p in out:
            blocked = any(abs(p.x - wx) < WIN / 2 + 0.05 and p.z < 2.42 for wx in windows)
            keep.append([]) if blocked else keep[-1].append(p)
        for part in keep:
            if len(part) > 2:
                tube('rib', part, 0.021, BAMBOO, 5)
    for k in (9, 12, 15, 18, 21):
        tube('long bamboo', [row[k] + Vector((0, row[k].y * 0.012, 0.03)) for row in r], 0.024, BAMBOO, 5)
    return r


WIN = 0.98
cutters = []
def arch_outline(wx, w=WIN, z0=1.30, z1=1.86, n=12):
    pts = [(wx - w / 2, z0), (wx - w / 2, z1)]
    pts += [(wx - w / 2 * math.cos(math.pi * i / n), z1 + 0.46 * math.sin(math.pi * i / n)) for i in range(1, n)]
    return pts + [(wx + w / 2, z1), (wx + w / 2, z0)]


def arch_cutter(wx):
    o2 = arch_outline(wx)
    n = len(o2)
    v = [(x, -4, z) for x, z in o2] + [(x, 4, z) for x, z in o2]
    f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    c = mesh('cutter', v, f, WEAVE, smooth=False)
    bm = bmesh.new(); bm.from_mesh(c.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(c.data); bm.free()
    cutters.append(c)
    return c


W, H, BASE = 2.06, 2.28, 0.84
rear_w, mid_w, front_w = [-6.7, -5.35], [-3.55, -2.2, -0.85, 0.5], [2.35, 3.7]
shell('roof rear', -8.1, -4.45, W * 0.98, H * 0.93, BASE, lift0=0.05, lean0=0.55, windows=rear_w)
shell('roof front', 1.35, 6.3, W * 0.99, H * 0.97, BASE, lift1=0.10, lean1=1.25, windows=front_w)
shell('roof middle', -4.75, 1.65, W * 1.035, H * 1.06, BASE, lift0=0.03, lift1=0.03, lean0=0.25, lean1=0.3, windows=mid_w)


def wall_y(z, w=W):
    s = min(1, max(0, (z - BASE) / H)) ** (1 / 0.74)
    return w * max(0, math.cos(math.asin(s))) ** 0.62


for wx in rear_w + mid_w + front_w:
    w = W * (1.035 if wx in mid_w else 0.985)
    for side in (-1, 1):
        o2 = arch_outline(wx)
        tube('window frame', [(x, side * (wall_y(z, w) + 0.005), z) for x, z in o2] + [(o2[0][0], side * (wall_y(o2[0][1], w) + 0.005), o2[0][1])], 0.036, TEAK, 6)
        tube('sill', [(wx - 0.6, side * (wall_y(1.29, w) + 0.03), 1.285), (wx + 0.6, side * (wall_y(1.29, w) + 0.03), 1.285)], 0.045, TEAK, 6)
        # Curtain, tied back to one side
        folds, h = 9, 9
        cr, cu, cv = [], [], []
        for a in range(h + 1):
            z = 1.32 + 0.93 * a / h
            wide = 0.16 + 0.24 * abs(a / h - 0.35) ** 1.2
            cr.append([Vector((wx - 0.42 + wide * k / folds, side * (wall_y(z, w) - 0.16 + 0.025 * math.sin(k * 2.4)), z)) for k in range(folds + 1)])
            cu.append([k / folds for k in range(folds + 1)]); cv.append([z] * (folds + 1))
        grid('curtain', cr, CLOTH, cu, cv)

# ---------- inside ----------
box('cabin floor', (-1, 0, 0.60), (13.4, 3.7, 0.05), TEAK)
def bulkhead(x, door=True):
    """A wooden wall across the boat with a doorway and two windows, seen under the front of the roof."""
    for y, wide in ((-1.55, 0.62), (1.55, 0.62)):
        box('wall', (x, y, 1.12), (0.06, wide, 1.06), TEAK, along='z')
    box('wall low l', (x, -0.88, 0.95), (0.06, 0.76, 0.70), TEAK, along='z')
    box('wall low r', (x, 0.88, 0.95), (0.06, 0.76, 0.70), TEAK, along='z')
    for y in (-1.27, -0.49, 0.49, 1.27):
        box('post', (x + 0.03, y, 1.52), (0.09, 0.08, 1.86), TEAK, along='z')
    box('lintel', (x + 0.03, 0, 2.42), (0.1, 3.0, 0.12), TEAK, along='y')
    box('rail', (x + 0.03, 0, 2.0), (0.07, 2.6, 0.05), TEAK, along='y')
    v = [(x, y, z) for y, z in arch(W * 0.9, H * 0.86, BASE, 16) if z > 2.3]
    mesh('gable', v, [tuple(range(len(v)))], TEAK, [(p[2], p[1]) for p in v], False)
bulkhead(3.05)
bulkhead(-7.6)
box('bed', (0.0, 0.55, 0.86), (2.0, 1.6, 0.45), CLOTH, bevel=0.08)
box('table', (-3.6, 0, 1.15), (1.5, 0.8, 0.06), TEAK)
for y in (-0.3, 0.3):
    for x in (-4.2, -3.0):
        box('leg', (x, y, 0.87), (0.06, 0.06, 0.52), TEAK, along='z')

# Front lounge: posts, low rail, cane chairs, hanging lamps
for side in (-1, 1):
    for x in (5.9, 7.35):
        y = side * (beam(x / L) - 0.14)
        tube('post', [(x, y, 0.55), (x, y * (0.97 if x < 6 else 1), 2.35 if x < 6 else 1.42)], 0.045, TEAK, 8)
    for z in (1.02, 1.38):
        tube('rail', [(4.75, side * (beam(4.75 / L) - 0.1), z), (5.9, side * (beam(5.9 / L) - 0.13), z), (7.35, side * (beam(7.35 / L) - 0.14), z)], 0.028, TEAK, 6)
def chair(x, y, turn):
    parts = [box('seat', (0, 0, 0.98), (0.56, 0.56, 0.09), WEAVE, bevel=0.03), box('cushion', (0.01, 0, 1.05), (0.48, 0.48, 0.08), CLOTH, bevel=0.03)]
    parts.append(box('back', (-0.27, 0, 1.33), (0.06, 0.56, 0.62), WEAVE, bevel=0.03))
    for sx in (-0.24, 0.24):
        for sy in (-0.25, 0.25):
            parts.append(tube('leg', [(sx, sy, 0.57), (sx, sy, 1.22 if sx > 0 else 1.0)], 0.024, BAMBOO, 6))
    for sy in (-0.27, 0.27):
        parts.append(tube('arm', [(-0.26, sy, 1.26), (0.27, sy, 1.24)], 0.028, BAMBOO, 6))
    e = bpy.data.objects.new('chair', None); scene.collection.objects.link(e)
    for p in parts: p.parent = e
    e.location, e.rotation_euler = (x, y, 0), (0, 0, turn)
chair(4.35, 0.95, -0.35); chair(4.35, -0.95, 0.35)
box('small table', (4.75, 0, 0.95), (0.46, 0.46, 0.05), TEAK)
tube('table foot', [(4.75, 0, 0.56), (4.75, 0, 0.94)], 0.04, TEAK, 8)
for x, y, z in ((5.35, 0, 2.62), (3.7, 0.75, 2.42), (3.7, -0.75, 2.42), (0.3, 0, 2.55), (-3.0, 0, 2.55), (-6.0, 0, 2.3)):
    tube('cord', [(x, y, z + 0.55), (x, y, z)], 0.006, ROPE, 4)
    tube('lamp cap', [(x, y, z + 0.02), (x, y, z - 0.03)], [0.03, 0.10], BRASS, 10)
    tube('lamp', [(x, y, z - 0.03), (x, y, z - 0.08), (x, y, z - 0.15), (x, y, z - 0.2)], [0.055, 0.078, 0.066, 0.02], LAMP, 10)

# Tyres as fenders, poles on the roof, coiled rope on the bow
for side in (-1, 1):
    for x in (-6.6, -3.9, -1.2, 1.5, 4.2, 6.6):
        y = side * (beam(x / L) * 1.03 + 0.09)
        ring('tyre', (x, y, 0.38), 0.235, 0.085, RUBBER, 'y')
        tube('tyre rope', [(x, y, 0.6), (x, side * beam(x / L) * 1.03, sheer(x / L) + 0.05)], 0.014, ROPE, 5)
for k, (y, z) in enumerate(((0.36, 3.36), (0.5, 3.33), (-0.62, 3.29))):
    tube('pole', [(-6.6 + k * 0.4, y, z - 0.06), (-1.5, y, z + 0.05), (4.6 - k * 0.5, y * 1.1, z + 0.02)], [0.03, 0.036, 0.026], BAMBOO, 6)
for k in range(4):
    ring('coil', (8.0, 0.1, 0.60 + k * 0.045), 0.24 - 0.012 * k, 0.026, ROPE, 'y', 6, 18).rotation_euler = (0, 0, 0)

# ring() stands upright; lay the coil flat
for o in [o for o in scene.objects if o.name.startswith('coil')]:
    c = Vector((8.0, 0.1, 0.60)); k = 0.045 * float((o.name.split('.') + ['0'])[1])
    for v in o.data.vertices:
        d = v.co - Vector((8.0, 0.1, v.co.z)); q = v.co - c
        v.co = Vector((8.0 + q.x, 0.1 + (v.co.z - 0.60 - k), 0.60 + k + q.y))

# ---------- one object for each material ----------
bpy.context.view_layer.update()
deps = bpy.context.evaluated_depsgraph_get()
groups = {}
for o in [o for o in scene.objects if o.type == 'MESH' and o not in cutters]:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(deps))
    me.transform(o.matrix_world)
    groups.setdefault(o.data.materials[0].name, []).append(me)
for o in list(scene.objects):
    bpy.data.objects.remove(o)
final = []
for name, meshes in groups.items():
    bm = bmesh.new()
    for me in meshes:
        bm.from_mesh(me)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    me.materials.clear(); me.materials.append(bpy.data.materials[name])
    for p in me.polygons: p.material_index = 0
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    final.append(o)
    print('PART', name, sum(len(p.vertices) - 2 for p in me.polygons), 'triangles')

# ---------- soft shadow in the corners, kept in the vertex colours ----------
# Large faces get extra points first, so the shadow has enough detail
for o in final:
    if o.name in ('teak', 'weave', 'hull', 'cloth'):
        bm = bmesh.new(); bm.from_mesh(o.data)
        for _ in range(2):
            long = [e for e in bm.edges if e.calc_length() > (0.55 if o.name != 'hull' else 0.7)]
            if long: bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    o.data.color_attributes.new('Color', 'BYTE_COLOR', 'POINT')
    o.data.color_attributes.active_color = o.data.color_attributes['Color']
scene.render.engine = 'CYCLES'
scene.cycles.device, scene.cycles.samples = 'CPU', 48
world = bpy.data.worlds.new('w'); scene.world = world; world.light_settings.distance = 1.6
water = mesh('sea', [(-40, -40, 0), (40, -40, 0), (40, 40, 0), (-40, 40, 0)], [(0, 1, 2, 3)], RUBBER)
for o in final: o.select_set(True)
bpy.context.view_layer.objects.active = final[0]
scene.render.bake.target = 'VERTEX_COLORS'
bpy.ops.object.bake(type='AO')
bpy.data.objects.remove(water)
for o in final:                                             # keep the lamps bright, and nothing fully black
    c = o.data.color_attributes['Color'].data
    for d in c:
        k = 1.0 if o.name == 'lamp' else 0.18 + 0.82 * d.color[0] ** 1.15
        d.color = (k, k, k, 1)
print('TRIANGLES', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in final))
bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.glb', '.blend'))

# The page adds the surfaces itself (they are shared), so the file only carries shapes and the soft shadow
for m in bpy.data.materials:
    m.node_tree.nodes.clear()
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                          export_draco_position_quantization=13, export_draco_normal_quantization=9, export_draco_texcoord_quantization=12,
                          export_animations=False, export_apply=False)
