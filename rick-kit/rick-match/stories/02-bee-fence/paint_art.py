"""bee short art cards (run outside Blender: python -I paint_art.py): the bull elephant (body + separate ear), the bee (body + wing).
Same brush-ink kit as the cast (kit2/vec.py + rick10.Pen). Output tex/*.png + *_n.png (normal map from the silhouette)."""
import os, sys, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.abspath(os.path.join(HERE, "..", "..", "kit2")))
import vec
vec.SS = 2
from vec import Canvas, INK, mix, ellipse
from rick10 import Pen
from flat_paint import normal_map
TEX = os.path.join(HERE, "tex"); os.makedirs(TEX, exist_ok=True)


def save(cv, name, R):
    im = cv.out(); p = os.path.join(TEX, name + ".png"); im.save(p)
    normal_map(np.asarray(im, float)[..., 3] / 255.0, os.path.join(TEX, name + "_n.png"), rad=0.1 * R)


# ---------------------------------------------------------------- elephant: canvas units, head faces LEFT, ground at y = 4.6
ER = 100; EW, EH = 1500, 1150; EOX, EOY = 800, 560


def elephant():
    G0, G1 = "#a9a6bb", "#6e6a86"   # grey with a violet cast
    cv = Canvas(EW, EH); pn = Pen(cv, EOX, EOY, ER)
    def body_g(): return pn.grad(G0, G1, (0, -3.2), (0, 2.6))
    # far legs (darker), behind everything
    for pts in (([(-0.9, 1.4), (0.6, 1.4), (0.7, 3.5), (0.7, 4.5), (-0.7, 4.5), (-0.8, 3.5)]), ([(3.0, 1.2), (4.4, 1.2), (4.45, 3.5), (4.4, 4.5), (3.0, 4.5), (3.05, 3.4)])):
        pn.shape(pts, pn.grad(mix(G1, "#000000", 0.1), mix(G1, "#000000", 0.35), (0, 1.4), (0, 4.5)), lw=0.07, n=14)
    # tail
    pn.line([(4.15, -1.2), (4.9, -0.4), (5.0, 1.0), (4.8, 2.0)], 0.30, INK); pn.line([(4.15, -1.2), (4.9, -0.4), (5.0, 1.0), (4.8, 2.0)], 0.16, G1)
    pn.shape([(4.65, 1.9), (5.05, 1.85), (5.15, 2.5), (4.85, 2.7), (4.6, 2.4)], "#3a3446", lw=0.06, n=10)
    # body barrel
    bm = pn.shape([(-3.3, -1.3), (-2.2, -2.8), (-0.2, -3.35), (1.8, -3.25), (3.5, -2.5), (4.35, -0.6), (4.2, 1.3), (3.6, 2.5), (1.5, 2.9), (-0.6, 2.8), (-2.6, 2.5), (-3.4, 1.0)], body_g(), lw=0.09, n=26)
    pn.eblob(2.4, 0.4, 2.2, 2.2, "#4a4664", clip=bm, opacity=0.35, blur=0.8)   # one soft shade, low right
    pn.eblob(-1.2, -1.8, 2.4, 1.2, "#d6d2e6", clip=bm, opacity=0.3, blur=0.7)
    for (x, y, l) in ((0.6, -1.0, 1.3), (1.4, -0.2, 1.5), (2.2, 0.8, 1.2), (-0.6, 0.2, 1.1), (0.4, 1.4, 1.3), (3.1, -1.5, 1.0)):   # skin wrinkles
        pn.line([(x - l / 2, y), (x, y + 0.14), (x + l / 2, y - 0.04)], 0.045, mix(G1, "#000000", 0.45), clip=bm, opacity=0.6)
    # near legs
    for pts in (([(-2.6, 1.3), (-0.9, 1.3), (-0.8, 3.4), (-0.7, 4.55), (-2.6, 4.55), (-2.55, 3.4)]), ([(1.4, 1.4), (3.2, 1.4), (3.3, 3.5), (3.35, 4.55), (1.5, 4.55), (1.45, 3.4)])):
        lm = pn.shape(pts, pn.grad(G0, G1, (-1, 1.4), (1, 4.5)), lw=0.08, n=14)
        for yy in (2.4, 3.1): pn.line([(pts[0][0] + 0.15, yy), (pts[1][0] - 0.2, yy + 0.08)], 0.04, mix(G1, "#000000", 0.45), clip=lm, opacity=0.5)
        x0 = pts[0][0]; x1 = pts[1][0]
        for k in range(3):   # toenails
            xx = x0 + 0.25 + k * (x1 - x0 - 0.5) / 2
            pn.shape([(xx - 0.17, 4.2), (xx + 0.17, 4.2), (xx + 0.15, 4.5), (xx - 0.15, 4.5)], "#efe6d6", lw=0.035, n=0)
    # head, trunk, tusk
    pn.line([(-5.4, 0.2), (-6.1, 1.5), (-6.0, 2.9), (-5.2, 3.8), (-4.55, 3.5)], 1.20, INK)
    tr = pn.line([(-5.4, 0.2), (-6.1, 1.5), (-6.0, 2.9), (-5.2, 3.8), (-4.55, 3.5)], 1.02, G0)
    for yy in (1.2, 1.8, 2.4, 3.0):   # trunk rings
        pn.line([(-6.5 + 0.0 * yy, yy), (-5.5, yy + 0.07)], 0.05, mix(G1, "#000000", 0.4), opacity=0.5)
    pn.line([(-5.35, 1.2), (-6.7, 1.8), (-7.0, 3.0)], 0.42, INK); pn.line([(-5.35, 1.2), (-6.7, 1.8), (-7.0, 3.0)], 0.26, "#f6efdc")
    hm = pn.shape([(-3.3, -2.4), (-4.5, -3.0), (-5.5, -2.3), (-5.95, -0.6), (-5.6, 0.8), (-4.4, 1.3), (-3.2, 0.8), (-2.8, -0.8)], pn.grad("#b7b4c8", G1, (-5, -3), (-3, 1.2)), lw=0.09, n=18)
    pn.eblob(-4.2, -1.9, 1.2, 0.5, "#d6d2e6", clip=hm, opacity=0.35, blur=0.3)
    # eye: white, dark pupil, a heavy brow wrinkle
    pn.ell(-4.9, -0.95, 0.27, 0.3, "#fbf8f0", lw=0.05); pn.ell(-4.97, -0.93, 0.13, 0.15, INK, lw=0.0)
    pn.line([(-5.35, -1.45), (-4.9, -1.35), (-4.45, -1.2)], 0.12, INK)
    pn.line([(-5.0, 0.05), (-4.5, 0.25), (-3.9, 0.2)], 0.05, mix(G1, "#000000", 0.5), opacity=0.7)
    save(cv, "elephant", ER)
    # the ear: its own card (same canvas) so it can flap; root at (-2.8, -1.7)
    cv = Canvas(EW, EH); pn = Pen(cv, EOX, EOY, ER)
    em = pn.shape([(-3.0, -2.6), (-2.0, -3.9), (-0.2, -3.5), (0.6, -1.6), (0.2, 0.6), (-1.0, 1.5), (-2.3, 0.9), (-3.1, -0.4)], pn.grad("#a29fb6", "#6a6682", (-3, -3.5), (0, 1.5)), lw=0.09, n=22)
    pn.shape([(-2.6, -2.5), (-1.9, -3.3), (-0.6, -3.0), (0.0, -1.5), (-0.3, 0.3), (-1.2, 0.9), (-2.1, 0.4), (-2.7, -0.5)], pn.grad("#d6a8b4", "#b07c90", (-2, -3), (-1, 1)), lw=0.0, clip=em, n=22)
    for k in range(5):
        pn.line([(-2.3 + 0.1 * k, -1.8 + 0.1 * k), (-1.4 + 0.5 * k, -1.2 + 0.4 * k), (-0.9 + 0.35 * k, -0.2 + 0.5 * k)], 0.05, "#7a4a62", clip=em, opacity=0.5)
    pn.cv.stroke(pn.P([(-3.0, -2.6), (-2.0, -3.9), (-0.2, -3.5), (0.6, -1.6), (0.2, 0.6), (-1.0, 1.5), (-2.3, 0.9), (-3.1, -0.4), (-3.0, -2.6)]), INK, pn.w(0.07))
    save(cv, "elephant_ear", ER)


# ---------------------------------------------------------------- bee: units, facing right
BR = 80; BW, BH = 520, 400; BOX, BOY = 260, 215


def bee():
    cv = Canvas(BW, BH); pn = Pen(cv, BOX, BOY, BR)
    pn.line([(0.55, -0.7), (0.8, -1.3), (1.1, -1.5)], 0.07); pn.line([(0.8, -0.65), (1.2, -1.15), (1.5, -1.2)], 0.07)
    pn.ell(1.1, -1.5, 0.1, 0.1, INK, lw=0.0); pn.ell(1.5, -1.2, 0.1, 0.1, INK, lw=0.0)
    pn.shape([(-1.9, 0.1), (-2.5, 0.2), (-1.9, 0.4)], "#2a2432", lw=0.06, n=0)   # stinger
    bm = pn.shape([(-1.8, 0.1), (-1.3, -0.65), (-0.2, -0.95), (0.9, -0.75), (1.3, 0.0), (0.95, 0.8), (-0.1, 1.0), (-1.2, 0.8)], pn.grad("#ffe04a", "#f0a820", (0, -1), (0, 1)), lw=0.09, n=22)
    for x in (-1.1, -0.35, 0.4):
        pn.blob([(x, -1.1), (x + 0.32, -1.1), (x + 0.4, 1.2), (x + 0.05, 1.2)], "#241a28", clip=bm, n=0)
    pn.eblob(0.2, -0.55, 1.2, 0.35, "#fff6b0", clip=bm, opacity=0.5, blur=0.2)
    hm = pn.shape([(0.7, -0.5), (1.15, -0.85), (1.75, -0.55), (1.8, 0.2), (1.45, 0.65), (0.85, 0.5)], pn.grad("#ffe46a", "#f2b030", (1, -1), (1.5, 0.6)), lw=0.08, n=16)
    pn.ell(1.28, -0.15, 0.24, 0.3, "#fbf8f0", lw=0.05); pn.ell(1.33, -0.12, 0.12, 0.15, INK, lw=0.0); pn.ell(1.28, -0.2, 0.045, 0.05, "#ffffff", lw=0.0)
    pn.line([(1.0, 0.3), (1.35, 0.5), (1.65, 0.35)], 0.06)
    save(cv, "bee", BR)
    cv = Canvas(BW, BH); pn = Pen(cv, BOX, BOY, BR)   # wing: pivot at the back (-0.1, -0.9), drawn pointing up-left
    pn.shape([(-0.1, -0.9), (-0.9, -1.7), (-1.6, -2.1), (-1.9, -1.7), (-1.3, -1.0), (-0.5, -0.75)], pn.grad("#f4fbff", "#b8d8f4", (-1, -2), (-0.2, -0.8)), lw=0.07, n=16)
    pn.line([(-0.2, -0.9), (-1.0, -1.5), (-1.55, -1.85)], 0.03, "#7aa0c8", opacity=0.7)
    save(cv, "bee_wing", BR)


if __name__ == "__main__":
    elephant(); bee(); print("art done")
