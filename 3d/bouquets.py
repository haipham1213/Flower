"""
bouquets.py — dựng và render ảnh sản phẩm cho Mộc Hồng (Cycles).

Mỗi sản phẩm trong PRODUCTS là một bó (giấy gói xếp nếp + nơ), một hộp tròn, hoặc một đoá lẻ.
Hoa xếp theo phyllotaxis trên chỏm cầu; xen hoa baby và lá. Nền phông cong màu kem, ánh sáng softbox.

Chạy:  python3 3d/bouquets.py <thư_mục_ra> [nhanh] [id1,id2…]
Ra: <id>.png (800×1000) — script web chuyển sang .webp.
"""
import bpy, sys, os, math, random
from mathutils import Vector, Matrix, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rose_lib import *

args = [a for a in sys.argv if not a.startswith('-')]
OUT = next((a for a in args[1:] if not a.endswith('.py') and a != 'nhanh' and '/' in a), '/tmp/products')
FAST = 'nhanh' in sys.argv
ONLY = next((a.split(',') for a in args[1:] if ',' in a or a.startswith('p')), None)
os.makedirs(OUT, exist_ok=True)

# màu hoa: (gốc, giữa, mép)
ROSE = {
    'red':    ('#2e0209', '#8a0a20', '#c0172f'),
    'pink':   ('#a8325a', '#e57f9c', '#f8c9d6'),
    'blush':  ('#c86a7c', '#f0b0bd', '#fde4e7'),
    'white':  ('#cdbfae', '#f1ebe2', '#fffdf8'),
    'peach':  ('#c0513a', '#f2996e', '#fcd5b8'),
    'lilac':  ('#6c4a8c', '#b496d2', '#e6dbf3'),
    'yellow': ('#c47a05', '#f2c230', '#fff0a8'),
    'orange': ('#a8320c', '#ec6a1f', '#ffb066'),
}
# id, kiểu, số hoa, màu hoa (lặp vòng), giấy/hộp, nơ
PRODUCTS = [
    ('p01', 'bo', 24, ['red'], '#1c1a1a', '#b8975a'),
    ('p02', 'bo', 15, ['pink'], '#f4d3db', '#ffffff'),
    ('p03', 'bo', 12, ['white'], '#efe6d8', '#c9b49a'),
    ('p04', 'bo', 18, ['peach'], '#c7a27c', '#f6eee4'),
    ('p05', 'bo', 15, ['lilac'], '#e6dcef', '#8a6fa8'),
    ('p06', 'bo', 12, ['yellow'], '#fbf8f1', '#e2b53b'),
    ('p07', 'hop', 20, ['red'], '#151414', '#b8975a'),
    ('p08', 'hop', 19, ['pink', 'white', 'blush'], '#f2c6d2', '#ffffff'),
    ('p09', 'bo', 21, ['blush', 'white', 'peach'], '#f3ece2', '#d9a7a0'),
    ('p10', 'le', 1, ['red'], '#c7a27c', '#8a0a20'),
    ('p11', 'bo', 41, ['red', 'pink'], '#f4d3db', '#a8325a'),
    ('p12', 'hop', 19, ['yellow', 'orange', 'peach'], '#f0d79a', '#a8320c'),
]
GOLDEN = math.radians(137.507)


def scene_base():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (*srgb('#f6efe8'), 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.55
    # phông cong
    V, F = [], []
    n = 24
    for i in range(n + 1):
        a = i / n * math.pi / 2
        y, z = (8 + 3 * math.sin(a)), (3 - 3 * math.cos(a))
        if i == 0: pass
        for x in (-14, 14):
            V.append((x, y if i else -8, z))
    pts = [(0, -10, 0)] + [(0, 8 + 3 * math.sin(i / n * math.pi / 2), 3 - 3 * math.cos(i / n * math.pi / 2)) for i in range(n + 1)] + [(0, 11, 16)]
    V = [(x, y, z) for (_, y, z) in pts for x in (-16, 16)]
    F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pts) - 1)]
    me = bpy.data.meshes.new('bg'); me.from_pydata(V, [], F); me.update(); me.shade_smooth()
    ob = bpy.data.objects.new('bg', me); sc.collection.objects.link(ob)
    ob.data.materials.append(solid_material('bg', '#f4e9e2', 0.9))
    # đèn
    def area(name, loc, size, energy, col='#fff6ef'):
        d = bpy.data.lights.new(name, 'AREA'); d.size = size; d.energy = energy; d.color = srgb(col)
        o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector((0, 0, 4)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    area('key', (-6, -7, 12), 7, 2600)
    area('fill', (8, -6, 6), 8, 900, '#fff0f2')
    area('rim', (2, 7, 11), 5, 1500)
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.samples = 12 if FAST else 40; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = (400, 500) if FAST else (800, 1000)
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
    sc.view_settings.exposure = 0.15
    return sc


def rose_meshes(colors):
    """4 biến thể đầu hoa cho mỗi màu (dùng chung dữ liệu lưới, đỡ tốn bộ nhớ)."""
    out = {}
    for c in set(colors):
        m = petal_material('petal-' + c, *ROSE[c], sss=0.25)
        out[c] = []
        for k in range(4):
            V, F, U0, U1 = rose_head(24, 10, 9, 1.0, seed=31 + k * 7, openness=random.uniform(.85, 1.1))
            ob = make_obj(f'tmpl-{c}-{k}', V, F, U0, U1, mat=m)
            ob.hide_render = True; ob.hide_viewport = True
            out[c].append(ob.data)
    return out


def place(data, loc, normal, spin, scale, name='rose'):
    ob = bpy.data.objects.new(name, data); bpy.context.collection.objects.link(ob)
    q = Vector((0, 0, 1)).rotation_difference(normal.normalized())
    ob.matrix_world = Matrix.Translation(loc) @ q.to_matrix().to_4x4() @ Matrix.Rotation(spin, 4, 'Z') @ Matrix.Scale(scale, 4)
    return ob


def dome(n, colors, meshes, top_z, rnd):
    """Xếp n hoa trên chỏm cầu, trả về bán kính chỏm."""
    cap = 0.5 * math.sqrt(n) + 0.25
    Rs = cap * 1.6
    for i in range(n):
        r = cap * math.sqrt((i + 0.5) / n)
        a = i * GOLDEN
        x, y = r * math.cos(a), r * math.sin(a)
        z = top_z - (Rs - math.sqrt(max(Rs * Rs - r * r, 0)))
        nrm = Vector((x, y, z - (top_z - Rs)))
        c = colors[i % len(colors)] if len(colors) > 1 else colors[0]
        place(rnd.choice(meshes[c]), Vector((x, y, z - 0.45)), nrm, rnd.random() * math.tau, rnd.uniform(1.12, 1.3))
    return cap


def babies(cap, top_z, count, rnd):
    me = bpy.data.meshes.new('baby')
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.06)
    tmpl = bpy.context.object; tmpl.data.materials.append(solid_material('baby', '#fffdf6', 0.7, sss=0.2))
    Rs = cap * 1.6
    for i in range(count):
        r = cap * math.sqrt(rnd.random()) * 1.05
        a = rnd.random() * math.tau
        x, y = r * math.cos(a), r * math.sin(a)
        z = top_z - (Rs - math.sqrt(max(Rs * Rs - r * r, 0))) + rnd.uniform(0.05, 0.4)
        o = tmpl.copy(); bpy.context.collection.objects.link(o); o.location = (x, y, z)
        o.scale = [rnd.uniform(.6, 1.2)] * 3
    tmpl.hide_render = True


def greenery(cap, top_z, rnd, count=12):
    gm = solid_material('leaf', '#2f5a2a', 0.5)
    Rs = cap * 1.6
    for i in range(count):
        a = i / count * math.tau + rnd.uniform(-.2, .2)
        r = cap * 0.95
        z = top_z - (Rs - math.sqrt(max(Rs * Rs - r * r, 0))) - 0.55
        V, F, U0, U1 = leaf(rnd.uniform(1.0, 1.5), 0.55, seed=i)
        ob = make_obj('leaf', V, F, U0, U1, mat=gm)
        ob.location = (r * math.cos(a), r * math.sin(a), z)
        ob.rotation_euler = (0, math.radians(rnd.uniform(-35, -5)), a)


def wrap(cap, top_z, color, rnd, tie_z):
    """Giấy gói: hai lớp nón xếp nếp, mở phía trước-trên; buộc ở tie_z."""
    pm = solid_material('paper', color, 0.75, sss=0.05)
    for layer, (scale, back) in enumerate([(1.32, 1.0), (1.12, 0.55)]):
        V, F, U0, U1 = [], [], [], []
        nu, nv = 64, 14
        span = math.radians(300 if layer == 0 else 220)
        for j in range(nv + 1):
            v = j / nv
            z = tie_z + (top_z + 0.3 - tie_z) * v
            rr = 0.32 + (cap * scale - 0.32) * v ** 0.85
            for k in range(nu + 1):
                u = k / nu
                th = math.pi / 2 - span / 2 + span * u          # giữa tờ giấy ở phía sau (+Y), chỗ hở quay về camera (−Y)
                pleat = 1 + 0.06 * math.sin(u * 46) * v
                # mép trên lượn sóng: phía sau cao hơn hoa, hai bên thấp dần, phía trước hạ thấp để lộ hoa
                zz = z + ((math.sin(th) * 1.1 - 1.0) * back + 0.15 * math.sin(u * 13)) * v ** 2
                V.append((rr * pleat * math.cos(th), rr * pleat * math.sin(th), zz))
                U0.append((u, v)); U1.append((0, 0))
        for j in range(nv):
            for k in range(nu):
                a = j * (nu + 1) + k
                F.append((a, a + 1, a + nu + 2, a + nu + 1))
        ob = make_obj(f'paper{layer}', V, F, U0, U1, mat=pm)
        sol = ob.modifiers.new('s', 'SOLIDIFY'); sol.thickness = 0.02


def bow(z, color, rnd):
    bm = solid_material('ribbon', color, 0.35, sss=0.1)
    for side in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.32, minor_radius=0.05, major_segments=32, minor_segments=8,
                                         location=(side * 0.3, -0.36, z), rotation=(math.radians(90), 0, math.radians(side * 20)))
        o = bpy.context.object; o.scale = (1, 0.55, 1); o.data.materials.append(bm)
    for side in (-1, 1):
        pts = [Vector((side * 0.05 + side * 0.3 * t, -0.38 - 0.05 * t, z - 1.4 * t)) for t in [i / 8 for i in range(9)]]
        V, F, U0, U1 = tube(pts, [0.05] * len(pts), 6)
        o = make_obj('tail', V, F, U0, U1, mat=bm); o.scale = (1, 0.4, 1)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11, location=(0, -0.38, z)); bpy.context.object.data.materials.append(bm)


def stems(tie_z, bottom_z, n, rnd):
    gm = solid_material('stem', '#3c6a33', 0.55)
    for i in range(min(n, 14)):
        a = rnd.random() * math.tau; r = rnd.uniform(0, 0.22)
        p0 = Vector((r * math.cos(a), r * math.sin(a), tie_z + 0.4)); p1 = Vector((r * 1.6 * math.cos(a), r * 1.6 * math.sin(a), bottom_z))
        V, F, U0, U1 = tube([p0.lerp(p1, t / 6) for t in range(7)], [0.05] * 7, 6)
        make_obj('stem', V, F, U0, U1, mat=gm)


def hatbox(cap, top_z, color, band):
    bm = solid_material('box', color, 0.55)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=cap * 1.02, depth=top_z - 0.25, location=(0, 0, (top_z - 0.25) / 2))
    o = bpy.context.object; o.data.materials.append(bm)
    bev = o.modifiers.new('b', 'BEVEL'); bev.width = 0.04; bev.segments = 3
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=cap * 1.025, depth=0.28, location=(0, 0, top_z * 0.55))
    bpy.context.object.data.materials.append(solid_material('band', band, 0.3, metal=0.6 if band.startswith('#b8') else 0))


def camera(target, dist, height, lens=60):
    sc = bpy.context.scene
    cd = bpy.data.cameras.new('cam'); cd.lens = lens
    cd.dof.use_dof = True; cd.dof.aperture_fstop = 4.0
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam)
    cam.location = (dist * 0.22, -dist, height)
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cd.dof.focus_distance = (Vector(target) - cam.location).length
    sc.camera = cam


for pid, kind, n, colors, paper, ribbon in PRODUCTS:
    if ONLY and pid not in ONLY:
        continue
    rnd = random.Random(hash(pid) % 1000)
    random.seed(hash(pid) % 1000)
    sc = scene_base()
    meshes = rose_meshes(colors)
    if kind == 'bo':
        top = 7.2 + 0.03 * n
        cap = dome(n, colors, meshes, top, rnd)
        babies(cap, top, 0 if colors == ['red'] and paper.startswith('#1') else int(14 * math.sqrt(n)), rnd)
        greenery(cap, top, rnd, 10 + n // 4)
        tie = 3.0
        wrap(cap, top, paper, rnd, tie)
        stems(tie, 0.15, n, rnd)
        bow(tie + 0.1, ribbon, rnd)
        camera((0, 0, (top + 1.2) / 2 + 0.6), 10.5 + cap * 2.2, top * 0.75, 58)
    elif kind == 'hop':
        top = 3.4
        cap = dome(n, colors, meshes, top + 0.9, rnd)
        hatbox(cap, top, paper, ribbon)
        camera((0, 0, top * 0.62), 9.5 + cap * 2.2, top * 1.6, 58)
    else:  # đoá lẻ, gói giấy kraft nhỏ
        place(meshes[colors[0]][0], Vector((0, -0.05, 5.55)), Vector((0.05, -0.3, 1)), 0.4, 1.5)
        V, F, U0, U1 = tube([Vector((0.02 * math.sin(t), 0, 0.2 + 5.4 * t / 10)) for t in range(11)], [0.06] * 11, 8)
        make_obj('stem', V, F, U0, U1, mat=solid_material('stem', '#3c6a33', 0.55))
        bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=1.05, radius2=0.12, depth=3.6, location=(0, 0, 3.1), rotation=(math.pi, 0, 0))
        o = bpy.context.object; o.data.materials.append(solid_material('kraft', paper, 0.8))
        sol = o.modifiers.new('s', 'SOLIDIFY'); sol.thickness = 0.02
        # cắt nửa trước nón để thấy thân hoa: mở phía camera bằng boolean đơn giản (xoá mặt có y < -0.2 ở trên cao)
        bow(1.45, ribbon, rnd)
        camera((0, 0, 3.6), 11.0, 5.2, 58)
    sc.render.filepath = os.path.join(OUT, f'{pid}.png')
    bpy.ops.render.render(write_still=True)
    print('XONG', pid, flush=True)
