"""Xem trước hoa cánh đồng: 3 góc nhìn (trên, chéo 45°, ngang) của bông cũ và bông mới, để so sánh."""
import bpy, sys, os, math
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rose_lib import *
OUT = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
pink = petal_material('pink', '#a8325a', '#e57f9c', '#f8c9d6', sss=0.25)
green = solid_material('g', '#2f5a2a', 0.5)
def place(mesh, x, y, rx=0.0, mat=pink):
    V, F, U0, U1 = mesh
    ob = make_obj('r', V, F, U0, U1, mat=mat); ob.location = (x, y, 0); ob.rotation_euler = (rx, 0, x * 3 + y)
    if len(ob.data.materials) and mat is pink:
        # tô xanh phần đài (uv1.y = −1) bằng vật liệu thứ hai
        ob.data.materials.append(green)
        uv1 = ob.data.uv_layers['Data']
        for poly in ob.data.polygons:
            if uv1.data[poly.loop_indices[0]].uv[1] < -0.5: poly.material_index = 1
    return ob
old = rose_head(11, 5, 4, 1.0, seed=21, openness=1.0)
for row, (mesh, name) in enumerate([(old, 'old'), (garden_rose(17, 1.0, seed=5), 'new')]):
    for c in range(3):
        place(mesh, c * 2.6, -row * 2.6)
    tris = sum(len(f) - 2 for f in mesh[1]); print(name, 'tris', tris)
sc = bpy.context.scene
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (*srgb('#eef0f6'), 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.9
ld = bpy.data.lights.new('sun', 'SUN'); ld.energy = 3.5; lo = bpy.data.objects.new('sun', ld); sc.collection.objects.link(lo); lo.rotation_euler = (0.6, 0.3, 0.8)
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 16; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 600, 420
sc.view_settings.view_transform = 'AgX'
for view, (loc, tgt) in {'tren': ((2.6, -1.3, 9), (2.6, -1.3, 0)), 'cheo': ((2.6, -9, 6.5), (2.6, -1.3, 0.2)), 'ngang': ((2.6, -10, 0.9), (2.6, -1.3, 0.3))}.items():
    cd = bpy.data.cameras.new(view); cd.type = 'ORTHO'; cd.ortho_scale = 7.5
    cam = bpy.data.objects.new(view, cd); sc.collection.objects.link(cam); cam.location = loc
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam; sc.render.filepath = f'{OUT}/{view}.png'; bpy.ops.render.render(write_still=True)
print('XONG')
