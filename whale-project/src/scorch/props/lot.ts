// PARKING LOT 245 m inland: asphalt with painted bays, 9 parked 1970s cars + THE brand-new candy-red car (ribbon bow, crushable roof),
// lamp posts, a small motel + diner block, trees on grass islands. Houses beyond come from beach.ts buildTown.
import * as THREE from "three";
import { Batch, lam, boxGeo, quad, V as V3v, prop } from "../build";
import { LOT, NEWCAR_P, hsh, sandY } from "./state";
import { lotTex, bayTex, sidingTex, shopFrontTex, rockTex } from "./tex";
import { Car70, COLORS70 } from "./car70";
import { L, P, mesh, rbox, M4 } from "./util";
import { rep } from "../paint";

export class Lot {
  g = new THREE.Group(); cars: Car70[] = []; newCar: Car70;
  constructor() {
    const G = this.g, b = new Batch(), { x0, x1, z0, z1 } = LOT;
    const asph = lam("w_lotm", () => ({ map: rep(lotTex(), (x1 - x0) / 20, (z1 - z0) / 20) }));
    const flat = (xa: number, xb: number, za: number, zb: number, y: number, u: number, v: number) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([xa, y, zb, xb, y, zb, xb, y, za, xa, y, zb, xb, y, za, xa, y, za], 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2)); return g; };
    b.add(flat(x0, x1, z0, z1, 0.05, 1, 1), asph);
    // kerb + grass strip around the lot
    const kerb = lam("w_kerb", () => ({ color: "#b9b4a8" })), grass = lam("w_lotgrass", () => ({ color: "#6fae46" }));
    for (const [a, c, d, e] of [[x0, x1, z0 - 0.3, z0], [x0, x1, z1, z1 + 0.3], [x0 - 0.3, x0, z0, z1], [x1, x1 + 0.3, z0, z1]] as const) b.add(boxGeo(V3v(a, 0, d), V3v(c, 0.2, e), 1), kerb);
    // painted bays: white lines for 3 rows
    const bay = lam("w_bays", () => ({ map: bayTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const rows = [228, 245, 262];
    for (const zr of rows) for (let x = -39; x <= 39; x += 3) b.add(flat(x - 0.1, x + 0.1 + 0.0, zr - 2.8, zr + 2.8, 0.056, 0.01, 1), L("#f1ecda", { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } as never, "baystripe"));
    void bay;
    for (const zr of rows) b.add(flat(-40, 40, zr - 2.8, zr - 2.7, 0.056, 1, 1), L("#f1ecda", {}, "baystripe"));
    // directional arrows in the aisles + a crosswalk strip
    for (let k = 0; k < 5; k++) b.add(flat(-36 + k * 18, -34 + k * 18, 236.5, 241.5, 0.056, 1, 1), L("#e8e2c8", {}, "aisl"));
    for (let k = 0; k < 8; k++) b.add(flat(x1 - 12 + k * 1.4, x1 - 11.2 + k * 1.4, 238, 252, 0.056, 1, 1), L("#f1ecda", {}, "baystripe"));
    // landscape islands with round trees
    for (const [ix, iz] of [[-52, 236], [52, 254], [-8, 270.5], [44, 224]] as const) { b.add(boxGeo(V3v(ix - 3, 0, iz - 1.6), V3v(ix + 3, 0.22, iz + 1.6), 1), kerb); b.add(boxGeo(V3v(ix - 2.8, 0.2, iz - 1.4), V3v(ix + 2.8, 0.26, iz + 1.4), 1), grass); prop(b, {}, "tree_default", ix, 0.25, iz, 5.4 + 1.2 * hsh(ix, 1), ix); }
    // motel + diner block behind the lot
    const sidM = lam("w_motelwall", () => ({ map: sidingTex("m", "#e9d4a0", "#7a4a36") })), roofM = lam("w_motelroof", () => ({ color: "#8a5a40" })), doorM = lam("w_motelwin", () => ({ map: shopFrontTex("motel", "#e9d4a0", "#c6e4f0", "#6e9ab4", "#2f8f8f", "#f3eee0") }));
    const front = (x: number, z: number, w: number, h: number, mat: THREE.Material, d = 7) => { b.add(quad(V3v(x - w / 2, 0, z), V3v(x + w / 2, 0, z), V3v(x + w / 2, h, z), V3v(x - w / 2, h, z), w / 7, 1), mat); b.add(boxGeo(V3v(x - w / 2, 0, z + 0.01), V3v(x + w / 2, h, z + d), 6), sidM); b.add(boxGeo(V3v(x - w / 2 - 0.5, h, z - 1.6), V3v(x + w / 2 + 0.5, h + 0.5, z + d), 4), roofM); };
    front(60, 290, 44, 4.2, doorM); // motel row
    b.add(boxGeo(V3v(38, 3.0, 287.5), V3v(82, 3.2, 290), 1), L("#5a3a28", {}, "balc"));
    for (let i = 0; i < 14; i++) b.add(boxGeo(V3v(38.3 + i * 3.1, 0, 287.7), V3v(38.5 + i * 3.1, 1.1, 287.9), 1), L("#f2eee0", {}, "post"));
    const dinerW = lam("w_dinerwin", () => ({ map: shopFrontTex("diner", "#e8e4dc", "#d9eef6", "#7fb0c8", "#c4302b", "#f4efe3") }));
    front(-24, 291, 34, 4.6, dinerW);
    // a retro roof sign (shape only: arrow + star, no letters)
    b.build(G, true);
    const sg = new THREE.Group(); sg.position.set(-24, 5.3, 291.5);
    sg.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 8).translate(0, 1.5, 0), L("#4a4d55", {}, "signpost")));
    const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.9 : 2.0, a = (i / 10) * 6.283 + 1.57; star[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
    sg.add(mesh(new THREE.ExtrudeGeometry(star, { depth: 0.3, bevelEnabled: false }), L("#f2c230", {}, "starsign"), 0, 4.3, -0.15), mesh(new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-3, -0.4); s.lineTo(1.4, -0.4); s.lineTo(1.4, -1.2); s.lineTo(3.2, 0.2); s.lineTo(1.4, 1.6); s.lineTo(1.4, 0.8); s.lineTo(-3, 0.8); return s; })(), { depth: 0.3, bevelEnabled: false }), L("#d93a31", {}, "arrowsign"), 0, 1.4, -0.15));
    G.add(sg);
    // lamp posts
    const lampM = L("#5b5f68", {}, "lamppost"), head = P("#d6dae0", 80, "#ffffff", "lamphead");
    for (const [lx, lz] of [[-50, 245], [-18, 236.5], [18, 253.5], [50, 245], [-18, 270], [30, 222]] as const) {
      const lp = new THREE.Group(); lp.position.set(lx, 0, lz);
      lp.add(mesh(new THREE.CylinderGeometry(0.1, 0.16, 8.5, 8).translate(0, 4.25, 0), lampM), mesh(rbox(1.7, 0.12, 0.2, 0.04, 4, 1, 1), lampM, 0.8, 8.5, 0), mesh(rbox(0.9, 0.22, 0.45, 0.1, 4, 2, 2), head, 1.55, 8.4, 0), mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 14).translate(0, 0.1, 0), L("#9b9ea4", {}, "lampbase")));
      lp.add(mesh(new THREE.BoxGeometry(0.7, 0.04, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.4, 1.0) }), 1.55, 8.27, 0, false));
      G.add(lp);
    }
    // parked cars
    const spots: [number, number, number, number, string, number, string?][] = [ // x, z, yaw offset, kind, paint, roof flag
      [-30, 245, 0.02, 0, COLORS70[0], 0], [-24, 245, -0.03, 1, COLORS70[1], 0, "#f4eeda"], [6, 245, 0.0, 0, COLORS70[2], 0, "#f4eeda"], [24, 245, 0.03, 2, COLORS70[3], 0],
      [-38, 228, -Math.PI + 0.03, 0, COLORS70[4], 0, "#3a2a22"], [16, 227.5, -0.02, 1, COLORS70[5], 0], [22, 228, 0.02, 0, COLORS70[6], 0, "#e8d9b0"],
      [-16, 262, 0.05, 2, COLORS70[7], 0, "#2d2924"], [12, 262, -0.04, 0, COLORS70[8], 0, "#ece3c2"],
    ];
    spots.forEach(([x, z, ry, kind, paint, , roof], i) => { const c = new Car70({ paint, roof, stripe: i % 2 ? "#f4efe0" : "#2b2b2b", kind: kind as 0 | 1 | 2, seed: i }); c.g.position.set(x, 0.05, z); c.g.rotation.y = ry + (ry > 3 ? 0 : Math.PI); G.add(c.g); this.cars.push(c); });
    // THE brand-new car
    this.newCar = new Car70({ paint: "#d0101c", roof: "#d0101c", stripe: "#f6f4ee", kind: 0, hero: true, bow: true, glossy: true });
    this.newCar.g.position.set(NEWCAR_P[0], 0.05, NEWCAR_P[2]); this.newCar.g.rotation.y = Math.PI + 0.04; G.add(this.newCar.g);
    // shopping-cart-free: a dumpster + bollards at the diner
    G.add(mesh(rbox(3, 1.4, 1.5, 0.1, 4, 3, 3), L("#3f6f4a", {}, "dumpster"), -40, 0.8, 286), mesh(rbox(3.1, 0.14, 1.6, 0.05, 4, 1, 3), L("#2c4f35", {}, "dumpsterlid"), -40, 1.55, 286));
    void rockTex; void M4; void sandY;
  }
}
