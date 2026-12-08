"""
rose_lib.py — sinh hoa hồng bằng toán học cho Blender (bpy).

Mỗi cánh là một lưới (u ngang −0,5..0,5, v dọc 0..1) uốn quanh trục hoa:
  - cánh trong: hẹp, ngả vào trong → khép thành nụ
  - cánh ngoài: rộng, ngả ra ngoài, mép trên cuộn ngược ra như hoa hồng thật
  - các cánh xếp theo góc vàng (137,5°) nên không cánh nào đè thẳng lên cánh khác

Quy ước dữ liệu cho web (Three.js):
  UV 0 "UVMap": u = ngang cánh (0..1), v = dọc cánh (0 gốc → 1 mép)
  UV 1 "Data":  u = pha ngẫu nhiên, v = tầng cánh (0 trong cùng → 1 ngoài cùng)
"""
import bpy, math, random
from mathutils import Vector

TAU = math.tau
GOLD = math.radians(137.507)


def make_obj(name, verts, faces, uv0, uv1, mat=None, parent=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    for layer, data in (("UVMap", uv0), ("Data", uv1)):
        uv = me.uv_layers.new(name=layer)
        for poly in me.polygons:
            for li in poly.loop_indices:
                uv.data[li].uv = data[me.loops[li].vertex_index]
    if smooth:
        me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if mat:
        ob.data.materials.append(mat)
    if parent:
        ob.parent = parent
    return ob


def rose_head(n_petals=26, nu=14, nv=12, scale=1.0, seed=1, openness=1.0):
    """Trả về (verts, faces, uv0, uv1) của đầu hoa, trục +Z, gốc ở (0,0,0), cao ~1 × scale.
    openness 0 → nụ khép, 1 → nở vừa, 1,3 → nở bung."""
    rnd = random.Random(seed)
    V, F, U0, U1 = [], [], [], []
    for i in range(n_petals):
        t = i / max(1, n_petals - 1)                 # 0 trong cùng → 1 ngoài cùng
        a0 = i * GOLD + rnd.uniform(-.08, .08)
        h = (0.5 + 0.55 * t ** 0.7) * rnd.uniform(.94, 1.06)
        span = (1.5 + 1.1 * t) * rnd.uniform(.92, 1.08)      # bề rộng cánh tính theo góc quanh trục (cánh trong quấn kín)
        r0 = 0.03 + 0.2 * t ** 1.2
        z0 = 0.04 * t
        tilt0 = (-0.16 + 0.26 * t ** 2) * openness        # cánh trong ngả vào (khép nụ), cánh ngoài ngả ra
        flare = (0.08 + 0.45 * t ** 3) * openness         # ngả thêm về phía mép, chỉ mạnh ở vài tầng ngoài
        roll = (0.05 + 0.32 * t ** 1.5) * openness        # mép trên cuộn ra (dấu hiệu của hoa hồng)
        ph = rnd.random()
        base = len(V)
        for j in range(nv + 1):
            v = j / nv
            # dáng cánh: gốc hẹp, rộng dần, đầu tròn (nửa elip ở 30 % trên cùng)
            w = 0.32 + 0.68 * min(1.0, v / 0.65) ** 0.6
            if v > 0.68:
                w *= math.sqrt(max(0.0, 1 - ((v - 0.68) / 0.34) ** 2)) * 0.7 + 0.3 * (1 - (v - 0.68) / 0.32)
            tilt = tilt0 + flare * v * v
            r_axis = r0 + h * v * math.sin(tilt)
            z = z0 + h * v * math.cos(tilt) * 0.92
            # đỉnh cánh tròn: hàng v cao nhất co lại theo bề ngang nên mép trên thành đường cong
            for k in range(nu + 1):
                u = k / nu - 0.5
                th = a0 + u * span * w
                edge = abs(u * 2) ** 2
                zt = -h * 0.12 * edge * max(0.0, v - 0.55)       # hai bên đỉnh thấp hơn giữa → đầu cánh tròn
                curl = max(0.0, v - 0.72) / 0.28                  # chỉ 28 % trên cùng của cánh cuộn ra
                r = r_axis + roll * curl ** 2 * h * 0.35 * (0.5 + edge) - 0.012 * (1 - edge) * v
                zz = z + zt - roll * curl ** 2 * h * 0.22 * (0.5 + edge)
                r += 0.01 * math.sin(u * 9 + ph * 6) * v ** 2 * t
                V.append((r * math.cos(th) * scale, r * math.sin(th) * scale, zz * scale))
                U0.append((k / nu, v))
                U1.append((ph, t))
        for j in range(nv):
            for k in range(nu):
                a = base + j * (nu + 1) + k
                F.append((a, a + 1, a + nu + 2, a + nu + 1))
    return V, F, U0, U1


def sepals(n=5, scale=1.0, seed=3):
    """Đài hoa: 5 lá nhọn xanh ở gốc, rủ xuống."""
    rnd = random.Random(seed)
    V, F, U0, U1 = [], [], [], []
    nu, nv = 4, 6
    for i in range(n):
        a0 = i / n * TAU + rnd.uniform(-.1, .1)
        base = len(V)
        for j in range(nv + 1):
            v = j / nv
            w = 0.22 * (1 - v) ** 0.8 * math.sin(math.pi * min(1, v * 3 + 0.2)) + 0.01
            tilt = 0.9 + 1.2 * v
            r = 0.05 + 0.32 * v * math.sin(tilt) * 0.9
            z = 0.06 + 0.32 * v * math.cos(tilt)
            for k in range(nu + 1):
                u = k / nu - 0.5
                th = a0 + u * w * 2.4
                V.append((r * math.cos(th) * scale, r * math.sin(th) * scale, z * scale))
                U0.append((k / nu, v)); U1.append((rnd.random(), 0))
        for j in range(nv):
            for k in range(nu):
                a = base + j * (nu + 1) + k
                F.append((a, a + 1, a + nu + 2, a + nu + 1))
    return V, F, U0, U1


def tube(points, radii, sides=8):
    V, F, U0, U1 = [], [], [], []
    n = len(points)
    prev = None
    for i, p in enumerate(points):
        tdir = (points[min(i + 1, n - 1)] - points[max(i - 1, 0)]).normalized()
        side = prev or (tdir.cross(Vector((0, 0, 1))) if abs(tdir.z) < .99 else Vector((1, 0, 0)))
        side = (side - tdir * side.dot(tdir)).normalized(); prev = side
        up = tdir.cross(side).normalized()
        for k in range(sides):
            a = k / sides * TAU
            V.append(tuple(p + (side * math.cos(a) + up * math.sin(a)) * radii[i]))
            U0.append((k / sides, i / (n - 1))); U1.append((0, 0))
    for i in range(n - 1):
        for k in range(sides):
            a = i * sides + k; b = i * sides + (k + 1) % sides
            F.append((a, a + sides, b + sides, b))
    return V, F, U0, U1


def leaf(length=1.0, width=0.45, seed=5, nu=8, nv=12):
    """Lá hồng: bầu dục mũi nhọn, mép răng cưa, gấp nhẹ theo gân giữa. Gốc ở (0,0,0), mọc theo +X."""
    rnd = random.Random(seed)
    V, F, U0, U1 = [], [], [], []
    for j in range(nv + 1):
        s = j / nv
        w = width * math.sin(math.pi * s ** 0.75) * (1 + 0.08 * math.sin(s * 40))   # răng cưa
        for k in range(nu + 1):
            u = k / nu - 0.5
            y = u * w
            z = -abs(u) * w * 0.35 - 0.12 * s * s * length                       # gấp theo gân + rủ xuống
            V.append((s * length, y, z)); U0.append((k / nu, s)); U1.append((rnd.random(), 0))
    for j in range(nv):
        for k in range(nu):
            a = j * (nu + 1) + k
            F.append((a, a + 1, a + nu + 2, a + nu + 1))
    return V, F, U0, U1


def merge(*parts, transforms=None):
    """Gộp nhiều (V,F,U0,U1); transforms[i] là hàm biến đổi điểm (Vector → Vector) hoặc None."""
    V, F, U0, U1 = [], [], [], []
    for i, (v, f, u0, u1) in enumerate(parts):
        off = len(V)
        tf = transforms[i] if transforms else None
        V += [tuple(tf(Vector(p))) if tf else p for p in v]
        F += [tuple(x + off for x in face) for face in f]
        U0 += u0; U1 += u1
    return V, F, U0, U1


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)


def petal_material(name, base, mid, tip, sss=0.35):
    """Cánh hồng cho Cycles: đậm ở gốc, sáng dần ra mép (theo UV v), tán xạ dưới bề mặt cho cảm giác mỏng, mềm."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    nt.links.new(uv.outputs[0], sep.inputs[0])
    nt.links.new(sep.outputs[1], ramp.inputs[0])
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0; cr.elements[0].color = (*srgb(base), 1)
    cr.elements[1].position = 1.0; cr.elements[1].color = (*srgb(tip), 1)
    e = cr.elements.new(0.45); e.color = (*srgb(mid), 1)
    nt.links.new(ramp.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.55
    if "Subsurface Weight" in b.inputs:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (0.3, 0.05, 0.04)
        nt.links.new(ramp.outputs[0], b.inputs["Subsurface Weight"]) if False else None
    if "Sheen Weight" in b.inputs:
        b.inputs["Sheen Weight"].default_value = 0.15
    return m


def solid_material(name, col, rough=0.6, sss=0.0, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*srgb(col), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if sss and "Subsurface Weight" in b.inputs:
        b.inputs["Subsurface Weight"].default_value = sss
    return m
