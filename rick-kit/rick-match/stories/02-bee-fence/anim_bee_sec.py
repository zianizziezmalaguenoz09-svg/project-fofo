"""02 bee fence: LOOK-TEST SLICE of lines 1-3, global frames 0-291 (24 fps). Scene frame == global frame.
  L1  f0-114   farmer hangs a hive on the fence wire (MS), pull out to WS on "elephant" (f96) revealing the bull elephant behind the acacia
  L2  f115-151 hard cut: three neighbours laughing at the fence (MS group, slight push)
  L3  f152-291 hard cut: INSERT bee on a giant scale pan; pull out to the whole scale (land f208); on "elephant?" (f217) the
               elephant card drops onto the other pan, the bee pan slams up and flings the bee; hold wide, drifting
blender -b -y --factory-startup -P anim_bee_slice.py -- --out DIR [--samples 6] [--pct 45] [--frames 0-291 | a,b,c] [--simonly] [--nocache]"""
import bpy, os, sys, json, math, random, time, hashlib
os.environ.setdefault('BEE_FAST', '1')
from mathutils import Vector, Quaternion, Matrix

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
for p in (HERE, ROOT, os.path.join(ROOT, "kit2"), os.path.join(HERE, "cow3d"), os.path.join(HERE, "rig")):
    if p not in sys.path: sys.path.insert(0, p)
import sets as S
import r4lib as R4
import toonrig as TR
import s2lib as L2
import shotlib as SL
import flatshade
import bee_world as W

PY = os.path.abspath(os.path.join(ROOT, "..", "..", "tools", "tts-env", "Scripts", "python.exe"))
FPS = 24; NF = 1556
CUTS_T = (115, 152, 292, 387, 467, 551, 654, 701, 758, 909, 1034, 1144, 1190, 1250, 1274, 1294, 1331, 1408)
a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(k, d=None): return a[a.index(k) + 1] if k in a else d
OUT = os.path.abspath(arg("--out", os.path.join(HERE, "dbg", "slice_test")))
SPP = int(arg("--samples", "6")); PCT = int(arg("--pct", "45"))
fr = arg("--frames", "0-291")
FRAMES = [f for part in fr.split(",") for f in (range(int(part.split("-")[0]), int(part.split("-")[1]) + 1) if "-" in part else [int(part)])]
t0 = time.time()
def log(*x): print("[bee %.0fs]" % (time.time() - t0), *x, flush=True)
def ease(t): t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)
def smooth(x0, x1, f): return ease((f - x0) / max(1e-6, (x1 - x0)))
def V(*c): return Vector(c)
CHK = {}
TEX = os.path.join(HERE, "tex")

bpy.ops.wm.read_factory_settings(use_empty=True)
_h = hashlib.md5(open(os.path.join(HERE, "bee_world.py"), "rb").read()).hexdigest()[:8]
CACHE = R4.set_cache_path(HERE, "bee_slice", "v1", _h)
CACHED = os.path.exists(CACHE) and "--nocache" not in a
if CACHED: bpy.ops.wm.open_mainfile(filepath=CACHE); log("set cache hit")
S.render_settings(SPP)
sc = bpy.context.scene; sc.render.resolution_percentage = PCT; sc.render.fps = FPS; sc.frame_start = 0; sc.frame_end = NF - 1
sc.render.use_persistent_data = True
if os.environ.get("BEE_NODN"): sc.cycles.use_denoising = False
if True:
    sc.cycles.denoising_use_gpu = True; print("DNGPU", sc.cycles.denoising_use_gpu, sc.cycles.denoising_quality, sc.cycles.denoising_prefilter)
cam = bpy.data.objects.get("cam") if CACHED else None
if cam is None: cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam)
sc.camera = cam
cam.data.sensor_fit = "AUTO"; cam.data.sensor_width = 36.0; cam.data.clip_start = 0.03; cam.data.clip_end = 6000; cam.rotation_mode = "QUATERNION"
cam.data.dof.use_dof = True; cam.data.dof.aperture_blades = 7
cam.location = V(1.3, 2.2, 1.5)
if CACHED:
    key = bpy.data.objects.get(sc.get("r4_key", "")) or bpy.data.objects.get("fire_key")
    SUN = next(o for o in bpy.data.objects if o.name == "sun")
else:
    Wset = W.build_set(cam); key = Wset["key"]; SUN = Wset["sun"]; R4.save_set_cache(CACHE, key)
if os.environ.get("BEE_NOHAZE"):
    for o_ in bpy.data.objects:
        if o_.name.startswith(("haze", "mist")): o_.hide_render = True; print("hid", o_.name)
CHK["light_ok"] = S.one_shadow_check()
gz = W.gz
log("set ready")

# ================================================================ camera: move, land, hold (hard cuts at 115 and 152)
KEYS = [
    # L1: MS on the farmer and the hive, a slow push, then ONE pull-out that lands on the WS 6 frames before "elephant" (f96)
    (0,   V(1.35, 2.30, 1.52), V(2.00, 4.8, 1.50), 28.0),
    (30,  V(1.30, 2.22, 1.55), V(2.00, 4.8, 1.52), 28.5),
    (58,  V(1.25, 2.15, 1.57), V(1.95, 4.8, 1.55), 29.0),
    (90,  V(1.0, -1.0, 1.45), V(4.6, 12.0, 2.45), 33.0),
    (114, V(1.1, -1.1, 1.47), V(4.7, 12.0, 2.47), 33.6),
    # L2 (hard cut f115): three neighbours at the fence, a slight push
    (115, V(-7.75, 1.45, 1.55), V(-7.65, 4.7, 1.62), 28.0),
    (151, V(-7.75, 1.80, 1.56), V(-7.65, 4.7, 1.64), 30.0),
    # L3 (hard cut f152): INSERT on the bee, then pull out to the whole scale (lands f208), then a slow drift
    (152, V(8.2, -0.9, 7.35), V(8.3, 2.4, 6.70), 36.0),
    (210, V(13.8, -17.5, 4.2), V(13.5, 2.4, 4.0), 22.5),
    (243, V(14.1, -18.0, 4.3), V(13.5, 2.4, 4.1), 21.0),
    (291, V(14.5, -19.5, 4.5), V(13.5, 2.4, 4.3), 19.5),
]
class CutCam:
    """EaseCam per shot (a hard cut = a different EaseCam; nothing is interpolated across a cut)"""
    def __init__(self, keys, cuts):
        self.cuts = cuts; self.shots = []
        b = [0] + cuts + [10 ** 6]
        for i in range(len(b) - 1): self.shots.append(SL.EaseCam([k for k in keys if b[i] <= k[0] < b[i + 1]]))
    def at(self, f):
        i = sum(1 for c in self.cuts if f >= c); return self.shots[i].at(f)
exec(open(os.path.join(HERE, 'sec_cam.py'), encoding='utf-8').read())
PATH = CutCam(KEYS, list(CUTS_T))
cam.rotation_mode = "QUATERNION"
for f in range(0, NF):
    l_, a_, n_ = PATH.at(f); cam.location = l_; cam.rotation_quaternion = (a_ - l_).to_track_quat("-Z", "Y"); cam.data.lens = n_
    cam.keyframe_insert("location", frame=f); cam.keyframe_insert("rotation_quaternion", frame=f); cam.data.keyframe_insert("lens", frame=f)
def cam_q(f):
    l_, a_, n_ = PATH.at(f); return l_, (a_ - l_).to_track_quat("-Z", "Y"), n_
log("camera keyed")

# ================================================================ flat cards (elephant, bee): lit by the key, shadow twins, parallel to the camera
CARD_KW = dict(emit=1.05, lo=0.42, hi=1.25, lit=0.5, sat=1.3, val=1.04)
class Card:
    def __init__(self, name, png, w_m, pivot, kw=None):
        nrm = png[:-4] + "_n.png"; img = bpy.data.images.load(png, check_existing=True); iw, ih = img.size; h_m = w_m * ih / max(1, iw)
        self.w, self.h = w_m, h_m
        me = L2.plane_mesh(name, w_m, h_m, (0.5 - pivot[0]) * w_m, (0.5 - pivot[1]) * h_m)
        k_ = dict(CARD_KW); k_.update(kw or {}); me.materials.append(flatshade.card_material(name, png, nrm, key, **k_))
        self.o = bpy.data.objects.new(name, me); sc.collection.objects.link(self.o); self.o.rotation_mode = "QUATERNION"; self.o.visible_glossy = True
        self.sh = None
    def place(self, anchor, angle=0.0, sx=1.0, sy=1.0, toward=0.0):
        q = cam.matrix_world.to_quaternion(); self.o.rotation_quaternion = q @ Quaternion((0, 0, 1), math.radians(angle))
        p = Vector(anchor)
        if toward: p = p + (cam.matrix_world.translation - p).normalized() * toward
        self.o.location = p; self.o.scale = (sx, sy, 1.0)
    def shadow(self, O):
        """a shadow-only twin turned about the vertical through O to face the sun, stood upright (like Toon._shadows)"""
        p = self.o
        if self.sh is None:
            self.sh = bpy.data.objects.new(p.name + "_shd", p.data); sc.collection.objects.link(self.sh)
            self.sh.visible_camera = False; self.sh.visible_diffuse = False; self.sh.visible_glossy = False; self.sh.visible_transmission = False
            self.sh.visible_volume_scatter = False; self.sh.visible_shadow = True; p.visible_shadow = False
        q = cam.matrix_world.to_quaternion(); d = (SUN.matrix_world.to_3x3() @ V(0, 0, 1)).normalized(); n = q @ V(0, 0, 1); X = q @ V(1, 0, 0)
        pit = math.asin(max(-1.0, min(1.0, n.z))); qa, qb = Quaternion(X, pit), Quaternion(X, -pit)
        qp = qa if abs((qa @ n).z) < abs((qb @ n).z) else qb; nh = qp @ n; yaw = math.atan2(d.y, d.x) - math.atan2(nh.y, nh.x)
        R = Matrix.Translation(O) @ (Quaternion((0, 0, 1), yaw) @ qp).to_matrix().to_4x4() @ Matrix.Translation(-O)
        self.sh.matrix_world = R @ Matrix.LocRotScale(p.location, p.rotation_quaternion, p.scale)
    def hide(self, h):
        self.o.hide_render = h
        if self.sh: self.sh.hide_render = h

ER = 100.0; EW_, EH_ = 1500, 1150; EU = 0.42      # elephant art: 100 px per unit, 0.42 m per unit (shoulder 7.95 units = 3.3 m)
class Elephant:
    def __init__(self, tag, scale=1.0):
        self.k = scale * EU; w = EW_ / ER * self.k
        self.body = Card(tag + "_body", os.path.join(TEX, "elephant_3d.png"), w, (800 / EW_, 130 / EH_))
        self.ear = Card(tag + "_ear", os.path.join(TEX, "elephant_ear_3d.png"), w, ((800 - 280) / EW_, 1 - (560 - 170) / EH_))
    def place(self, ground, angle=0.0, sx=1.0, sy=1.0, ear=0.0, toward=0.0):
        q = cam.matrix_world.to_quaternion(); X = q @ V(1, 0, 0); Y = q @ V(0, 1, 0)
        self.body.place(ground, angle, sx, sy, toward)
        off = V(-2.8 * self.k * sx, 6.3 * self.k * sy, 0); r = math.radians(angle); off = V(off.x * math.cos(r) - off.y * math.sin(r), off.x * math.sin(r) + off.y * math.cos(r), 0)
        self.ear.place(Vector(ground) + X * off.x + Y * off.y, angle + ear, sx, sy, toward + 0.03)
        for c in (self.body, self.ear): c.shadow(Vector(ground))
    def hide(self, h): self.body.hide(h); self.ear.hide(h)

BU = 0.037      # bee units -> metres: 4.3-unit body = 0.16 m
class Bee:
    def __init__(self, tag, k=BU):
        self.k = k; w = 520 / 80.0 * k
        self.body = Card(tag + "_b", os.path.join(TEX, "bee.png"), w, (0.5, 1 - 215 / 400.0), kw=dict(emit=1.2))
        self.wing = Card(tag + "_w", os.path.join(TEX, "bee_wing.png"), w, (252 / 520.0, 1 - 143 / 400.0), kw=dict(emit=1.2))
    def place(self, pos, f, flip=1.0, angle=0.0, flap=1.0, ph=0.0):
        self.body.place(pos, angle, flip, 1.0)
        q = cam.matrix_world.to_quaternion(); X = q @ V(1, 0, 0); Y = q @ V(0, 1, 0)
        r = math.radians(angle); off = V(-0.1 * self.k * flip, 0.9 * self.k, 0)
        off = V(off.x * math.cos(r) - off.y * math.sin(r), off.x * math.sin(r) + off.y * math.cos(r), 0)
        self.wing.place(Vector(pos) + X * off.x + Y * off.y, angle + 8.0 + 52.0 * flap * math.sin(f * 1.7 + ph) * (1.0), flip, 1.0, 0.012)
    def hide(self, h): self.body.hide(h); self.wing.hide(h)

# ================================================================ the people
FARM_P = V(1.5, 4.70, 0.0)
NB_P = [V(-8.55, 4.70, 0.0), V(-7.70, 4.82, 0.0), V(-6.85, 4.62, 0.0)]
FARM_ROOT = [lambda f: FARM_P.copy()]
NB_ROOT = [(lambda f, k=k: NB_P[k].copy()) for k in range(3)]
farmer = TR.Toon("farmer", "farmer", 1.85, key, cam, seed=3, root=lambda f: FARM_ROOT[0](f))
nbs = [TR.Toon("nb1", "nb1", 1.78, key, cam, seed=11, root=lambda f: NB_ROOT[0](f)),
       TR.Toon("nb2", "nb2", 1.70, key, cam, seed=12, root=lambda f: NB_ROOT[1](f)),
       TR.Toon("nb3", "nb3", 1.62, key, cam, seed=13, root=lambda f: NB_ROOT[2](f))]

# ---- the hive he hangs (carried f0-14, hooked on the top wire, swings)
HK = V(2.35, W.FENCE_Y - 0.1, W.TOP_WIRE)          # the hook point on the wire
HIVE = W.hive("hive_hero", HK, 0.0, col="#d8a22a", roof="#8a3a2a")
HIVE_T = (0, 15)                                   # carried until f14, released f15
def hive_root(f):
    if f >= HIVE_T[1] - 1: return HK.copy()
    u = ease(f / (HIVE_T[1] - 1.0)); s = V(1.95, 4.50, 1.50)
    return s.lerp(HK, u)
def hive_swing(f):
    t = f - 14.0
    return 0.0 if t < 0 else 0.20 * math.exp(-t / 14.0) * math.cos(t * 0.46) + 0.01 * math.sin(f * 0.21)
def hive_hand(side, f):   # where each hand holds the hive (on its sides, mid height)
    r = hive_root(f); return r + V(0.30 * side, -0.05, -0.38)
farmer.grab = {"L": lambda f: hive_hand(-1, f), "R": lambda f: hive_hand(1, f)}

K = farmer.key
K(0, dir=1, turn=0.0, lean=2, tilt=-3, gL=1, gR=1, fL=1, fR=1, eL=1, eR=1, eo=0.8, ew=0.0, arc=0.0, mo_smile=0.7, mo_asym=0.5, mo_open=0.15, mo_teeth=0.3, brow=-0.1, look=0.8, hdy=0.0)
K(8, lean=4, squash=1.03, look=0.9, mo_open=0.35)
K(14, gL=1, gR=1, squash=1.04, lean=5, eo=0.9, ew=0.2)
K(16, gL=0, gR=0, aLx=-0.2, aLy=6.2, aRx=2.0, aRy=5.9, eL=1, eR=-1, fL=0, fR=1, squash=1.0, lean=3)   # let go: the hive hangs
for i_, f in enumerate(range(20, 36, 5)):   # pats the hive roof, testing it (3 pats)
    K(f, aRx=2.1, aRy=(5.3 if i_ % 2 else 5.9), lean=(5 if i_ % 2 else 2), tilt=(-4 if i_ % 2 else 0), mo_smile=0.9, look=0.9, hop=(0.0 if i_ % 2 else 0.03))
K(36, aLx=-0.4, aLy=5.7, aRx=1.2, aRy=3.1, fR=0, eL=1, eo=0.35, arc=0.5, mo_open=0.4, mo_smile=0.2, brow=0.12, tilt=-8, lean=-3, look=0.0, squash=0.98)   # wipes his brow
K(42, aLx=-0.3, aLy=5.9, tilt=-6)
K(48, aLx=-0.9, aLy=3.0, aRx=1.15, aRy=3.0, fL=0, eL=1, eR=1, eo=0.5, arc=0.0, mo_open=0.0, mo_smile=1.0, mo_asym=0.8, mo_teeth=0.8, brow=-0.15, tilt=5, lean=-2, squash=1.04, look=-0.7)   # hands on hips, chest out
for i_, f in enumerate(range(54, 114, 6)):   # proud, rocking on his heels, looking along the fence, dusting a palm now and then
    K(f, lean=(-3 if i_ % 2 else 3), tilt=(-3 if i_ % 2 else 6), look=(0.7 if i_ % 3 == 0 else -0.5), hop=(0.04 if i_ % 2 else 0.0), mo_open=(0.25 if i_ % 4 == 1 else 0.0))
K(72, aRx=1.5, aRy=3.9, aLx=-1.3, aLy=3.7); K(78, aRx=1.0, aRy=3.2, aLx=-0.9, aLy=3.0)
K(92, aLx=-0.9, aLy=3.0, aRx=1.15, aRy=3.0)

# neighbours: laughing at the fence f115-151 (each acts differently; bodies bounce on 4-6 frame beats, mouths pop open)
def laugh_keys(t, kind, ph):
    k = t.key
    base = dict(dir=1, turn=0.0, lean=0, eo=0.0, ew=0.0, arc=1.0, mo_open=0.9, mo_smile=1.0, mo_wide=1.2, mo_teeth=1.0, brow=0.1, look=0.0)
    k(100, **base)
    for j, f in enumerate(range(116 + ph % 3, 152, 4)):
        up = j % 2
        k(f, hop=(0.09 if up else 0.0), squash=(1.06 if up else 0.94), lean=(-8 if up else 6) * (1 if kind != 2 else -1), tilt=(-12 if up else 5),
          mo_open=(0.95 if up else 0.5), arc=(1.0 if up else 0.15), eo=(0.0 if up else 0.85))
    if kind == 0:   # doubled over, slapping his knee and pointing at the camera side
        for j, f in enumerate(range(116, 152, 6)): k(f, aLx=-1.0, aLy=(2.3 if j % 2 else 1.7), aRx=(2.0 if j % 2 else 1.4), aRy=(4.2 if j % 2 else 3.5), fR=1, eR=-1, eL=1)
        k(122, lean=12); k(140, lean=14)
    elif kind == 1:   # one hand over her mouth, the other holding her side, then head thrown back
        k(116, aRx=0.5, aRy=4.9, fR=1, aLx=-0.9, aLy=2.8)
        for j, f in enumerate(range(120, 152, 6)): k(f, aRx=(0.6 if j % 2 else 0.4), aRy=(5.1 if j % 2 else 4.8), fR=1, aLx=-0.8, aLy=(3.0 if j % 2 else 2.6))
        k(134, tilt=-16, lean=-12, hdy=0.05); k(146, tilt=-14)
    else:   # the old man: leaning on his stick, wheezing, wiping a tear
        k(116, aRx=1.1, aRy=3.1, gR=0, aLx=-0.8, aLy=3.0)
        for j, f in enumerate(range(118, 152, 6)): k(f, aRx=1.1, aRy=(3.3 if j % 2 else 3.0), aLx=(-0.4 if j % 2 else -0.9), aLy=(5.2 if j % 3 == 1 else 3.2))
        k(138, aLx=-0.3, aLy=5.3, tilt=8)
for i_, (t, kd) in enumerate(zip(nbs, (0, 1, 2))): laugh_keys(t, kd, i_)
TOONS_L1 = [farmer]; TOONS_L2 = nbs
pass
pass
log("people keyed + solved")
STICK = bpy.data.objects.new("nb3_stick", None)
mbs = W.P.MB(); W.P.tube(mbs, (0, 0, 0), (0, 0, 1.0), 0.022, segs=7, mi=0)
STICK = mbs.build("nb3_stick", [W.P.M_wood("stick_wood", "#6a4a2a", size=0.5)], None, sharp=0)

# ================================================================ elephant 1 (behind the acacia), bees, the scale, elephant 2 (the drop), bee on the pan
E1G = V(7.9, 14.6, 0.0); E1G.z = gz(E1G.x, E1G.y)
ele1 = Elephant("ele1", 0.72)
bees1 = [Bee("hb%d" % i) for i in range(5)] + [Bee("hc%d" % i) for i in range(3)]
SCL = W.build_scale()
PIV, LB, HANG, PR, Z0 = SCL["piv"], SCL["LB"], SCL["HANG"], SCL["PR"], SCL["z0"]
ele2 = Elephant("ele2", 1.5)
bee3 = Bee("pan_bee", 0.38)
T_HIT = 219.0
def theta_f(f):
    """beam angle about Y (+ = right end down): 0 until the elephant lands, then a slam to 0.62 rad, springing back to ~0.50"""
    t = f - T_HIT
    if t < 0: return 0.0
    return 0.50 * (1.0 - math.exp(-t / 3.0) * math.cos(t / 1.3)) + 0.012 * math.sin(f * 0.19) * smooth(T_HIT + 10, T_HIT + 30, f)
def set_chain(o, p0, p1):
    d = p1 - p0; o.location = p0; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = V(0, 0, 1).rotation_difference(d.normalized()); o.scale = (1, 1, d.length)
def pose_scale(f):
    th = theta_f(f); SCL["beam"].rotation_euler = (0, th, 0)
    Ry = Matrix.Rotation(th, 4, "Y"); ends = {}
    for nm, sx, pan in (("L", -1, SCL["pans"][0]), ("R", 1, SCL["pans"][1])):
        e = PIV + Ry @ V(sx * LB, 0, -0.05); ends[nm] = e
        sway = 0.012 * math.sin(f * 0.23 + (0 if sx < 0 else 2.0))
        pan.location = e + V(0, 0, -HANG); pan.rotation_euler = (0, sway * 0.0, 0)
    ch = SCL["chains"]
    for k_, (nm, pan) in enumerate((("L", SCL["pans"][0]), ("R", SCL["pans"][1]))):
        for j, sx in enumerate((-1, 1)):
            set_chain(ch[k_ * 2 + j], ends[nm], pan.location + V(sx * PR * 0.97, 0, 0.3))
    return ends

# ================================================================ pre-pass: pose everyone, read hands (stick)
CARDS_ALL = []
def toon_parts(t): return [t.o_body, t.o_head, t.o_face, t.o_hat, t.o_tails] + list(t.limbs.values()) + list(t.hands.values()) + list(t.feet.values()) + [s_ for _, s_ in (t._shadow or [])]
def toon_show(t, vis):
    for o in toon_parts(t):
        if o: o.hide_render = not vis
def pose_toons(f, faces=None, sub=0.0):
    for t in TOONS_L1 + TOONS_L2:
        on = (f < 115) if t in TOONS_L1 else (115 <= f < 152)
        if on: t.pose(f, faces[(t.name, f)] if faces else None, sub)
        toon_show(t, on)
log("pre-pass done" if True else "")

def pose_props(f, sub=0.0):
    q = cam.matrix_world.to_quaternion(); X = q @ V(1, 0, 0); Y = q @ V(0, 1, 0)
    # hive (hero): carried then swinging on its hook; visible in L1 only
    HIVE.hide_render = f >= 115
    for ch in HIVE.children_recursive: ch.hide_render = f >= 115
    HIVE.location = hive_root(f); HIVE.rotation_euler = (hive_swing(f) * 0.2, hive_swing(f), 0.0)
    # bees circling the hero hive from f10, and a few round the next hive along (f<115)
    for i, b in enumerate(bees1):
        if f >= 115: b.hide(True); continue
        b.hide(False)
        if i < 5:
            ctr = hive_root(max(f, 10)) + V(0, -0.1, -0.35); ph = i * 1.26; w = 0.33 + 0.04 * i; R_ = 0.5 + 0.12 * (i % 3)
            ang = w * (f - 8) + ph; p = ctr + X * (R_ * math.cos(ang)) + Y * (0.3 * math.sin(2 * ang + ph) + 0.05) + V(0, -0.15 + 0.1 * math.sin(ang), 0)
            dx = -R_ * math.sin(ang); b.place(p, f, flip=(1.0 if dx > 0 else -1.0), angle=8 * math.sin(f * 0.3 + i), flap=1.0, ph=i)
        else:
            ctr = V(6.0 + 0.0, W.FENCE_Y - 0.4, W.TOP_WIRE - 0.35); j = i - 5; ph = j * 2.1; ang = 0.29 * f + ph
            p = ctr + X * (0.6 * math.cos(ang)) + Y * (0.3 * math.sin(2 * ang)); b.place(p, f, flip=(1.0 if -math.sin(ang) > 0 else -1.0), angle=6 * math.sin(f * 0.4 + j), flap=1.0, ph=j)
    # elephant 1: peeking round the acacia, ear flapping, a slow sway, always breathing
    if 68 <= f < 115:
        ele1.hide(False)
        ear = 16.0 * math.sin(f * 0.27) * (0.6 + 0.4 * smooth(70, 96, f)) + 4.0 * math.sin(f * 0.11)
        ele1.place(E1G, angle=1.6 * math.sin(f * 0.13), sx=1.0, sy=1.0 + 0.012 * math.sin(f * 0.21), ear=ear)
    else: ele1.hide(True)
    # L3: scale, elephant 2 (the drop), bee on the pan
    ends = pose_scale(f) if f >= 150 else pose_scale(0)
    panL, panR = SCL["pans"]
    if 152 <= f < 292:
        bee3.hide(False)
        pl = panL.location
        if f < T_HIT + 1:
            hop = 0.03 * abs(math.sin(f * 0.45)) + 0.0
            pos = pl + V(-0.15 + 0.05 * math.sin(f * 0.2), -0.55, 0.26 + 0.075 + hop)
            bee3.place(pos, f, flip=(1.0 if math.sin(f * 0.09) > 0 else -1.0), angle=6 * math.sin(f * 0.5), flap=0.9)
        else:
            t = f - (T_HIT + 1)    # flung up by the slam: ballistic, then dazed hovering circles, then back down to the pan
            v0 = 0.36; g = 0.045; apex_t = v0 / g
            if t < apex_t * 1.15:
                z = pl.z + 0.3 + v0 * t - 0.5 * g * t * t * (1.0 if t < apex_t else 1.0); pos = V(pl.x - 0.15 + 0.9 * math.sin(t * 0.25) * smooth(3, 14, t), pl.y - 0.55, z)
            else:
                tt = t - apex_t * 1.15; zapex = pl.z + 0.3 + v0 * apex_t - 0.5 * g * apex_t ** 2
                zr = zapex - 0.02 * tt - 0.9 * smooth(40, 70, tt) ; zmin = panL.location.z + 0.4
                pos = V(pl.x + 1.1 * math.cos(tt * 0.22), pl.y - 0.55, max(zmin, zr) + 0.35 * math.sin(tt * 0.4))
            bee3.place(pos, f, flip=(1.0 if math.cos(f * 0.22) < 0 else -1.0), angle=14 * math.sin(f * 0.35), flap=1.2)
        # elephant 2
        if f >= 207:
            ele2.hide(False)
            H0 = 40.0; t_ = f - 207.0; tf = T_HIT - 207.0
            gcur = 2 * H0 / (tf * tf)
            if f < T_HIT:
                z = H0 - 0.5 * gcur * t_ * t_ + 0.0; vel = gcur * t_ * 0.35; syv = 1.0 + 0.30 * min(1.0, vel / 0.9); sxv = 1.0 - 0.10 * min(1.0, vel / 0.9)
                top = panR.location.z + 0.22 + z
            else:
                u = f - T_HIT; top = panR.location.z + 0.22
                syv = 1.0 - 0.34 * math.exp(-u / 2.2) * math.cos(u * 0.9 - 0.0) + 0.0; sxv = 1.0 + 0.2 * math.exp(-u / 2.2) * math.cos(u * 0.9)
                syv += 0.03 * math.sin(f * 0.37) * smooth(T_HIT + 8, T_HIT + 20, f)
            pos = V(panR.location.x - 0.2, panR.location.y - 0.7, top)
            ele2.place(pos, angle=(0.0 if f < T_HIT else 2.2 * math.exp(-(f - T_HIT) / 14.0) * math.sin((f - T_HIT) * 0.5)), sx=sxv, sy=syv,
                       ear=(8 * math.sin(f * 0.5) if f < T_HIT else 14 * math.sin(f * 0.3) * (1 + 0.0)))
        else: ele2.hide(True)
    else:
        bee3.hide(True); ele2.hide(True)
    # the old man's stick: from his R hand straight down to the ground
    if 115 <= f < 152:
        STICK.hide_render = False; h = nbs[2].hands["R"].matrix_world.translation
        STICK.location = V(h.x, h.y, gz(h.x, h.y)); STICK.scale = (1, 1, max(0.3, h.z - gz(h.x, h.y) + 0.12)); STICK.rotation_euler = (0, 0, 0)
    else: STICK.hide_render = True

exec(open(os.path.join(HERE, 'sec_extra.py'), encoding='utf-8').read())
# ================================================================ DOF plan
def dof_at(f):
    if f < 58: return V(1.9, 4.75, 1.55), 3.2
    if f < 115: return V(1.9, 4.75, 1.55).lerp(V(5.0, 13.0, 2.0), smooth(58, 92, f)), 3.2 + 5.0 * smooth(58, 90, f)
    if f < 152: return V(-7.7, 4.7, 1.6), 3.0
    if f < 190: return V(8.3, 2.0, 6.7), 3.5
    return V(13.5, 2.4, 8.0), 5.6 + 3.0 * smooth(190, 210, f)

# ================================================================ checks (cheap)
from bpy_extras.object_utils import world_to_camera_view as w2c
rows = []
for f in range(0, NF):
    l_, q, n_ = cam_q(f)
    if f in CUTS_T: continue
    l2, q2, _ = cam_q(min(NF - 1, f + 1)); l0, q0, _ = cam_q(max(0, f - 1))
    if (f + 1) in CUTS_T or (f - 1) in CUTS_T: continue
    hfov = 2 * math.atan(10.125 / n_); fw2 = q2 @ V(0, 0, -1); fw0 = q0 @ V(0, 0, -1)
    rows.append((f, math.acos(max(-1, min(1, fw0.dot(fw2)))) / hfov * FPS / 2.0, (l2 - l0).length * FPS / 2.0))
CHK["camera_peak_rot_fws"] = max(r[1] for r in rows); CHK["camera_peak_mps"] = max(r[2] for r in rows)
CHK["fast"] = [(r[0], round(r[1], 2), round(r[2], 1)) for r in rows if r[1] > 0.35 or r[2] > 8][::3]
print("CHK", CHK, flush=True)
os.makedirs(os.path.join(HERE, "dbg"), exist_ok=True)
if "--simonly" in a: log("SIMONLY done"); sys.exit(0)


if "--ele3d" in a:   # close-up of the bull for the 'a bit more 3D' check
    cam.animation_data_clear(); out = arg("--out"); os.makedirs(out, exist_ok=True)
    c = E1G + V(3.2, -8.2, 1.0); cam.location = c; cam.rotation_quaternion = ((E1G + V(-0.2, 0, 1.5)) - c).to_track_quat("-Z", "Y"); cam.data.lens = 44
    cam.data.dof.focus_distance = (E1G - c).length; cam.data.dof.aperture_fstop = 8.0
    sc.frame_set(90); pose_toons(90, None, 0.0); bpy.context.view_layer.update(); pose_props(90); bpy.context.view_layer.update()
    sc.render.filepath = os.path.join(out, "ele_close.png"); bpy.ops.render.render(write_still=True); log("close done")
    sys.exit(0)

if "--cast" in a:   # one close still per character (design check)
    cam.animation_data_clear(); out = arg("--out")
    jobs = [("farmer", farmer, 40, FARM_P), ("nb1", nbs[0], 130, NB_P[0]), ("nb2", nbs[1], 130, NB_P[1]), ("nb3", nbs[2], 130, NB_P[2])]
    for t_ in nbs:
        for k_, v_ in dict(arc=0.0, eo=0.9, mo_open=0.12, mo_smile=0.8, mo_teeth=0.0).items(): t_.solved[130][k_] = v_
    farmer.solved[40].update(arc=0.0, eo=0.9, mo_open=0.1, mo_smile=0.8, mo_teeth=0.0, ew=0.1)
    fp = {}
    fp.update(TR.paint_faces([farmer], [40], python=PY)); fp.update(TR.paint_faces(nbs, [130], python=PY))
    os.makedirs(out, exist_ok=True)
    for nm, t, f, P_ in jobs:
        c = P_ + V(0.45, -2.6, 1.35); cam.location = c; cam.rotation_quaternion = ((P_ + V(0, 0, 1.2)) - c).to_track_quat("-Z", "Y"); cam.data.lens = 40
        sc.frame_set(f); pose_toons(f, fp, 0.0); bpy.context.view_layer.update(); pose_props(f); bpy.context.view_layer.update()
        cam.data.dof.focus_distance = (P_ + V(0, 0, 1.2) - c).length; cam.data.dof.aperture_fstop = 5.6
        sc.render.filepath = os.path.join(out, "cast_%s.png" % nm); bpy.ops.render.render(write_still=True); log("cast", nm)
    sys.exit(0)

# ================================================================ faces + render
FACEPNG = {}
need = [f for f in FRAMES]
paint_all_faces(need)
log("faces painted")
os.makedirs(OUT, exist_ok=True)
for f in FRAMES:
    sc.frame_set(f)
    foc, fst = dof_at(f); l_, q_, n_ = cam_q(f)
    cam.data.dof.use_dof = not (654 <= f < 701 or 1250 <= f < 1274)
    cam.data.dof.aperture_fstop = fst; cam.data.dof.focus_distance = max(0.2, (foc - l_).dot(q_ @ V(0, 0, -1)))
    pose_toons(f, FACEPNG, 0.0); bpy.context.view_layer.update(); pose_props(f); bpy.context.view_layer.update()
    sc.render.filepath = os.path.join(OUT, "f%04d.png" % f)
    if os.path.exists(sc.render.filepath): log("skip existing", f); continue
    _t = time.time(); bpy.ops.render.render(write_still=True)
    post_grade(sc.render.filepath)
    log("frame %d (render %.1fs)" % (f, time.time() - _t))
log("DONE")
