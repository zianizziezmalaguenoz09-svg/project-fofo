// The whole film's places as one three.js scene: London street, glass tower + crane, the Jaguar, the focused beam,
// barber shop, explainer sets (kid wall, mirror grandstand, giant spoon) and the Las Vegas pool.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, quad, setSight, Ray, prop } from "./build";
import { rep, cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, spotAt, crowdMirror } from "./cast";
import { Car, RayBundle, RayDef, Tower, box, gridGeo, makeFg, makePalm, officeTex } from "./objects";
import * as TX from "./textures";
import { buildFurniture, Trees, Traffic, Pigeons, Birds, BeamFx, makePan, Egg, makeFlag } from "./props/ambient";
import { Splash, makeSpoon, buildStand, makeHandMirrors, buildBarberInterior, causticTex, makeRing, makeParasol, makeCord, setCord, ParaRig } from "./props/set";
import { Batch as PBatch } from "./props/util";
import { SHOTS, camAt, envAt, SHOP, PAN, CAR_X, CAR_Z, SPOT, KID_X, KID_WALL_Z, VEGAS_X, FOREGROUND, ShotDef, towerFaceZ, smooth, lerp, repX, eff, PARAS, HERO_PARA, HOT_PARA, paraOpen, hotAt, MODEL, carRock, Para } from "./story";
import { workerDy, WORKER_X, WORKER_Z } from "./cast";
import { ctex } from "./paint";

const phong = (o: THREE.MeshPhongMaterialParameters, k = 0.2) => twoTone(new THREE.MeshPhongMaterial(o), k);
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 1: { az: 60 }, 11: { az: 75, el: 45 }, 15: { az: 125, el: 18 }, 16: { az: 125, el: 18 } };
const hsh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const C3 = (a: number[], k: number) => [a[0] * k, a[1] * k, a[2] * k] as [number, number, number];

function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) {
  const y = dy, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) if (s.place === "london" && s.id !== 18) for (let f = s.a - 4; f < s.b + 4; f += 3) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length(); fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6]]) out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};
const lounger = (c: number) => {
  // low sun lounger: thin steel frame, slatted bed, backrest slanting up toward -z, short legs, cushion
  const G = new THREE.Group(), w = lam("loungeW", () => ({ color: "#f3f0e8" })), tw = lam("loungeT" + c, () => ({ color: c ? "#2e7fd0" : "#e0577a" })), steel = lam("loungeS", () => ({ color: "#c9ced4" }));
  for (const x of [-0.34, 0.34]) { G.add(box(0.035, 0.035, 1.25, steel, x, 0.3, 0.3)); for (const z of [0.85, -0.1]) G.add(box(0.035, 0.3, 0.035, steel, x, 0.15, z)); }
  for (let k = 0; k < 8; k++) G.add(box(0.7, 0.025, 0.1, w, 0, 0.325, -0.25 + k * 0.15));
  G.add(box(0.64, 0.05, 0.8, tw, 0, 0.37, 0.45));
  const back = new THREE.Group(); back.position.set(0, 0.34, -0.3); back.rotation.x = 0.95; G.add(back);
  for (const x of [-0.34, 0.34]) back.add(box(0.035, 0.035, 0.95, steel, x, 0.0, -0.45));
  for (let k = 0; k < 6; k++) back.add(box(0.7, 0.025, 0.1, w, 0, 0.01, -0.1 - k * 0.15));
  back.add(box(0.64, 0.05, 0.8, tw, 0, 0.045, -0.5));
  return G;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private spoon = new THREE.Group(); private london = new THREE.Group(); private vegas = new THREE.Group();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private tower!: Tower; private model!: Tower; private paras: { rig: ParaRig; q: Para }[] = []; private cord!: THREE.Mesh; private vGlow2!: THREE.Mesh; private hotel!: Tower; private car = new Car({ hero: true }); private mini = new Car({ paint: "#7a2430" });
  private tBeam = new RayBundle(14); private vBeam = new RayBundle(10); private crowdRays = new RayBundle(60, new THREE.Color(1.5, 1.3, 0.8)); private kidRay = new RayBundle(1, new THREE.Color(1.6, 1.4, 0.9));
  private glow: THREE.Mesh[] = []; private spillM!: THREE.Mesh; private spotGlow!: THREE.Mesh; private vGlow!: THREE.Mesh;
  private pan = new THREE.Group(); private heldPan = new THREE.Group(); private egg = new Egg(); private heldEgg = new Egg(); private trees = new Trees(); private traffic = new Traffic(); private pigeons = new Pigeons(); private birds = new Birds(); private beamFx = new BeamFx(); private vBeamFx = new BeamFx(); private vMid = new RayBundle(10, new THREE.Color(1, 0.8, 0.4)); private vCore = new RayBundle(10, new THREE.Color(1.3, 1.1, 0.7)); private flags: ReturnType<typeof makeFlag>[] = []; private awning!: THREE.Mesh; private awnBase!: Float32Array; private crowd3d!: THREE.Group; private tMid = new RayBundle(14, new THREE.Color(1, 0.8, 0.4)); private tCore = new RayBundle(14, new THREE.Color(1.3, 1.1, 0.7)); private ring!: THREE.Group; private splash = new Splash(); private caustic!: THREE.Mesh; private water!: THREE.Mesh; private palms: THREE.Group[] = []; private poleMat!: THREE.MeshLambertMaterial; private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];

  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30; m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }
    R.add(this.london, this.vegas);
    this.buildLondon();
    this.buildVegas();
    const L = this.london, V0 = this.vegas;
    L.add(this.car.group, this.mini.group, this.pan, this.tBeam.mesh, this.crowdRays.mesh, this.kidRay.mesh);
    this.car.group.position.set(CAR_X, 0, CAR_Z);
    this.mini.group.scale.setScalar(0.5); this.mini.group.rotation.y = -Math.PI / 2; this.mini.group.position.set(SPOT[0], 0, SPOT[2]);
    V0.add(this.vBeam.mesh, this.vMid.mesh, this.vCore.mesh, this.vBeamFx.g); this.vBeamFx.cz = 5.3;
    const gm = (k: number, c: [number, number, number], w: number, h: number, par: THREE.Object3D, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: TX.tGlow(), color: new THREE.Color(...c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.position.set(x, y, z); m.renderOrder = 3 + k; m.layers.set(NOINK); par.add(m); return m;
    };
    this.glow = [gm(0, [2.0, 1.55, 0.8], 20, 5.5, L, 4, 0.03, -3.25), gm(1, [1.2, 0.6, 0.2], 30, 11, L, 4, 0.025, -3.25)];
    this.spillM = gm(0, [2.2, 1.4, 0.6], 5, 2.4, L, SHOP.x, 0.06, 8.3);
    this.spotGlow = gm(0, [2.8, 2.2, 1.2], 4.5, 7.5, L, SPOT[0], 0.07, SPOT[2]);
    this.vGlow = gm(0, [2.6, 1.8, 0.8], 7, 5, V0, VEGAS_X + 3.8, 0.1, 5.0); this.vGlow2 = gm(1, [1.4, 0.7, 0.25], 17, 10, V0, VEGAS_X + 3.8, 0.09, 5.0);
    const pm = lam("panM", () => ({ color: "#2a2a31" }));
    void pm; this.pan.add(makePan(), this.egg.g); this.egg.g.position.y = 0.022; this.egg.set(0, 1);
    this.pan.position.set(PAN[0], 0.02, PAN[2]);
    this.heldPan.add(makePan(), this.heldEgg.g); this.heldEgg.g.position.y = 0.022; L.add(this.heldPan);
    L.add(this.trees.g, this.traffic.g, this.pigeons.g, this.beamFx.g, this.tMid.mesh, this.tCore.mesh); R.add(this.birds.g);
    for (const g of FOREGROUND) { const o = makeFg(g.kind, g.s ?? 1); o.position.set(...g.pos); o.visible = false; this.fgs.push({ o, a: g.a, b: g.b }); R.add(o); }
  }

  private buildLondon() {
    const L = this.london, b = new Batch();
    const road = lam("roadM", () => ({ map: TX.tAsphalt() })), pave = lam("paveM", () => ({ map: TX.tPaving() })), ground = lam("groundM", () => ({ map: TX.tPaving("groundT", "#aaa396", "#8d877c") })), kerb = lam("kerbM", () => ({ color: "#bdb6a8" }));
    b.add(quadUp(-400, 400, -4, 4, 100, 1), road);
    b.add(quadUp(-400, 400, 4, 7.5, 111, 1), pave); b.add(quadUp(-400, 400, -7.5, -4, 111, 1), pave);
    for (const z of [4.07, -4.07]) b.add(boxGeo(V(-400, 0, z - 0.075), V(400, 0.15, z + 0.075), 2), kerb);
    b.add(quadUp(-600, 600, -600, 600, 220, 220, -0.03), ground);
    setSight(sightLines());
    let x = -126, n = 0;
    const W = [7, 9, 7, 9, 8], Hh = [7, 8.4, 9.8, 11, 12, 9.8];
    while (x < 126) {
      const w = W[n % 5], h = Hh[(n * 7 + 3) % 6];
      if (x + w > 4.5 && x < 13.5) { x = 13.7; continue; }
      house(b, x + w / 2, 11.5, Math.PI, w, 8, h, n);
      x += w + 0.25; n++;
    }
    const off = [lam("offA", () => ({ map: officeTex("offA", "#9aa8b4") })), lam("offB", () => ({ map: officeTex("offB", "#b7a99a") }))];
    for (let i = 0; i < 22; i++) {
      const bx = -190 + i * 18 + hsh(i) * 6, h = 18 + hsh(i, 3) * 26, d = 14 + hsh(i, 5) * 10, bz = 42 + hsh(i, 7) * 40;
      b.add(boxGeo(V(bx - 7, 0, bz), V(bx + 7, h, bz + d), 12), off[i % 2]);
    }
    for (const s of [-1, 1]) {
      const defs: [number, number, number][] = [[25, 60, 46], [60, 96, 30], [96, 140, 22]];
      defs.forEach(([a, c, h], k) => b.add(boxGeo(V(s < 0 ? -c : a, 0, -40), V(s < 0 ? -a : c, h, -9), 12), off[(k + (s < 0 ? 1 : 0)) % 2]));
    }
    for (const tx of [-70, -40, 28, 52, 80, 110]) prop(b, {}, tx % 3 ? "tree_oak" : "tree_default", tx, 0, 5.8, 6.2, tx);
    const kw = lam("kidWall", () => ({ map: TX.tKidWall() }));
    b.add(quad(V(KID_X - 16, 0, KID_WALL_Z), V(KID_X + 16, 0, KID_WALL_Z), V(KID_X + 16, 10, KID_WALL_Z), V(KID_X - 16, 10, KID_WALL_Z)), kw);
    b.add(boxGeo(V(KID_X - 16, 0, KID_WALL_Z - 9), V(KID_X + 16, 10.4, KID_WALL_Z - 0.01), 6), lam("kidBack", () => ({ color: "#c9ad86" })));
    buildStand(b, SPOT[0], 33.3);
    buildBarberInterior(b, SHOP.x, SHOP.z);
    // roof flags on the office blocks flanking the tower
    for (const [fx, fy, fz2, col] of [[-42, 46, -14, "#d63a3a"], [44, 46, -14, "#2f6fb5"], [-100, 30, -14, "#f2c418"]] as const) { const fl = makeFlag(col); fl.position.set(fx, fy, fz2); L.add(fl); this.flags.push(fl); }
    b.add(quadUp(SPOT[0] - 2.4, SPOT[0] + 2.4, 22.5, 29.5, 1, 1, 0.012), lam("spotM", () => ({ map: TX.tSpot() })));
    // barber shop
    const front = lam("shopF", () => ({ map: TX.tShop() })), wall = lam("shopW", () => ({ color: "#d8cbb0" }));
    b.add(quad(V(SHOP.x + 4, 0, SHOP.z), V(SHOP.x - 4, 0, SHOP.z), V(SHOP.x - 4, 7.5, SHOP.z), V(SHOP.x + 4, 7.5, SHOP.z)), front);
    b.add(boxGeo(V(SHOP.x - 4, 0, SHOP.z + 0.01), V(SHOP.x + 4, 7.9, SHOP.z + 8), 4), wall);
    b.add(boxGeo(V(SHOP.x - 4.2, 7.5, SHOP.z - 0.25), V(SHOP.x + 4.2, 7.9, SHOP.z + 0.1), 2), lam("shopC", () => ({ color: "#cfc4aa" })));
    b.add(quadUp(SHOP.x - 4, SHOP.x + 4, 7.5, 9.2, 4, 1, 0.01), lam("paveM", () => ({ map: TX.tPaving() })));
    b.add(quadUp(SHOP.x - 0.55, SHOP.x + 0.55, 8.1, 9.15, 1, 1, 0.03), lam("carpetM", () => ({ map: TX.tCarpet() })));
    const aw = lam("awning", () => ({ map: TX.tAwning(), side: THREE.DoubleSide }));
    this.awning = new THREE.Mesh(gridGeo(16, 3, (u, v) => [SHOP.x + 3.9 - 7.8 * u, 3.1 - 0.6 * v, SHOP.z - 0.9 * v] as [number, number, number], true, [1, 1]), aw); this.awning.castShadow = true; this.awnBase = (this.awning.geometry.attributes.position.array as Float32Array).slice();
    const red = lam("chairR", () => ({ color: "#b02a35" })), steel = lam("chairS", () => ({ color: "#9aa0a8" }));
    const cx = SHOP.x + 1.35, cz = SHOP.z - 0.7;
    b.add(boxGeo(V(cx - 0.3, 0.38, cz - 0.28), V(cx + 0.3, 0.5, cz + 0.28), 0), red); b.add(boxGeo(V(cx - 0.3, 0.5, cz + 0.2), V(cx + 0.3, 1.2, cz + 0.32), 0), red);
    b.add(new THREE.CylinderGeometry(0.07, 0.12, 0.38, 10).translate(cx, 0.19, cz), steel); b.add(new THREE.CylinderGeometry(0.28, 0.3, 0.05, 14).translate(cx, 0.03, cz), steel);
    b.build(L); L.add(this.awning); buildFurniture(L);
    this.poleMat = new THREE.MeshLambertMaterial({ map: rep(TX.tPole(), 1, 2) });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.5, 14).translate(0, 1.75, 0), twoTone(this.poleMat, 0.2));
    pole.position.set(SHOP.x + 0.72, 0, SHOP.z - 0.35); pole.castShadow = true; L.add(pole);
    const cap = lam("polecap", () => ({ color: "#c9a24e" }));
    L.add(box(0.14, 0.12, 0.14, cap, SHOP.x + 0.72, 2.55, SHOP.z - 0.35), box(0.14, 0.12, 0.14, cap, SHOP.x + 0.72, 0.95, SHOP.z - 0.35));
    // THE TOWER
    this.tower = new Tower({ hw: 25, h: 95, rec: 5, ov: 8, z0: -9, glassH: 83, unfinished: true, key: "tower" });
    L.add(this.tower.group);
    // the architect's model: the very same tower, scaled to fit his hand (shot 17 only), no sunshade yet
    this.model = new Tower({ hw: 25, h: 95, rec: 5, ov: 8, z0: -9, glassH: 83, unfinished: true, key: "tower" });
    this.model.group.scale.setScalar(MODEL.s); this.model.group.position.set(...MODEL.p); this.model.group.visible = false; L.add(this.model.group);
    // giant spoon beside the tower
    this.spoon = makeSpoon(-33.5, -5.5); L.add(this.spoon);
    // 60 hand mirrors for the grandstand (shot 10 only)
    const cp: [number, number, number][] = []; for (let i = 0; i < 60; i++) cp.push(crowdMirror(i));
    this.crowd3d = makeHandMirrors(cp, SPOT); L.add(this.crowd3d);
  }

  private buildVegas() {
    const Vg = this.vegas, X = VEGAS_X, b = new Batch();
    const deck = lam("deckM", () => ({ map: TX.tPaving("deckT", "#ecdcb8", "#bba983") })), coping = lam("copingM", () => ({ color: "#f4efe2" })), pool = lam("poolWall", () => ({ color: "#26c7d4" }));
    b.add(quadUp(X - 300, X + 300, -150, 8, 300, 80), deck); b.add(quadUp(X - 300, X + 300, 14, 120, 300, 50), deck);
    b.add(quadUp(X - 300, X - 6, 8, 14, 60, 2), deck); b.add(quadUp(X + 6, X + 300, 8, 14, 60, 2), deck);
    b.add(boxGeo(V(X - 6.4, 0, 7.6), V(X + 6.4, 0.18, 8), 2), coping); b.add(boxGeo(V(X - 6.4, 0, 14), V(X + 6.4, 0.18, 14.4), 2), coping);
    b.add(boxGeo(V(X - 6.4, 0, 8), V(X - 6, 0.18, 14), 2), coping); b.add(boxGeo(V(X + 6, 0, 8), V(X + 6.4, 0.18, 14), 2), coping);
    b.add(quadUp(X - 6, X + 6, 8, 14, 1, 1, -0.45), pool);
    b.build(Vg);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(12, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: rep(TX.tPool(), 3, 2), color: new THREE.Color(1.0, 1.15, 1.15) }));
    water.position.set(X, -0.12, 11); water.receiveShadow = true; Vg.add(water);
    this.hotel = new Tower({ hw: 35, h: 46, rec: 6, ov: 6, z0: -30, glassH: 46, gold: true, key: "hotel" });
    this.hotel.group.position.x = X; Vg.add(this.hotel.group);
    // tiled pool edge, animated caustics on the pool floor, bobbing inflatable ring
    this.water = water;
    this.caustic = new THREE.Mesh(new THREE.PlaneGeometry(12, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: rep(causticTex(), 4, 2), color: new THREE.Color(0.7, 1.0, 1.0), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.caustic.position.set(X, -0.1, 11); this.caustic.layers.set(NOINK); Vg.add(this.caustic);
    this.splash.g.position.set(X + 3.6, 0, 11); Vg.add(this.splash.g);
    this.ring = makeRing(); this.ring.position.set(X - 2.4, -0.1, 10.2); this.ring.scale.setScalar(1.1); Vg.add(this.ring);
    for (let k = 0; k < 24; k++) { const t = box(0.5, 0.04, 0.12, lam(k % 2 ? "tileA" : "tileB", () => ({ color: k % 2 ? "#1fb8c6" : "#f4efe2" })), X - 5.8 + (k % 12) * 1.0 + 0.5, 0.19, k < 12 ? 7.7 : 14.3, false); Vg.add(t); }
    for (const [dx, dz, c] of [[4.1, 5.4, 0], [6.6, 4.8, 1], [-4.6, 5.0, 1], [-7.4, 5.6, 0], [-9.6, 11, 1], [9.3, 11.5, 0]] as const) { const l = lounger(c); l.position.set(X + dx, 0, dz); l.rotation.y = 0.1 * dx; Vg.add(l); }
    const pm = lam("parPole", () => ({ color: "#d9d2c0" }));
    for (const [dx, dz, c] of [[8.4, 3.0, "#e0577a"], [-6.2, 6.6, "#f2c418"], [-10.5, 12, "#2e7fd0"]] as const) {
      const par = new THREE.Group(); par.position.set(X + dx, 0, dz);
      par.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 8).translate(0, 1.2, 0), pm));
      const can = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.55, 18, 1, true).translate(0, 2.55, 0), lam("par" + c, () => ({ color: c, side: THREE.DoubleSide })));
      can.castShadow = true; par.add(can);
      const fr = lam("parF" + c, () => ({ color: "#f6f1e4" }));
      for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; par.add(box(0.1, 0.16, 0.02, fr, Math.cos(a) * 1.69, 2.2, Math.sin(a) * 1.69, false)); par.children[par.children.length - 1].rotation.y = -a + Math.PI / 2; }
      par.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), pm).translateY(2.85)); Vg.add(par);
    }
    for (const [dx, dz, h] of [[-11, 2, 8], [11, 3, 9], [-16, 12, 7], [15, 12, 8.5], [-22, 4, 9], [24, 5, 7.5]] as const) { const p = makePalm(h, dx + 40); p.position.set(X + dx, 0, dz); Vg.add(p); this.palms.push(p); }
    // giant parasols (shot 16): the hero cantilever over the pool + the field that opens in a ripple
    for (const q of PARAS) {
      const hero = q === HERO_PARA, rig = makeParasol(q.R, q.y, q.c, hero ? [HERO_PARA.pole[0] - q.x, HERO_PARA.pole[1] - q.z, HERO_PARA.pole[2]] : undefined);
      rig.g.position.set(q.x, 0, q.z); rig.g.visible = false; Vg.add(rig.g); this.paras.push({ rig, q });
    }
    this.cord = makeCord(); this.cord.visible = false; Vg.add(this.cord);
    for (let i = 0; i < 6; i++) {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(90 + i * 25, 70 + (i % 3) * 25, 6), lam("hill" + i, () => ({ color: i % 2 ? "#8c6a5a" : "#a37e64" })));
      hill.position.set(X - 400 + i * 160, 30, -520 - (i % 2) * 90); Vg.add(hill);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset, extraAz = 0) {
    if (s.place === "london") { // fixed world sun from the street side: the tower face and the road are lit, its shadow falls behind it
      const r = THREE.MathUtils.degToRad(extraAz), bx = 0.3, bz = 0.55;
      return new THREE.Vector3(bx * Math.cos(r) + bz * Math.sin(r), 0.78, bz * Math.cos(r) - bx * Math.sin(r)).normalize();
    }
    let v = id === 11 ? undefined : this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad((SUN_SHOT[id]?.az ?? L.az) + extraAz), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    if (id !== 11) this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id0: number, f0: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const [id, f] = eff(id0, f0); // shot 18 renders shot 1's world at f - LOOP (the loop); only the camera is its own
    const s = SHOTS[id - 1], L = LIGHTS[s.light], env = envAt(id0, f0), vegas = s.place === "vegas";
    this.london.visible = !vegas; this.vegas.visible = vegas;
    const c = camAt(id0, f0);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L, id === 11 ? lerp(-40, 40, env.sun) : 0);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    (vegas ? ["#ffc59a", "#f2a7a2", "#9f83c2", "#5f70c4", "#3a5bb0"] : K.sky.c).forEach((h, i) => untone(h, su["c" + i].value));
    const e = (vegas ? [0, 6, 14, 26, 46] : K.sky.e).map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" || id === 11;
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(id === 11 ? "#ffe9b0" : L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z); mat.map = this.cloudMaps[s.light][i % 4];
    }
    this.birds.update(f); this.birds.g.visible = !vegas;
    for (let i = 0; i < this.clouds.length; i++) { const a = (i / 9) * Math.PI * 2 + 0.3 + f * 0.00012 * (1 + (i % 3) * 0.3), d = 620 + (i % 3) * 60; this.clouds[i].position.x = Math.cos(a) * d; this.clouds[i].position.z = Math.sin(a) * d; }
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;

    if (!vegas) {
      const dripT = id === 4 && f >= 422 ? (f - 422) / 30 : -1;
      const rock = id === 2 ? carRock(f) : { pitch: 0, y: 0 };
      this.car.group.position.x = env.carX; this.car.group.position.y = rock.y; this.car.group.rotation.z = rock.pitch; this.car.group.visible = id !== 9 && id !== 10;
      this.car.pose({ melt: env.melt, wave: env.wave, badge: env.badge, door: env.door, dripT, spin: (env.carX - CAR_X) / 0.34, phase: f * 0.22 });
      const tm = id === 10 ? smooth((f - 1158) / 14) : 0;
      this.mini.group.visible = id === 10; this.mini.pose({ melt: tm, wave: tm, badge: -1, door: 0, dripT: -1, spin: 0, phase: f * 0.3 });
      this.pan.visible = env.panOn; this.spoon.visible = id === 8 && f >= 905 && f < 963;
      (this.poleMat.map as THREE.Texture).offset.y = (f * 0.012) % 1;
      this.tower.update(f);
      this.model.group.visible = id0 === 17; if (id0 === 17) { this.model.update(f); this.model.setFins([0, 0, 0]); }
      this.trees.update(f); this.pigeons.update(f); this.traffic.update(f);
      this.flags.forEach((fl, i) => fl.wave(f, i * 2));
      { const P_ = this.awning.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P_.count; i++) { const x = this.awnBase[i * 3], z = this.awnBase[i * 3 + 2]; P_.setY(i, this.awnBase[i * 3 + 1] + 0.05 * Math.sin(x * 2.2 + f * 0.17) * (1 - (SHOP.z - z) / 0.9 * 0) * (z < SHOP.z - 0.3 ? 1 : 0.2)); } P_.needsUpdate = true; this.awning.geometry.computeVertexNormals(); }
      // held pan + 3D egg (shot 6: reporter's hands, 630-704), then pan on the pavement
      { const rx = f < 650 ? repX(f) : 10.5;
        this.heldPan.visible = id === 6 && f >= 630 && f < 704;
        this.heldPan.position.set(rx - 0.62, 0.78 + 0.03 * Math.sin(f * 0.3), -4.85); this.heldPan.rotation.set(0.9, 0.35, 0.12 * Math.sin(f * 0.2)); this.heldPan.scale.setScalar(1.35);
        const ct = (f - 650) / 14, land = smooth((f - 672) / 14);
        this.heldEgg.crack(f >= 650 && f < 690 ? Math.min(1, ct) : -1); this.heldEgg.g.position.set(0, 0.022 + 0.0, 0);
        this.heldEgg.showSplit(f >= 664); this.heldEgg.set(f >= 704 ? 1 : 0, f >= 664 ? 0.3 + 0.7 * land : 0.01);
        this.egg.set(env.fried, 1); this.egg.showSplit(env.panOn); }
      this.pan.visible = env.panOn;
      this.crowd3d.visible = id === 10;
      this.tower.setFins(env.fins);
      const hot = env.beam * env.hot;
      // close-up safety: strip glow / haze fade down when the lens is on or near the strip (keeps bonnet, badge, mirror legible)
      const dx = Math.max(env.stripX - 10 - cam.position.x, 0, cam.position.x - env.stripX - 10), dz = Math.max(-6 - cam.position.z, 0, cam.position.z + 0.5), dd = Math.hypot(dx, dz, Math.max(0, cam.position.y - 0.0));
      const close = smooth((dd - 2) / 9), capK = 0.25 + 0.75 * close;
      this.glow.forEach((m, i) => { m.visible = env.beam > 0.01; m.position.x = env.stripX; (m.material as THREE.MeshBasicMaterial).color.setRGB(...C3(i ? [0.8, 0.4, 0.14] : [2.0, 1.55, 0.8], hot * capK)); });
      this.spillM.visible = env.spill > 0.01; (this.spillM.material as THREE.MeshBasicMaterial).color.setRGB(0.9 * env.spill, 0.5 * env.spill, 0.18 * env.spill);
      const tr: RayDef[] = [];
      for (let i = 0; i < 12 && env.beam > 0.01; i++) {
        const x = -20 + i * (40 / 11), y = 42 + 36 * hsh(i, 2), z = towerFaceZ(x, y);
        const wide: [number, number, number] = [x * 0.8 + env.stripX * 0.2 + (hsh(i, 4) - 0.5) * 22, 0.05, -3.25 + (hsh(i, 6) - 0.5) * 16];
        const tight: [number, number, number] = [env.stripX + (i - 5.5) * 1.3, 0.05, -3.25 + ((i % 3) - 1) * 1.1];
        const k = smooth(env.conv);
        tr.push({ a: [x, y, z + 0.05], b: [lerp(wide[0], tight[0], k), 0.05, lerp(wide[2], tight[2], k)], wa: 3.2, wb: lerp(2.4, 0.9, k), k: env.beam * (id === 13 ? 0.35 : 1) * (id === 1 ? 0.07 : 0.11 + 0.06 * hsh(i, 8)) });
      }
      this.tBeam.set(tr);
      this.tMid.set(tr.map((r) => ({ ...r, wa: r.wa * 0.5, wb: r.wb * 0.5, k: r.k * 3.4 }))); this.tCore.set(tr.map((r) => ({ ...r, wa: r.wa * 0.18, wb: r.wb * 0.2, k: r.k * 6 })));
      this.tMid.mesh.visible = this.tCore.mesh.visible = env.beam > 0.01;
      const scorchAmt = id === 1 ? 0.55 : id === 2 ? 0 : id === 3 ? 0.4 * env.beam : id >= 13 ? 1 : id >= 5 ? 1 : 0.5 + 0.5 * smooth((f - 400) / 100);
      this.beamFx.update(f, env.beam * (id === 13 ? 0.4 : 1), env.hot * capK, env.stripX, scorchAmt, tr, close);
      this.kidRay.mesh.visible = id === 9; this.crowdRays.mesh.visible = id === 10; this.spotGlow.visible = id === 10;
      if (id === 9) { const sp = spotAt(f); this.kidRay.set([{ a: [KID_X + 0.45, 1.75, KID_WALL_Z + 4.6], b: [sp[0], sp[1], KID_WALL_Z + 0.05], wa: 0.06, wb: 0.5, k: 0.45 }]); }
      if (id === 10) {
        const kc = smooth((f - 1141) / 10), rays: RayDef[] = [];
        for (let i = 0; i < 60; i++) {
          const a = crowdMirror(i), sc2: [number, number, number] = [SPOT[0] + (hsh(i, 1) - 0.5) * 34, 0.5 + hsh(i, 2) * 4, SPOT[2] + (hsh(i, 3) - 0.4) * 22];
          rays.push({ a, b: [lerp(sc2[0], SPOT[0], kc), lerp(sc2[1], 0.5, kc), lerp(sc2[2], SPOT[2], kc)], wa: 0.06, wb: 0.06, k: 0.32 });
        }
        this.crowdRays.set(rays);
        const hotC = smooth((f - 1152) / 20); (this.spotGlow.material as THREE.MeshBasicMaterial).color.setRGB(2.8 * hotC, 2.2 * hotC, 1.2 * hotC);
      }
    } else {
      const vr: RayDef[] = [];
      for (let i = 0; i < 10; i++) {
        const x = -26 + i * (52 / 9), y = 14 + 26 * hsh(i, 12), z = towerFaceZ(x, y, 35, 6, 6, 46, -30);
        vr.push({ a: [VEGAS_X + x, y, z + 0.05], b: [VEGAS_X + 4.1 + (i - 2.5) * 0.6, 0.4, 5.2 + ((i % 3) - 1) * 0.6], wa: 3.2, wb: 1.0, k: 0.2 + 0.06 * hsh(i, 3) });
      }
      const ab = id === 16 ? smooth((f - 1872) / 18) : 0; // the parasols soak the shafts up: they now end on the canopies
      if (ab > 0) for (const r of vr) { const h = lerp(0.4, 8.8, ab), t = (r.a[1] - h) / (r.a[1] - r.b[1]); r.b = [r.a[0] + (r.b[0] - r.a[0]) * t, h, r.a[2] + (r.b[2] - r.a[2]) * t]; r.k *= 1 - 0.3 * ab; }
      this.vBeam.set(vr); this.vMid.set(vr.map((r) => ({ ...r, wa: r.wa * 0.5, wb: r.wb * 0.5, k: r.k * 2.6 }))); this.vCore.set(vr.map((r) => ({ ...r, wa: r.wa * 0.18, wb: r.wb * 0.2, k: r.k * 4 })));
      const mk = id === 16 ? 1 - 0.95 * Math.max(ab, smooth((f - 1860) / 6)) : 1; // dust motes fade as the canopy opens (no blurred discs over it)
      this.vBeamFx.update(f, mk, mk, VEGAS_X + 3.8, 0, vr);
      if (id === 16) this.splash.update(f >= 1815 && f < 1838 ? (f - 1815) / 16 : -1, 0.55, false); else this.splash.update(f >= 1796 ? (f - 1796) / 18 : -1);
      { const gk = 1 - 0.85 * ab; (this.vGlow.material as THREE.MeshBasicMaterial).color.setRGB(2.6 * gk, 1.8 * gk, 0.8 * gk); (this.vGlow2.material as THREE.MeshBasicMaterial).color.setRGB(1.4 * gk, 0.7 * gk, 0.25 * gk); }
      for (const { rig, q } of this.paras) {
        const vis = id === 16 && (q === HERO_PARA || f >= q.t0);
        rig.g.visible = vis; if (!vis) continue;
        const o = Math.min(1.3, paraOpen(q, f)), sr = 0.05 + 0.95 * o, sy = o <= 1 ? 1 + 1.2 * (1 - o) : 1 - 0.8 * (o - 1);
        rig.top.scale.set(sr, sy, sr);
        if (q === HOT_PARA) { const h = hotAt(f); rig.mat.color.setRGB(1 - 0.5 * h, 1 - 0.62 * h, 1 - 0.68 * h); }
      }
      this.cord.visible = id === 16 && f >= 1855 && f < 1884;
      if (this.cord.visible) { const dy = workerDy(f); setCord(this.cord, new THREE.Vector3(...HERO_PARA.pole), new THREE.Vector3(WORKER_X + 0.34, 2.0 + dy, WORKER_Z + 0.05)); }
      (this.water.material as THREE.MeshBasicMaterial).map!.offset.set((f * 0.004) % 1, (f * 0.003) % 1); (this.caustic.material as THREE.MeshBasicMaterial).map!.offset.set((f * 0.006) % 1, (f * 0.004) % 1);
      this.ring.position.y = -0.04 + 0.03 * Math.sin(f * 0.11); this.ring.rotation.z = 0.05 * Math.sin(f * 0.09); this.ring.position.x = VEGAS_X - 2.4 + 0.25 * Math.sin(f * 0.03);
      for (const p of this.palms) { const fr = p.userData.fronds as { m: THREE.Object3D; ry: number }[] | undefined; fr?.forEach((o, i) => { o.m.rotation.x = -Math.PI / 2 + 0.2 + 0.07 * Math.sin(f * 0.08 + i + p.position.x); }); }
      this.vGlow.visible = true;
    }
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, f, env, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set((p.mirror ? -sc2 : sc2) * (p.sx ?? 1), sc2 * (p.sy ?? 1), sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (p.key.startsWith("splash")) continue; // replaced by the 3D splash crown (props/set.ts)
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft, !!p.add, p.hdr ?? 1);
      e2.mesh.visible = true; e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    return focus;
  }
}
void ctex;
