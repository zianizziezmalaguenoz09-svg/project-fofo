// Secondary sets: WOODS (x 3000: pines, mist, pond + bobbing decoys, a log), DEALERSHIP (x 4000: bunting, balloons, inflatable whale
// mascot that bobs + winks, glossy cars, sweeping spotlights), 2020 PARK (x 5000: lawn, paths, trees, playground, picnic tables,
// plaque boulder with a bronze whale relief).
import * as THREE from "three";
import { Batch, lam, quad, boxGeo, V as V3v, prop } from "../build";
import { NOINK } from "../ink";
import { twoTone } from "../shade";
import { WOODS_X, DEAL_X, PARK_X, hsh, smooth, clamp01, sm } from "./state";
import { forestTex, pondTex, mistTex, softTex, lawnTex, pathTex, rockTex, woodTex, sidingTex, shopFrontTex, lotTex, barkTex } from "./tex";
import { L, P, mesh, rbox, gridGeo, M4, box } from "./util";
import { Car70, COLORS70 } from "./car70";
import { makeLog, pineGeo } from "./beach";
import { rep } from "../paint";

const ground = (g: THREE.Group, cx: number, cz: number, w: number, d: number, mat: THREE.Material, y = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat); m.position.set(cx, y, cz); m.receiveShadow = true; g.add(m); return m;
};
const noink = (o: THREE.Object3D) => { o.traverse((c) => c.layers.set(NOINK)); return o; };

// ================================================================ WOODS
export class Woods {
  g = new THREE.Group(); private decoys: { g: THREE.Group; ph: number; r: number; rip: THREE.Mesh }[] = []; private mist: { m: THREE.Mesh; x: number; z: number; s: number; sp: number; ph: number }[] = []; private shafts: THREE.Mesh[] = []; private pines: THREE.Group[] = []; private reeds: THREE.Group[] = []; private pond: THREE.Mesh; private pmap: THREE.Texture; private ripples: THREE.Mesh[] = [];
  constructor() {
    const G = this.g, X = WOODS_X;
    G.add(ground(G, X, 20, 900, 800, lam("w_forestfloor", () => ({ map: rep(forestTex(), 70, 60) })) as THREE.Material));
    // clearing: lighter mown grass disc around log + pond
    const clr = new THREE.Mesh(new THREE.CircleGeometry(22, 40).rotateX(-Math.PI / 2), lam("w_clearing", () => ({ color: "#6ea044" }))); clr.position.set(X + 2, 0.02, 6); clr.scale.set(1.2, 1, 1); clr.receiveShadow = true; G.add(clr);
    // pond
    this.pmap = rep(pondTex(), 2, 1.4);
    this.pond = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: this.pmap, color: "#9fc4c0" }));
    this.pond.material = twoTone(this.pond.material as THREE.MeshLambertMaterial); this.pond.position.set(X + 6, 0.06, 15); this.pond.scale.set(11, 1, 6.5); this.pond.receiveShadow = true; G.add(this.pond);
    const bank = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 44).rotateX(Math.PI / 2), lam("w_bank", () => ({ color: "#6b5a38" }))); bank.position.set(X + 6, 0.1, 15); bank.scale.set(11.2, 1, 6.7); bank.scale.y = 3; G.add(bank);
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + hsh(i, 1), rx = 11.4 + hsh(i, 2), rz = 6.9 + hsh(i, 3) * 0.6, s = 0.3 + 0.5 * hsh(i, 4); const r = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), lam("w_stonepond", () => ({ map: rockTex() }))); r.scale.set(1.3, 0.7, 1); r.position.set(X + 6 + Math.cos(a) * rx, s * 0.25, 15 + Math.sin(a) * rz); r.rotation.y = i; r.castShadow = true; G.add(r); }
    // reeds / cattails
    const reedM = lam("w_reed", () => ({ color: "#6f9a3a" })), cat = lam("w_cat", () => ({ color: "#5a3a22" }));
    for (let i = 0; i < 26; i++) { const a = hsh(i, 5) * 6.283, rx = 11.6 + hsh(i, 6) * 1.4, rz = 6.9 + hsh(i, 7) * 1.2, gg = new THREE.Group(); gg.position.set(X + 6 + Math.cos(a) * rx, 0, 15 + Math.sin(a) * rz);
      for (let k = 0; k < 4; k++) { const h = 1.3 + hsh(i + k, 8) * 1.2, st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, h, 5).translate(0, h / 2, 0), reedM); st.rotation.set((hsh(i + k, 9) - 0.5) * 0.35, 0, (hsh(i + k, 10) - 0.5) * 0.35); gg.add(st); if (k % 2) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 7).translate(0, h * 0.88, 0), cat); c.rotation.copy(st.rotation); gg.add(c); } }
      G.add(gg); this.reeds.push(gg); }
    // duck decoys (wooden, painted) bobbing, with expanding ripple rings
    const dB = [L("#8b6a4a", {}, "dk1"), L("#6c8b4f", {}, "dk2"), L("#a07850", {}, "dk3")], hd = L("#2f6a4a", {}, "dkhead"), bk = L("#e6b030", {}, "dkbeak"), wh = L("#efe9d8", {}, "dkwhite");
    for (let i = 0; i < 9; i++) {
      const D = new THREE.Group(), body = mesh(new THREE.SphereGeometry(0.36, 14, 10), dB[i % 3]); body.scale.set(1.5, 0.75, 1); body.position.y = 0.1; D.add(body);
      D.add(mesh(new THREE.SphereGeometry(0.22, 10, 8), wh, 0.0, 0.14, 0.0).translateX(0.0).translateY(-0.04)); // chest patch
      D.add(mesh(new THREE.SphereGeometry(0.2, 12, 10), hd, 0.5, 0.52, 0), mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.34, 8), hd, 0.42, 0.34, 0), mesh(new THREE.ConeGeometry(0.07, 0.3, 8).rotateZ(-Math.PI / 2), bk, 0.78, 0.5, 0), mesh(new THREE.ConeGeometry(0.1, 0.28, 6).rotateZ(Math.PI / 2), dB[(i + 1) % 3], -0.58, 0.28, 0));
      D.add(mesh(new THREE.SphereGeometry(0.04, 6, 5), L("#111", {}, "dkeye"), 0.62, 0.58, 0.14, false), mesh(new THREE.SphereGeometry(0.04, 6, 5), L("#111", {}, "dkeye"), 0.62, 0.58, -0.14, false));
      const a = i * 2.4, px = X + 6 + Math.cos(a) * (2 + 5 * hsh(i, 11)), pz = 15 + Math.sin(a) * (1.5 + 3 * hsh(i, 12)); D.position.set(px, 0.06, pz); D.rotation.y = hsh(i, 13) * 6.28;
      D.scale.setScalar(1.45);
      const rip = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#e8f6f4", transparent: true, opacity: 0.4, depthWrite: false })); rip.position.set(px, 0.075, pz); noink(rip); G.add(rip); this.ripples.push(rip);
      G.add(D); this.decoys.push({ g: D, ph: hsh(i, 14) * 6.28, r: 0.6 + hsh(i, 15), rip });
    }
    // the log (boss sits here) + stump + hunting gear on the ground
    const log = makeLog(5.0, 0.5, 11); log.position.set(X, 0.45, -0.2); log.rotation.y = 0.12; G.add(log);
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.55, 14), lam("w_stump", () => ({ map: barkTex() }))); stump.position.set(X + 5.2, 0.27, -0.6); stump.castShadow = true; G.add(stump); G.add(mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 14), L("#e6d3a8", {}, "stumptop"), X + 5.2, 0.56, -0.6));
    const thermos = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 12), P("#c9332d", 60, "#ffffff", "thermos"), X - 2.8, 0.21, -1.0); G.add(thermos, mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 12), P("#d8dce2", 100, "#ffffff", "thcap"), X - 2.8, 0.47, -1.0));
    G.add(mesh(rbox(0.7, 0.4, 0.5, 0.1, 4, 3, 3), L("#b58a4e", {}, "basket"), X - 3.6, 0.2, -1.4));
    // pines: static merged ring + 12 swaying near trees
    const pm = [lam("w_pine_a", () => ({ color: "#2f7a40" })), lam("w_pine_b", () => ({ color: "#3b8a4a" })), lam("w_pine_c", () => ({ color: "#27683a" }))], gA = pineGeo(1, 0.3), trunkM = lam("w_pinetrunk", () => ({ map: barkTex() }));
    const b = new Batch();
    for (let i = 0; i < 360; i++) {
      const x = X + (hsh(i, 21) * 2 - 1) * 300, z = -40 + hsh(i, 22) * 380; const dx = (x - X - 2) / 26, dz = (z - 8) / 22; if (dx * dx + dz * dz < 1) continue; if (z < -35 + 0) continue;
      const h = 9 + 13 * hsh(i, 23); b.add(gA, pm[i % 3], M4(x, 0, z, 0, hsh(i, 24) * 6, 0, h, h, h)); b.add(new THREE.CylinderGeometry(0.05 * 0.8, 0.09 * 0.8, 0.3, 6).translate(0, 0.15, 0), trunkM, M4(x, 0, z, 0, 0, 0, h * 0.8, h * 0.8, h * 0.8));
    }
    b.build(G, true);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 3.4 - 0.1, x = X + Math.cos(a) * 21 - 2 + (hsh(i, 31) - 0.5) * 6, z = 30 + Math.sin(a) * 6 + hsh(i, 32) * 10, h = 12 + 8 * hsh(i, 33); const T = new THREE.Group(); T.position.set(x, 0, z); const body = new THREE.Mesh(gA, pm[i % 3]); body.scale.set(h, h, h); body.castShadow = true; T.add(body); T.add(mesh(new THREE.CylinderGeometry(0.4, 0.7, h * 0.3, 7).translate(0, h * 0.15, 0), trunkM)); G.add(T); this.pines.push(T); }
    // ferns + bushes near the clearing edge
    for (let i = 0; i < 30; i++) { const a = hsh(i, 41) * 6.283, d = 19 + 6 * hsh(i, 42), fx = X + 2 + Math.cos(a) * d * 1.2, fz = 6 + Math.sin(a) * d; if (fz < -8) continue; const s = 0.5 + 0.7 * hsh(i, 43), bu = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), L(["#3f8a3a", "#4f9a44", "#2f7a38"][i % 3], {}, "bush" + (i % 3))); bu.scale.y = 0.7; bu.position.set(fx, s * 0.4, fz); bu.castShadow = true; G.add(bu); }
    // mist (soft drifting bands) and light shafts
    const mm = mistTex();
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: mm, color: new THREE.Color(0.92, 0.97, 1.0), transparent: true, opacity: 0.35, depthWrite: false, fog: false })); m.position.set(X, 0.3 + 0.35 * hsh(i, 51), 0); m.scale.set(60 + 40 * hsh(i, 52), 1, 20 + 20 * hsh(i, 53)); noink(m); G.add(m); this.mist.push({ m, x: X + (hsh(i, 54) - 0.5) * 70, z: 4 + 40 * hsh(i, 55) - 4, s: 1, sp: 0.01 + 0.02 * hsh(i, 56), ph: hsh(i, 57) * 6.28 }); }
    const sm_ = mistTex();
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5 + 3 * hsh(i, 61), 40), new THREE.MeshBasicMaterial({ map: sm_, color: new THREE.Color(1.5, 1.35, 0.9), transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.rotation.set(0, 0.3 * (i - 3), 0.4 + 0.05 * i); m.position.set(X - 14 + i * 5.5, 14, 8 + 8 * hsh(i, 62)); noink(m); G.add(m); this.shafts.push(m); }
  }
  update(f: number) {
    this.pmap.offset.set((f * 0.0006) % 1, (f * 0.0009) % 1);
    this.decoys.forEach((d) => { d.g.position.y = 0.04 + 0.035 * Math.sin(f * 0.08 + d.ph) + 0.01 * Math.sin(f * 0.21 + d.ph * 2); d.g.rotation.z = 0.06 * Math.sin(f * 0.07 + d.ph); d.g.rotation.x = 0.05 * Math.sin(f * 0.055 + d.ph * 1.7); d.g.rotation.y += 0.0008 * Math.sin(f * 0.01 + d.ph);
      const u = ((f * 0.012 + d.ph) % 1 + 1) % 1; d.rip.position.x = d.g.position.x; d.rip.position.z = d.g.position.z; d.rip.scale.setScalar(0.5 + u * 1.7); (d.rip.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - u); });
    this.mist.forEach((m, i) => { m.m.position.x = m.x + 8 * Math.sin(f * m.sp * 0.3 + m.ph); m.m.position.z = m.z; (m.m.material as THREE.MeshBasicMaterial).opacity = 0.26 + 0.12 * Math.sin(f * 0.012 + m.ph + i); });
    this.shafts.forEach((s, i) => { (s.material as THREE.MeshBasicMaterial).opacity = 0.14 + 0.08 * Math.sin(f * 0.013 + i * 1.3); });
    this.pines.forEach((p, i) => { p.rotation.z = 0.012 * Math.sin(f * 0.045 + i); p.rotation.x = 0.009 * Math.sin(f * 0.037 + i * 2); });
    this.reeds.forEach((r, i) => { r.rotation.z = 0.06 * Math.sin(f * 0.07 + i); r.rotation.x = 0.04 * Math.sin(f * 0.05 + i * 1.4); });
  }
}

// ================================================================ DEALERSHIP
export class Mascot {
  g = new THREE.Group(); private lids: THREE.Mesh[] = []; private tail: THREE.Group; private spout: THREE.Mesh[] = []; private body = new THREE.Group();
  constructor() {
    const blue = P("#2f86f0", 90, "#e4f1ff", "masblue"), white = P("#f6fbff", 70, "#ffffff", "maswhite"), dark = L("#14233a", {}, "masdark"), pink = L("#ff8fa8", {}, "maspink");
    this.g.add(this.body);
    // body: fat bean around the x axis; upper blue, belly white (vertex colours)
    const N = 40, M = 32, pos: number[] = [], col: number[] = [], idx: number[] = [], uv: number[] = [];
    const R = (t: number) => { const k = [[0, 0.0], [0.04, 0.5], [0.18, 0.95], [0.4, 1.8], [0.62, 2.3], [0.8, 2.3], [0.93, 1.85], [1, 0]]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const u = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * Math.sin(u * Math.PI / 2 * (i === k.length - 1 ? 1 : 1)) ; } return 0; };
    for (let i = 0; i <= N; i++) { const t = i / N, rr = R(t) * (1 + 0.035 * Math.sin(t * 42)); for (let k = 0; k <= M; k++) { const a = k / M * 6.283, y = Math.sin(a) * rr * (a > 3.14159 ? 0.95 : 1.0), z = Math.cos(a) * rr * 1.02; pos.push(-3.6 + t * 7.4, 2.4 + y + 0.9 * Math.sin(t * Math.PI) * 0.0, z); uv.push(t, k / M); const w = clamp01((-Math.sin(a) - 0.6) * 5); col.push(0.12 + 0.8 * w, 0.4 + 0.5 * w, 0.95 + 0.05 * w); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = i * (M + 1) + k, b = a + 1, c = a + M + 2, d = a + M + 1; idx.push(a, b, c, a, c, d); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); bg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); bg.setIndex(idx); bg.computeVertexNormals();
    const bm = twoTone(new THREE.MeshPhongMaterial({ vertexColors: true, specular: "#7fa8ff", shininess: 40 }), 0.3); const body = new THREE.Mesh(bg, bm); body.castShadow = true; this.body.add(body);
    // tail: curved tube + flukes
    this.tail = new THREE.Group(); this.tail.position.set(-3.5, 2.5, 0); this.body.add(this.tail);
    const tc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(-1.1, 0.2, 0), new THREE.Vector3(-2.0, 1.1, 0), new THREE.Vector3(-2.3, 2.3, 0)]);
    this.tail.add(new THREE.Mesh(new THREE.TubeGeometry(tc, 14, 0.5, 10), blue));
    for (const s of [-1, 1]) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), blue); fl.scale.set(0.5, 0.18, 1.2); fl.position.set(-2.45, 2.55, s * 0.95); fl.rotation.set(s * 0.3, 0, s * 0.3); fl.castShadow = true; this.tail.add(fl); }
    // eyes + lids + smile + cheeks
    for (const s of [-1, 1]) {
      const eye = new THREE.Group(); eye.position.set(2.5, 3.2, s * 1.65); this.body.add(eye);
      eye.add(mesh(new THREE.SphereGeometry(0.5, 16, 12), white), mesh(new THREE.SphereGeometry(0.28, 12, 10), dark, 0.2, 0.0, s * 0.3), mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 0.3, 0.12, s * 0.5, false));
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.53, 16, 10, 0, 6.283, 0, Math.PI / 2), blue); lid.rotation.set(0, 0, 0); lid.userData.s = s; lid.scale.set(1, 0.0, 1); eye.add(lid); this.lids.push(lid);
      const lash = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 5, 14, Math.PI), dark); lash.position.set(0.0, 0.0, s * 0.25); lash.rotation.set(0, 0, 0); eye.add(lash);
      const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.4, 14), pink); cheek.position.set(2.7, 2.35, s * 1.98); cheek.rotation.y = s > 0 ? 0 : Math.PI; cheek.scale.set(1, 0.7, 1); this.body.add(cheek);
      const sp: THREE.Vector3[] = []; for (let k = 0; k <= 14; k++) { const t = k / 14; sp.push(new THREE.Vector3(3.3 - t * 2.4, 1.55 - 0.85 * Math.sin(t * Math.PI) + 0.5 * t * (1 - t) * 0, s * (1.75 + 0.35 * Math.sin(t * Math.PI) * 0.0 + 0.0 * t) + s * (1 - t) * 0.0)); }
      this.body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp.map((v) => new THREE.Vector3(v.x, v.y + 0.55, s * (1.82 - 0.4 * Math.abs(v.x - 2.1) / 1.2 * 0.0))) ), 20, 0.06, 6), dark));
    }
    // flippers
    for (const s of [-1, 1]) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.8, 14, 10), blue); fl.scale.set(1.5, 0.3, 0.6); fl.position.set(0.6, 1.5, s * 2.15); fl.rotation.set(s * 0.3, 0, -0.5); fl.castShadow = true; this.body.add(fl); }
    // spout
    for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshLambertMaterial({ color: "#e8f6ff" })); s.position.set(2.2, 4.9, 0); this.spout.push(s); this.body.add(s); }
    this.g.scale.setScalar(1.4);
  }
  set(f: number, wink: number, bob: { y: number; roll: number; tail: number }) {
    this.body.position.y = bob.y; this.body.rotation.z = bob.roll; this.tail.rotation.z = bob.tail;
    this.lids.forEach((l) => { const s = l.userData.s as number; const w = s < 0 ? wink : 0; l.scale.y = Math.max(0.0001, w); l.rotation.x = 0; l.rotation.z = 0; l.visible = w > 0.02; l.position.y = 0.5 - 0.5 * w; });
    this.spout.forEach((s, i) => { const u = (f * 0.03 + i / 6) % 1, y = 4.3 + 2.6 * Math.sin(u * Math.PI * 0.95), r = 0.15 + 0.55 * Math.sin(u * Math.PI); s.position.set(2.2 + 0.5 * Math.sin(u * 3 + i) * u, y + bob.y, 0.4 * Math.cos(u * 4 + i * 2)); s.scale.setScalar(r * 1.2); s.visible = r > 0.05; });
  }
}
export class Dealer {
  g = new THREE.Group(); mascot = new Mascot(); private pennants: THREE.Mesh; private pBase: Float32Array; private pAnch: { x: number; y: number; z: number; ph: number }[] = []; private balloons: { g: THREE.Group; ph: number; base: THREE.Vector3 }[] = []; private beams: { m: THREE.Mesh; base: number; ph: number; sp: number }[] = []; private dais: THREE.Group; private cars: Car70[] = [];
  constructor() {
    const G = this.g, X = DEAL_X, b = new Batch();
    const asph = lam("w_dealasph", () => ({ map: rep(lotTex(), 6, 4) })); G.add(ground(G, X, 12, 140, 90, asph as THREE.Material, 0.02));
    G.add(ground(G, X, 12, 900, 700, lam("w_dealgrass", () => ({ color: "#6fae46" })) as THREE.Material, -0.01));
    for (const [a, c, d, e] of [[-70, 70, -33, -32.5], [-70, 70, 57, 57.5]] as const) b.add(boxGeo(V3v(X + a, 0, d), V3v(X + c, 0.22, e), 1), lam("w_kerb", () => ({ color: "#b9b4a8" })));
    // showroom: glass front, flat roof with parapet, canopy
    const glass = lam("w_showglass", () => ({ map: shopFrontTex("show", "#f4efe3", "#bfe0ee", "#5f8ea8", "#d9372f", "#f6f1e3") })), wall = lam("w_showwall", () => ({ map: sidingTex("show", "#f0e8d2", "#d9372f") })), roofM = lam("w_showroof", () => ({ color: "#d9372f" }));
    b.add(quad(V3v(X - 22, 0, 38), V3v(X + 22, 0, 38), V3v(X + 22, 5.8, 38), V3v(X - 22, 5.8, 38), 4, 1), glass); b.add(boxGeo(V3v(X - 22, 0, 38.01), V3v(X + 22, 5.8, 54), 8), wall);
    b.add(boxGeo(V3v(X - 23, 5.8, 36.5), V3v(X + 23, 6.5, 54), 4), roofM);
    b.add(boxGeo(V3v(X - 24, 4.8, 33.5), V3v(X + 24, 5.1, 38), 4), lam("w_canopy", () => ({ color: "#f6f1e3" })));
    for (const x of [-22, -8, 8, 22]) b.add(boxGeo(V3v(X + x - 0.2, 0, 33.6), V3v(X + x + 0.2, 4.8, 34), 1), lam("w_canopypost", () => ({ color: "#c9ccd2" })));
    b.add(boxGeo(V3v(X - 24, 5.1, 33.4), V3v(X + 24, 5.5, 33.7), 4), lam("w_stripe", () => ({ color: "#2f8fd4" })));
    // side lot wall + a utility building
    b.build(G, true);
    // cars: glossy row + a turntable dais
    const spots: [number, number, number, string, number][] = [[-30, 18, -0.15, COLORS70[2], 0], [-22, 20, 0.1, COLORS70[1], 1], [-8, 20, 0.05, COLORS70[3], 0], [14, 19, -0.1, COLORS70[0], 2], [24, 17, 0.2, COLORS70[5], 0], [32, 22, 0.05, COLORS70[9], 1]];
    spots.forEach(([x, z, ry, paint, kind], i) => { const c = new Car70({ paint, roof: i % 2 ? "#f4eeda" : undefined, stripe: "#f6f4ee", kind: kind as 0 | 1 | 2, glossy: true, seed: i }); c.g.position.set(X + x, 0.02, z); c.g.rotation.y = Math.PI + ry; G.add(c.g); this.cars.push(c);
      // blank price card on the windshield (no text)
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.36), new THREE.MeshLambertMaterial({ color: "#fff6a8", side: THREE.DoubleSide })); card.position.set(0.0, 1.15, 0.98); card.rotation.x = -0.65; card.add(new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.27), new THREE.MeshBasicMaterial({ color: "#f3f0e8" })).translateZ(0.004)); c.g.add(card); });
    this.dais = new THREE.Group(); this.dais.position.set(X, 0, 8); G.add(this.dais);
    this.dais.add(mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.45, 32).translate(0, 0.22, 0), L("#e8e2d0", {}, "dais")), mesh(new THREE.TorusGeometry(4.3, 0.08, 6, 36).rotateX(Math.PI / 2).translate(0, 0.46, 0), L("#d9372f", {}, "daisrim")));
    const dc = new Car70({ paint: "#d9372f", roof: "#f6f4ee", stripe: "#f6f4ee", glossy: true, kind: 2, seed: 9 }); dc.g.position.y = 0.45; dc.g.rotation.y = 0.5; this.dais.add(dc.g); this.cars.push(dc);
    // mascot on the roof
    this.mascot.g.position.set(X + 2, 7.4, 46); this.mascot.g.rotation.y = 0.0; G.add(this.mascot.g);
    for (const x of [-4, 4.5]) for (const z of [-1.8, 1.8]) G.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 4, 5), L("#2b2b30", {}, "strap")).translateX(X + 2 + x).translateY(8.8).translateZ(46 + z).rotateZ(0.0));
    G.add(mesh(rbox(2, 0.8, 1.4, 0.1, 3, 2, 2), L("#3a3d44", {}, "blower"), X - 3.5, 7.3, 49));
    // bunting: 3 strings + dynamic pennant mesh
    const strings: [number, number, number, number, number, number][] = [[-40, 7.5, -8, 40, 7.5, -8], [-40, 8.2, 12, 40, 8.2, 12], [-38, 7.0, 32, 38, 7.0, 32], [-40, 7.5, -8, -40, 7.8, 32], [40, 7.5, -8, 40, 7.8, 32]];
    const poles: [number, number, number][] = [[-40, 0, -8], [40, 0, -8], [-40, 0, 12], [40, 0, 12], [-40, 0, 32], [40, 0, 32]];
    for (const [px, , pz] of poles) G.add(mesh(new THREE.CylinderGeometry(0.1, 0.15, 8.4, 8).translate(0, 4.2, 0), L("#e8e2d0", {}, "buntpole")).translateX(X + px).translateZ(pz));
    const cols = ["#e8362e", "#f7c830", "#2f8fd4", "#f6f1e3", "#3fb050", "#ff8a2a"];
    const pos: number[] = [], col: number[] = [], base: number[] = [];
    const N = 22; let nTri = 0;
    for (const [x0, y0, z0, x1, y1, z1] of strings) for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 0.7) / N, sag = (u: number) => -1.2 * Math.sin(u * Math.PI); const ax = X + x0 + (x1 - x0) * u0, ay = y0 + (y1 - y0) * u0 + sag(u0), az = z0 + (z1 - z0) * u0, bx2 = X + x0 + (x1 - x0) * u1, by = y0 + (y1 - y0) * u1 + sag(u1), bz = z0 + (z1 - z0) * u1, mx = (ax + bx2) / 2, mz = (az + bz) / 2; const c = new THREE.Color(cols[(i + nTri) % cols.length]);
      pos.push(ax, ay, az, bx2, by, bz, mx, (ay + by) / 2 - 1.0, mz); base.push(ax, ay, az, bx2, by, bz, mx, (ay + by) / 2 - 1.0, mz); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); this.pAnch.push({ x: mx, y: ay, z: mz, ph: hsh(i + nTri, 3) * 6 }); nTri++; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); pg.computeVertexNormals();
    this.pBase = new Float32Array(base); this.pennants = new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.pennants.material = twoTone(this.pennants.material as THREE.MeshLambertMaterial); this.pennants.frustumCulled = false; this.pennants.castShadow = true; G.add(this.pennants);
    // string line itself
    for (const [x0, y0, z0, x1, y1, z1] of strings) { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new THREE.Vector3(X + x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 1.2 * Math.sin(u * Math.PI), z0 + (z1 - z0) * u)); } G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.02, 4), L("#2b2b30", {}, "buntline"))); }
    // balloons: clusters tied to posts + cars
    const bc = ["#e8362e", "#f7c830", "#2f8fd4", "#3fb050", "#ff8a2a", "#d65ac8", "#f6f1e3"];
    const cluster = (cx: number, cz: number, n: number, h: number) => { for (let i = 0; i < n; i++) { const g = new THREE.Group(); const c = bc[(((i + Math.floor(cx)) % bc.length) + bc.length) % bc.length]; const bl = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), P(c, 120, "#ffffff", "bl" + c)); bl.scale.set(1, 1.18, 1); bl.castShadow = true; g.add(bl); g.add(mesh(new THREE.ConeGeometry(0.1, 0.16, 6).rotateX(Math.PI), L(c, {}, "blk" + c), 0, -0.76, 0, false));
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, h, 3).translate(0, -h / 2 - 0.8, 0), L("#e8e2d0", {}, "balstr")); g.add(st); const a = i * 2.4 + cx; const bs = new THREE.Vector3(cx + Math.cos(a) * 0.5 * (1 + (i % 3) * 0.4), 0 + h + 0.2 * (i % 4) + 0.6 * (i % 2), cz + Math.sin(a) * 0.5 * (1 + (i % 3) * 0.4)); g.position.copy(bs).add(new THREE.Vector3(X, 0, 0)); G.add(g); this.balloons.push({ g, ph: hsh(i + cx, 5) * 6.28, base: g.position.clone() }); } };
    cluster(-40, -8, 9, 5.5); cluster(40, -8, 8, 5); cluster(-12, 30, 8, 4.8); cluster(12, 30, 9, 5.2); cluster(-26, 4, 6, 4); cluster(30, 6, 7, 4.6);
    // sweeping spotlights
    for (const [sx, sz, ph] of [[-36, 2, 0], [36, 2, 2], [-18, 34, 4], [18, 34, 1]] as const) {
      const base = new THREE.Group(); base.position.set(X + sx, 0, sz); G.add(base); base.add(mesh(new THREE.CylinderGeometry(0.6, 0.8, 0.5, 12).translate(0, 0.25, 0), L("#3a3d44", {}, "spbase")), mesh(new THREE.CylinderGeometry(0.4, 0.55, 0.8, 12).translate(0, 0.9, 0), P("#c9ccd2", 80, "#ffffff", "spbarrel")));
      const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.4, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.6, 2.6) })); lamp.position.set(0, 1.32, 0); lamp.rotation.x = -Math.PI / 2; lamp.layers.set(NOINK); base.add(lamp);
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 46).translate(0, 23, 0), new THREE.MeshBasicMaterial({ map: mistTex(), color: new THREE.Color(1.5, 1.5, 1.2), transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); beam.position.set(0, 1.3, 0); noink(beam);
      const beam2 = beam.clone(); beam2.rotation.y = Math.PI / 2; const holder = new THREE.Group(); holder.position.set(0, 1.3, 0); beam.position.set(0, 0, 0); beam2.position.set(0, 0, 0); holder.add(beam, beam2); base.add(holder); this.beams.push({ m: holder as unknown as THREE.Mesh, base: 0, ph, sp: 0.018 + 0.004 * ph });
    }
    // flag poles + big roadside arrow sign (shapes only)
    for (const x of [-46, 46]) { G.add(mesh(new THREE.CylinderGeometry(0.08, 0.12, 12, 8).translate(0, 6, 0), P("#d6dae0", 80, "#ffffff", "flagpole")).translateX(X + x).translateZ(-4)); }
    const sg = new THREE.Group(); sg.position.set(X - 52, 0, -4); sg.add(mesh(new THREE.CylinderGeometry(0.18, 0.2, 9, 8).translate(0, 4.5, 0), L("#4a4d55", {}, "dpost")), mesh(rbox(5, 3.2, 0.5, 0.2, 4, 3, 2), L("#d9372f", {}, "dsign"), 0, 9.2, 0), mesh(new THREE.TorusGeometry(1.0, 0.2, 8, 24), L("#f7c830", {}, "dsigh"), 0, 9.2, 0.3)); G.add(sg);
  }
  update(f: number) {
    const p = this.pennants.geometry.attributes.position as THREE.BufferAttribute, b = this.pBase;
    for (let t = 0; t < this.pAnch.length; t++) { const a = this.pAnch[t], fl = Math.sin(f * 0.2 + a.ph + a.x * 0.2) * 0.35 + Math.sin(f * 0.11 + a.ph * 2) * 0.2; for (let k = 0; k < 3; k++) { const i = t * 3 + k; p.setXYZ(i, b[i * 3] + (k === 2 ? 0.35 * fl : 0.06 * fl), b[i * 3 + 1] + (k === 2 ? 0.2 * Math.sin(f * 0.17 + a.ph) : 0.02 * fl), b[i * 3 + 2] + (k === 2 ? 0.5 * fl : 0.08 * fl)); } }
    p.needsUpdate = true; this.pennants.geometry.computeVertexNormals();
    this.balloons.forEach((bl, i) => { bl.g.position.set(bl.base.x + 0.25 * Math.sin(f * 0.04 + bl.ph), bl.base.y + 0.18 * Math.sin(f * 0.06 + bl.ph * 1.3), bl.base.z + 0.2 * Math.cos(f * 0.05 + bl.ph)); bl.g.rotation.z = 0.06 * Math.sin(f * 0.05 + i); });
    this.beams.forEach((s) => { const h = s.m as unknown as THREE.Group; h.rotation.z = 0.7 * Math.sin(f * s.sp + s.ph); h.rotation.x = 0.4 * Math.sin(f * s.sp * 0.7 + s.ph * 2); });
    this.dais.children[this.dais.children.length - 1].rotation.y = 0.5 + f * 0.01;
  }
}

// ================================================================ 2020 PARK
const whaleReliefShape = () => {
  // SPERM WHALE: huge blocky square head (to +x), humped back, narrow underslung jaw, thin tail stalk, small flukes
  const s = new THREE.Shape(); s.moveTo(-1.2, 0.06);
  s.bezierCurveTo(-0.9, 0.3, -0.5, 0.4, -0.1, 0.45); s.bezierCurveTo(0.2, 0.5, 0.5, 0.62, 0.85, 0.66); s.lineTo(1.75, 0.7); s.quadraticCurveTo(1.92, 0.7, 1.93, 0.52); s.lineTo(1.93, -0.08); s.quadraticCurveTo(1.93, -0.2, 1.8, -0.22);
  s.lineTo(1.2, -0.26); s.bezierCurveTo(1.0, -0.4, 0.8, -0.48, 0.3, -0.4); s.bezierCurveTo(-0.3, -0.3, -0.8, -0.15, -1.2, -0.02); s.closePath();
  const t = new THREE.Shape(); t.moveTo(-1.15, 0.07); t.bezierCurveTo(-1.3, 0.3, -1.55, 0.5, -1.8, 0.62); t.bezierCurveTo(-1.7, 0.4, -1.62, 0.2, -1.58, 0.03); t.bezierCurveTo(-1.62, -0.14, -1.7, -0.36, -1.8, -0.55); t.bezierCurveTo(-1.55, -0.45, -1.3, -0.25, -1.15, -0.02); t.closePath();
  const fl = new THREE.Shape(); fl.moveTo(0.5, -0.3); fl.bezierCurveTo(0.7, -0.55, 0.95, -0.7, 1.15, -0.68); fl.bezierCurveTo(1.05, -0.55, 0.9, -0.4, 0.8, -0.28); fl.closePath();
  return [s, t, fl];
};
export class Park {
  g = new THREE.Group(); private trees: { g: THREE.Group; ph: number }[] = []; private swings: THREE.Group[] = []; private flowers: THREE.Group[] = []; private flags: THREE.Mesh[] = [];
  constructor() {
    const G = this.g, X = PARK_X, b = new Batch();
    G.add(ground(G, X, 20, 900, 700, lam("w_lawn", () => ({ map: rep(lawnTex(), 90, 70) })) as THREE.Material));
    // curved paths
    const pathM = lam("w_pathm", () => ({ map: pathTex() }));
    const pathCurve = (pts: [number, number][], w: number) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(X + x, 0.03, z))), n = 60; const g = gridGeo(n, 1, (u, v) => { const p = c.getPoint(u), t = c.getTangent(u), nx = -t.z, nz = t.x; return [p.x + nx * (v - 0.5) * w, 0.03, p.z + nz * (v - 0.5) * w]; }, false, [n * 0.25, 1]); const m = new THREE.Mesh(g, pathM); m.receiveShadow = true; G.add(m); };
    pathCurve([[-60, -10], [-30, -2], [-8, 2], [0, 3.4], [10, 6], [26, 16], [50, 30], [80, 46]], 3.6);
    pathCurve([[-14, -20], [-10, -4], [-3, 2], [4, 14], [10, 34], [12, 60]], 3.0);
    pathCurve([[0, 3.4], [-12, 12], [-26, 14], [-44, 26], [-70, 40]], 2.6);
    // boulder + bronze whale relief + flower bed
    const bx = X, bz = 8, rock = lam("w_boulder", () => ({ map: rep(rockTex(), 2, 2), vertexColors: true }));
    const bg = new THREE.IcosahedronGeometry(1, 4), pp = bg.attributes.position as THREE.BufferAttribute, cols: number[] = [];
    for (let i = 0; i < pp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pp, i).normalize(); let n = 1 + 0.14 * Math.sin(v.x * 4 + 1) * Math.cos(v.y * 5) + 0.09 * Math.sin(v.z * 7 + v.x * 3) + 0.04 * Math.sin(v.x * 13 + v.y * 11); const r = new THREE.Vector3(v.x * 2.7, v.y * 1.9, v.z * 1.7).multiplyScalar(n); if (r.y < -0.2) r.y = -0.2 + (r.y + 0.2) * 0.2; // flat-ish base
      if (v.z < -0.55 && Math.abs(v.x) < 0.8 && v.y > -0.1 && v.y < 0.75) r.z = -1.62 + 0.05 * Math.sin(v.x * 9 + v.y * 7); // flat face for the plaque
      pp.setXYZ(i, r.x, r.y, r.z); const k = 0.9 + 0.1 * Math.sin(i * 12.9) + (v.y > 0.6 ? 0.06 : 0); cols.push(k, k, k * 0.97); }
    bg.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); bg.computeVertexNormals();
    const boulder = new THREE.Mesh(bg, rock); boulder.position.set(bx, 1.55, bz); boulder.castShadow = true; boulder.receiveShadow = true; G.add(boulder);
    const bronze = P("#7c5428", 95, "#ffd9a0", "bronze"), plate = P("#6a6e75", 70, "#c0c4cc", "plate"), patina = P("#4f9a88", 40, "#b8e8dc", "patina");
    const slab = mesh(rbox(3.7, 2.2, 0.16, 0.06, 5, 4, 1), plate, bx, 1.5, bz - 1.66); G.add(slab);
    const rel = whaleReliefShape();
    rel.forEach((s, i) => { const gm = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 2, curveSegments: 14 }); const m = new THREE.Mesh(gm, bronze); m.position.set(bx + 0.1 + (i ? 0.0 : 0.0), 1.38, bz - 1.78); m.scale.set(-0.82, 0.82, 1); m.rotation.y = 0; m.castShadow = true; G.add(m); });
    for (let k = 0; k < 9; k++) { const pm = new THREE.Mesh(new THREE.CircleGeometry(0.03 + 0.04 * hsh(k, 7), 8), patina); pm.scale.set(1.4, 0.8, 1); pm.position.set(bx - 1.9 + 3.3 * hsh(k, 8), 1.2 + 0.7 * hsh(k, 9), bz - 1.835); pm.rotation.y = Math.PI; G.add(pm); }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), L("#2a1a0c", {}, "bronzeeye")); eye.position.set(bx - 1.0, 1.52, bz - 1.9); G.add(eye);
    for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.22 + k * 0.18, 0.02, 5, 16, Math.PI), bronze); w.position.set(bx + 0.9 + k * 0.1, 0.8, bz - 1.74); w.rotation.set(0, 0, Math.PI * 0.5 * 0 + 0.0); G.add(w); }
    for (let i = 0; i < 46; i++) { const a = hsh(i, 1) * 6.283, d = 2.7 + 1.5 * hsh(i, 2), c = ["#ff5a7a", "#ffd23f", "#ffffff", "#ff8a3a", "#b46cff"][i % 5]; const fl = new THREE.Group(); fl.position.set(bx + Math.cos(a) * d * 1.2, 0, bz + Math.sin(a) * d * 0.7 - 0.5); fl.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 4).translate(0, 0.22, 0), L("#3d8a3a", {}, "stem")), mesh(new THREE.SphereGeometry(0.12, 8, 6), L(c, {}, "fl" + c), 0, 0.48, 0, false)); G.add(fl); this.flowers.push(fl); }
    G.add(mesh(new THREE.TorusGeometry(3.6, 0.2, 6, 30).rotateX(Math.PI / 2), L("#5a4a38", {}, "bedring"), bx, 0.12, bz - 0.5).translateZ(0));
    // trees (static via cartoon veg batch + swaying hero trees)
    for (let i = 0; i < 60; i++) { const x = (hsh(i, 11) * 2 - 1) * 110, z = -30 + hsh(i, 12) * 160; if (Math.abs(x) < 14 && z < 28 && z > -4) continue; prop(b, {}, i % 3 ? "tree_oak" : "tree_default", X + x, 0, z, 7 + 4 * hsh(i, 13), i); }
    b.build(G, true);
    const leaf = [0, 1, 2, 3].map((k) => L(["#5aa83c", "#69b545", "#4c9a37", "#7bc04c"][k], {}, "pl" + k)), trunk = lam("w_ptrunk", () => ({ map: barkTex() }));
    [[-16, 2, 8.5], [14, -2, 9], [-22, 22, 8], [26, 20, 9.5], [-5, 30, 10], [8, 40, 8.5], [34, 4, 7.5]].forEach(([x, z, h], i) => { const T = new THREE.Group(); T.position.set(X + x, 0, z); T.add(mesh(new THREE.CylinderGeometry(h * 0.045, h * 0.07, h * 0.55, 8).translate(0, h * 0.27, 0), trunk)); const can = new THREE.Group(); can.position.y = h * 0.52; T.add(can); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + i, rr = k ? h * 0.2 : 0; can.add(mesh(new THREE.SphereGeometry(h * (0.2 + 0.05 * hsh(k, i)), 12, 9), leaf[(k + i) % 4], Math.cos(a) * rr, h * (0.1 + 0.18 * (k % 3) * 0.7), Math.sin(a) * rr)); } G.add(T); this.trees.push({ g: can, ph: hsh(i, 3) * 6 }); });
    // playground
    const PGX = X + 24, PGZ = 12, redM = P("#e8362e", 70, "#ffffff", "pg_r"), yelM = P("#f7c830", 70, "#ffffff", "pg_y"), bluM = P("#2f8fd4", 70, "#ffffff", "pg_b"), grnM = P("#3fb050", 70, "#ffffff", "pg_g"), steel = P("#c9ccd2", 90, "#ffffff", "pg_s");
    const pg = new THREE.Group(); pg.position.set(PGX, 0, PGZ); G.add(pg);
    pg.add(mesh(new THREE.CylinderGeometry(9, 9, 0.12, 36).translate(0, 0.06, 0), L("#b8905a", {}, "mulch")));   // mulch surface
    // slide tower + slide
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pg.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 8).translate(x * 0.9 - 4.5, 1.3, z * 0.9), steel));
    pg.add(mesh(rbox(2.0, 0.12, 2.0, 0.04, 3, 1, 3), yelM, -4.5, 2.1, 0), mesh(new THREE.ConeGeometry(1.7, 1.0, 4).rotateY(Math.PI / 4), redM, -4.5, 3.3, 0));
    const slideG = gridGeo(10, 3, (u, v) => [-3.5 + u * 3.6, 2.1 - 1.9 * u + 0.35 * u * u * 0.0 - 0.1 * Math.sin(u * 3.1) * 0 + (u > 0.8 ? 0.15 * (u - 0.8) * 5 * 0 : 0), (v - 0.5) * 0.9], false); const slide = new THREE.Mesh(slideG, bluM); slide.material = (bluM as THREE.MeshPhongMaterial).clone(); (slide.material as THREE.Material).side = THREE.DoubleSide; slide.position.x = -1.2; slide.rotation.y = 0; slide.castShadow = true; pg.add(slide);
    for (let k = 0; k < 6; k++) pg.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.8), steel, -4.5, 0.4 + k * 0.33, -1.15 + 0.0));
    // swing set
    const sw = new THREE.Group(); sw.position.set(3.5, 0, -3); pg.add(sw);
    for (const x of [-2.2, 2.2]) for (const z of [-0.9, 0.9]) sw.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8).translate(x * 0.5 * 0 + x - 0 * z, 1.45, z * 1.0).rotateZ(0), steel));
    sw.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.8, 8).rotateZ(Math.PI / 2).translate(0, 3.0, 0), redM));
    for (const x of [-1, 1]) { const s = new THREE.Group(); s.position.set(x * 1.0, 3.0, 0); sw.add(s); for (const z of [-0.35, 0.35]) s.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.1, 4).translate(0, -1.05, z), L("#222", {}, "chain"))); s.add(mesh(rbox(0.55, 0.06, 0.28, 0.02, 2, 1, 2), x > 0 ? yelM : grnM, 0, -2.1, 0)); this.swings.push(s); }
    // spring rider + seesaw + sandbox
    pg.add(mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.7, 8).translate(0, 0.45, 0), steel).translateX(-1).translateZ(5), mesh(new THREE.SphereGeometry(0.4, 10, 8), redM, -1, 0.95, 5));
    pg.add(mesh(rbox(3.2, 0.12, 0.34, 0.04, 4, 1, 1), yelM, 1.5, 0.75, 4.5).rotateZ(0.12), mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.55, 8).translate(0, 0.28, 0), steel).translateX(1.5).translateZ(4.5));
    pg.add(mesh(rbox(3.2, 0.4, 3.2, 0.06, 3, 2, 3), L("#c28a4e", {}, "sandbox"), 5, 0.2, 3), mesh(rbox(2.8, 0.08, 2.8, 0.02, 3, 1, 3), L("#ead9ae", {}, "sandin"), 5, 0.38, 3));
    // picnic tables, benches, lamps, bins
    const wood = lam("w_picnic", () => ({ map: woodTex("w_picnicw", "#a77b4b", "#5a3b22") }));
    for (const [px, pz, ry] of [[-10, 14, 0.2], [-16, 18, -0.3], [-3, 21, 0.1]] as const) { const t = new THREE.Group(); t.position.set(X + px, 0, pz); t.rotation.y = ry; G.add(t); t.add(mesh(rbox(2.4, 0.09, 1.0, 0.02, 3, 1, 2), wood, 0, 0.82, 0)); for (const s of [-1, 1]) { t.add(mesh(rbox(2.4, 0.08, 0.34, 0.02, 3, 1, 1), wood, 0, 0.5, s * 0.8)); for (const x of [-0.9, 0.9]) t.add(mesh(new THREE.BoxGeometry(0.08, 0.84, 0.08), wood, x, 0.4, s * 0.55).rotateZ(0)); t.add(mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), wood, -0.9, 0.25, s * 0.8), mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), wood, 0.9, 0.25, s * 0.8)); } t.add(mesh(rbox(0.5, 0.28, 0.4, 0.06, 2, 2, 2), L("#d9372f", {}, "cooler"), -0.5, 1.0, 0.1), mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 12), L("#f4efe3", {}, "plate0"), 0.4, 0.9, -0.1)); }
    for (const [px, pz, ry] of [[-6, 6, Math.PI], [12, 2, 0.4], [18, 26, 1.3], [-28, 10, 0]] as const) { const t = new THREE.Group(); t.position.set(X + px, 0, pz); t.rotation.y = ry; G.add(t); t.add(mesh(rbox(1.8, 0.08, 0.5, 0.02, 3, 1, 1), wood, 0, 0.5, 0), mesh(rbox(1.8, 0.4, 0.07, 0.02, 3, 2, 1), wood, 0, 0.82, 0.24), mesh(new THREE.BoxGeometry(0.08, 0.5, 0.4), steel, -0.8, 0.25, 0), mesh(new THREE.BoxGeometry(0.08, 0.5, 0.4), steel, 0.8, 0.25, 0)); }
    for (const [lx, lz] of [[-12, 4], [8, 10], [20, 30], [-24, 20]] as const) { const l = new THREE.Group(); l.position.set(X + lx, 0, lz); G.add(l); l.add(mesh(new THREE.CylinderGeometry(0.06, 0.1, 5.2, 8).translate(0, 2.6, 0), L("#2f3138", {}, "plamp")), mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 12, Math.PI / 2).translate(0.5, 5.2, 0), L("#2f3138", {}, "plamp")), mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.4) }), 0.55, 5.7, 0, false)); }
    for (const [px, pz] of [[-8, 8], [16, 4], [20, 24]] as const) G.add(mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.8, 12).translate(0, 0.4, 0), L("#3f6f4a", {}, "bin"), X + px, 0, pz), mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12), L("#2c4f35", {}, "binlid"), X + px, 0.83, pz));
    void sm; void smooth; void NOINK; void box; void M4;
  }
  update(f: number) {
    this.trees.forEach((t, i) => { t.g.rotation.z = 0.02 * Math.sin(f * 0.045 + t.ph) + 0.008 * Math.sin(f * 0.13 + i); t.g.rotation.x = 0.014 * Math.sin(f * 0.037 + t.ph * 2); });
    this.swings.forEach((s, i) => { s.rotation.x = (i ? 0.5 : 0.32) * Math.sin(f * 0.07 + i * 1.6); });
    this.flowers.forEach((fl, i) => { fl.rotation.z = 0.12 * Math.sin(f * 0.07 + i); fl.rotation.x = 0.08 * Math.sin(f * 0.05 + i * 2); });
  }
}
void softTex;
