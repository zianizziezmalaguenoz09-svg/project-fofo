"""02 bee fence: the Kenyan farm set (Poly Haven textured, one sun, violet fill) + the giant balance scale.
Layout (m, z up): wire fence along x at y = FENCE_Y (posts every 3 m, hives hung from the top wire), the farmer stands in
front of it (y ~ 4.7), maize behind (y > 8) with a savanna clearing at x -3..14 holding the acacia (6.6, 13.5) where the
elephant hides, round thatched hut at left, tin-roof shed at right, dry red earth, far hills + one big mountain.
The giant scale stands at (SC_X, SC_Y) in front of the fence at right.
build_set(cam) -> dict(key, gz, sun)   (static; cacheable)         build_scale() -> dict   (animated parts, built by the shot)"""
import bpy, bmesh, math, os, sys, random
from mathutils import Vector, Matrix, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
for p_ in (HERE, ROOT, os.path.join(HERE, "cow3d"), os.path.join(ROOT, "kit2")):
    if p_ not in sys.path: sys.path.insert(0, p_)
import sets as S
import props_lib as P
import toon_cow as TC
import farm as F

FENCE_Y = 5.0
SC_X, SC_Y = 13.5, 2.4       # the giant scale
TOP_WIRE = 1.95
SUN_AZ = 20.0                # sky() puts the sun REALLY at az+180 = 200: left, a little toward the camera (shadows fall right and back)


def gz(x, y):
    d = max(0.0, min(1.0, (abs(x - 4.0) - 16.0) / 20.0 + (y - 25.0) / 40.0))    # flat in the playing area, rolling further out
    return 0.5 * d * (0.5 + S.fbm(x, y, 0.035, 3, 3.0)) + 0.05 * S.fbm(x, y, 0.3, 2, 7.0)


def hexmat(name, col, rough=0.8): return S.flat_mat(name, col, rough)


# ------------------------------------------------------------------------------------------------ small builders
def post_and_wire():
    mb = P.MB(); rng = random.Random(4)
    xs = [x for x in range(-60, 63, 3)]
    for x in xs:
        h = 2.15 + rng.uniform(-0.05, 0.08)
        P.tube(mb, (x, FENCE_Y, gz(x, FENCE_Y) - 0.1), (x + rng.uniform(-0.04, 0.04), FENCE_Y, h), 0.075, segs=8, rfn=lambda t: 1.0 - 0.15 * t)
    o = mb.build("fence_posts", [P.tex_mat("post_bark2", "pine_bark", "#7a5a44", contrast=0.8, size=0.5, rough=0.9, bump=0.5, nmap=0.8, mottle=0.3)], None, sharp=0)
    wm = P.MB()
    for z0 in (TOP_WIRE, 1.45, 0.95, 0.5):
        pts = []
        for i, x in enumerate(xs[:-1]):
            for k in range(7):
                t = k / 7.0; xx = x + 3 * t; pts.append((xx, FENCE_Y - 0.085, z0 - 0.05 * math.sin(math.pi * t) + 0.0))
        pts.append((xs[-1], FENCE_Y - 0.085, z0))
        P.sweep(wm, pts, 0.0055, segs=5, mi=0)
    wm.build("fence_wire", [P.solid_mat("wire_mat", "#b4b8c0", rough=0.35, metal=0.9)], None, sharp=0)
    # barbs: tiny twists on the top wire
    return o


def hive(name, loc, rot_z=0.0, col="#c8482e", roof="#5a7a3a", parent=None, hang=True, ink=0.012):
    """a box bee hive hanging from a wire: root at the hang point (wire), the hive below it. Returns root empty."""
    root = P._root(name, loc, rot_z, parent=parent)
    body = P.MB(); W, D, H = 0.62, 0.42, 0.42; z0 = -0.18 - H
    P.box(body, (0, 0, z0 + H / 2), (W, D, H), bevel=0.012, grain=0, mi=0)
    for k in range(5):   # plank lines
        P.box(body, (0, -D / 2 - 0.004, z0 + 0.04 + k * H / 5), (W * 1.005, 0.006, 0.006), mi=1)
    body.build(name + "_box", [P.tex_mat("hive_" + col, "weathered_planks", col, contrast=0.75, size=0.6, rough=0.85, bump=0.35, nmap=0.7, mottle=0.3), P.solid_mat("hive_line", "#2a1a14", rough=0.9)], root, sharp=40)
    rf = P.MB(); rz = z0 + H
    # gable roof (two sloped slabs)
    for sd in (-1, 1):
        c = Vector((0, sd * 0.2, rz + 0.1)); M = Matrix.Translation(c) @ Matrix.Rotation(-sd * 0.5, 4, "X")
        P.box(rf, (0, 0, 0), (W + 0.16, 0.34, 0.04), M=M, bevel=0.008, mi=0)
    P.box(rf, (0, 0, rz + 0.22), (W + 0.18, 0.05, 0.05), mi=0)
    rf.build(name + "_roof", [P.tex_mat("hive_roof_" + roof, "weathered_planks", roof, contrast=0.7, size=0.6, rough=0.8, bump=0.3, nmap=0.6)], root, sharp=40)
    ent = P.MB(); P.box(ent, (0, -D / 2 - 0.005, z0 + 0.06), (0.22, 0.02, 0.035), mi=0)
    ent.build(name + "_entrance", [P.solid_mat("hive_hole", "#0c0806", rough=1.0)], root, sharp=0)
    rope = P.MB()   # a V of rope from the top wire to the roof ridge ends + a hook
    for sx in (-1, 1): P.tube(rope, (0, 0, 0), (sx * 0.26, 0, rz + 0.12), 0.011, segs=5)
    rope.build(name + "_rope", [P.solid_mat("rope_mat", "#6a5238", rough=0.95)], root, sharp=0)
    for o in [o for o in bpy.data.objects if o.parent is root and o.type == "MESH" and o.name.endswith(("_box", "_roof"))]:
        try: TC.add_ink(o, ink)
        except Exception: pass
    return root


def acacia(loc, h=6.2, spread=5.2, seed=1, name="acacia"):
    """flat-top acacia: a thin forked trunk and a wide, thin, layered umbrella canopy"""
    rng = random.Random(seed); x, y, z = loc; root = P._root(name, (x, y, z), rng.uniform(0, 6.28)); mb = P.MB()
    lean = Vector((rng.uniform(-0.4, 0.4), rng.uniform(-0.3, 0.3), 0))
    P.sweep(mb, [(0, 0, -0.1), (0.08 * lean.x, 0.08 * lean.y, h * 0.3), (lean.x * 0.6, lean.y * 0.6, h * 0.6), (lean.x, lean.y, h * 0.8)], 0.17, segs=9, mi=0, caps=False)
    for k in range(5):   # the fork: thin limbs fanning out to hold the flat crown
        ang = k * 1.26 + rng.uniform(-0.2, 0.2); R_ = spread * rng.uniform(0.38, 0.55)
        q = [(lean.x, lean.y, h * 0.78), (lean.x + R_ * 0.45 * math.cos(ang), lean.y + R_ * 0.45 * math.sin(ang), h * 0.9), (lean.x + R_ * math.cos(ang), lean.y + R_ * math.sin(ang), h * 0.99)]
        P.sweep(mb, q, 0.08, segs=6, mi=0, caps=True)
    mb.build(name + "_trunk", [P.tex_mat("acacia_bark", "pine_bark", "#6a5040", contrast=0.9, size=0.6, rough=0.9, bump=0.6, nmap=0.9, mottle=0.4)], root, sharp=0)
    cs = []; rs = []; sq = []
    for k in range(320):   # two thin tiers of flat pads: a wide flat umbrella, no dome
        a = rng.uniform(0, 6.283); r = spread * math.sqrt(rng.random()) * 1.0
        tier = k % 2; zz = h * 1.0 + 0.32 * tier + rng.uniform(-0.05, 0.05) - 0.25 * (r / spread) ** 2
        cs.append((lean.x + r * math.cos(a), lean.y + r * math.sin(a), zz)); rs.append(rng.uniform(0.7, 1.25) * (1.15 - 0.4 * r / spread)); sq.append(0.2)
    me = S.chunk_mesh(name + "_canopy", cs, rs, sq); me.shade_smooth()
    me.materials.append(P.tex_mat("acacia_leaf", "leafy_grass", "#6f8f2a", contrast=0.55, size=0.9, proj="BOX", rough=0.8, bump=0.25, mottle=0.45, color2="#9aa23a", use_var=False))
    o = S.link(bpy.data.objects.new(name + "_canopy", me)); o.parent = root
    md = o.modifiers.new("sub", "SUBSURF"); md.levels = 1; md.render_levels = 2
    return root


def round_hut(loc, rot=0.0, r=2.3, wall_h=2.0, roof_h=2.6, name="hut"):
    root = P._root(name, loc, rot); w = P.MB()
    P.lathe(w, [(0, 0), (r, 0), (r, wall_h), (0, wall_h)], 28, mi=0, unit_u=False)
    o = w.build(name + "_wall", [P.tex_mat("hut_plaster", "white_plaster_rough_01", "#ecd8bc", contrast=0.55, size=1.4, proj="BOX", rough=0.95, bump=0.4, nmap=0.8, mottle=0.4, color2="#c9a47e", grime=(0.5, "#8a5a3a", 0.5))], root, sharp=0)
    TC.add_ink(o, 0.035)
    rf = P.MB(); R2 = r + 0.55
    P.lathe(rf, [(R2, wall_h - 0.1), (R2 * 0.8, wall_h + roof_h * 0.35), (R2 * 0.45, wall_h + roof_h * 0.72), (0.08, wall_h + roof_h), (0.0, wall_h + roof_h + 0.08)][::-1], 28, mi=0, disp=lambda a, i, rr, z: (rr * (1 + 0.04 * math.sin(a * 17)), z))
    ro = rf.build(name + "_roof", [P.M_straw("hut_thatch", "#d4a850", "#a67a30")], root, sharp=0)
    TC.add_ink(ro, 0.03)
    dr = P.MB(); P.box(dr, (0, -r + 0.02, 0.8), (0.9, 0.08, 1.6), mi=0); dr.build(name + "_door", [P.solid_mat("hut_door", "#241812", rough=1.0)], root, sharp=0)
    return root


def tin_shed(loc, rot=0.0, W=5.2, D=3.4, H=2.3, name="shed"):
    root = P._root(name, loc, rot); w = P.MB()
    P.box(w, (0, 0, H / 2), (W, D, H), mi=0)
    o = w.build(name + "_wall", [P.tex_mat("shed_wall", "white_plaster_rough_01", "#d8c4a4", contrast=0.5, size=1.4, proj="BOX", rough=0.95, bump=0.35, nmap=0.7, mottle=0.4, grime=(0.7, "#7a5a3a", 0.55))], root, sharp=40)
    TC.add_ink(o, 0.035)
    rf = P.MB(); M = Matrix.Translation((0, 0, H + 0.12)) @ Matrix.Rotation(-0.2, 4, "Y")
    P.box(rf, (0, 0, 0), (W + 0.9, D + 0.9, 0.07), M=M, bevel=0.01, mi=0)
    for k in range(int((W + 0.9) / 0.18)):
        P.box(rf, (-(W + 0.9) / 2 + 0.09 + k * 0.18, 0, 0.06), (0.06, D + 0.92, 0.05), M=M, bevel=0.01, mi=0)
    ro = rf.build(name + "_roof", [P.tex_mat("shed_tin", "rusty_metal_04", "#9a6a4a", contrast=0.9, size=0.9, proj="BOX", rough=0.55, metal=0.55, bump=0.4, nmap=0.8, mottle=0.5, color2="#6a3a2a")], root, sharp=40)
    TC.add_ink(ro, 0.03)
    dr = P.MB(); P.box(dr, (0.4, -D / 2 - 0.01, 0.95), (1.0, 0.06, 1.9), mi=0); dr.build(name + "_door", [P.tex_mat("shed_door", "weathered_planks", "#4a6a8a", contrast=0.7, size=0.8, rough=0.85, bump=0.3)], root, sharp=40)
    return root


def honey_sign(loc, rot=0.0):
    root = P._root("honey_sign", loc, rot); mb = P.MB()
    for sx in (-0.7, 0.7): P.tube(mb, (sx, 0, -0.1), (sx, 0, 1.6), 0.045, segs=6)
    mb.build("honey_sign_posts", [S.M_post()], root, sharp=0)
    bd = P.MB(); P.box(bd, (0, 0, 1.25), (1.7, 0.06, 0.6), bevel=0.01, grain=0, mi=0)
    bd.build("honey_sign_board", [P.tex_mat("honey_board", "weathered_plank_siding", "#e8b020", contrast=0.55, size=1.0, rough=0.85, bump=0.3)], root, sharp=40)
    t = S.text_mesh("HONEY", 0.34, (-0.62, -0.036, 1.12), (math.pi / 2, 0, 0), col="#3a1a08"); t.parent = root
    return root


# ------------------------------------------------------------------------------------------------ the set
def build_set(cam=None, seed=7):
    S.sky("kloofendal_48d_partly_cloudy_puresky_4k.hdr", 1.0, sky_only=(1.12, 0.85), sun_az=SUN_AZ, sat=1.45, grad=("#fff2e4", "#f2f2ff", "#7d9cf2"))
    s = S.sun(S.sky_sun_az(SUN_AZ), 36, 9.0, "#fff0d8", angle=S.KEY_ANGLE); key = S.key_from_sun(s, 60.0, (0, 6, 1.2))
    S.bounce_fill(s, 0.4, "#c4b4ff", el=24.0)           # violet fill from the side away from the sun
    S.haze((0, 400, 40), (1200, 1500, 100), 0.0007, "#fff0e0", 0.5)
    hc = "#dcd0d0"
    gm = S.ground_mat("farm_ground", [("dry_ground_01", "#b8683c", 3.0, 0.55), ("sparse_grass", "#c8a850", 2.4, 0.5), ("brown_mud_dry", "#8a4a2e", 2.0, 0.6), ("rocky_trail", "#a07850", 1.8, 0.7)],
                      haze_col=hc, haze_d=(120, 900, 0.8))
    path = lambda x, y: max(0.0, 1 - abs(y - 3.2) / 2.6) * (0.7 + 0.3 * S.fbm(x, y, 0.2, 2, 2.0))
    S.ground("ground", (460, 420), (230, 210), gz, gm, {"g1": lambda x, y: max(0.0, min(1.0, 0.5 + 1.6 * S.fbm(x, y, 0.05, 3, 5.0))) if y > 6.5 else 0.45 * max(0, S.fbm(x, y, 0.09, 2, 5.0)),
                                                         "g2": lambda x, y: path(x, y), "g3": lambda x, y: max(0.0, min(1.0, (S.fbm(x, y, 0.12, 3, 9.0) - 0.12) * 4.0))}, center=(0, 100))
    hm = S.ground_mat("hills", [("forest_ground_04", "#8a8a48", 8, 0.45), ("dry_ground_01", "#a8703c", 8, 0.4)], haze_col=hc, haze_d=(120, 1700, 0.93))
    S.hill_ring("hills", 0, 60, 190, 1500, 150, hm, seed=11.0)
    # one big far mountain (Kilimanjaro-ish), hazed
    def mtn(x, y):
        r = math.hypot(x - 260, y - 1750) / 330.0
        return max(-1.0, 520.0 * math.exp(-(r * r) * 1.1) * (0.8 + 0.3 * S.fbm(x, y, 0.004, 4, 2.0)) - 12.0)
    mm = S.ground_mat("mountain", [("rocky_trail", "#8a7a8e", 20, 0.4), ("forest_ground_04", "#7a8a60", 20, 0.4)], haze_col="#d4c8d8", haze_d=(1000, 3600, 0.55))
    S.ground("mountain", (1200, 1200), (150, 150), mtn, mm, {"g1": lambda x, y: max(0.0, min(1.0, 1.4 - mtn(x, y) / 300.0))}, center=(260, 1750))

    # ---- fence, hives, buildings
    post_and_wire()
    hy = FENCE_Y - 0.1
    for k, x in enumerate((-33, -27, -21, -15, -9, -3, 6, 9, 15, 21, 27, 33)):
        hive("hive%d" % k, (x, hy, TOP_WIRE), rot_z=random.Random(k).uniform(-0.1, 0.1), col=("#c8482e", "#3a7ab8", "#d8a22a", "#4a9a5a")[k % 4], roof=("#5a7a3a", "#8a3a2a", "#5a6a8a")[k % 3])
    honey_sign((-4.0, 2.4, gz(-4.0, 2.4)), rot=math.radians(-12))
    round_hut((-14.0, 11.0, gz(-14, 11) - 0.05), 0.3)
    tin_shed((19.5, 10.0, gz(19.5, 10) - 0.05), math.radians(-12))
    # ---- acacias: the hero one hides the elephant; a few more in the savanna
    acacia((6.9, 13.4, gz(6.9, 13.4)), 6.6, 5.4, seed=2, name="acacia_hero")
    acacia((-22.0, 30.0, gz(-22, 30)), 7.5, 6.0, seed=5, name="acacia_b")
    acacia((28.0, 36.0, gz(28, 36)), 8.2, 6.4, seed=8, name="acacia_c")
    acacia((60.0, 70.0, gz(60, 70)), 9.0, 7.0, seed=3, name="acacia_d")
    acacia((-50.0, 80.0, gz(-50, 80)), 9.0, 7.0, seed=9, name="acacia_e")
    # ---- maize behind the fence (clearing at x -3..14)
    S.corn_field((-60, -3.0, 8.0, 46), gz, math.radians(2), False, seed=1)
    S.corn_field((14.5, 62, 7.8, 40), gz, math.radians(-2), False, seed=2)
    S.corn_field((-8, 70, 46, 90), gz, math.radians(5), False, seed=3)
    S.corn_field((-60, -22, -30, 3.0), gz, math.radians(0), False, seed=4) if False else None
    # ---- savanna grass, rocks, litter
    gt = ("#5a4c22", "#b09a48", "#ecdba0")
    def clearing(r):
        return (r.uniform(-4, 14), r.uniform(7.0, 40))
    def front(r):
        x = r.uniform(-18, 26); y = r.uniform(-4.0, 4.6)
        if cam is not None and (Vector((x, y)) - Vector(cam.location[:2])).length < 1.6: return None
        return (x, y)
    def back(r): return (r.uniform(-22, 30), r.uniform(5.3, 7.6))
    S.grass_scatter(900, front, gz, gt, (0.3, 0.75), seed=11)
    S.grass_scatter(650, clearing, gz, gt, (0.5, 1.1), seed=12)
    S.grass_scatter(250, back, gz, gt, (0.5, 1.0), seed=13)
    S.grass_scatter(70, lambda r: (r.uniform(5.2, 11.8), r.uniform(12.8, 15.4)), gz, gt, (0.9, 1.5), seed=31, low=0)   # cover for the elephant's legs
    S.ground_litter(lambda r: (r.uniform(-12, 20), r.uniform(0.0, 4.8)), gz, n_straw=500, n_sticks=40, n_pebbles=160, seed=7)
    S.scatter_kit("boulder_01", 7, lambda r: (r.uniform(-24, 30), r.uniform(18.0, 34)), gz, (0.5, 1.4), seed=21, tint="#d6a888")
    S.scatter_kit("rock_07", 10, lambda r: (r.uniform(-24, 30), r.uniform(9.0, 25)), gz, (0.3, 0.8), seed=22, tint="#c8a080")
    # ---- life: hens scratching, dust motes in the sun
    for k, (x, y) in enumerate(((-3.6, 1.2), (-2.4, 0.4), (4.2, 1.5), (6.0, 2.6), (-7.0, 3.2), (9.5, 0.8))):
        S.chicken((x, y, gz(x, y)), random.Random(k).uniform(0, 6.28), seed=k + 1, peck=(k % 2 == 0), name="hen%d" % k)
    S.motes((2, 6, 2.5), (22, 30, 5), 700, "#fff4dc", seed=6, emit=0.3)
    return dict(key=key, gz=gz, sun=s)


# ------------------------------------------------------------------------------------------------ the giant balance scale
def build_scale():
    """beam + pans + chains. Returns dict(root, beam, pans=[objL, objR], chains=[4 objs], dims). The pan/beam motion is keyed per frame by the shot."""
    cx, cy = SC_X, SC_Y; z0 = gz(cx, cy)
    PIV_Z = 10.6; LB = 5.9; HANG = 4.3; PR = 3.3
    wood = P.tex_mat("scale_red", "weathered_planks", "#b0382a", contrast=0.7, size=1.0, rough=0.7, bump=0.35, nmap=0.7, mottle=0.3, coat=0.25)
    brass = P.solid_mat("scale_brass", "#e0a838", rough=0.3, metal=0.95)
    iron = P.tex_mat("scale_iron", "rusty_metal_04", "#3a3a44", contrast=0.6, size=0.9, proj="BOX", rough=0.6, metal=0.6)
    # base platform + post
    b = P.MB(); P.box(b, (cx, cy, z0 + 0.25), (4.4, 3.2, 0.5), bevel=0.05, grain=0, mi=0); P.box(b, (cx, cy, z0 + 0.7), (3.2, 2.2, 0.4), bevel=0.05, grain=0, mi=0)
    P.lathe(b, [(0, 0.9), (0.62, 0.9), (0.5, 1.4), (0.36, PIV_Z - 0.9), (0.46, PIV_Z - 0.5), (0.3, PIV_Z - 0.2), (0, PIV_Z - 0.2)], 24, M=Matrix.Translation((cx, cy, z0)), mi=0)
    ob = b.build("scale_base", [wood], None, sharp=40); TC.add_ink(ob, 0.04)
    cap = P.MB(); P.lathe(cap, [(0, 0), (0.5, 0.0), (0.62, 0.3), (0.5, 0.6), (0, 0.65)], 20, M=Matrix.Translation((cx, cy - 0.0, z0 + PIV_Z - 0.35)), mi=0)
    # a ring of "dial" brass on the post
    P.tube(cap, (cx, cy - 0.5, z0 + PIV_Z - 0.2), (cx, cy - 0.62, z0 + PIV_Z - 0.2), 0.34, segs=20, mi=0)
    oc = cap.build("scale_cap", [brass], None, sharp=0)
    pivot = P._root("scale_beam", (cx, cy, z0 + PIV_Z), 0.0); pivot.rotation_mode = "XYZ"
    bm = P.MB(); P.box(bm, (0, 0, 0), (2 * LB, 0.34, 0.5), bevel=0.06, grain=0, mi=0)
    for sx in (-1, 1):
        P.lathe(bm, [(0, 0), (0.28, 0.0), (0.2, 0.3), (0, 0.4)], 14, M=Matrix.Translation((sx * (LB + 0.05), 0, 0.2)) @ Matrix.Rotation(0, 4, "Y"), mi=1)
        P.box(bm, (sx * (LB - 0.2), -0.2, 0), (0.2, 0.12, 0.6), bevel=0.03, mi=1)
    P.lathe(bm, [(0, -0.3), (0.34, -0.3), (0.34, 0.3), (0, 0.3)], 18, M=Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Translation((0, 0, -0.2)), mi=1)
    obm = bm.build("scale_beam_mesh", [wood, brass], pivot, sharp=40); TC.add_ink(obm, 0.04)
    pans = []
    for nm, sx in (("L", -1), ("R", 1)):
        root = P._root("scale_pan" + nm, (cx + sx * LB, cy, z0 + PIV_Z - HANG), 0.0); pm = P.MB()
        P.lathe(pm, [(0, -0.25), (PR * 0.6, -0.25), (PR * 0.9, -0.05), (PR, 0.18), (PR - 0.08, 0.2), (PR * 0.85, 0.0), (PR * 0.55, -0.12), (0, -0.12)][::-1], 40, mi=0)
        P.lathe(pm, [(PR - 0.02, 0.19), (PR + 0.08, 0.22), (PR + 0.08, 0.32), (PR - 0.02, 0.3)], 40, mi=1)
        op = pm.build("scale_pan_mesh" + nm, [brass, wood], root, sharp=0); TC.add_ink(op, 0.035)
        pans.append(root)
    chains = []
    cm = P.solid_mat("scale_chain", "#3a3a40", rough=0.5, metal=0.9)
    for k in range(4):
        mbc = P.MB(); P.tube(mbc, (0, 0, 0), (0, 0, 1.0), 0.07, segs=8, mi=0)
        chains.append(mbc.build("scale_chain%d" % k, [cm], None, sharp=0))
    return dict(root=pivot, beam=pivot, pans=pans, chains=chains, piv=Vector((cx, cy, z0 + PIV_Z)), LB=LB, HANG=HANG, PR=PR, z0=z0)
