// Detailed lattice tower crane: braced mast, triangular-section jib + counter-jib, A-frame with tie rods, cab, counterweights,
// moving trolley + cable + hook block. Static parts are merged per material; update(f) slews the jib and swings the hook.
import * as THREE from "three";
import { V, L, Batch, M4, mesh, box } from "./util";

const strut = (b: Batch, m: THREE.Material, a: THREE.Vector3, c: THREE.Vector3, t: number) => {
  const d = V(0, 0, 0).subVectors(c, a), len = d.length(), mid = V(0, 0, 0).addVectors(a, c).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
  b.add(new THREE.BoxGeometry(t, len, t), m, new THREE.Matrix4().compose(mid, q, V(1, 1, 1)));
};
export class Crane {
  root = new THREE.Group(); top = new THREE.Group(); private hook = new THREE.Group(); private cable!: THREE.Mesh; private trolley = new THREE.Group();
  constructor() {
    const Y = L("#f2c418", {}, "craneY"), D = L("#4a4d55", {}, "craneD"), W = L("#b9b6ac", {}, "craneW"), R = L("#d8d8d0", {}, "craneR");
    const bm = new Batch(), bt = new Batch();
    const MH = 30, bay = 2.2, h = 0.95;
    for (const [x, z] of [[-h, -h], [h, -h], [-h, h], [h, h]]) bm.add(new THREE.BoxGeometry(0.2, MH, 0.2), Y, M4(x, MH / 2, z));
    for (let y = 0; y < MH - 0.1; y += bay) {
      for (const s of [-1, 1]) {
        bm.add(new THREE.BoxGeometry(2 * h, 0.1, 0.1), Y, M4(0, y + bay, s * h)); bm.add(new THREE.BoxGeometry(0.1, 0.1, 2 * h), Y, M4(s * h, y + bay, 0));
        strut(bm, Y, V(-h, y, s * h), V(h, y + bay, s * h), 0.08); strut(bm, Y, V(s * h, y, -h), V(s * h, y + bay, h), 0.08);
      }
    }
    bm.build(this.root, true);
    this.top.position.y = MH; this.root.add(this.top);
    // jib: triangular section (two lower chords + one top chord), zigzag, x from -2 to 36
    const J0 = -1.5, J1 = 36, ph = 1.9;
    const chord = (y: number, z: number, x0: number, x1: number) => bt.add(new THREE.BoxGeometry(x1 - x0, 0.13, 0.13), Y, M4((x0 + x1) / 2, y, z));
    chord(0.7, -0.6, J0, J1); chord(0.7, 0.6, J0, J1); chord(2.0, 0, J0, J1);
    for (let x = J0; x < J1 - 0.1; x += ph) {
      const x2 = Math.min(J1, x + ph);
      strut(bt, Y, V(x, 0.7, -0.6), V(x2, 2.0, 0), 0.07); strut(bt, Y, V(x, 0.7, 0.6), V(x2, 2.0, 0), 0.07); strut(bt, Y, V(x, 0.7, -0.6), V(x2, 0.7, 0.6), 0.06);
    }
    // counter-jib to -15 with weights, A-frame head, tie rods, cab, slewing ring
    chord(0.7, -0.6, -15, J0); chord(0.7, 0.6, -15, J0); chord(1.5, 0, -15, J0);
    for (let x = -15; x < J0 - 0.1; x += 1.8) { strut(bt, Y, V(x, 0.7, -0.6), V(x + 1.8, 1.5, 0), 0.07); strut(bt, Y, V(x, 0.7, 0.6), V(x + 1.8, 1.5, 0), 0.07); }
    for (let k = 0; k < 4; k++) bt.add(new THREE.BoxGeometry(1.1, 1.5, 1.6), W, M4(-13.4 + k * 1.15, 0.0, 0));
    bt.add(new THREE.BoxGeometry(2.6, 1.4, 2.6), D, M4(0, -0.5, 0)); bt.add(new THREE.CylinderGeometry(1.5, 1.5, 0.4, 16), D, M4(0, -1.3, 0));
    bt.add(new THREE.BoxGeometry(2.4, 1.9, 2.0), D, M4(-3.4, 1.3, 1.9)); bt.add(new THREE.BoxGeometry(2.0, 0.9, 1.9), R, M4(-3.4, 1.55, 1.9));
    const apex = V(0, 8.5, 0);
    for (const z of [-0.8, 0.8]) { strut(bt, Y, V(0, 1, z), apex, 0.18); strut(bt, D, apex, V(J1 * 0.55, 2.0, 0), 0.05); strut(bt, D, apex, V(-10, 1.5, 0), 0.05); }
    bt.add(new THREE.BoxGeometry(0.3, 0.3, 0.3), D, M4(0, 8.6, 0));
    bt.add(new THREE.BoxGeometry(0.06, 1.8, 0.06), D, M4(0, 9.5, 0)); bt.add(new THREE.BoxGeometry(0.7, 0.3, 0.1), R, M4(0.4, 10.2, 0));
    bt.build(this.top, true);
    // trolley on the jib, cable and hook block
    this.trolley.add(box(1.3, 0.5, 1.4, D, 0, 0.25, 0));
    this.cable = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5).translate(0, -0.5, 0), D, 0, 0, 0, false); this.hook.add(this.cable);
    this.hook.add(box(0.5, 0.7, 0.45, Y, 0, 0, 0)); this.trolley.add(this.hook); this.hook.position.y = 0.1;
    this.top.add(this.trolley);
    this.cable.visible = true;
  }
  update(f: number) {
    this.top.rotation.y = 0.6 + f * 0.0045 + 0.05 * Math.sin(f * 0.031);
    const tx = 24 + 7 * Math.sin(f * 0.017), len = 9 + 3 * Math.sin(f * 0.023 + 1);
    this.trolley.position.set(tx, 0.6, 0);
    this.cable.scale.y = len; this.cable.position.y = 0;
    const blk = this.hook.children[1]; blk.position.y = -len;
    this.hook.rotation.z = 0.05 * Math.sin(f * 0.09); this.hook.rotation.x = 0.04 * Math.sin(f * 0.07 + 1);
  }
}
