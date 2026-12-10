// EXPLOSION RENDERING (pure function of f): HDR fireball lobes, rolling smoke billows (inked spheres), sand column + grains, shock ring,
// 184 blubber chunks (inst. blobs), landing puffs + splat decals, car-roof hero chunk + glass burst, post-blast smoulder.
import * as THREE from "three";
import { lam } from "../build";
import { NOINK, SMOKE } from "../ink";
import { twoTone } from "../shade";
import { BLAST_F, BLAST_P, V3, hsh, lerp, smooth, clamp01, sm, sandY, NEWCAR_P, ROOF_Y, carCrushAt, CRATER } from "./state";
import { CHUNKS, CHUNK_N, chunkInfo, carChunk, explosionAt, CARCHUNK, G } from "./blast";
import { splatTex, starTex, softTex, puffTex, flameTex } from "./tex";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const RESET_F = 1860;
/** glossy, squishy BLUBBER blob: smooth merged icosphere, cream-pink fat with a dark grey skin patch + red torn edge; variant 2 = long strip */
const blobGeo = (variant: number) => {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 3); g.deleteAttribute("normal"); g.deleteAttribute("uv"); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position as THREE.BufferAttribute, col: number[] = [];
  const ax = new THREE.Vector3(Math.cos(variant * 2.1), Math.sin(variant * 1.3) * 0.6, Math.sin(variant * 2.1)).normalize(), v = new THREE.Vector3(), nrm = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); nrm.copy(v).normalize();
    const n = 1 + 0.16 * Math.sin(nrm.x * 2.6 + variant) * Math.cos(nrm.y * 2.2 + variant * 2) + 0.08 * Math.sin(nrm.z * 4.1 + nrm.x * 2 + variant * 3);
    v.copy(nrm).multiplyScalar(n); if (variant === 2) { v.x *= 1.9; v.y *= 0.55; v.z *= 0.7; } else { v.x *= 1.12; v.y *= 0.88; }
    p.setXYZ(i, v.x, v.y, v.z);
    const d = nrm.dot(ax) + 0.08 * Math.sin(nrm.y * 6 + variant), skin = clamp01((d - 0.74) / 0.06), edge = Math.exp(-(((d - 0.72) / 0.07) ** 2)), top = clamp01(nrm.y * 1.4 - 0.2);
    const fat = [1.0, 0.64, 0.5], gr = [0.16, 0.14, 0.15], red = [0.8, 0.17, 0.15], sh = 0.04 * Math.sin(nrm.x * 9 + nrm.z * 7);
    for (let k = 0; k < 3; k++) col.push(Math.max(0, fat[k] * (1 - skin) + gr[k] * skin + (red[k] - fat[k]) * edge * 0.55 * (1 - skin * 0.6) + sh + (k === 0 ? 0 : k === 1 ? 0.2 : 0.22) * top * (1 - skin)));
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
};
const flatMat = (m: THREE.Material) => m;
const blubberMat = () => twoTone(new THREE.MeshPhongMaterial({ vertexColors: true, specular: new THREE.Color("#ffe6dc"), shininess: 70, emissive: new THREE.Color("#4a1e16") }), 0.45);

export class BlastFx {
  g = new THREE.Group();
  private chunkMeshes: THREE.InstancedMesh[] = []; private chunkIdx: number[][] = [[], [], []];
  private splats: THREE.InstancedMesh; private puffs: THREE.InstancedMesh; private fire: THREE.InstancedMesh; private tongues: THREE.InstancedMesh; private smoke: THREE.InstancedMesh; private sandCol: THREE.InstancedMesh; private grains: THREE.InstancedMesh; private wisps: THREE.InstancedMesh; private curtain: THREE.InstancedMesh; private dustRing: THREE.InstancedMesh;
  private drops: THREE.InstancedMesh; private ring: THREE.Mesh; private ring2: THREE.Mesh; private glow: THREE.Mesh; private dome: THREE.Mesh; private carChunkM: THREE.Mesh; private drape: THREE.Mesh[] = []; private shards: THREE.InstancedMesh; private star: THREE.Sprite; private bits: THREE.InstancedMesh;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private e = new THREE.Euler(); private p = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color(); private cq = new THREE.Quaternion(); private zax = new THREE.Vector3(0, 0, 1);
  private NS = 300; private NG = 420; private NW = 5; private NF = 10; private NFT = 30; private NSC = 70; private NSH = 44; private NB = 28; private NCUR = 60; private NDR = 44;
  private billboardSet(n: number, additive = false, fog = true) {
    const mat = new THREE.MeshBasicMaterial({ map: additive ? flameTex() : puffTex(), transparent: true, depthWrite: false, fog, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, n); im.frustumCulled = false; im.layers.set(NOINK); im.layers.enable(SMOKE); im.renderOrder = additive ? 6 : 5;
    for (let i = 0; i < n; i++) im.setColorAt(i, this.c.setRGB(1, 1, 1));
    im.geometry.setAttribute("aAlpha", new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1));
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aAlpha; varying float vA;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvA = aAlpha;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vA;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.a *= vA;");
    };
    this.g.add(im); return im;
  }
  constructor() {
    const chunkMat = blubberMat();
    for (let v = 0; v < 3; v++) { for (const c of CHUNKS) if (c.variant === v) this.chunkIdx[v].push(c.id); const im = new THREE.InstancedMesh(blobGeo(v), chunkMat, Math.max(1, this.chunkIdx[v].length)); im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.chunkMeshes.push(im); this.g.add(im); }
    this.carChunkM = new THREE.Mesh(blobGeo(1), chunkMat); this.carChunkM.castShadow = true; this.carChunkM.frustumCulled = false; this.g.add(this.carChunkM);
    for (let k = 0; k < 4; k++) { const d = new THREE.Mesh(blobGeo(k % 2 ? 0 : 1), chunkMat); d.castShadow = true; d.frustumCulled = false; d.visible = false; this.drape.push(d); this.g.add(d); }
    // wet pink-grey splat decals
    const sm_ = twoTone(new THREE.MeshLambertMaterial({ map: splatTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 0.4);
    this.splats = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sm_, CHUNK_N); this.splats.frustumCulled = false; this.splats.layers.set(NOINK); this.g.add(this.splats);
    for (let i = 0; i < CHUNK_N; i++) this.splats.setColorAt(i, this.c.setRGB(0.82 - 0.1 * hsh(i, 40), 0.42 + 0.12 * hsh(i, 41), 0.4 + 0.1 * hsh(i, 42)));
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshLambertMaterial({ color: "#ffc2b0", emissive: new THREE.Color("#6a2e24") }), CHUNK_N * 3); this.drops.frustumCulled = false; this.drops.layers.set(NOINK); this.g.add(this.drops);
    this.puffs = this.billboardSet(CHUNK_N);
    // fire core lobes (HDR, unlit) + flame tongues
    this.fire = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ toneMapped: true }), this.NF); this.fire.frustumCulled = false; this.fire.layers.set(NOINK); this.g.add(this.fire);
    for (let i = 0; i < this.NF; i++) this.fire.setColorAt(i, this.c.setRGB(1, 1, 1));
    this.tongues = this.billboardSet(this.NFT, false, false);
    this.smoke = this.billboardSet(this.NS); this.sandCol = this.billboardSet(this.NSC); this.wisps = this.billboardSet(this.NW); this.curtain = this.billboardSet(this.NCUR); this.dustRing = this.billboardSet(this.NDR);
    this.grains = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), twoTone(new THREE.MeshLambertMaterial({}), 0.6), this.NG); this.grains.frustumCulled = false; this.grains.castShadow = true; this.grains.layers.set(NOINK); this.g.add(this.grains);
    for (let i = 0; i < this.NG; i++) this.grains.setColorAt(i, this.c.setRGB(0.95 - 0.2 * hsh(i, 5), 0.78 - 0.2 * hsh(i, 5), 0.5 - 0.15 * hsh(i, 5)));
    // shock ring + dome + ground glow
    const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.9, 1.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 96).rotateX(-Math.PI / 2), rm); this.ring.layers.set(NOINK); this.ring.frustumCulled = false; this.g.add(this.ring);
    this.ring2 = new THREE.Mesh(new THREE.RingGeometry(0.6, 1, 96).rotateX(-Math.PI / 2), rm.clone()); this.ring2.layers.set(NOINK); this.ring2.frustumCulled = false; this.g.add(this.ring2);
    (this.ring2.material as THREE.MeshBasicMaterial).color.set(1.0, 0.85, 0.6); (this.ring2.material as THREE.MeshBasicMaterial).opacity = 0.3;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.3, 1.1), transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false })); this.dome.layers.set(NOINK); this.dome.frustumCulled = false; this.g.add(this.dome);
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex(), color: new THREE.Color(3, 1.6, 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.glow.layers.set(NOINK); this.glow.frustumCulled = false; this.g.add(this.glow);
    // glass / debris on the car
    this.shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.7, 3.2) }), this.NSH); this.shards.frustumCulled = false; this.shards.layers.set(NOINK); this.g.add(this.shards);
    this.bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), twoTone(new THREE.MeshLambertMaterial({ color: "#3a3a40" }), 0.5), this.NB); this.bits.frustumCulled = false; this.g.add(this.bits);
    this.star = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex(), color: new THREE.Color(4, 4, 4.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.star.layers.set(NOINK); this.g.add(this.star);
  }
  private put(im: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
    this.e.set(rx, ry, rz); this.q.setFromEuler(this.e); this.p.set(x, y, z); this.s.set(sx, sy, sz); this.m.compose(this.p, this.q, this.s); im.setMatrixAt(i, this.m);
  }
  /** camera-facing quad of size sz, rolled by `roll` */
  private camP = new THREE.Vector3(1e6, 1e6, 1e6);
  private bb(im: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sz: number, roll = 0, sy = 1, al = 1) {
    al *= smooth((Math.hypot(x - this.camP.x, y - this.camP.y, z - this.camP.z) - 3) / 5); // nothing soft within ~3-8 m of the lens
    const aa = im.geometry.getAttribute("aAlpha") as THREE.BufferAttribute; if (aa) { aa.setX(i, al); aa.needsUpdate = true; }
    this.q2.setFromAxisAngle(this.zax, roll); this.q.copy(this.cq).multiply(this.q2); this.p.set(x, y, z); this.s.set(sz, sz * sy, 1); this.m.compose(this.p, this.q, this.s); im.setMatrixAt(i, this.m);
  }
  private nobb(im: THREE.InstancedMesh, i: number) { this.p.set(0, -50, 0); this.s.set(0, 0, 0); this.m.compose(this.p, this.q.identity(), this.s); im.setMatrixAt(i, this.m); }
  private hide(im: THREE.InstancedMesh, from = 0) { for (let i = from; i < im.count; i++) this.put(im, i, 0, -50, 0, 0); im.instanceMatrix.needsUpdate = true; }
  update(f: number, cam?: THREE.Camera) {
    const on = f >= BLAST_F - 1 && f < RESET_F;
    this.g.visible = on;
    if (!on) return;
    if (cam) { cam.updateMatrixWorld(); cam.getWorldQuaternion(this.cq); cam.getWorldPosition(this.camP); }
    const ex = explosionAt(f), t = ex.t, bx = BLAST_P[0], bz = BLAST_P[2];
    // ---- chunks (with a damped jiggle after each landing) + splats + dust puffs
    for (let v = 0; v < 3; v++) { const im = this.chunkMeshes[v]; this.chunkIdx[v].forEach((id, k) => { const c = chunkInfo(id, f); if (!c.vis) this.put(im, k, 0, -50, 0, 0); else { const a = f - CHUNKS[id].landF, w = a >= 0 ? 0.09 * Math.exp(-a / 14) * Math.sin(a * 0.75) : 0.03 * Math.sin(f * 0.5 + id); this.put(im, k, c.pos[0], c.pos[1], c.pos[2], c.scale[0] * (1 + w), c.scale[1] * (1 - 1.6 * w), c.scale[2] * (1 + w), c.rot[0], c.rot[1], c.rot[2]); } }); im.instanceMatrix.needsUpdate = true; }
    for (let i = 0; i < CHUNK_N; i++) for (let k = 1; k <= 3; k++) { // wet drip trail behind flying chunks
      const idx = i * 3 + k - 1, c0 = chunkInfo(i, f);
      if (!c0.vis || !c0.airborne || f - CHUNKS[i].t0 < k * 3) { this.put(this.drops, idx, 0, -50, 0, 0); continue; }
      const cp = chunkInfo(i, f - k * 3).pos, sz = c0.scale[0], j = 0.5 * sz;
      this.put(this.drops, idx, cp[0] + (hsh(idx, 1) - 0.5) * j, cp[1] + (hsh(idx, 2) - 0.5) * j - 0.1 * k * sz, cp[2] + (hsh(idx, 3) - 0.5) * j, sz * (0.3 - 0.06 * k));
    }
    this.drops.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < CHUNK_N; i++) {
      const ch = CHUNKS[i], age = f - ch.landF;
      if (age >= 0) { const k = Math.min(1, age / 3), sz = ch.size * (1.5 + 0.9 * ch.fat) * (ch.kind === "shard" ? 0.8 : 1) * k; this.put(this.splats, i, ch.landPos[0], sandY(ch.landPos[0], ch.landPos[2]) + 0.07, ch.landPos[2], sz, 1, sz, 0, hsh(i, 50) * 6.28, 0); } else this.put(this.splats, i, 0, -50, 0, 0);
      const big = ch.size > 0.9, pa = age / 22;
      if (age >= 0 && pa < 1 && (big || ch.kind === "lot" || ch.kind === "crowd")) { const r = ch.size * (0.7 + 2.6 * (1 - (1 - pa) ** 2)) * (big ? 1.2 : 0.7), grow = Math.sin(Math.min(1, pa * 1.1) * Math.PI) ** 0.7; this.bb(this.puffs, i, ch.landPos[0], ch.landPos[1] + r * 0.4, ch.landPos[2], 1.5 * r * grow, hsh(i, 9) * 6.28, 1, 0.55 * (1 - pa)); this.puffs.setColorAt(i, this.c.setRGB(0.8, 0.7, 0.56)); } else this.nobb(this.puffs, i);
    }
    this.splats.instanceMatrix.needsUpdate = true; this.puffs.instanceMatrix.needsUpdate = true; if (this.puffs.instanceColor) this.puffs.instanceColor.needsUpdate = true;
    // ---- fire core lobes: hot white-yellow -> orange -> red, die in ~16 f
    for (let i = 0; i < this.NF; i++) {
      const R = ex.fireR * (1 + 0.6 * (1 - smooth((t - 14) / 26))), a = hsh(i, 1) * 6.283, b = (hsh(i, 2) - 0.3) * 1.3, d = (i ? 0.55 : 0.0) * R * (0.6 + 0.6 * hsh(i, 3)), life = 1 - smooth((t - 9) / 16), rad = R * (i ? 0.42 + 0.3 * hsh(i, 4) : 0.8) * life;
      const rise = 0.3 * t * (1 - Math.exp(-t / 20)) * hsh(i, 6);
      if (rad < 0.05) { this.put(this.fire, i, 0, -50, 0, 0); continue; }
      this.put(this.fire, i, bx + Math.cos(a) * d * Math.cos(b), BLAST_P[1] + Math.sin(b) * d + R * 0.5 + rise, bz + Math.sin(a) * d * Math.cos(b), rad, rad * 0.9, rad, 0, i, 0);
      const k = ex.fireK * 1.5, wh = clamp01(1 - t / 3), og = clamp01((t - 2) / 9);
      this.fire.setColorAt(i, this.c.setRGB((5 * wh + 3.6 * (1 - wh) * (1 - og) + 1.6 * og) * k, (3.4 * wh + 1.15 * (1 - wh) * (1 - og) + 0.3 * og) * k, (1.6 * wh + 0.15 * (1 - wh) * (1 - og) + 0.04 * og) * k));
    }
    this.fire.instanceMatrix.needsUpdate = true; if (this.fire.instanceColor) this.fire.instanceColor.needsUpdate = true;
    // flickering flame tongues (billboards, ~15 f life, white-yellow -> orange -> dark red)
    for (let i = 0; i < this.NFT; i++) {
      const r1 = hsh(i, 81), r2 = hsh(i, 82), r3 = hsh(i, 83), age = t - r1 * 7;
      if (age < 0 || age > 15) { this.nobb(this.tongues, i); continue; }
      const u = age / 15, a = r2 * 6.283, d = (1.5 + 7 * r3) * (1 - Math.exp(-age / 3.5)), fl = 1 + 0.25 * Math.sin(f * 1.7 + i * 3);
      this.bb(this.tongues, i, bx + Math.cos(a) * d, BLAST_P[1] + 2 + u * (6 + 8 * r1) + 3 * r3, bz + Math.sin(a) * d, (5 + 7 * r3) * 1.6 * Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.6 * fl, r2 * 6.28, 1.25);
      const w = clamp01(1 - u * 3), rd = clamp01((u - 0.45) * 1.8); this.tongues.setColorAt(i, this.c.setRGB(1.5 + 3.4 * w + 0.3 * (1 - rd), 0.35 + 2.0 * w * w + 0.35 * (1 - rd), 0.06 + 0.8 * w * w * w));
    }
    this.tongues.instanceMatrix.needsUpdate = true; if (this.tongues.instanceColor) this.tongues.instanceColor.needsUpdate = true;
    // ---- smoke: many soft overlapping puffs (stem / rolling mushroom cap / base surge)
    const NS = this.NS;
    for (let i = 0; i < NS; i++) {
      const cls = i < 120 ? 0 : i < 220 ? 1 : 2, r1 = hsh(i, 1), r2 = hsh(i, 2), r3 = hsh(i, 3), r4 = hsh(i, 4);
      const tb = 1 + Math.round(40 * r1 * (cls === 1 ? 1.4 : 1) + (cls === 1 ? 20 : 0)), age = t - tb;
      if (age < 0) { this.nobb(this.smoke, i); continue; }
      const GT = t < 95 ? 1 : t < 150 ? 1 - 0.7 * (t - 95) / 55 : t < 280 ? 0.3 - 0.2 * (t - 150) / 130 : t < 338 ? 0.1 * (1 - (t - 280) / 58) : 0;
      const dissolve = cls === 2 ? 1 - smooth((age - 40) / 60) : 1, al = (cls === 2 ? 1 : GT) * (0.92 + 0.08 * r4);
      if (dissolve <= 0.01 || al <= 0.01) { this.nobb(this.smoke, i); continue; }
      let x = bx, y = BLAST_P[1], z = bz, rad = 1;
      const grow = 1 - Math.exp(-age / 26);
      if (cls === 0) {
        const h = (6 + 120 * r2 * r2) * (1 - Math.exp(-(age + 4) / 52)), a = r3 * 6.283, off = (1.5 + 5 * r2) * (0.4 + 0.6 * grow);
        x += Math.cos(a) * off; z += Math.sin(a) * off; y += h * (0.4 + 0.6 * r2) + 2; rad = (2.4 + 3.6 * r4) * (0.2 + 0.8 * grow) * (1 + 0.5 * r2);
      } else if (cls === 1) {
        const top = ex.smokeTop * (0.85 + 0.1 * r2), a = r3 * 6.283, ringR = (8 + 40 * (1 - Math.exp(-age / 70))) * (0.5 + 0.5 * r2), roll = age * 0.045 + r4 * 6.283;
        x += Math.cos(a) * (ringR + 7 * Math.cos(roll)); z += Math.sin(a) * (ringR + 7 * Math.cos(roll)); y += top - 8 + 7 * Math.sin(roll) + 0.04 * age; rad = (3.4 + 6 * r4) * (0.2 + 0.8 * grow);
      } else {
        const a = r3 * 6.283, d = 6 + 62 * (1 - Math.exp(-age / 42)) * (0.55 + 0.45 * r2); x += Math.cos(a) * d; z += Math.sin(a) * d; y = sandY(x, z) + 1.6 + 2.4 * r4 + 0.012 * age; rad = (3.2 + 4 * r4) * (0.2 + 0.8 * grow);
      }
      if (cls < 2) { const dr = Math.max(0, t - 95); x += 0.55 * dr; y += 0.12 * dr; } // steady wind: whole cloud drifts +x and up
      rad *= dissolve; if (rad < 0.05) { this.nobb(this.smoke, i); continue; }
      this.bb(this.smoke, i, x, y, z, rad * 4.2, age * 0.004 * (r1 - 0.5) + r2 * 6.28, 1, al);
      const fireK = clamp01(1 - age / 22), tanK = clamp01((age - 40) / 160);
      const base = cls === 2 ? [0.82, 0.7, 0.54] : [0.3 + 0.5 * tanK, 0.26 + 0.44 * tanK, 0.24 + 0.38 * tanK];
      this.smoke.setColorAt(i, this.c.setRGB(base[0] * (1 - fireK) + 2.0 * fireK, base[1] * (1 - fireK) + 0.8 * fireK, base[2] * (1 - fireK) + 0.15 * fireK));
    }
    this.smoke.instanceMatrix.needsUpdate = true; if (this.smoke.instanceColor) this.smoke.instanceColor.needsUpdate = true;
    // ---- sand column (soft tan puffs) + grains
    for (let i = 0; i < this.NSC; i++) {
      const r1 = hsh(i, 11), r2 = hsh(i, 12), tb = 2 + 10 * r1, age = t - tb;
      if (age < 0) { this.nobb(this.sandCol, i); continue; }
      const top = ex.sandTop * (0.2 + 0.8 * r2), fall = smooth((age - 70 - 60 * r1) / 90), dissolve = 1 - smooth((age - 60) / 70);
      if (dissolve <= 0.01) { this.nobb(this.sandCol, i); continue; }
      const y = (2 + top * (1 - fall * 0.85)) * (1 - Math.exp(-age / 16)) + 1, a = r1 * 12.57 + age * 0.012, off = (1.0 + 3.5 * r2) * (1 + 0.5 * fall);
      const rad = (1.8 + 2.6 * hsh(i, 13)) * (0.4 + 0.6 * (1 - Math.exp(-age / 14))) * dissolve;
      this.bb(this.sandCol, i, bx + Math.cos(a) * off, y, bz + Math.sin(a) * off, rad * 3.4, r1 * 6.28);
      const k = clamp01(age / 40); this.sandCol.setColorAt(i, this.c.setRGB(1.0 * (1 - 0.2 * k), 0.82 * (1 - 0.22 * k), 0.52 * (1 - 0.2 * k)));
    }
    this.sandCol.instanceMatrix.needsUpdate = true; if (this.sandCol.instanceColor) this.sandCol.instanceColor.needsUpdate = true;
    // sand curtain: a fan of sand spray thrown out and up, falling back
    for (let i = 0; i < this.NCUR; i++) {
      const r1 = hsh(i, 91), r2 = hsh(i, 92), a = (i / this.NCUR) * 6.283 + r1 * 0.3, age = t - r2 * 4, vh = 0.7 + 1.1 * r1, vy = 0.7 + 0.9 * r2;
      const x = bx + Math.cos(a) * vh * age * (1 - 0.004 * age), z = bz + Math.sin(a) * vh * age * (1 - 0.004 * age), y = 1 + vy * age - 0.5 * 0.022 * age * age, gy = sandY(x, z);
      if (age < 0 || y < gy + 0.3 || age > 70) { this.nobb(this.curtain, i); continue; }
      this.bb(this.curtain, i, x, y, z, (1.8 + 2 * r1) * (0.5 + 0.5 * Math.min(1, age / 8)) * (1 - smooth((age - 45) / 25)), r2 * 6.28);
      this.curtain.setColorAt(i, this.c.setRGB(1.0, 0.8, 0.5));
    }
    this.curtain.instanceMatrix.needsUpdate = true; if (this.curtain.instanceColor) this.curtain.instanceColor.needsUpdate = true;
    // ground dust ring rolling outward
    for (let i = 0; i < this.NDR; i++) {
      const r1 = hsh(i, 95), r2 = hsh(i, 96), a = (i / this.NDR) * 6.283 + r1 * 0.2, age = t - 2 - r2 * 5, dis = 1 - smooth((age - 30) / 85);
      if (age < 0 || dis <= 0.02) { this.nobb(this.dustRing, i); continue; }
      const d = (4 + 78 * (1 - Math.exp(-age / 34))) * (0.92 + 0.12 * r1), x = bx + Math.cos(a) * d, z = bz + Math.sin(a) * d, roll = age * 0.05 + r2 * 6;
      this.bb(this.dustRing, i, x, sandY(x, z) + 1.4 + 1.2 * Math.sin(roll) * r2 + 0.01 * age, z, (8 + 7 * r2) * (0.35 + 0.65 * (1 - Math.exp(-age / 12))) * dis, r1 * 6.28);
      this.dustRing.setColorAt(i, this.c.setRGB(0.86, 0.74, 0.56));
    }
    this.dustRing.instanceMatrix.needsUpdate = true; if (this.dustRing.instanceColor) this.dustRing.instanceColor.needsUpdate = true;
    for (let i = 0; i < this.NG; i++) {
      const r1 = hsh(i, 21), r2 = hsh(i, 22), r3 = hsh(i, 23), tb = r1 * 8, age = t - tb;
      if (age < 0) { this.put(this.grains, i, 0, -50, 0, 0); continue; }
      const sp = (0.05 + 0.2 * r2 * r2) * (r3 > 0.8 ? 3 : 1), a = r3 * 6.283 * 7.3, vy = 0.35 + 1.0 * hsh(i, 24) ** 0.8, x0 = bx + (r2 - 0.5) * 5, z0 = bz + (r1 - 0.5) * 4;
      const x = x0 + Math.cos(a) * sp * age, z = z0 + Math.sin(a) * sp * age, y = 0.6 + vy * age - 0.5 * G * age * age, gy = sandY(x, z);
      if (y <= gy) { this.put(this.grains, i, 0, -50, 0, 0); continue; }
      const rad = 0.28 + 0.8 * hsh(i, 25) ** 2;
      this.put(this.grains, i, x, y, z, rad, rad * 0.8, rad, age * 0.03, age * 0.05, 0);
    }
    this.grains.instanceMatrix.needsUpdate = true;
    // ---- shock ring, dome, ground glow
    const R = ex.shockR, A = ex.shockA;
    this.ring.visible = this.ring2.visible = A > 0.01; this.dome.visible = A > 0.01;
    this.ring.position.set(bx, sandY(bx, bz) + 0.35, bz); this.ring.scale.set(R + 0.01, 1, R + 0.01); (this.ring.material as THREE.MeshBasicMaterial).opacity = A * 0.9;
    this.ring2.position.copy(this.ring.position); this.ring2.scale.set(R * 0.97 + 0.01, 1, R * 0.97 + 0.01); (this.ring2.material as THREE.MeshBasicMaterial).opacity = A * 0.28;
    this.dome.position.set(bx, 0, bz); this.dome.scale.setScalar(R * 0.85 + 0.01); (this.dome.material as THREE.MeshBasicMaterial).opacity = 0.12 * A;
    const gk = clamp01(1 - t / 40); this.glow.visible = gk > 0.01; this.glow.position.set(bx, sandY(bx, bz) + 0.25, bz); this.glow.scale.setScalar(26 + 20 * (1 - gk)); (this.glow.material as THREE.MeshBasicMaterial).color.setRGB(3.2 * gk, 1.6 * gk, 0.5 * gk);
    // ---- smoulder wisps from the crater / wound
    for (let i = 0; i < this.NW; i++) {
      const per = 100 + 30 * hsh(i, 31), ph = (((f + hsh(i, 32) * per) % per) + per) % per / per, life = smooth((f - 1110 - i * 9) / 40) * (1 - smooth((f - 1400) / 45));
      const a = hsh(i, 33) * 6.283, d = 0.5 + 3.5 * hsh(i, 34), x = CRATER.x + Math.cos(a) * d + 1.5 * ph * Math.sin(f * 0.01 + i), z = CRATER.z + Math.sin(a) * d, y = sandY(x, z) - 1 + ph * 11, rad = (0.35 + 0.9 * ph) * Math.sin(Math.min(1, ph * 1.15) * Math.PI) ** 0.5 * life;
      if (rad < 0.05) this.nobb(this.wisps, i); else { this.bb(this.wisps, i, x, y, z, rad * 3.0, 0, 2.4, 0.35 * Math.min(1, life * 1.5)); this.wisps.setColorAt(i, this.c.setRGB(0.2, 0.19, 0.19)); }
    }
    this.wisps.instanceMatrix.needsUpdate = true; if (this.wisps.instanceColor) this.wisps.instanceColor.needsUpdate = true;
    // ---- car chunk: glistening blubber slab that squashes over the roof and sags down both sides
    const cc = carChunk(f); this.carChunkM.visible = cc.vis; if (cc.vis) { this.carChunkM.position.set(...cc.pos); this.carChunkM.rotation.set(...cc.rot); this.carChunkM.scale.set(cc.scale[0] * 1.15, cc.scale[1], cc.scale[2] * 1.15); }
    const sag = cc.vis && cc.impact ? smooth((f - CARCHUNK.hit) / 50) : 0, cxr = NEWCAR_P[0] + 0.2, czr = NEWCAR_P[2] + 0.25, rf = ROOF_Y - 0.5 * carCrushAt(f);
    this.drape.forEach((d, k) => { d.visible = sag > 0.01; if (!d.visible) return; const sx = k < 2 ? -1 : 1, fz = k % 2 ? 1 : -1; d.position.set(cxr + sx * (0.8 + 0.12 * sag), rf - 0.12 - 0.5 * sag, czr + fz * 0.45 + 0.1 * Math.sin(k)); d.scale.set(0.22 * sag + 0.02, 0.2 + 0.55 * sag, 0.55); d.rotation.set(0, 0.3 * k, sx * 0.15); });
    const ct = f - CARCHUNK.hit, glassOn = ct >= 0 && ct < 60;
    for (let i = 0; i < this.NSH; i++) {
      if (!glassOn) { this.put(this.shards, i, 0, -50, 0, 0); continue; }
      const a = hsh(i, 61) * 6.283, v = 0.04 + 0.13 * hsh(i, 62), vy = 0.05 + 0.2 * hsh(i, 63), x = NEWCAR_P[0] + 0.2 + Math.cos(a) * v * ct, z = NEWCAR_P[2] + Math.sin(a) * v * ct, y = ROOF_Y - 0.3 * carCrushAt(f) + vy * ct - 0.5 * G * 0.6 * ct * ct, gy = 0.06;
      const rad = (0.04 + 0.1 * hsh(i, 64)) * (1 - ct / 70);
      if (y <= gy || rad <= 0) this.put(this.shards, i, x, gy, z, rad > 0 ? rad : 0); else this.put(this.shards, i, x, y, z, rad, rad, rad, ct * 0.3 + i, ct * 0.4, i);
    }
    this.shards.instanceMatrix.needsUpdate = true;
    const lt = f - 1218, hero = CHUNKS[0], bitsOn = lt >= 0 && lt < 70;
    for (let i = 0; i < this.NB; i++) {
      if (!bitsOn) { this.put(this.bits, i, 0, -50, 0, 0); continue; }
      const a = hsh(i, 71) * 6.283, v = 0.05 + 0.14 * hsh(i, 72), vy = 0.08 + 0.3 * hsh(i, 73), x = hero.landPos[0] + Math.cos(a) * v * lt, z = hero.landPos[2] + Math.sin(a) * v * lt, y = 0.5 + vy * lt - 0.5 * G * lt * lt, rad = 0.06 + 0.18 * hsh(i, 74);
      this.put(this.bits, i, x, Math.max(0.1, y), z, rad, rad * 0.6, rad, lt * 0.2 + i, lt * 0.3, i);
    }
    this.bits.instanceMatrix.needsUpdate = true;
    const st = f - CARCHUNK.hit; this.star.visible = st >= 0 && st < 9; this.star.position.set(NEWCAR_P[0] + 0.3, ROOF_Y + 0.4, NEWCAR_P[2] + 0.2); this.star.scale.setScalar(3.4 * (1 - st / 9)); (this.star.material as THREE.SpriteMaterial).rotation = st * 0.4;
    void flatMat; void lam; void lerp; void sm; void this.hide;
  }
}
