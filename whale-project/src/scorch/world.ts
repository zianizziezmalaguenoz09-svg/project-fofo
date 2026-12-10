// "The Day It Rained Whale": the whole film's places as one three.js scene. BEACH (origin: ocean, dunes, whale, crates, trucks, TV camera,
// chalkboard, gulls, explosion, inland PARKING LOT at z 245 + Florence), WOODS (x 3000), DEALERSHIP (x 4000), 2020 PARK (x 5000).
// update(id, f, camera, scene) poses everything for frame f (pure function of f; the camera comes from story.ts camAt(id, f)).
// The set/light is chosen from the camera's x position (placeAt). World state timelines live in props/state.ts; explosion in props/blast.ts.
import * as THREE from "three";
import { getInputProps } from "remotion";
import { Batch, V, setSight } from "./build";
import { rep, cloudHD } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import * as TX from "./textures";
import { camAt, envAt, eff } from "./story";
import { Terrain, Ocean, Grass, buildDriftwood, buildHeadland, buildTown } from "./props/beach";
import { WhaleRig } from "./props/whale";
import { Crates, Fuse, Trucks, FilmCamera, MicStand, Chalkboard } from "./props/gear";
import { Lot } from "./props/lot";
import { Woods, Dealer, Park } from "./props/sets";
import { Flock, Gull, makeFeather, parkPose } from "./props/gulls";
import { BlastFx } from "./props/blastfx";
import { BLAST_F, TV_P, WOODS_X, DEAL_X, PARK_X, GULL_N, PARK_GULLS, sandY, placeAt, lightFor, whaleAt, cratesAt, fuseSpark, plungerAt, chalkAt, chalkVisible, filmSpin, filmVisible, truckAt, carCrushAt, carBounceAt, winkAt, mascotBob, gullAt, featherAt, Place } from "./props/state";

const castOn = () => (getInputProps() as { world?: { cast?: boolean } }).world?.cast !== false;
/** world-fixed sun direction (toward the sun) per place */
export const SUN_DIR: Record<Place, THREE.Vector3> = {
  beach: new THREE.Vector3(0.42, 0.8, 0.4).normalize(), woods: new THREE.Vector3(-0.35, 0.8, -0.4).normalize(),
  dealer: new THREE.Vector3(0.3, 0.85, -0.4).normalize(), park: new THREE.Vector3(0.55, 0.2, -0.7).normalize(),
};
const PLACE_X: Record<Place, number> = { beach: 0, woods: WOODS_X, dealer: DEAL_X, park: PARK_X };

export class World {
  root = new THREE.Group();
  private pool = new Pool(); private actors: Actor[] = []; private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>; private clouds: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  // places
  private beach = new THREE.Group(); private woodsG = new THREE.Group(); private dealerG = new THREE.Group(); private parkG = new THREE.Group();
  private terrain!: Terrain; private ocean!: Ocean; private grass!: Grass; private whale!: WhaleRig; private crates!: Crates; private fuse!: Fuse; private trucks!: Trucks; private film!: FilmCamera; private chalk!: Chalkboard; private lot!: Lot;
  private woods!: Woods; private dealer!: Dealer; private park!: Park; private flock!: Flock; private parkGulls: Gull[] = []; private feather!: THREE.Group; private blast!: BlastFx; private mic!: MicStand; private lhGlow?: THREE.Mesh;

  constructor() {
    const R = this.root; setSight([]);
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
    for (let i = 0; i < 11; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 240 + (i % 4) * 60; m.scale.set(w, w / 2, 1); m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    R.add(this.beach, this.woodsG, this.dealerG, this.parkG);
    this.buildBeach(); this.buildOthers();
  }

  private buildBeach() {
    const B = this.beach;
    this.terrain = new Terrain(); B.add(this.terrain.mesh);
    this.ocean = new Ocean(); B.add(this.ocean.g);
    this.grass = new Grass(); B.add(this.grass.mesh);
    buildDriftwood(B); buildHeadland(B); buildTown(B);
    this.whale = new WhaleRig(); B.add(this.whale.g);
    this.crates = new Crates(); B.add(this.crates.g);
    this.fuse = new Fuse(); B.add(this.fuse.g);
    this.trucks = new Trucks(); B.add(this.trucks.g);
    this.film = new FilmCamera(); this.film.g.position.set(TV_P[0], sandY(TV_P[0], TV_P[2]), TV_P[2]); this.film.g.rotation.y = Math.atan2(-TV_P[0], -TV_P[2]) ; B.add(this.film.g);
    this.mic = new MicStand(); this.mic.g.position.set(TV_P[0] - 2.4, sandY(TV_P[0], TV_P[2]), TV_P[2] + 0.6); B.add(this.mic.g);
    this.chalk = new Chalkboard(); B.add(this.chalk.g);
    this.lot = new Lot(); B.add(this.lot.g);
    this.flock = new Flock(GULL_N); B.add(this.flock.g);
    this.feather = makeFeather(); this.feather.visible = false; this.feather.scale.setScalar(1.8); B.add(this.feather);
    this.blast = new BlastFx(); B.add(this.blast.g);
  }
  private buildOthers() {
    this.woods = new Woods(); this.woodsG.add(this.woods.g);
    this.dealer = new Dealer(); this.dealerG.add(this.dealer.g);
    this.park = new Park(); this.parkG.add(this.park.g);
    PARK_GULLS.forEach(() => { const g = new Gull(); this.parkGulls.push(g); this.parkG.add(g.g); });
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id0: number, f0: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const [id, f] = eff(id0, f0);
    const env = envAt(id0, f0), c0 = camAt(id0, f0), ov = (getInputProps() as { world?: { cam?: number[] } }).world?.cam, c = ov ? { ...c0, pos: [ov[0], ov[1], ov[2]] as [number, number, number], look: [ov[3], ov[4], ov[5]] as [number, number, number], fov: ov[6] ?? 50, roll: 0 } : c0; // QA: input prop world.cam = [x,y,z,lx,ly,lz,fov] overrides the camera
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const place = placeAt(c.pos[0]), light = lightFor(place), L = LIGHTS[light], K = LOOK[light];
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    this.beach.visible = place === "beach"; this.woodsG.visible = place === "woods"; this.dealerG.visible = place === "dealer"; this.parkG.visible = place === "park";
    // ---- light
    const sunDir = SUN_DIR[place];
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 110);
    if (light === "golden") Rr = Math.max(Rr, 30);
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
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear * 2.5; this.fog.far = L.fogFar * 3.6;
    scene.fog = this.fog; scene.background = null;
    const showSun = light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial, a = (i / 11) * Math.PI * 2 + 0.3 + f * 0.00014 * (1 + (i % 3) * 0.3), d = 700 + (i % 3) * 70;
      m.position.set(cam.position.x + Math.cos(a) * d, 130 + (i % 4) * 45, cam.position.z + Math.sin(a) * d);
      m.lookAt(cam.position.x, m.position.y, cam.position.z); mat.map = this.cloudMaps[light][i % 4];
    }
    // ---- places
    if (place === "beach") this.updateBeach(f, cam);
    else if (place === "woods") this.woods.update(f);
    else if (place === "dealer") { this.dealer.update(f); this.dealer.mascot.set(f, winkAt(f), mascotBob(f)); }
    else { this.park.update(f); this.parkGulls.forEach((g, i) => g.set(parkPose(i, f))); }
    void PLACE_X; void Batch; void rep;
    // ---- characters (cards) from cast.ts
    if (castOn()) this.drawCast(id, f, env, cam, L);
    return focus;
  }

  private updateBeach(f: number, cam: THREE.PerspectiveCamera) {
    void cam;
    this.terrain.setCrater(f >= BLAST_F && f < 1860);
    this.ocean.update(f); this.grass.update(f, cam.position);
    this.whale.pose(whaleAt(f), f);
    this.crates.set(cratesAt(f)); this.fuse.set(fuseSpark(f), f, plungerAt(f));
    for (let i = 0; i < 3; i++) this.trucks.pose(i, truckAt(i, f), f);
    this.film.g.visible = filmVisible(f); this.film.pose(filmSpin(f)); this.mic.g.visible = filmVisible(f);
    this.chalk.g.visible = chalkVisible(f); if (this.chalk.g.visible) this.chalk.set(chalkAt(f));
    this.flock.gulls.forEach((g, i) => { g.set(gullAt(i, f)); g.setInk(g.g.position.distanceTo(cam.position) < 35); });
    const ft = featherAt(f); this.feather.visible = !!ft; if (ft) { this.feather.position.set(...ft.pos); this.feather.rotation.set(...ft.rot); }
    this.lot.newCar.setCrush(carCrushAt(f), carBounceAt(f));
    this.blast.update(f, cam);
  }

  private drawCast(id: number, f: number, env: ReturnType<typeof envAt>, cam: THREE.PerspectiveCamera, L: (typeof LIGHTS)["day"]) {
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, f, env, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = L.sunCol === LIGHTS.golden.sunCol ? "#ffcf9e" : "#ffffff";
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
  }
}
