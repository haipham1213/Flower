"""
build_rose.py — xuất hai mô hình hoa hồng cho trang chủ + ảnh xem trước.

  rose_hero.glb  : bông hồng chi tiết (34 cánh, đài, thân cong, 3 lá) — bông lớn ở giữa cảnh
  rose_field.glb : hồng vườn nhẹ cho cánh đồng (17 cánh, ~650 tam giác) + đài hoa tách riêng — nhân bản hàng nghìn lần trên cánh đồng

Chạy:  python3 3d/build_rose.py [thư_mục_ra] [nhanh]
Trục: Blender Z lên → glTF Y lên. Đầu hoa cao ~1 đơn vị, gốc đầu hoa ở (0,0,0) với rose_field.
"""
import bpy, sys, os, math
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rose_lib import *

args = [a for a in sys.argv if not a.startswith('-')]
OUT = args[1] if len(args) > 1 and not args[1].endswith('.py') else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build')
FAST = 'nhanh' in sys.argv
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

red = petal_material('Petal', '#2e0209', '#8a0a20', '#c0172f', sss=0.2)
green = solid_material('Green', '#2f5a2a', 0.55)

# ---------------- bông chính
hero = bpy.data.objects.new('HeroRose', None); bpy.context.collection.objects.link(hero)
HEAD_Z = 5.2
head = bpy.data.objects.new('Head', None); bpy.context.collection.objects.link(head)
head.parent = hero; head.location = (0, 0, HEAD_Z)
head.rotation_euler = (math.radians(14), 0, 0)
make_obj('Rose_Petals', *rose_head(34, 16, 14, 1.0, seed=11, openness=1.05), mat=red, parent=head)
make_obj('Rose_Sepals', *sepals(5, 1.0, seed=4), mat=green, parent=head)
stem_pts = [Vector((0, 0, 0)), Vector((0.12, 0.05, 1.6)), Vector((-0.08, 0.0, 3.2)), Vector((0.02, -0.06, 4.4)), Vector((0, -0.04, HEAD_Z + 0.06))]
from rose_lib import tube as _tube
pts = []
for i in range(len(stem_pts) - 1):
    for s in range(8):
        pts.append(stem_pts[i].lerp(stem_pts[i + 1], s / 8))
pts.append(stem_pts[-1])
stem = _tube(pts, [0.075 - 0.02 * i / len(pts) for i in range(len(pts))], 10)
leaves = []
for (z, ang, ln, sd) in [(2.1, 0.4, 1.25, 1), (3.0, 2.9, 1.1, 2), (3.9, 4.6, 0.95, 3)]:
    m = Matrix.Translation((0.02, 0, z)) @ Matrix.Rotation(ang, 4, 'Z') @ Matrix.Rotation(math.radians(-28), 4, 'Y')
    leaves.append((leaf(ln, 0.48 * ln, seed=sd), m))
lv = merge(*[l for l, _ in leaves], transforms=[(lambda p, m=m: m @ p) for _, m in leaves])
make_obj('Rose_Stem', *stem, mat=green, parent=hero)
make_obj('Rose_Leaves', *lv, mat=green, parent=hero)

# ---------------- đầu hoa nhẹ cho cánh đồng (bản riêng, không thuộc bông chính)
field = bpy.data.objects.new('FieldRose', None); bpy.context.collection.objects.link(field)
field.location = (6, 0, 0)
# hồng vườn: nở rộng, nhìn từ trên thấy vòng xoắn (dáng chén cao cũ nhìn xa giống tulip)
gV, gF, gU0, gU1 = garden_rose(17, 1.0, seed=5, sepal=True)
def part(keep):  # tách cánh (uv1.y ≥ 0) và đài (uv1.y = −1) thành hai lưới
    idx = sorted({i for f in gF for i in f if keep(gU1[f[0]][1])}); remap = {o: n for n, o in enumerate(idx)}
    return [gV[i] for i in idx], [tuple(remap[i] for i in f) for f in gF if keep(gU1[f[0]][1])], [gU0[i] for i in idx], [gU1[i] for i in idx]
make_obj('FieldRose_Petals', *part(lambda l: l >= 0), mat=red, parent=field)
# đài hoa tách riêng: code cũ chỉ lấy FieldRose_Petals nên không bị ảnh hưởng; field.js vẽ thêm phần này màu xanh
make_obj('FieldRose_Sepals', *part(lambda l: l < 0), mat=green, parent=field)

def export(root, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in [root] + list(root.children_recursive):
        o.select_set(True)
    loc = root.location.copy(); root.location = (0, 0, 0)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_texcoords=True,
                              export_normals=True, export_apply=True, export_cameras=False, export_lights=False, export_materials='NONE')
    root.location = loc

export(hero, os.path.join(OUT, 'rose_hero.glb'))
export(field, os.path.join(OUT, 'rose_field.glb'))
print('exported')

# ---------------- ảnh xem trước
sc = bpy.context.scene
world = bpy.data.worlds.new('W'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (*srgb('#f3e7e2'), 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 0.8
cd = bpy.data.cameras.new('cam'); cd.lens = 70
cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam)
cam.location = (2.2, -7.8, 5.9)
cam.rotation_euler = (Vector((0.2, 0, HEAD_Z + 0.1)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.camera = cam
ld = bpy.data.lights.new('key', 'AREA'); ld.energy = 700; ld.size = 3
lo = bpy.data.objects.new('key', ld); sc.collection.objects.link(lo); lo.location = (4, -4, 9)
lo.rotation_euler = (Vector((0, 0, HEAD_Z)) - lo.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = 16 if FAST else 64; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = (480, 600) if FAST else (960, 1200)
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Punchy'
sc.render.filepath = os.path.join(OUT, 'rose_preview.png')
bpy.ops.render.render(write_still=True)
print('XONG')
