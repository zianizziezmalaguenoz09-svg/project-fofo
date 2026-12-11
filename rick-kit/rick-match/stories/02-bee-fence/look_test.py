"""set look test: blender -b -y --factory-startup -P look_test.py -- --out DIR [--pct 40] [--samples 6] [--cams a,b]"""
import bpy, os, sys, math, time
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
for p in (HERE, ROOT, os.path.join(ROOT, "kit2"), os.path.join(HERE, "cow3d"), os.path.join(HERE, "rig")):
    if p not in sys.path: sys.path.insert(0, p)
import sets as S, bee_world as W
a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(k, d=None): return a[a.index(k) + 1] if k in a else d
OUT = os.path.abspath(arg("--out")); PCT = int(arg("--pct", "40")); SPP = int(arg("--samples", "6"))
t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
S.render_settings(SPP); sc = bpy.context.scene; sc.render.resolution_percentage = PCT; sc.render.use_persistent_data = True
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_fit = "AUTO"; cam.data.sensor_width = 36.0; cam.data.clip_start = 0.03; cam.data.clip_end = 6000
cam.rotation_mode = "QUATERNION"
cam.location = (0, 0, 1.6)
W.build_set(cam); print("set built %.0fs" % (time.time() - t0), flush=True)
sc_ = W.build_scale()
S.one_shadow_check()
CAMS = {"ms": ((-0.7, 1.9, 1.55), (0.15, 4.7, 1.5), 34), "ws": ((-3.2, -4.8, 2.3), (1.8, 12, 2.6), 21),
        "nb": ((-7.4, 0.6, 1.5), (-7.6, 4.0, 1.7), 28), "scale": ((12.0, -14.0, 6.5), (13.5, 2.4, 6.0), 24), "sky": ((0, -2, 1.7), (0, 20, 7.0), 24)}
os.makedirs(OUT, exist_ok=True)
for nm in (arg("--cams", "ms,ws,nb,scale").split(",")):
    l, at, ln = CAMS[nm]; cam.location = l; cam.rotation_quaternion = (Vector(at) - Vector(l)).to_track_quat("-Z", "Y"); cam.data.lens = ln
    sc.render.filepath = os.path.join(OUT, nm + ".png"); bpy.ops.render.render(write_still=True); print("rendered", nm, "%.0fs" % (time.time() - t0), flush=True)
