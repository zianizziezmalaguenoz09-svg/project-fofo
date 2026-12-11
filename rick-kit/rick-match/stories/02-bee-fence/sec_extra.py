_A_SAVED = a
# lines 4-14 (exec'd inside anim_bee_sec.py after the L1-L3 props exist). Defines new people/props, env grade, and the overrides
# pose_toons / pose_props / dof_at / paint_all_faces.
import numpy as _np
import toon_cow as TC
from mathutils import Euler
PAT = lambda f, a, b: max(0.0, min(1.0, (f - a) / float(b - a)))
def lerpv(a, b, t): return a.lerp(b, t)
def GZ(x, y): return V(x, y, gz(x, y))
RIGHT = lambda: cam.matrix_world.to_quaternion() @ V(1, 0, 0)
UPV = lambda: cam.matrix_world.to_quaternion() @ V(0, 1, 0)

# ---------------------------------------------------------------------------------------------- environment grade (day / night / warm)
GRADES = dict(day=((1.0, 1.0, 1.0), 0.0), night=((0.52, 0.62, 0.88), 0.0), dawn=((0.85, 0.72, 0.78), 0.0), warm=((1.05, 0.97, 0.82), 0.0))
TINT = [(1.0, 1.0, 1.0)]
def set_grade(wl, ex): TINT[0] = wl
def post_grade(path):
    t = TINT[0]
    if max(abs(t[0] - 1), abs(t[1] - 1), abs(t[2] - 1)) < 0.02: return
    img = bpy.data.images.load(path); img.colorspace_settings.name = 'Non-Color'; n = len(img.pixels); px = _np.empty(n, _np.float32); img.pixels.foreach_get(px); px = px.reshape(-1, 4)
    rgb = px[:, :3]; lum = (rgb * _np.array([0.3, 0.59, 0.11], _np.float32)).sum(1, keepdims=True)
    out = rgb * _np.array(t, _np.float32) + (1 - lum) * 0.025 * _np.array([0.55, 0.50, 1.0], _np.float32) * (1.0 - min(t))
    px[:, :3] = _np.clip(out, 0, 1); img.pixels.foreach_set(px.reshape(-1)); img.file_format = 'PNG'; img.filepath_raw = path; img.save(); bpy.data.images.remove(img)
def grade_at(f):
    def mix(a, b, t): return tuple(x + (y - x) * t for x, y in zip(GRADES[a][0], GRADES[b][0])), GRADES[a][1] + (GRADES[b][1] - GRADES[a][1]) * t
    if f < 292: return GRADES["day"]
    if f < 387: return GRADES["night"]
    if f < 467:
        t = PAT(f, 387, 466)
        return mix("night", "dawn", t / 0.7) if t < 0.7 else mix("dawn", "day", (t - 0.7) / 0.3)
    if f < 551: return GRADES["night"]
    if f < 1034: return GRADES["day"]
    if f < 1408: return GRADES["night"]
    return GRADES["warm"]
MOON = bpy.data.objects.new("moon", bpy.data.meshes.new("moon")); sc.collection.objects.link(MOON)
import bmesh as _bm
_b = _bm.new(); _bm.ops.create_uvsphere(_b, u_segments=24, v_segments=12, radius=1.0); _b.to_mesh(MOON.data); _b.free()
_mm = bpy.data.materials.new("moon_mat"); _mm.use_nodes = True; _mn = _mm.node_tree.nodes; _mn.remove(_mn["Principled BSDF"])
_me = _mn.new("ShaderNodeEmission"); _me.inputs["Color"].default_value = (1.0, 0.97, 0.85, 1); _me.inputs["Strength"].default_value = 6.0
_mm.node_tree.links.new(_me.outputs[0], _mn["Material Output"].inputs["Surface"]); MOON.data.materials.append(_mm)
MOON.location = V(-70, 400, 185); MOON.scale = V(14, 14, 14); MOON.visible_shadow = False; MOON.visible_glossy = False

def _mat_alpha(name, col, emit=0.0, rough=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links.new
    for n in list(N): N.remove(n)
    oi = N.new("ShaderNodeObjectInfo"); tr = N.new("ShaderNodeBsdfTransparent"); mx = N.new("ShaderNodeMixShader"); out = N.new("ShaderNodeOutputMaterial")
    if emit > 0:
        sh = N.new("ShaderNodeEmission"); sh.inputs["Color"].default_value = col; sh.inputs["Strength"].default_value = emit
    else:
        sh = N.new("ShaderNodeBsdfDiffuse"); sh.inputs["Color"].default_value = col; sh.inputs["Roughness"].default_value = rough
    L(oi.outputs["Alpha"], mx.inputs[0]); L(tr.outputs[0], mx.inputs[1]); L(sh.outputs[0], mx.inputs[2]); L(mx.outputs[0], out.inputs["Surface"])
    return m
def amber_mat(name, es):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.7, 0.24, 0.01, 1); b.inputs["Roughness"].default_value = 0.3; b.inputs["Specular IOR Level"].default_value = 0.2
    b.inputs["Emission Color"].default_value = (1.0, 0.30, 0.02, 1); b.inputs["Emission Strength"].default_value = es; return m
def _sph(name, mat, r=1.0, seg=16):
    me = bpy.data.meshes.new(name); b = _bm.new(); _bm.ops.create_uvsphere(b, u_segments=seg, v_segments=seg // 2, radius=r); b.to_mesh(me); b.free()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.data.materials.append(mat); o.visible_shadow = False; o.hide_render = True; return o
def _torus(name, mat, R=1.0, r=0.04):
    me = bpy.data.meshes.new(name); b = _bm.new()
    import math as _m
    n1, n2 = 48, 8
    verts = [[b.verts.new(((R + r * _m.cos(j * 2 * _m.pi / n2)) * _m.cos(i * 2 * _m.pi / n1), (R + r * _m.cos(j * 2 * _m.pi / n2)) * _m.sin(i * 2 * _m.pi / n1), r * _m.sin(j * 2 * _m.pi / n2))) for j in range(n2)] for i in range(n1)]
    for i in range(n1):
        for j in range(n2): b.faces.new((verts[i][j], verts[(i + 1) % n1][j], verts[(i + 1) % n1][(j + 1) % n2], verts[i][(j + 1) % n2]))
    b.to_mesh(me); b.free(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.data.materials.append(mat); o.visible_shadow = False; o.hide_render = True; return o
def setalpha(o, a): o.color = (1, 1, 1, max(0.0, min(1.0, a)))

# ---------------------------------------------------------------------------------------------- toon windows + roots
scientist = TR.Toon("scientist", "scientist", 1.72, key, cam, seed=14, root=lambda f: SCI_ROOT(f))
WIN = {"farmer": [(0, 114), (467, 550), (909, 1033), (1408, 1555)], "nb1": [(115, 151), (467, 550), (1408, 1555)], "nb2": [(115, 151), (1408, 1555)],
       "nb3": [(115, 151), (1408, 1555)], "scientist": [(551, 757)]}
ALLT = {"farmer": farmer, "nb1": nbs[0], "nb2": nbs[1], "nb3": nbs[2], "scientist": scientist}
def active(nm, f): return any(a <= f <= b for a, b in WIN[nm])
def FACE_FRAMES(nm, frames): return [f for f in frames if active(nm, f)]
def pose_toons(f, faces=None, sub=0.0):
    for nm, t in ALLT.items():
        on = active(nm, f)
        if on: t.pose(f, faces[(t.name, f)] if faces else None, sub)
        toon_show(t, on)
def paint_all_faces(frames):
    for nm, t in ALLT.items():
        fr_ = FACE_FRAMES(nm, frames)
        if fr_: FACEPNG.update(TR.paint_faces([t], fr_, python=PY))

# base keys / helpers
def base(t, f, **kw):
    d = dict(dir=1, turn=0.0, lean=0, tilt=0, eo=0.85, ew=0.0, arc=0.0, look=0.0, brow=0.0, mo_open=0.0, mo_smile=0.5, mo_wide=0.95, mo_asym=0.3, mo_teeth=0.0,
             gL=0, gR=0, aLx=-0.9, aLy=1.9, aRx=1.15, aRy=1.9, fL=0, fR=0, eL=1, eR=1, squash=1.0, hop=0.0, hdy=0.0)
    d.update(kw); t.key(f, **d)

# ---------------------------------------------------------------------------------------------- shared props
def mk_pot(nm):
    mb = W.P.MB(); W.P.lathe(mb, [(0, 0), (0.15, 0.0), (0.21, 0.06), (0.2, 0.2), (0.17, 0.23), (0.0, 0.2)], 16, mi=0)
    o = mb.build(nm, [W.P.solid_mat("pot_metal", "#8a8f9a", rough=0.35, metal=0.9)], None, sharp=0)
    try: TC.add_ink(o, 0.012)
    except Exception: pass
    return o
POTS = [mk_pot("pot%d" % i) for i in range(4)]
def mk_torch():
    mb = W.P.MB(); W.P.tube(mb, (0, 0, 0), (0, 0, 0.8), 0.035, segs=7, mi=0)
    o = mb.build("torch", [W.P.M_wood("torch_wood", "#5a3a22", size=0.4)], None, sharp=0)
    fm = _mat_alpha("flame_mat", (1.0, 0.55, 0.12, 1), emit=14.0); fl = _sph("flame", fm, 1.0); fl.scale = V(0.1, 0.1, 0.2); fl.hide_render = True; setalpha(fl, 1.0)
    ld = bpy.data.lights.new("torch_light", "POINT"); ld.energy = 260; ld.color = (1.0, 0.6, 0.25); ld.shadow_soft_size = 0.12
    lo = bpy.data.objects.new("torch_light", ld); sc.collection.objects.link(lo)
    return o, fl, lo
TORCH, FLAME, TLIGHT = mk_torch()
def mk_binoc():
    mb = W.P.MB()
    for sx in (-0.05, 0.05): W.P.tube(mb, (sx, 0, 0), (sx, 0.18, 0), 0.032, segs=8, mi=0)
    return mb.build("binoculars", [W.P.solid_mat("binoc_mat", "#2a2a30", rough=0.4)], None, sharp=0)
BINOC = mk_binoc()
def mk_jar():
    mb = W.P.MB(); W.P.lathe(mb, [(0, 0), (0.1, 0), (0.12, 0.05), (0.12, 0.22), (0.09, 0.27), (0.09, 0.31), (0, 0.31)], 16, mi=0)
    o = mb.build("jar", [W.P.solid_mat("jar_honey", "#f0a010", rough=0.2)], None, sharp=0)
    gm = amber_mat("jar_glow", 0.9); o.data.materials.clear(); o.data.materials.append(gm); o.visible_shadow = True
    lb = W.P.MB(); W.P.box(lb, (0, -0.122, 0.14), (0.13, 0.012, 0.1), mi=0); lb.build("jar_label", [W.P.solid_mat("jar_label_m", "#f4ead0", rough=0.8)], o, sharp=0)
    ld = bpy.data.lights.new("jar_light", "POINT"); ld.energy = 0; ld.color = (1.0, 0.7, 0.3); ld.shadow_soft_size = 0.2
    lo = bpy.data.objects.new("jar_light", ld); sc.collection.objects.link(lo); return o, lo
JAR, JARL = mk_jar()
_gl = bpy.data.lights.new('glint', 'POINT'); _gl.energy = 0; _gl.color = (1.0, 0.8, 0.45); _gl.shadow_soft_size = 0.5
GLINT = bpy.data.objects.new('glint', _gl); sc.collection.objects.link(GLINT)
_sl = bpy.data.lights.new('standlight', 'POINT'); _sl.energy = 0; _sl.color = (1.0, 0.7, 0.35); _sl.shadow_soft_size = 0.4
STL = bpy.data.objects.new('standlight', _sl); sc.collection.objects.link(STL)
HENS = [o for o in bpy.data.objects if o.name.startswith('hen')]
for _o in list(HENS):
    for _c in _o.children_recursive:
        if _c not in HENS: HENS.append(_c)
JARLBL = JAR.children[0] if JAR.children else JAR

# the safari truck + the big loudspeaker (L7-L8)
def mk_truck():
    root = W.P._root("truck", (0, 0, 0), 0.0); body = W.P.MB(); dark = W.P.MB()
    W.P.box(body, (0, 0, 0.75), (4.9, 1.9, 0.5), bevel=0.06, grain=0, mi=0)          # chassis
    W.P.box(body, (1.2, 0, 1.65), (1.9, 1.8, 1.3), bevel=0.14, grain=0, mi=0)         # cab
    W.P.box(body, (-1.3, 0.9, 1.25), (2.2, 0.08, 0.5), bevel=0.02, grain=0, mi=0); W.P.box(body, (-1.3, -0.9, 1.25), (2.2, 0.08, 0.5), bevel=0.02, grain=0, mi=0)
    W.P.box(body, (-2.4, 0, 1.25), (0.08, 1.8, 0.5), bevel=0.02, grain=0, mi=0)
    W.P.box(dark, (1.55, 0.0, 1.95), (1.2, 1.82, 0.5), bevel=0.05, grain=0, mi=0)       # windows band (dark)
    for sx in (-1.55, 1.55):
        for sy in (-0.98, 0.98): W.P.tube(dark, (sx, sy - 0.12, 0.45), (sx, sy + 0.12, 0.45), 0.46, segs=16, mi=0)
    o1 = body.build("truck_body", [W.P.tex_mat("truck_paint", "weathered_planks", "#d6c088", contrast=0.5, size=1.0, rough=0.7, bump=0.2, mottle=0.3)], root, sharp=40)
    o2 = dark.build("truck_dark", [W.P.solid_mat("truck_dark_mat", "#1c1c24", rough=0.6)], root, sharp=40)
    for o in (o1, o2):
        try: TC.add_ink(o, 0.03)
        except Exception: pass
    sp = W.P.MB(); W.P.box(sp, (0, 0, 0), (0.9, 0.7, 0.7), bevel=0.05, grain=0, mi=0)
    W.P.lathe(sp, [(0.12, 0.0), (0.22, 0.2), (0.5, 0.65), (0.55, 0.7)], 20, M=Matrix.Translation((0, -0.35, 0)) @ Matrix.Rotation(math.pi / 2, 4, "X"), mi=1)
    spo = sp.build("speaker", [W.P.solid_mat("speaker_box", "#2a2a30", rough=0.5), W.P.solid_mat("speaker_horn", "#d8d8e0", rough=0.3, metal=0.7)], root, sharp=40)
    try: TC.add_ink(spo, 0.02)
    except Exception: pass
    spo.location = (-1.3, 0.0, 1.6); spo.scale = (1.6, 1.6, 1.6)
    return root
TRUCK = mk_truck(); TRUCK.location = GZ(-3.8, 9.8); TRUCK.rotation_euler = (0, 0, math.radians(0))
HORN_W = TRUCK.location + V(-1.3, -1.68, 1.6)
BTN_P = TRUCK.location + V(-0.7, -0.62, 1.75)
_bm_ = bpy.data.materials.new('btn_red'); _bm_.use_nodes = True; _bm_.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.9, 0.08, 0.06, 1)
BTNO = _sph('btn', _bm_, 0.09, 12); BTNO.location = BTN_P + V(0, 0.02, 0); BTNO.hide_render = True   # horn mouth (faces -y)
RINGS = [_torus("ring%d" % i, _mat_alpha("ringm%d" % i, (1.0, 0.95, 0.7, 1), emit=3.0), 1.0, 0.07) for i in range(6)]
PUFFS = [_sph("puff%d" % i, _mat_alpha("puffm%d" % i, (0.82, 0.62, 0.42, 1), rough=1.0), 1.0, 12) for i in range(48)]
WILD = W.hive("wild_hive", V(6.35, 12.6, 5.05), 0.4, col="#8a6a3a", roof="#6a5a3a")
WILD.scale = V(1.8, 1.8, 1.8)
SCALE_OBJS = [o for o in bpy.data.objects if o.name.startswith("scale_")] + [bpy.data.objects.get("scale_beam")]
SCALE_OBJS = [o for o in SCALE_OBJS if o] + list(SCL["chains"]) + list(SCL["pans"]) + [c for p_ in SCL["pans"] for c in p_.children_recursive]

# ---------------------------------------------------------------------------------------------- elephants
def mk_ele(tag, k): return Elephant(tag, k)
HERD = [mk_ele("hd%d" % i, k) for i, k in enumerate((1.0, 0.9, 0.9, 0.7, 0.45, 0.4))]
HERD_OFF = [(0, 0), (-4, 5), (3.5, 7), (-8, 9.5), (-5.5, 3.5), (5.5, 4.5)]
FIELD = HERD
TEN = HERD + [mk_ele("tn%d" % i, 0.62) for i in range(4)]
BULL = mk_ele("bull", 0.9)
SAV = [HERD[1], HERD[3], HERD[4]]
FLEE = [HERD[0], HERD[1], HERD[3], HERD[4]]
ALL_ELE = TEN + [BULL]
def hide_all_ele():
    for e in ALL_ELE: e.hide(True)
def walk(e, g, f, spd, ph, sx=1.0, size=1.0, extra_ang=0.0, ear=None):
    bob = 0.05 * size * spd * abs(math.sin(f * 0.34 * min(2.0, 0.6 + spd) + ph))
    e.place(V(g.x, g.y, g.z + bob), angle=extra_ang + 1.6 * spd * math.sin(f * 0.34 * min(2.0, 0.6 + spd) + ph), sx=sx, sy=1.0 + 0.012 * math.sin(f * 0.5 + ph),
            ear=(ear if ear is not None else 14.0 * math.sin(f * 0.26 + ph)))
def SM5(t):
    t = max(0.0, min(1.0, t)); return t * t * t * (t * (6 * t - 15) + 10)
def gallop(e, x, y, f, size, sx, ph, stride=2.6):
    phs = x / stride * (1.0 if sx < 0 else -1.0) + ph
    z = 0.30 * size * abs(math.sin(math.pi * phs)); pitch = 5.0 * math.sin(2 * math.pi * phs + 0.6) + (-3.0 if sx < 0 else 3.0)
    e.place(GZ(x, y) + V(0, 0, z), angle=pitch, sx=sx, sy=1.0 + 0.07 * math.sin(2 * math.pi * phs + 1.2), ear=42 * math.sin(2 * math.pi * phs * 1.0 + ph))
    return phs
BEES2 = [Bee("sw%d" % i, 0.08) for i in range(40)]
BEES_PICT = [Bee("pc%d" % i, 0.16) for i in range(6)]
for b_ in BEES2 + BEES_PICT: b_.hide(True)

# ---------------------------------------------------------------------------------------------- fence wires (dynamic, L11-L13) + ring wire (aerial)
def mk_curve(name, n, bevel=0.007, col="#b4b8c0"):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = bevel; cu.resolution_u = 2
    sp = cu.splines.new("POLY"); sp.points.add(n - 1); o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o)
    o.data.materials.append(W.P.solid_mat("wire_mat2_" + name, col, rough=0.35, metal=0.9)); o.hide_render = True; return o
WN = 41; WX0, WX1 = -20.0, 36.0
DYN = [mk_curve("dynwire%d" % k, WN) for k in range(4)]
WZ = (1.95, 1.45, 0.95, 0.5)
def set_wires(push_x, push_amt, vis):
    for k, o in enumerate(DYN):
        o.hide_render = not vis
        if not vis: continue
        sp = o.data.splines[0]
        for i in range(WN):
            x = WX0 + (WX1 - WX0) * i / (WN - 1); w = math.exp(-((x - push_x) / (2.0 + 0.0)) ** 2) * push_amt * (1.0 if k == 0 else 0.55 * (1 - 0.18 * k))
            z = WZ[k] - 0.05 * math.sin(math.pi * ((x % 3.0) / 3.0)); sp.points[i].co = (x, W.FENCE_Y - 0.085 - w, z - 0.5 * w * (1.0 if k < 3 else 0.3), 1.0)
STATIC_WIRE = bpy.data.objects.get("fence_wire")
SHED_OBJS = [o for o in bpy.data.objects if o.name.startswith('shed')]
FENCE_OBJS = [o for o in bpy.data.objects if o.name.startswith(("fence_", "honey_sign"))]
for _o in list(FENCE_OBJS):
    for _c in _o.children_recursive:
        if _c not in FENCE_OBJS: FENCE_OBJS.append(_c)
RING_PTS = [(-4, 5), (24, 5), (24, 40), (-4, 40), (-4, 5)]
RINGW = []
for k, (p0, p1) in enumerate(zip(RING_PTS[:-1], RING_PTS[1:])):
    o = mk_curve("ringwire%d" % k, 11, bevel=0.10, col="#c8ccd4")
    for i in range(11):
        t = i / 10.0; x = p0[0] + (p1[0] - p0[0]) * t; y = p0[1] + (p1[1] - p0[1]) * t; o.data.splines[0].points[i].co = (x, y, gz(x, y) + 2.7, 1.0)
    RINGW.append(o)
RINGW[0].hide_render = True; RINGW = RINGW[1:]
RING_HIVES = []
_rpm = W.P.MB()
for i, (x, y) in enumerate([(-4, 15), (-4, 25), (-4, 35), (24, 15), (24, 25), (24, 35), (0, 40), (10, 40), (20, 40), (24, 5), (-4, 40), (-4, 5)]):
    _c = ("#e8402a", "#2a8ae8", "#f2b81c", "#3cc060")[i % 4]; h_ = W.hive("ringhive%d" % i, (x, y, gz(x, y) + 2.7), 0.0, col=_c, roof=_c); h_.scale = V(3.6, 3.6, 3.6)
    for _sx in (-0.8, 0.8): W.P.tube(_rpm, (x + _sx, y, gz(x, y) - 0.2), (x + _sx, y, gz(x, y) + 0.6), 0.13, segs=6, mi=0); RING_HIVES.append(h_)
SW_X = [5.9, 7.0, 8.1, 12.3, 13.4, 14.5, 15.6, 16.7]
SWH = [W.hive("swh%d" % i, (x, W.FENCE_Y - 0.1, W.TOP_WIRE), 0.0, col=("#e8402a", "#2a8ae8", "#f2b81c", "#3cc060")[i % 4], roof=("#8a3a2a", "#2a4a8a", "#8a6a1a", "#2a6a3a")[i % 4]) for i, x in enumerate(SW_X)]
for _h in SWH: _h.scale = V(1.2, 1.2, 1.2); _h.hide_render = True
_src = [o for o in bpy.data.objects if o.name.startswith("corn") and o.type == "EMPTY" and o.instance_collection]
_cols = list({o.instance_collection for o in _src}); _rng = __import__("random").Random(5); RC = []
_x = -2.5
while _x < 13.8 and _cols:
    _y = 8.5
    while _y < 39.0:
        px_ = _x + _rng.gauss(0, 0.06); py_ = _y + _rng.gauss(0, 0.06)
        if (px_ - 6.9) ** 2 + (py_ - 13.4) ** 2 > 20.0:
            e_ = bpy.data.objects.new("ringcorn", None); e_.instance_type = "COLLECTION"; e_.instance_collection = _rng.choice(_cols); sv_ = _rng.uniform(0.9, 1.15)
            e_.scale = (sv_, sv_, sv_); e_.location = (px_, py_, gz(px_, py_) - 0.03); e_.rotation_euler = (0, 0, _rng.uniform(0, 6.28)); e_.hide_render = True; sc.collection.objects.link(e_); RC.append(e_)
        _y += _rng.uniform(0.36, 0.48)
    _x += 0.95
RINGW.append(_rpm.build('ring_posts', [W.P.solid_mat('ring_post_m', '#6a4a30', rough=0.9)], None, sharp=0)); RINGW[-1].hide_render = True
FENCE_HIVES = [bpy.data.objects.get("hive%d" % k) for k in range(12)]
FENCE_HIVES = [h for h in FENCE_HIVES if h]
NEWH = [W.hive("newhive%d" % i, (2.35 + 3.0 * i, W.FENCE_Y - 0.1, W.TOP_WIRE), 0.0, col=("#3a7ab8", "#4a9a5a", "#c8482e", "#d8a22a")[i], roof="#8a3a2a") for i in range(4)]
QH = [W.hive("qhive%d" % i, (0, 0, 0), 0.0, col=("#c8482e", "#3a7ab8", "#d8a22a")[i], roof="#5a7a3a") for i in range(3)]

# ---------------------------------------------------------------------------------------------- honey stand (L14)
def mk_stand():
    root = W.P._root("honey_stand", (-1.5, 3.6, gz(-1.5, 3.6)), 0.0); mb = W.P.MB(); rf = W.P.MB()
    W.P.box(mb, (0, 0, 0.5), (2.6, 0.9, 1.0), bevel=0.04, grain=0, mi=0)
    for sx in (-1.25, 1.25): W.P.tube(mb, (sx, 0.35, 0), (sx, 0.35, 2.5), 0.05, segs=6, mi=0)
    W.P.box(rf, (0, 0.1, 2.55), (3.0, 1.5, 0.08), M=Matrix.Rotation(-0.12, 4, "X"), bevel=0.02, grain=0, mi=0)
    mb.build("stand_body", [W.P.tex_mat("stand_wood", "weathered_planks", "#9a6a3a", contrast=0.7, size=0.8, rough=0.85, bump=0.35, mottle=0.3)], root, sharp=40)
    ro = rf.build("stand_roof", [W.P.tex_mat("stand_roof_m", "rusty_metal_04", "#6a8a4a", contrast=0.8, size=0.9, proj="BOX", rough=0.6, metal=0.4)], root, sharp=40)
    for o in (bpy.data.objects.get("stand_body"), ro):
        try: TC.add_ink(o, 0.03)
        except Exception: pass
    jm = amber_mat("stand_jar_glow", 0.2); lbm = W.P.MB()
    for i in range(7):
        jb = W.P.MB(); W.P.lathe(jb, [(0, 0), (0.09, 0), (0.1, 0.04), (0.1, 0.19), (0.075, 0.23), (0.075, 0.26), (0, 0.26)], 14, M=Matrix.Translation(((i - 3) * 0.33, -0.1 + 0.05 * (i % 2), 1.02)), mi=0)
        o = jb.build("stand_jar%d" % i, [jm], root, sharp=0); W.P.box(lbm, ((i - 3) * 0.33, -0.205 + 0.05 * (i % 2), 1.14), (0.12, 0.012, 0.09), mi=0)
    lbm.build("stand_labels", [W.P.solid_mat("stand_label_m", "#f4ead0", rough=0.8)], root, sharp=0)
    return root
STAND = mk_stand()
SIGN2 = W.honey_sign((-1.5, 3.2, gz(-1.5, 3.2) + 2.3), 0.0); SIGN2.scale = V(0.8, 0.8, 0.8)
for _c in SIGN2.children_recursive:
    if "posts" in _c.name: _c.hide_render = True; _c["perm_hidden"] = 1
_sm = W.P.MB()
for _sx in (-0.8, 0.8): W.P.tube(_sm, (-1.5 + _sx * 0.8, 3.25, gz(-1.5, 3.25) + 2.5), (-1.5 + _sx * 0.8, 3.25, gz(-1.5, 3.25) + 3.1), 0.05, segs=6, mi=0)
SUPP = _sm.build("sign_sup", [W.P.solid_mat("sign_sup_m", "#6a4a30", rough=0.9)], None, sharp=0)
for _c in SIGN2.children:
    if 'board' not in _c.name and 'posts' not in _c.name: _c.location.x += 0.59
SIGN_OBJS = [SIGN2, SUPP] + [c for c in SIGN2.children_recursive if "posts" not in c.name]
STAND_P = V(-1.5, 3.6, 0.0)

# ---------------------------------------------------------------------------------------------- roots (positions) per frame
FP = {}   # filled below
def farm_root(f):
    if f < 300: return FARM_P.copy()
    if f < 551: return GZ(3.0, 4.3)
    if f < 1034:   # L10: hangs a hive every 3 m, hopping along the wire
        xs = [(909, 1.5), (927, 1.5), (934, 4.5), (949, 4.5), (956, 7.5), (971, 7.5), (978, 10.5), (1033, 10.5)]
        for (a, xa), (b, xb) in zip(xs[:-1], xs[1:]):
            if a <= f <= b: u = PAT(f, a, b); return GZ(xa + (xb - xa) * u * u * (3 - 2 * u), 4.25)
        return GZ(10.5, 4.25)
    return GZ(STAND_P.x, STAND_P.y + 0.5)
FARM_ROOT[0] = farm_root
NB_ROOT[0] = lambda f: (GZ(4.4, 4.5) if f < 700 else GZ(-8.0, 3.2))
NB_ROOT[1] = lambda f: GZ(-9.1, 3.3)
NB_ROOT[2] = lambda f: GZ(-10.2, 3.5)
def _nb_root_fix(f, k):
    return NB_P[k].copy() if f < 300 else GZ((-8.0, -9.1, -10.2)[k], 3.3 if k else 3.0)
NB_ROOT[0] = lambda f: (NB_P[0].copy() if f < 300 else (GZ(5.2, 4.5) if f < 700 else GZ(-8.0, 3.0)))
NB_ROOT[1] = lambda f: (NB_P[1].copy() if f < 300 else GZ(-9.2, 3.3))
NB_ROOT[2] = lambda f: (NB_P[2].copy() if f < 300 else GZ(-10.3, 3.5))
_nb_old = list(NB_ROOT)
def _nbq(k):
    bx, by = ((-4.0, 2.5), (-5.1, 2.7), (-6.2, 2.9))[k]
    return lambda f: (_nb_old[k](f) if f < 1408 else GZ(bx - 6.0 * (1.0 - smooth(1408 + 6 * k, 1458 + 8 * k, f)), by))
for _k in range(3): NB_ROOT[_k] = _nbq(_k)
def SCI_ROOT(f): return GZ(1.4, 9.4) if f < 654 else (GZ(-4.15, 7.3) if f < 701 else GZ(-4.0, 8.5))
SCI_P = V(1.4, 9.4, 0.0)

# ---------------------------------------------------------------------------------------------- acting (L6, L7-8, L10, L14)
HMAP = {}
# L6: farmer bangs two pots, nb1 holds a torch and a pot; the farmer slumps on 'everything' (~f540)
for t, ph in ((farmer, 0), (nbs[0], 2)):
    base(t, 467, dir=(1 if t is farmer else -1), arc=0.0, eo=1.0, ew=0.5, brow=0.5, brow_lift=0.4, mo_open=0.6, mo_smile=-0.4, look=0.4)
    for j, f in enumerate(range(468 + ph, 535, 4)):
        a_ = j % 2
        k_ = dict(aLx=-0.7, aLy=(4.5 if a_ else 3.4), aRx=1.0, aRy=(3.4 if a_ else 4.5), lean=(3 if a_ else -3), hop=(0.04 if a_ else 0.0), tilt=(4 if a_ else -4),
                  mo_open=(0.7 if a_ else 0.35), brow=0.5, brow_lift=0.4, mo_smile=-0.3, eo=1.0, ew=0.5)
        if t is nbs[0]: k_.update(aLx=-0.7, aLy=5.2 + 0.2 * a_)   # the torch arm stays up
        t.key(f, **k_)
base(farmer, 538, dir=1, eo=0.5, brow=0.45, brow_lift=0.0, mo_open=0.0, mo_smile=-0.9, mo_asym=0.0, look=-0.2)
farmer.key(546, aLx=-0.4, aLy=1.3, aRx=0.9, aRy=1.3, lean=-6, tilt=-16, squash=0.94, hdy=-0.08, eo=0.4, mo_open=0.0, mo_smile=-1.0, brow=0.5)
farmer.key(550, aLx=-0.4, aLy=1.3, aRx=0.9, aRy=1.3, lean=-7, tilt=-17, squash=0.93, hdy=-0.1, eo=0.35, mo_smile=-1.0, brow=0.55)
base(nbs[0], 538, dir=-1, eo=0.85, mo_smile=-0.3, brow=0.4, aLx=-0.7, aLy=5.2, aRx=1.0, aRy=3.6)
nbs[0].key(550, aLx=-0.7, aLy=5.0, aRx=0.9, aRy=2.2, eo=0.6, mo_smile=-0.6, tilt=-6, lean=-3)
# L7: scientist raises the binoculars (look right), notes; L8 she presses the speaker button
base(scientist, 551, dir=1, aLx=-0.4, aLy=2.2, aRx=0.8, aRy=2.2, look=0.5)
scientist.key(562, aLx=-0.3, aLy=4.9, aRx=0.55, aRy=4.9, fL=1, fR=1, lean=2, look=0.9, eo=0.9, mo_smile=0.2, brow=0.1)
for j, f in enumerate(range(570, 650, 9)): scientist.key(f, lean=(3 if j % 2 else 1), tilt=(3 if j % 3 == 0 else -2), look=(0.9 if j % 2 else 0.6), aLy=4.9 + 0.05 * (j % 2))
scientist.key(640, aLx=-0.8, aLy=1.9, aRx=1.0, aRy=3.4, fL=0, fR=0, lean=0, look=0.8, eo=1.0, ew=0.5, mo_open=0.3, mo_smile=0.6)     # spots it, points
base(scientist, 654, dir=-1, aLx=-0.6, aLy=1.9, aRx=0.7, aRy=2.4, look=-0.6, eo=0.95, mo_smile=0.5)
scientist.key(662, gR=1, fR=1, lean=-3, look=-0.8, mo_smile=0.8, eo=1.0)
for j, f in enumerate(range(668, 700, 8)): scientist.key(f, gR=1, fR=1, lean=(-5 if j % 2 else -3), look=-0.8)
scientist.key(699, gR=0, fR=0, lean=0)
for j, f in enumerate(range(704, 757, 8)): scientist.key(f, dir=-1, lean=(2 if j % 2 else -1), look=(0.8 if j % 2 else 0.4))
scientist.grab = {"L": lambda f: BTN_P.copy(), "R": lambda f: BTN_P + V(0.0, 0.0, 0.0) + V(0, 0.05 * max(0.0, math.sin((f - 664) * 0.55)), 0)}
# L10: the farmer hangs a hive every 3 m: carry (grab), hook, step on
HVT = [(912, 924), (934, 946), (956, 968), (978, 990)]   # carry windows (start, hooked)
hang_x = [2.35, 5.35, 8.35, 11.35]
def cur_hive(f):
    for i, (a, b) in enumerate(HVT):
        if a <= f < b + 1:
            u = ease(PAT(f, a, b)); hook = V(hang_x[i], W.FENCE_Y - 0.1, W.TOP_WIRE); r = farm_root(f)
            return i, V(r.x + 0.45, r.y - 0.4, 1.35).lerp(hook, u)
    return None, None
def hive_hands(side, f):
    i, p = cur_hive(f)
    if p is None: p = farm_root(f) + V(0.45, -0.4, 1.35)
    return p + V(0.30 * side, -0.05, -0.38)
base(farmer, 909, dir=1, aLx=-0.6, aLy=1.9, aRx=0.7, aRy=1.9, look=0.7, mo_smile=0.9, mo_open=0.2, eo=0.9)
for i, (a, b) in enumerate(HVT):
    farmer.key(a, gL=1, gR=1, fL=1, fR=1, lean=3, hop=0.0)
    farmer.key(b - 1, gL=1, gR=1, lean=5, squash=1.04)
    farmer.key(b + 1, gL=0, gR=0, fL=0, fR=0, aLx=-0.4, aLy=6.1, aRx=1.2, aRy=5.9, lean=3, squash=1.0)
    farmer.key(b + 6, aLx=-0.9, aLy=2.8, aRx=1.1, aRy=2.8, lean=-2)
farmer.grab = {"L": lambda f: hive_hands(-1, f), "R": lambda f: (hive_hands(1, f) if f < 1034 else JAR_T(f))}
# L14: farmer at his stand, proud; lifts the glowing jar on 'honey' (last word, ~f1530)
base(farmer, 1408, dir=1, aLx=-0.9, aLy=2.7, aRx=1.1, aRy=2.7, mo_smile=0.9, mo_open=0.1, look=-0.7, eo=0.9, brow=0.1)
for j, f in enumerate(range(1416, 1500, 8)): farmer.key(f, lean=(3 if j % 2 else -2), tilt=(4 if j % 2 else -3), look=(-0.7 if j % 3 else 0.6), hop=(0.03 if j % 2 else 0.0), mo_open=(0.3 if j % 3 == 1 else 0.0))
farmer.key(1506, gR=0, fR=0, aRx=0.9, aRy=2.2, mo_smile=0.9, eo=0.9, look=-0.3)
farmer.key(1514, gR=1, fR=1, lean=1, look=-0.2)
farmer.key(1527, lean=3, tilt=0, look=0.0, mo_smile=1.0, mo_open=0.9, mo_teeth=0.8, brow=0.2, eo=0.0, arc=1.0, squash=1.04)
for j, f in enumerate(range(1536, 1556, 6)): farmer.key(f, lean=(-3 if j % 2 else -4), tilt=-4, hop=0.02 * (j % 2), mo_open=0.5, mo_smile=1.0)
def JAR_T(f): return GZ(STAND_P.x + 0.5, 3.95) + V(0, 0, 1.12 + 0.45 * smooth(1520, 1534, f))
# neighbours in the queue, each carrying a hive at the chest
def qhive_pos(k, f): r = NB_ROOT[k](f); return r + V(0.45, -0.35, 1.25)
for k, t in enumerate(nbs):
    base(t, 1408, dir=1, gL=1, gR=1, fL=1, fR=1, mo_smile=0.9, look=0.8, eo=0.9)
    for j, f in enumerate(range(1416, 1556, 9)): t.key(f, lean=((2 + k) if j % 2 else 0), hop=(0.03 if (j + k) % 3 == 0 else 0.0), look=(0.8 if j % 3 else 0.2), mo_open=(0.25 if (j + k) % 4 == 1 else 0.0), gL=1, gR=1, fL=1, fR=1)
    t.grab = {"L": (lambda f, k=k: qhive_pos(k, f) + V(-0.3, 0, -0.38)), "R": (lambda f, k=k: qhive_pos(k, f) + V(0.3, 0, -0.38))}
for t, fr_ in ((farmer, [r for a, b in WIN["farmer"] for r in range(a, b + 1)]), (scientist, list(range(551, 758))),
               (nbs[0], list(range(100, 153)) + list(range(467, 551)) + list(range(1408, 1556))), (nbs[1], list(range(100, 153)) + list(range(1408, 1556))), (nbs[2], list(range(100, 153)) + list(range(1408, 1556)))):
    t.solve(fr_)
for t in nbs[:3]:   # the old laughing keys for f115-151 were already solved with the L2 list; re-solve their L2 frames too
    pass
log("sections: people keyed")

# ---------------------------------------------------------------------------------------------- the per-frame world for L4-L14
_pp_old = pose_props
def CORN():
    if not hasattr(CORN, "L"):
        objs = [o for o in bpy.data.objects if o.name.startswith("corn") and o.type == "EMPTY" and o.location.x > 14.0 and o.location.y < 45.0]
        c0 = V(20.0, 5.0, 0.0); objs.sort(key=lambda o: (V(o.location.x, o.location.y, 0.0) - c0).length); CORN.L = objs
    return CORN.L
def pose_props(f, sub=0.0):
    _pp_old(f, sub)
    wl, ex = grade_at(f); set_grade(wl, ex)
    night = (292 <= f < 551 and not (f >= 440)) or (1034 <= f < 1408) or (f >= 467 and f < 551)
    MOON.hide_render = not ((292 <= f < 440) or (467 <= f < 551) or (1034 <= f < 1408))
    q = cam.matrix_world.to_quaternion(); X = q @ V(1, 0, 0); Y = q @ V(0, 1, 0)
    for o in SCALE_OBJS: o.hide_render = not (150 <= f < 292)
    if f >= 292:
        for h in (HIVE, ): h.hide_render = True
        for ch in HIVE.children_recursive: ch.hide_render = True
    hide_all_ele()
    for o in (TORCH, FLAME, TLIGHT): o.hide_render = True
    TLIGHT.data.energy = 0.0
    for p in POTS: p.hide_render = True
    BINOC.hide_render = True; JAR.hide_render = True; JARL.data.energy = 0.0; GLINT.data.energy = 0.0
    for r_ in RINGS: r_.hide_render = True
    for p_ in PUFFS: p_.hide_render = True
    for b_ in BEES2 + BEES_PICT: b_.hide(True)
    TRUCK.hide_render = not (551 <= f < 758)
    for c in TRUCK.children_recursive: c.hide_render = not (551 <= f < 758)
    WILD.hide_render = not (551 <= f < 909)
    for c in WILD.children_recursive: c.hide_render = not (551 <= f < 909)
    for h_ in RING_HIVES:
        vis = 995 <= f < 1034; h_.hide_render = not vis
        for c in h_.children_recursive: c.hide_render = not vis
    for o in RINGW: o.hide_render = not (995 <= f < 1034)
    for i, h_ in enumerate(NEWH):
        vis = (f >= HVT[i][1] + 1 and f < 1034) or (HVT[i][0] <= f <= HVT[i][1] and False)
        h_.hide_render = not vis
        for c in h_.children_recursive: c.hide_render = not vis
    for i, h_ in enumerate(QH):
        vis = f >= 1408; h_.hide_render = not vis
        for c in h_.children_recursive: c.hide_render = not vis
        if vis: h_.location = qhive_pos(i, f)
    for o in [STAND] + list(STAND.children_recursive) + SIGN_OBJS: o.hide_render = not (f >= 1408)
    # carried hive during L10
    i_, p_ = cur_hive(f)
    if i_ is not None and 909 <= f < 1034:
        h_ = NEWH[i_]; h_.hide_render = False
        for c in h_.children_recursive: c.hide_render = False
        h_.location = p_; h_.rotation_euler = (0.0, 0.05 * math.sin(f * 0.5), 0.0)
    elif 909 <= f < 1034:
        for i, (a, b) in enumerate(HVT):
            if f > b: NEWH[i].location = V(hang_x[i], W.FENCE_Y - 0.1, W.TOP_WIRE); sw = 0.18 * math.exp(-(f - b) / 14.0) * math.cos((f - b) * 0.45); NEWH[i].rotation_euler = (sw * 0.2, sw, 0.0)
    elif f >= 1034:
        for i in range(4): NEWH[i].location = V(hang_x[i], W.FENCE_Y - 0.1, W.TOP_WIRE)
    # wires: static fence wire off during the dynamic range
    dyn = 1034 <= f < 1408
    push_x = 10.3; push = 0.0
    if 1034 <= f < 1408:
        push = 1.1 * smooth(1040, 1100, f) * (1.0 - smooth(1100, 1112, f) * 0.85) if f < 1300 else 0.0
        if 1144 <= f < 1294: push = 0.25 + 0.6 * smooth(1220, 1250, f) * (1 - smooth(1252, 1272, f))
        if 1294 <= f < 1331: push = 0.5 * (1 - smooth(1294, 1305, f))
    set_wires(push_x, push, dyn)
    fh_ = 292 <= f < 912
    for o in FENCE_OBJS: o.hide_render = fh_ or (o is STATIC_WIRE and dyn) or (f >= 1408 and o.name.startswith('honey_sign'))
    for o in RC: o.hide_render = not (995 <= f < 1408)
    for o in SHED_OBJS: o.hide_render = 292 <= f < 467
    inws = 1034 <= f < 1408
    for k, h_ in enumerate(SWH):
        h_.hide_render = not inws
        for c in h_.children_recursive: c.hide_render = not inws
        if inws:
            z_ = W.TOP_WIRE - (0.0 if k % 2 == 0 else 0.5); d = abs(SW_X[k] - 10.3); a_ = 0.03 * math.sin(f * 0.3 + k)
            if 1060 < f < 1112: a_ += 0.1 * math.exp(-d / 3.0) * math.sin(f * 0.8)
            for t0_, am_, ta_ in ((1112.0, 0.6, 60.0), (1142.0, 0.5, 45.0), (1255.0, 0.3, 30.0)):
                if f > t0_ + d * 0.5: a_ += am_ * math.exp(-(f - t0_) / ta_) * math.sin(0.55 * (f - t0_ - d * 0.5))
            h_.location = V(SW_X[k], W.FENCE_Y - 0.1, z_); h_.rotation_euler = (a_ * 0.2, a_, 0.0)
    for h_ in FENCE_HIVES:
        hv_ = not (292 <= f < 1034) and not inws
        h_.hide_render = not hv_
        for c in h_.children_recursive: c.hide_render = not hv_
    # swinging hives (the fence line): a wave from the bull
    sw0 = 1100.0
    for k, h_ in enumerate(FENCE_HIVES):
        if 1034 <= f < 1408 and f >= 1040:
            d = abs(h_.location.x - push_x)
            if f < sw0: a_ = 0.03 * math.sin(f * 0.3 + k)
            else: a_ = 0.34 * math.exp(-d / 22.0) * math.exp(-(f - sw0 - d * 0.5) / 40.0) * math.sin(0.5 * (f - sw0 - d * 0.55)) if f - sw0 - d * 0.5 > 0 else 0.0
            h_.rotation_euler = (a_ * 0.2, a_, 0.0)
        elif f >= 1408: h_.rotation_euler = (0, 0.02 * math.sin(f * 0.15 + k), 0)
    # corn: eaten row by row in L5
    if 387 <= f <= 466:
        L_ = CORN(); rf_ = 4.0 + 28.0 * smooth(392, 462, f)
        for o in L_: o.hide_render = (V(o.location.x - 20.0, o.location.y - 5.0, 0.0).length < rf_)
    elif f > 466 and f < 551:
        for o in CORN(): o.hide_render = True
    else:
        for o in CORN(): o.hide_render = False
    # ---- L4: herd walks in toward the lens
    if 292 <= f < 387:
        t = ease(PAT(f, 292, 386)); cdir = V(0.5, 0.866, 0); cn = V(-0.866, 0.5, 0); c0_ = V(13.0, 6.5, 0.0); r = 52.0 + (4.8 - 52.0) * t
        offs4 = [(0.0, 0.0), (-3.4, 3.6), (-1.7, 2.4), (3.0, 5.8)]
        for i in range(4):
            e = HERD[i if i < 3 else 1] if False else [HERD[0], HERD[1], HERD[4], HERD[2]][i]; e.hide(False); lat, dr = offs4[i]; p = c0_ + cdir * (r + dr) + cn * lat; g = GZ(p.x, p.y)
            walk(e, g, f, 1.0, i * 1.7, sx=-1.0, size=(1.0, 0.9, 0.45, 0.9)[i])
    # ---- L5: eating the field, then walking off
    if 387 <= f < 467:
        d = V(0.5, 0.866, 0); n_ = V(-0.866, 0.5, 0); c0 = V(20.0, 5.0, 0.0); rf = 4.0 + 28.0 * smooth(392, 462, f)
        offs = [(-1.5, 3.2), (2.8, 5.2), (-4.6, 5.8), (0.6, 8.0)]
        for i, e in enumerate([HERD[0], HERD[1], HERD[2], HERD[4]]):
            e.hide(False); lat, dep = offs[i]; p = c0 + d * (rf + dep) + n_ * lat; g = GZ(p.x, p.y)
            sx_ = -1.0 if i % 2 else 1.0; nod = 0.5 + 0.5 * math.sin(f * 0.33 + i * 1.9)
            if f >= 452: ex_ = (f - 452) * 0.9; g = GZ(p.x + ex_ * 0.8, p.y - ex_ * 0.2); sx_ = -1.0
            e.place(g + V(0, 0, 0), angle=-5.0 * nod, sx=sx_, sy=1.0 - 0.05 * nod, ear=10 * math.sin(f * 0.21 + i))
    # ---- L6: farmer + nb1 pots/torch (positions from the hands), the bull behind chewing
    if 467 <= f < 551:
        for e, g in ((BULL, GZ(4.8, 10.6)),):
            e.hide(False); e.place(g, angle=2.0 * math.sin(f * 0.15), sx=1.0, sy=1.0 + 0.02 * math.sin(f * 0.5), ear=8 * math.sin(f * 0.2))
        hf = farmer.hands; hn = nbs[0].hands
        for p, h_, ex in ((POTS[0], hf["L"], V(0, 0, 0.08)), (POTS[1], hf["R"], V(0, 0, 0.08)), (POTS[2], hn["R"], V(0, 0, 0.08))):
            p.hide_render = False; p.location = h_.matrix_world.translation + ex
        if f < 538:
            tp = hn["L"].matrix_world.translation; TORCH.hide_render = False; TORCH.location = tp + V(0, 0, -0.35)
            FLAME.hide_render = False; FLAME.location = tp + V(0, 0, 0.5); FLAME.scale = V(0.1, 0.1, 0.2 + 0.03 * math.sin(f * 1.3)); TLIGHT.location = tp + V(0, -0.4, 0.55); TLIGHT.data.energy = 900 + 140 * math.sin(f * 1.1)
    # ---- L7: scientist + the wild-hive acacia; elephants walk AROUND the tree
    if 551 <= f < 654:
        BINOC.hide_render = not (562 <= f < 640)
        if 562 <= f < 640:
            hl = scientist.hands["L"].matrix_world.translation; hr = scientist.hands["R"].matrix_world.translation; m_ = (hl + hr) / 2
            BINOC.location = m_ + V(0, 0, 0.02); BINOC.rotation_euler = (0, 0, math.radians(-90 + 0 * f))
        t = PAT(f, 575, 653)
        for i, e in enumerate(SAV):
            e.hide(False); ang = math.radians(-20 - 170 * (t * 0.8 + 0.12 * i)) + 0.0
            cx_, cy_ = 6.9, 13.4; rad = 5.5 + 1.2 * i
            p = V(cx_ + rad * math.cos(ang) * 1.3, cy_ + rad * math.sin(ang) * 0.7 + 2.0, 0)
            walk(e, GZ(p.x, p.y), f, 0.7, i * 2.1, sx=1.0, size=(0.9, 0.75, 0.45)[i])
    # ---- L8: speaker rings (insert) then the elephants flee in dust
    BTNO.hide_render = not (654 <= f < 701)
    if 654 <= f < 701:
        BINOC.hide_render = True
        for j, r_ in enumerate(RINGS):
            u = ((f - 662 - j * 7) % 42) / 42.0
            if f < 662: continue
            if j >= 3: r_.hide_render = True; continue
            u = ((f - 662 - j * 14) % 42) / 42.0
            r_.hide_render = False; r_.location = HORN_W + V(0.0, -0.3 - 1.2 * u, 0.0); r_.scale = V(0.3 + 1.0 * u, 0.3 + 1.0 * u, 0.3 + 1.0 * u)
            r_.rotation_mode = "QUATERNION"; r_.rotation_quaternion = q; setalpha(r_, 0.6 * (1.0 - u) * min(1.0, (f - 662) / 4.0))
    if 701 <= f < 758:
        lx = -3.0 + 26.0 * SM5(PAT(f, 701, 757)); offs8 = [(0.0, 6.2), (-4.4, 7.4), (-8.0, 5.6), (-2.6, 6.9)]
        for i, e in enumerate(FLEE):
            e.hide(False); x = lx + offs8[i][0]; y = offs8[i][1]; ph = gallop(e, x, y, f, (1.0, 0.9, 0.7, 0.45)[i], -1.0, i * 0.37)
            if (f + i * 2) % 3 == 0 and f > 703:
                p_ = PUFFS[((f - 701) * 4 + i) % len(PUFFS)]; p_.hide_render = False; p_.location = V(x - 1.9, y + 0.5, gz(x, y) + 0.45); p_.scale = V(0.5, 0.5, 0.4); p_["born"] = f
        for p_ in PUFFS:
            b = p_.get("born", -999)
            if 0 <= f - b < 26 and b >= 701 and b < 758:
                u = (f - b) / 26.0; p_.hide_render = False; s_ = 0.7 + 2.6 * u; p_.scale = V(s_, s_, s_ * 0.75); setalpha(p_, 0.7 * (1 - u))
            else: p_.hide_render = True
    # ---- L9: the running bull tracked by the camera; rumble rings with bee pictograms; take on 'bees!'
    if 758 <= f < 909:
        bx = -2.5 + 35.0 * smooth(758, 880, f); stop = f >= 880
        ex = [(bx, 6.4, 0.9, 0.0), (bx - 6.5, 7.6, 0.8, 1.3), (bx - 11.0, 6.1, 0.8, 2.2), (bx - 3.5, 7.0, 0.45, 3.1)]
        for i, e in enumerate(ex):
            el = [BULL, HERD[1], HERD[2], HERD[5]][i]; el.hide(False); sp = 0.0 if f >= 880 + i * 2 else 2.2
            xx = e[0]; yy = e[1]
            if f >= 880: xx = ex[i][0] + 0.0
            hop = 0.0; ang = 0.0; ear = None; sy_ = 1.0
            if f >= 884 + i * 2:   # the take: ears out, stretch, hop
                u = f - (884 + i * 2); hop = 0.5 * math.exp(-u / 6.0) * abs(math.sin(u * 0.55)); ear = 34 + 6 * math.sin(f * 0.8); ang = -3.0; sy_ = 1.0 + 0.1 * math.exp(-u / 5.0)
                el.place(GZ(xx, yy) + V(0, 0, hop), angle=ang, sx=-1.0, sy=sy_, ear=ear)
            else:
                gallop(el, xx, yy, f, e[2], -1.0, e[3]) if sp else el.place(GZ(xx, yy), angle=-2.0, sx=-1.0, sy=1.0, ear=20 * math.sin(f * 0.5 + e[3]))
        # rings from the bull's head, every 16 frames, expanding; a bee pictogram rides each ring
        hx = bx + 0.0; hz_ = gz(hx, 6.4) + 5.5 * 0.42 * 0.9
        for j in range(4):
            u0 = ((f - 770 - j * 14) % 56) / 56.0
            if f < 770 or f >= 884: continue
            r_ = RINGS[j]; r_.hide_render = False
            head = V(bx + 0.0, 6.4, hz_) + RIGHT() * (4.4 * 0.42 * 0.9)   # head faces right (flipped)
            r_.location = head + V(0, -0.5, 0) + RIGHT() * (1.4 * u0) ; r_.scale = V(0.4 + 3.2 * u0, 0.4 + 3.2 * u0, 1.0); r_.rotation_mode = "QUATERNION"; r_.rotation_quaternion = q; setalpha(r_, (1 - u0) * 0.95)
            b_ = BEES_PICT[j]; b_.hide(False); ang_ = f * 0.15 + j * 1.9; rr = 0.4 + 3.2 * u0
            b_.place(head + V(0, -0.55, 0) + RIGHT() * (1.4 * u0) + X * (rr * math.cos(ang_)) + Y * (rr * math.sin(ang_)), f, flip=(1.0 if math.sin(ang_) < 0 else -1.0), angle=0.0, flap=1.0, ph=j)
    # ---- L11-L13: the bull at the fence
    if 1034 <= f < 1144:
        BULL.hide(False); lean = -6.0 * smooth(1040, 1090, f) + 2.0 * math.sin(f * 0.4) * smooth(1050, 1090, f)
        BULL.place(GZ(12.0, 6.5), angle=lean, sx=1.0, sy=1.0, ear=9 * math.sin(f * 0.25))
    if 1144 <= f < 1294:
        BULL.hide(False); u = 0.0
        if f >= 1274:
            u = f - 1274; hop = 0.45 * math.exp(-u / 6.0) * abs(math.sin(u * 0.6)); BULL.place(GZ(12.0, 6.5) + V(0, 0, hop), angle=-4.0, sx=1.0, sy=1.0 + 0.12 * math.exp(-u / 5.0), ear=36 + 5 * math.sin(f * 0.8))
        else:
            tk_ = f - 1200; hp_ = 0.22 * math.exp(-tk_ / 6.0) * abs(math.sin(tk_ * 0.6)) if tk_ >= 0 else 0.0
            rc_ = math.sin(math.pi * PAT(f, 1257, 1271)) if 1257 <= f <= 1271 else 0.0
            BULL.place(GZ(12.0 + 0.45 * rc_, 6.5) + V(0, 0, hp_), angle=-5.0 + 1.5 * math.sin(f * 0.6) * smooth(1200, 1250, f) - 6.0 * rc_, sx=1.0, sy=1.0 + (0.08 * math.exp(-tk_ / 5.0) if tk_ >= 0 else 0.0), ear=10 * math.sin(f * 0.3) + 32 * smooth(1198, 1206, f))
        # swarm
        SWB = [V(SW_X[k], W.FENCE_Y - 0.1, W.TOP_WIRE - (0.2 if k % 2 == 0 else 0.7)) for k in (2, 3, 4, 5)]; hive_p = SWB[0];
        GLINT.location = GZ(12.0, 6.5) + V(-1.0, -1.8, 2.3); GLINT.data.energy = 350.0; eye_k = 0.42 * 0.9; eye = GZ(12.0, 6.5) + RIGHT() * (-4.96 * eye_k) + UPV() * (5.54 * eye_k); tip = GZ(12.0, 6.5) + RIGHT() * (-4.4 * eye_k) + UPV() * (1.1 * eye_k)
        for i, b_ in enumerate(BEES2):
            if f < 1144 + (i % 8): continue
            if i != 0 and 1250 <= f < 1274: continue
            b_.hide(False); tt = (f - 1144 - (i % 8)) * 0.04; ang_ = f * (0.3 + 0.02 * (i % 5)) + i * 0.7
            if f < 1190: tgt = eye; src = hive_p; u = min(1.0, tt * 0.8); c = SWB[i % 4].lerp(tgt, ease(u)); wob = 0.25 + 0.5 * u + 0.15 * math.sin(f * 0.2 + i); p = c + X * (wob * math.cos(ang_)) + Y * (wob * 0.6 * math.sin(2 * ang_))
            elif f < 1250: c = eye; rr = (0.35 + 0.08 * (i % 7)) * 1.4; p = c + X * (rr * math.cos(ang_)) + Y * (rr * 0.8 * math.sin(ang_)) + V(0, -0.2 - 0.02 * (i % 5), 0)
            elif f < 1274:
                if i == 0: p = (tip + V(0.75, -0.1, 0.7)).lerp(tip + V(0.0, -0.05, 0.05), ease(PAT(f, 1252, 1266)))
                else: rr = 0.5 + 0.1 * (i % 5); p = tip + X * (rr * math.cos(ang_) + 0.3) + Y * (rr * 0.7 * math.sin(ang_) + 0.3) + V(0, -0.1, 0)
            else: c = tip; rr = 0.4 + 0.1 * (i % 5); p = c + X * (rr * math.cos(ang_)) + Y * (rr * 0.7 * math.sin(ang_))
            b_.place(p, f, flip=(1.0 if math.cos(ang_) < 0 else -1.0), angle=10 * math.sin(f * 0.4 + i), flap=1.0, ph=i)
    if 1294 <= f < 1331:   # the bull backs off (walks backwards, still facing the fence) then turns and runs
        u = f - 1294
        if f < 1312: x = 12.0 + 0.03 * u; y = 6.5 + 0.03 * u; BULL.hide(False); walk(BULL, GZ(x, y), f, 0.9, 0.0, sx=1.0, size=1.0, extra_ang=-2.0, ear=30 * math.sin(f * 0.3))
        else:
            v = f - 1312; x = 12.5 + 0.35 * v + 0.045 * v * v; y = 6.9 + 0.06 * v
            BULL.hide(False); walk(BULL, GZ(x, y), f, 2.0, 0.0, sx=-1.0, size=1.0)
            if v % 2 == 0:
                p_ = PUFFS[(v * 3) % len(PUFFS)]; p_.hide_render = False; p_.location = V(x - 2.0, y, gz(x, y) + 0.5); p_.scale = V(0.5, 0.5, 0.4); p_["born"] = f
        for p_ in PUFFS:
            b = p_.get("born", -999)
            if 0 <= f - b < 22 and 1294 <= b < 1331:
                u2 = (f - b) / 22.0; p_.hide_render = False; s_ = 0.5 + 2.0 * u2; p_.scale = V(s_, s_, s_ * 0.7); setalpha(p_, 0.6 * (1 - u2))
            else: p_.hide_render = True
    if 1331 <= f < 1408:
        SL = [(6.3, 7.4), (9.2, 7.4), (12.1, 7.4), (15.0, 7.4), (7.7, 9.0), (10.6, 9.0), (13.5, 9.0), (6.8, 10.8), (9.9, 10.8), (13.0, 10.8)]
        for i, e in enumerate(TEN):
            e.hide(False); fx, fy = SL[i]; stub = i in (1, 6); dirn = 1.0 if fx < 10.5 else -1.0
            sxa, sya = fx - 10.0 * dirn, fy + 1.5; t0 = 1331.0 + (i % 4) * 2; turn_f = 1376.0 + (i % 4) * 3
            arr = smooth(t0, t0 + 30, f); lv = 0.0 if stub else smooth(turn_f, turn_f + 34, f)
            k_ = arr - 1.15 * lv; x = sxa + (fx - sxa) * k_; y = sya + (fy - sya) * k_
            moving = (0.02 < arr < 0.98 and lv == 0.0) or (0.02 < lv < 0.98)
            sx_ = (-1.0 if dirn > 0 else 1.0) * (-1.0 if (lv > 0.0) else 1.0)
            walk(e, GZ(x, y), f, (2.0 if lv > 0 else 1.4) if moving else 0.0, i * 0.9, sx=sx_, size=1.2 + 0.04 * (i % 3), ear=(30 * math.sin(f * 0.3 + i) if (stub and f > t0 + 30) or lv > 0 else None))
    # ---- L10 aerial leftovers / L14: honey jar
    if f >= 1500:
        jt = JAR_T(f); JAR.hide_render = False; JAR.location = jt - V(0, 0, 0.2); JAR.rotation_euler = (0, 0, 0)
        JAR.scale = V(2.0 * (1.0 + 0.03 * math.sin(f * 0.5)), 2.0, 2.0 * (1.0 + 0.03 * math.sin(f * 0.5)))
        JARL.location = jt + V(0.1, -0.6, 0.25); JARL.data.energy = 60 * smooth(1522, 1534, f)
    JARLBL.hide_render = JAR.hide_render
    for o in HENS: o.hide_render = f >= 1294
    STL.location = GZ(-1.5, 3.3) + V(0, -0.6, 1.5); STL.data.energy = 40.0 if f >= 1408 else 0.0

def dof_at(f):
    l_, a_, n_ = PATH.at(f); d = max(1.0, (a_ - l_).length)
    if 654 <= f < 701: a_ = HORN_W + V(0, 0, 0.0)
    return a_, (16.0 if 654 <= f < 701 else min(9.0, 3.2 + 0.30 * d))
a = _A_SAVED
