import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "rig")); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import toonparts as T, cast
from PIL import Image
R = 160
def head_img(role, fp, tilt=0, lift=0, hatup=0):
    sp = T.spec_of(role); d = os.path.join(T.PARTS, role)
    tmp = os.path.join(os.environ.get("TEMP", "."), "_expr_face.png"); T.paint_face(sp, R, fp, tmp)
    S = 4 * R; W = 6 * R; H = 6 * R
    C = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    body = Image.open(os.path.join(d, "body.png")).convert("RGBA")
    C.alpha_composite(body, (W // 2 - body.width // 2, int(H / 2 + (-0.35) * R - 0 )))
    hd = Image.open(os.path.join(d, "head.png")).convert("RGBA"); fc = Image.open(tmp).convert("RGBA")
    hd.alpha_composite(fc)
    hat = None
    if os.path.exists(os.path.join(d, "hat.png")):
        hat = Image.open(os.path.join(d, "hat.png")).convert("RGBA")
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    layer.alpha_composite(hd, (W // 2 - hd.width // 2, H // 2 - hd.height // 2 + lift))
    if hat is not None: layer.alpha_composite(hat, (W // 2 - hat.width // 2, H // 2 - int(3.7 * R) + lift - hatup))
    if tilt: layer = layer.rotate(tilt, center=(W // 2, H // 2 + int(1.0 * R)), resample=Image.BICUBIC)
    C.alpha_composite(layer)
    return C
def cell(im, bg=(255, 236, 200)):
    box = im.crop((150, 100, 6 * R - 150, 6 * R - 290)).resize((420, 370), Image.LANCZOS)
    b = Image.new("RGBA", box.size, bg + (255,)); b.alpha_composite(box); return b
if __name__ == "__main__":
    mode = sys.argv[1]; out = sys.argv[2]
    if mode == "farmer":
        tilts = dict(laughing=8, proud=-6, sad=0); hup = dict(surprised=80, scared=90, worried=70, sad=55, laughing=45, happy=35, proud=35, angry=0, smug=10)
        cells = [cell(head_img("farmer", dict(cast.EXPR9[k], mo_smile=cast.EXPR9[k].get("mo_smile", 0.0)), tilt=tilts.get(k, 0), hatup=hup.get(k, 0))) for k in cast.EXPR9]
        sheet = Image.new("RGB", (1260, 1110), (255, 255, 255))
        for i, c in enumerate(cells): sheet.paste(c.convert("RGB"), ((i % 3) * 420, (i // 3) * 370))
        sheet.save(out)
    else:
        cells = [cell(head_img(r, dict(cast.EXPR9["laughing"]), tilt=t, hatup=30)) for r, t in (("nb1", 6), ("nb2", -6), ("nb3", 5))]
        sheet = Image.new("RGB", (1260, 370), (255, 255, 255))
        for i, c in enumerate(cells): sheet.paste(c.convert("RGB"), (i * 420, 0))
        sheet.save(out)
