"""bake the 'a bit more 3D' elephant art (run outside Blender): tex/elephant.png + elephant_ear.png -> *_3d.png + *_3d_n.png
brown ink, pillow normals per ink-bounded part, soft AO next to ink, rim light on the sun (left) side of every part."""
import os, numpy as np
from PIL import Image
import scipy.ndimage as nd
TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tex")
BROWN = np.array([0x4a, 0x2c, 0x1d], float)
def bake(name):
    im = np.asarray(Image.open(os.path.join(TEX, name + ".png")).convert("RGBA"), float)
    rgb, a = im[..., :3], im[..., 3] / 255.0
    luma = rgb @ np.array([0.3, 0.59, 0.11])
    w = np.clip((58 - luma) / 28.0, 0, 1) * (a > 0.05)        # ink-ness (cream tusk / grey body stay)
    rgb = rgb * (1 - w[..., None]) + BROWN * w[..., None]
    ink = (w > 0.5) & (a > 0.5)
    fill = (a > 0.5) & ~nd.binary_dilation(ink, iterations=1)
    # pillow height: each ink-bounded region inflated on its own
    lab, n = nd.label(fill)
    h = np.zeros(a.shape)
    d_all = nd.distance_transform_edt(fill)
    for i in range(1, n + 1):
        m = lab == i
        if m.sum() < 300: continue
        d = d_all * m; dm = d.max(); r = min(dm, 34.0)
        u = np.clip(d / r, 0, 1); h += np.sqrt(1 - (1 - u) ** 2) * r * m
    h = nd.gaussian_filter(h, 1.6)
    gy, gx = np.gradient(h)
    nrm = np.dstack([-gx, gy, np.ones_like(h) * 0.55]); nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    out_n = ((nrm * 0.5 + 0.5) * 255).clip(0, 255).astype(np.uint8)
    # AO: soft darkening beside every ink line (ear over body, legs under belly), a touch violet
    dink = nd.distance_transform_edt(~ink)
    ao = np.exp(-dink / 11.0) * (fill)
    # extra under-body occlusion: pixels just below a big region's bottom are handled by ink proximity already
    col = rgb * (1 - 0.34 * ao[..., None]) + np.array([60, 40, 90.0]) * (0.10 * ao[..., None])
    # rim: left (sun) edges of every part
    g = nd.gaussian_filter(fill.astype(float), 2.2); gxx = np.gradient(g, axis=1)
    rim = np.clip(gxx * 5.5, 0, 1) * fill
    rim = nd.gaussian_filter(rim, 1.0)
    col = col * (1 - 0.55 * rim[..., None]) + np.array([236, 230, 255.0]) * 0.55 * rim[..., None]
    res = np.dstack([col.clip(0, 255), a * 255]).astype(np.uint8)
    Image.fromarray(res, "RGBA").save(os.path.join(TEX, name + "_3d.png")); Image.fromarray(out_n, "RGB").save(os.path.join(TEX, name + "_3d_n.png"))
for n in ("elephant", "elephant_ear"): bake(n)
print("baked")
