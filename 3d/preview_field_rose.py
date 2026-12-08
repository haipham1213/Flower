"""Xem trước hoa cánh đồng: 4 dáng (nụ, hé, nở, nở bung), mỗi bông kèm đài và hai lá kép, hai góc nhìn.
Chạy: python3 3d/preview_field_rose.py <thư_mục_ra>"""
import bpy, sys, os, math
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rose_lib import *
OUT = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
pink = petal_material('pink', '#8e2448', '#e07a98', '#f9d3dd', sss=0.3)
green = solid_material('g', '#2c5a28', 0.5)
leafm = solid_material('leaf', '#3d6b2e', 0.45, sss=0.1)


def rose(stage, x, seed):
    V, F, U0, U1 = garden_rose(scale=1.0, seed=seed, stage=stage)
    ob = make_obj(stage, V, F, U0, U1, mat=pink)
    ob.data.materials.append(green)
    uv1 = ob.data.uv_layers['Data']
    for poly in ob.data.polygons:
        if uv1.data[poly.loop_indices[0]].uv[1] < -0.5:
            poly.material_index = 1
    ob.location = (x, 0, 0)
    for k, ang in enumerate((0.6, 2.9)):
        lv = compound_leaf(seed + k, 5, 1.1)
        lo = make_obj('leaf', *lv, mat=leafm)
        lo.location = (x, 0, -0.05); lo.rotation_euler = (0, 0.35, ang)
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.03, depth=2, location=(x, 0, -1))
    bpy.context.object.data.materials.append(green)


for i, st in enumerate(['bud', 'half', 'open', 'full']):
    rose(st, i * 2.4, 5 + i)
sc = bpy.context.scene
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (*srgb('#eef0f6'), 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.9
ld = bpy.data.lights.new('sun', 'SUN'); ld.energy = 3.5; ld.angle = 0.1
lo = bpy.data.objects.new('sun', ld); sc.collection.objects.link(lo); lo.rotation_euler = (0.7, 0.2, 2.6)   # nắng hơi ngược để thấy xuyên sáng
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 1000, 380
sc.view_settings.view_transform = 'AgX'
for view, (loc, tgt) in {'cheo': ((3.6, -8.5, 6.0), (3.6, 0, 0.1)), 'ngang': ((3.6, -10, 1.6), (3.6, 0, 0.2))}.items():
    cd = bpy.data.cameras.new(view); cd.type = 'ORTHO'; cd.ortho_scale = 10.2
    cam = bpy.data.objects.new(view, cd); sc.collection.objects.link(cam); cam.location = loc
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam; sc.render.filepath = f'{OUT}/{view}.png'; bpy.ops.render.render(write_still=True)
print('XONG')
