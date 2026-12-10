// Cartoon seagulls: white body, grey wings with black tips, yellow beak with red dot, orange legs. Flapping wings (two-segment).
import * as THREE from "three";
import { lam } from "../build";
import { L, mesh } from "./util";
import { GullPose, V3, PARK_GULLS, hsh } from "./state";

const wingGeo = (inner: boolean) => {
  // flat wing in the xz plane extending along +x; inner = shoulder part, outer = tip part
  const sh = new THREE.Shape();
  if (inner) { sh.moveTo(0, -0.22); sh.lineTo(0.55, -0.3); sh.lineTo(0.62, 0.12); sh.lineTo(0.0, 0.26); sh.closePath(); }
  else { sh.moveTo(0, -0.3); sh.lineTo(0.35, -0.42); sh.lineTo(0.78, -0.5); sh.lineTo(0.6, -0.1); sh.lineTo(0.0, 0.12); sh.closePath(); }
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute, c: number[] = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = inner ? x / 0.62 : 0.4 + 0.6 * (x / 0.78); const k = t < 0.55 ? 0.93 - 0.2 * t : 0.82 - 0.5 * (t - 0.55) / 0.45 * (inner ? 0 : 1.6); c.push(Math.max(0.05, k), Math.max(0.05, k + 0.01), Math.max(0.07, k + 0.03)); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return g;
};
import { NOINK } from "../ink";
export class Gull {
  g = new THREE.Group(); private root = new THREE.Group(); private wl: THREE.Group[] = []; private wr: THREE.Group[] = []; private head: THREE.Group; private legs: THREE.Mesh[] = []; private inner = new THREE.Group();
  constructor() {
    const white = L("#fbfaf4", {}, "gullw"), beak = L("#f2b21e", {}, "gullb"), dark = L("#17181c", {}, "gulld"), orange = L("#e8852a", {}, "gullo"), tail = L("#f1efe6", {}, "gullt");
    const wm = lam("w_gullwing", () => ({ vertexColors: true, side: THREE.DoubleSide }));
    this.g.add(this.root); this.root.add(this.inner); this.inner.scale.setScalar(1.7);
    const body = mesh(new THREE.SphereGeometry(0.3, 14, 10), white, 0, 0, 0, true); body.scale.set(1.5, 0.95, 0.85); body.rotation.z = 0.0; this.inner.add(body);
    this.head = new THREE.Group(); this.head.position.set(0.38, 0.14, 0); this.inner.add(this.head);
    this.head.add(mesh(new THREE.SphereGeometry(0.15, 12, 10), white, 0.02, 0.04, 0));
    this.head.add(mesh(new THREE.ConeGeometry(0.05, 0.24, 8).rotateZ(-Math.PI / 2), beak, 0.23, 0.0, 0, false), mesh(new THREE.SphereGeometry(0.014, 6, 5), L("#d93a2b", {}, "gullr"), 0.28, -0.04, 0, false));
    for (const s of [-1, 1]) { this.head.add(mesh(new THREE.SphereGeometry(0.036, 8, 6), dark, 0.1, 0.08, s * 0.11, false), mesh(new THREE.SphereGeometry(0.012, 5, 4), new THREE.MeshBasicMaterial({ color: "#ffffff" }), 0.125, 0.095, s * 0.125, false)); }
    this.inner.add(mesh(new THREE.ConeGeometry(0.16, 0.34, 6).rotateZ(Math.PI / 2).scale(1, 1, 1.4), tail, -0.46, 0.02, 0));
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(0.05, 0.14, s * 0.16); this.inner.add(pivot);
      const sh = new THREE.Group(); pivot.add(sh);
      const a = new THREE.Mesh(wingGeo(true), wm); a.castShadow = true; sh.add(a);
      const el = new THREE.Group(); el.position.set(0.58, 0, 0); sh.add(el);
      const b = new THREE.Mesh(wingGeo(false), wm); b.castShadow = true; el.add(b);
      (s < 0 ? this.wl : this.wr).push(pivot as unknown as THREE.Group, sh, el);
      this.legs.push(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 5).translate(0, -0.15, 0), orange, 0.02, -0.18, s * 0.08, false));
    }
    this.legs.forEach((l) => this.inner.add(l));
    this.inner.add(mesh(new THREE.BoxGeometry(0.16, 0.012, 0.12), orange, 0.07, -0.47, 0.0, false));
  }
  private inkOn = true;
  /** far gulls lose their ink lines so they read white/grey instead of black specks */
  setInk(on: boolean) { if (on === this.inkOn) return; this.inkOn = on; this.g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).layers.set(on ? 0 : NOINK); }); }
  /** pose: p = world position, yaw (heading, 0 = +z), bank, flap (-1..1 wing angle), head bob, folded 0..1 (perched) */
  set(p: GullPose, base: V3 = [0, 0, 0]) {
    this.g.visible = p.vis; if (!p.vis) return;
    this.g.position.set(p.pos[0] + base[0], p.pos[1] + base[1], p.pos[2] + base[2]);
    this.g.rotation.set(0, p.yaw - Math.PI / 2 * 0, 0);
    this.g.rotation.y = p.yaw - Math.PI / 2; // model faces +x; yaw 0 means +z
    this.g.scale.setScalar(p.scale);
    this.root.rotation.x = p.bank * (1 - p.folded); this.root.rotation.z = -0.12 * p.folded + 0.1 * Math.sin(p.flap * 1.2) * (1 - p.folded);
    const k = 1 - p.folded, ang = p.flap * 0.95 * k, fold = p.folded;
    for (const [arr, sgn] of [[this.wl, -1], [this.wr, 1]] as const) {
      const [pivot, sh, el] = arr;
      pivot.rotation.set(-ang * sgn * 0.8, 0, 0);
      sh.rotation.set(0, sgn > 0 ? -Math.PI / 2 - fold * 1.45 : Math.PI / 2 + fold * 1.45, 0);
      el.rotation.set(0, fold * 0.35 * sgn, ang * 0.8 - fold * 0.1);
    }
    this.head.rotation.y = p.head * 0.9; this.head.rotation.z = 0.12 * Math.sin(p.head * 3) ; this.head.position.y = 0.14 + 0.03 * Math.abs(Math.sin(p.head * 5));
    this.legs.forEach((l) => (l.visible = p.folded > 0.5 || p.mode === "land"));
    this.inner.position.y = p.folded > 0.5 ? 0.47 * 1.7 : 0;
  }
}
export class Flock {
  g = new THREE.Group(); gulls: Gull[] = [];
  constructor(n: number) { for (let i = 0; i < n; i++) { const g = new Gull(); this.gulls.push(g); this.g.add(g.g); } }
}
/** a loose feather: quill + curved vane */
export const makeFeather = () => {
  const G = new THREE.Group(), m = L("#f6f4ee", { side: THREE.DoubleSide }, "feather");
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.08, 0.12, 0.1, 0.34, 0.0, 0.62); sh.bezierCurveTo(-0.1, 0.34, -0.08, 0.12, 0, 0);
  const v = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8), m); v.scale.setScalar(1.3); G.add(v);
  G.add(mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.82, 5).translate(0, 0.38, 0), L("#d8d2c0", {}, "quill"), 0, 0, 0, false));
  return G;
};
export const parkPose = (i: number, f: number): GullPose => {
  const p = PARK_GULLS[i];
  return { pos: p, yaw: 0.4 + i * 1.7 + 0.25 * Math.sin(f * 0.01 + i), bank: 0, flap: 0, mode: "park", head: Math.sin(f * 0.05 + i * 2.1) * 0.7 * (hsh(i, 1) > 0.3 ? 1 : 0.4), scale: 0.6, vis: true, folded: 1 };
};
