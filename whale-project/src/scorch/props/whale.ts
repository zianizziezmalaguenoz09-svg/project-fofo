// The 45 ft sperm whale: parametric body (blocky head = 1/3 of the length, narrow lower jaw with teeth, flukes), wrinkled skin
// (own albedo + normal map), plus a CRATER variant (blasted open on the landward side, charred, ribs + blubber exposed). WhaleRig.pose() moves it.
// LOOK FIX (v2): the old skin went through shade.ts twoTone, whose shade side is a flat uShadeCol (0.3,0.29,0.36 = purple) x a
// very dark texture, and with the sun behind/side the whole visible flank was in "shade" => a flat purple silhouette with no form,
// no gloss, no occlusion (read as translucent). WHALE_SHADE below is a dedicated solid-form shader: sun side vs modelled shade side,
// sand-contact AO, dark belly, wet specular + sky fresnel rim, normal-mapped wrinkles.
import * as THREE from "three";
import { lam } from "../build";
import { NOINK } from "../ink";
import { TONE, LFB } from "../shade";
import { ctex } from "../paint";
import { normalTex } from "./tex";
import { L, P, mesh, merge } from "./util";
import { WHALE, WhaleState, hsh, sm, clamp01, smooth, sandY, craterDrop } from "./state";

/** shared uniforms of the solid-form shader: y of the whale's ground contact (world) */
export const SOLID_U = { uGY: { value: 0 }, uWet: { value: 1 } };
const SOLID_DECL = "#include <common>\nuniform vec3 uLitCol; uniform vec3 uShadeCol; uniform vec3 uShadeLift; uniform float uGY; uniform float uWet;\nvarying float vWY; varying vec3 vWN; varying vec3 vOP;\n"
  + `float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 sPerturb( vec3 sp, vec3 sn, vec2 dH ) { vec3 sx = dFdx( sp ), sy = dFdy( sp ); vec3 R1 = cross( sy, sn ), R2 = cross( sn, sx ); float det = dot( sx, R1 ); det *= ( float( gl_FrontFacing ) * 2.0 - 1.0 ); vec3 g = sign( det ) * ( dH.x * R1 + dH.y * R2 ); return normalize( abs( det ) * sn - g ); }
`;
/** kind 0 = whale skin (grey, wet, wrinkled); kind 1 = blubber (marbled pink fat, wet) */
const solid = (m: THREE.MeshPhongMaterial, kind: 0 | 1) => {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uLitCol: TONE.uLitCol, uShadeCol: TONE.uShadeCol, uShadeLift: TONE.uShadeLift, uGY: SOLID_U.uGY, uWet: SOLID_U.uWet });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vWY; varying vec3 vWN; varying vec3 vOP;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        { vec4 wp = modelMatrix * vec4( transformed, 1.0 );
          #ifdef USE_INSTANCING
          wp = modelMatrix * instanceMatrix * vec4( transformed, 1.0 );
          #endif
          vWY = wp.y; vOP = transformed; }`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        { vec3 wn = objectNormal;
          #ifdef USE_INSTANCING
          wn = mat3( instanceMatrix ) * wn;
          #endif
          vWN = normalize( mat3( modelMatrix ) * wn ); }`);
    const bump = kind === 1 ? `
      { vec3 q = vOP * 3.2; float hh = vn( q ) * 0.6 + vn( q * 2.7 ) * 0.3 + vn( q * 7.0 ) * 0.1;
        normal = sPerturb( - vViewPosition, normal, vec2( dFdx( hh ), dFdy( hh ) ) * 0.9 ); }` : "";
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", SOLID_DECL)
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>" + bump)
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;
  vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  vec3 N = geometryNormal, V = geometryViewDir;
  float ndl = dot( N, sunV ), up = dot( N, upV ), nv = clamp( dot( N, V ), 0.0, 1.0 );
  float term = sunVis * smoothstep( -0.06, 0.34, ndl );
  vec3 skyC = vec3( 0.46, 0.56, 0.80 ), sandC = vec3( 0.66, 0.52, 0.38 );
  float h = max( vWY - uGY, 0.0 );
  float contact = smoothstep( 0.0, 1.15, h );                               // sand-contact occlusion
  float belly = smoothstep( -0.85, 0.15, vWN.y );                           // darker underneath
  float ao = mix( 0.30, 1.0, contact ) * mix( 0.5, 1.0, belly );
  vec3 amb = mix( sandC * 0.5, skyC, 0.5 + 0.5 * up );
  vec3 litC = uLitCol * ( 0.66 + 0.34 * max( ndl, 0.0 ) );
  vec3 shdC = uShadeCol * 1.55 * ( 0.52 + 0.48 * ( 0.5 + 0.5 * up ) ) * ( 0.7 + 0.3 * clamp( 0.5 + 0.5 * ndl, 0.0, 1.0 ) ) + uShadeLift * 0.6;
  vec3 alb = diffuseColor.rgb;
  reflectedLight.directDiffuse = alb * ( mix( shdC + amb * 0.22, litC + amb * 0.08, term ) ) * ao;
  reflectedLight.indirectDiffuse = vec3( 0.0 );
  float fr = pow( 1.0 - nv, 3.0 );
  vec3 rimC = mix( skyC * 0.6, vec3( 1.0, 0.93, 0.82 ), term );
  reflectedLight.directSpecular *= uWet * ( 0.35 + 0.65 * ao );
  reflectedLight.directSpecular += uWet * rimC * fr * ( 0.16 + 0.28 * ( 0.5 + 0.5 * up ) ) * ( 0.3 + 0.7 * contact );
}
#endif`);
  };
  m.customProgramCacheKey = () => "solid1_" + kind;
  return m;
};
export const solidSkin = (p: THREE.MeshPhongMaterialParameters) => solid(new THREE.MeshPhongMaterial(p), 0);
export const solidBlubber = (p: THREE.MeshPhongMaterialParameters) => solid(new THREE.MeshPhongMaterial(p), 1);

// ---- skin textures: albedo + normal map from ONE tileable height field (512 px; u runs along the body, v around)
const SS = 512;
const sn2 = (x: number, y: number, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 17.3) * 43758.5453; return v - Math.floor(v); };
const tn = (x: number, y: number, px: number, py: number, s = 0) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const c = (a: number, b: number) => sn2((((xi + a) % px) + px) % px, (((yi + b) % py) + py) % py, s); return (c(0, 0) * (1 - u) + c(1, 0) * u) * (1 - v) + (c(0, 1) * (1 - u) + c(1, 1) * u) * v; };
const skinH = (x: number, y: number) => {
  const w = tn(x / 64, y / 64, 8, 8, 3) * 34 - 17, w2 = tn(x / 128, y / 128, 4, 4, 5) * 40 - 20;
  const lon = Math.abs(2 * tn(x / 128 + w2 / 128, (y + w) / 16, 4, 32, 7) - 1);       // long furrows along the body (valleys at 0)
  const lon2 = Math.abs(2 * tn(x / 64, (y + w * 0.6) / 8, 8, 64, 8) - 1);              // finer furrows
  const cro = Math.abs(2 * tn(x / 32, (y + w) / 64, 16, 8, 9) - 1);                     // cross wrinkles
  const pit = tn(x / 4, y / 4, 128, 128, 11);
  return 0.4 * Math.pow(lon, 0.65) + 0.22 * Math.pow(lon2, 0.8) + 0.2 * Math.pow(cro, 0.9) + 0.12 * pit + 0.06 * tn(x / 16, y / 16, 32, 32, 13);
};
const skinColTex = () => ctex("w_skin2", SS, SS, (g, r) => {
  const im = g.createImageData(SS, SS);
  for (let y = 0; y < SS; y++) for (let x = 0; x < SS; x++) {
    const h = skinH(x, y), blot = tn(x / 128, y / 128, 4, 4, 21), bleach = tn(x / 64, y / 64, 8, 8, 22);
    const k = Math.min(1, Math.max(0, (h - 0.12) / 0.6));                              // 0 = furrow floor, 1 = ridge top
    const lum = 0.34 + 0.62 * k * k * (3 - 2 * k) + (blot - 0.5) * 0.35 + Math.max(0, bleach - 0.62) * 0.9;
    const i = (y * SS + x) * 4;
    im.data[i] = Math.round(Math.min(255, (88 + 92 * lum) * 1.0)); im.data[i + 1] = Math.round(Math.min(255, 80 + 88 * lum)); im.data[i + 2] = Math.round(Math.min(255, 84 + 90 * lum)); im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  // pale scars (sucker / tooth rake marks), wrapped
  g.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    const x0 = r() * SS, y0 = r() * SS, len = 20 + r() * 90, a = (r() - 0.5) * 0.9;
    g.strokeStyle = `rgba(206,196,190,${0.18 + 0.3 * r()})`; g.lineWidth = 0.8 + 1.6 * r();
    for (const dx of [-SS, 0, SS]) for (const dy of [-SS, 0, SS]) { g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.lineTo(x0 + dx + Math.cos(a) * len, y0 + dy + Math.sin(a) * len); g.stroke(); }
  }
});
const skinNrmTex = () => normalTex("w_skin2N", SS, 5.5, skinH);
const HL = WHALE.len, X0 = -HL / 2;
type K = [number, number][];
const prof = (k: K) => (t: number) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const u = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); const s = u * u * (3 - 2 * u); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * s; } return k[k.length - 1][1]; };
const Wt = prof([[0, 0.14], [0.06, 0.3], [0.15, 0.75], [0.3, 1.3], [0.5, 1.55], [0.64, 1.62], [0.85, 1.58], [0.96, 1.4], [1, 1.2]]);
const Wb = prof([[0, 0.12], [0.06, 0.26], [0.15, 0.7], [0.3, 1.15], [0.5, 1.25], [0.64, 1.0], [0.82, 0.78], [0.96, 0.62], [1, 0.5]]);
const Ht = prof([[0, 0.18], [0.06, 0.36], [0.15, 0.85], [0.3, 1.38], [0.5, 1.58], [0.64, 1.66], [0.85, 1.76], [0.96, 1.68], [1, 1.45]]);
const Hb = prof([[0, 0.14], [0.06, 0.28], [0.15, 0.7], [0.3, 1.15], [0.5, 1.28], [0.64, 1.18], [0.82, 0.98], [0.96, 0.82], [1, 0.7]]);
const BELLY = 0.12;
const yAxis = (t: number) => Hb(t) + BELLY;
const bendZ = (t: number) => 1.3 * (1 - sm(0, 0.55, t)) ** 2 - 0.0;
const gashW = (t: number, a: number) => { const dt = (t - 0.525) / 0.075, da = (Math.atan2(Math.sin(a - 2.39), Math.cos(a - 2.39))) / 0.85; const rag = 1 + 0.22 * Math.sin(a * 7 + t * 61) * Math.sin(a * 3 - t * 37 + 1); return Math.exp(-(dt * dt + da * da) * 1.1 * rag); };

const bodyGeo = (crater: boolean) => {
  const N = 84, M = 40, pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N; let cap = 1;
    if (t < 0.012) cap = Math.sqrt(Math.max(0, 1 - ((0.012 - t) / 0.012) ** 2)); else if (t > 0.968) cap = Math.sqrt(Math.max(0, 1 - ((t - 0.968) / 0.032) ** 2));
    for (let k = 0; k <= M; k++) {
      const a = (k / M) * 6.2832, c = Math.cos(a), s = Math.sin(a), top = s >= 0, n = top ? 2.5 : 3.2;
      const cx = Math.sign(c) * Math.abs(c) ** (2 / n), sy = Math.sign(s) * Math.abs(s) ** (2 / n);
      let w = (top ? Wt(t) : Wb(t)), h = top ? Ht(t) : Hb(t);
      if (top) h += 0.26 * Math.exp(-(((t - 0.31) / 0.035) ** 2)) + 0.12 * Math.exp(-(((t - 0.25) / 0.03) ** 2)); // dorsal hump
      const wr = 1 + 0.02 * Math.sin(t * 92 + a * 3) * (1 - 0.6 * sm(0.55, 0.9, t)) + 0.012 * Math.sin(t * 37 - a * 5);
      let x = cx * w * wr * cap, y = sy * h * wr * cap, flesh = 0, soot = 0, wnd = 0, deep = 0;
      if (crater) {
        const g = gashW(t, a), rim = Math.exp(-(((g - 0.42) / 0.14) ** 2));
        const pull = clamp01((g - 0.1) / 0.6); x *= 1 - 0.42 * smooth(pull); y *= 1 - 0.42 * smooth(pull);
        const lump = 1 + 0.12 * rim + 0.04 * Math.sin(a * 11 + t * 50) * g; x *= lump; y *= lump;
        flesh = smooth((g - 0.28) / 0.1); soot = clamp01(0.95 * smooth((g - 0.08) / 0.12) * (1 - smooth((g - 0.3) / 0.1)) + 0.25 * Math.exp(-(((t - 0.525) / 0.16) ** 2) - ((Math.atan2(Math.sin(a - 2.34), Math.cos(a - 2.34)) / 1.2) ** 2)));
        wnd = clamp01((g - 0.28) / 0.1); deep = smooth((g - 0.55) / 0.15);
      }
      pos.push(X0 + t * HL, yAxis(t) + y, x + bendZ(t)); uv.push(t * 3.6, k / M);
      const sc = 1 - 0.9 * soot * (crater ? 1 : 0), fl = flesh;
      // pink blubber lip first, maroon meat deeper in
      const pr = 3.6 * (1 - deep) + 2.5 * deep, pg = 2.1 * (1 - deep) + 0.32 * deep, pb = 1.8 * (1 - deep) + 0.3 * deep;
      col.push(sc * (1 - fl) + pr * fl, sc * (1 - fl) + pg * fl, sc * (1 - fl) + pb * fl);
    }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = i * (M + 1) + k, b = a + 1, c = a + M + 2, d = a + M + 1; idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const nr = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i <= N; i++) { const a = i * (M + 1), b = a + M; const nx = nr.getX(a) + nr.getX(b), ny = nr.getY(a) + nr.getY(b), nz = nr.getZ(a) + nr.getZ(b), l = Math.hypot(nx, ny, nz) || 1; nr.setXYZ(a, nx / l, ny / l, nz / l); nr.setXYZ(b, nx / l, ny / l, nz / l); }
  return g;
};

const flukeGeo = () => {
  const sh = new THREE.Shape(); sh.moveTo(0, 0);
  sh.bezierCurveTo(-0.4, 0.5, -1.3, 1.1, -1.9, 2.3); sh.bezierCurveTo(-1.5, 2.25, -1.0, 2.1, -0.55, 1.4); sh.lineTo(-0.28, 0.3); // right lobe sweeping back
  sh.lineTo(-0.28, 0.0); sh.lineTo(-0.28, -0.3); sh.lineTo(-0.55, -1.4); sh.bezierCurveTo(-1.0, -2.1, -1.5, -2.25, -1.9, -2.3); sh.bezierCurveTo(-1.3, -1.1, -0.4, -0.5, 0, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 2, curveSegments: 10 });
  g.rotateX(-Math.PI / 2); return g;
};

export class WhaleRig {
  g = new THREE.Group(); private body: THREE.Mesh; private crater: THREE.Group; private intact: THREE.Group; private inner = new THREE.Group();
  constructor() {
    const skinP = { map: skinColTex(), normalMap: skinNrmTex(), normalScale: new THREE.Vector2(1, 1), specular: new THREE.Color("#fff1e4"), shininess: 46 };
    const skin = solidSkin({ ...skinP, vertexColors: true, color: "#ffeadf" });
    const bodyI = new THREE.Mesh(bodyGeo(false), skin), bodyC = new THREE.Mesh(bodyGeo(true), skin);
    for (const b of [bodyI, bodyC]) { b.castShadow = true; b.receiveShadow = true; }
    this.body = bodyI;
    this.intact = new THREE.Group(); this.crater = new THREE.Group();
    this.intact.add(bodyI); this.crater.add(bodyC);
    const common = new THREE.Group(); this.inner.add(common);
    const pale = L("#d9d4c4", {}, "wtooth"), dark = L("#1a1c22", {}, "weye"), white = L("#f3f0e6", {}, "weyew"), jawM = solidSkin({ ...skinP, color: "#e9d3c8" });
    // lower jaw
    const jaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 3.6, 6, 14).rotateZ(Math.PI / 2), jawM); jaw.scale.set(1, 0.75, 1.0); jaw.position.set(X0 + HL * 0.845, yAxis(0.9) - Hb(0.9) * 0.58, bendZ(0.9)); jaw.castShadow = true; common.add(jaw);
    // teeth along the jaw
    for (let k = 0; k < 16; k++) for (const sd of [-1, 1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 6), pale); t.position.set(X0 + HL * 0.74 + k * 0.145, jaw.position.y + 0.21, sd * 0.19 + bendZ(0.9)); common.add(t); }
    // mouth line (dark tube) both sides along the head
    for (const sd of [-1, 1]) { const pts: THREE.Vector3[] = []; for (let k = 0; k <= 14; k++) { const t = 0.7 + 0.27 * k / 14; pts.push(new THREE.Vector3(X0 + t * HL, yAxis(t) - Hb(t) * 0.5 + 0.1 * Math.sin(k * 0.45) + 0.15, sd * (Wb(t) * 0.5 + 0.5 * Wt(t) * 0.55) * 0.97 + bendZ(t))); } const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.05, 5), dark); common.add(tube); }
    // eyes
    for (const sd of [-1, 1]) { const ex = X0 + 0.83 * HL, ey = yAxis(0.83) - Hb(0.83) * 0.35 + 0.1, ez = sd * (Wt(0.83) * 0.82); const o = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), white); o.position.set(ex, ey, ez); const p = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), dark); p.position.set(ex + 0.04, ey - 0.01, ez + sd * 0.1); common.add(o, p); const brow = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 5, 14, Math.PI), dark); brow.position.set(ex, ey + 0.02, ez + sd * 0.04); brow.rotation.set(0, sd * Math.PI / 2, 0); common.add(brow); }
    // blowhole + flipper + flukes
    const bh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6), dark); bh.scale.set(1.4, 0.18, 0.5); bh.position.set(X0 + 0.93 * HL, yAxis(0.93) + Ht(0.93) * 0.985, -0.4); common.add(bh);
    for (const sd of [-1, 1]) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), jawM); fl.scale.set(1.9, 0.22, 0.85); fl.position.set(X0 + 0.64 * HL, 0.45, sd * (Wb(0.64) + 0.5) + bendZ(0.64)); fl.rotation.set(sd * 0.25, sd * 0.35, 0); fl.castShadow = true; common.add(fl); }
    const fk = new THREE.Mesh(flukeGeo(), jawM); fk.position.set(X0 - 0.35, 0.18, bendZ(0) + 0.3); fk.rotation.y = 0.15; fk.rotation.x = 0.03; fk.castShadow = true; common.add(fk);
    // crater-only: ribs + blubber lumps + exposed meat
    const bone = L("#efe6cf", {}, "wbone"), fat = lam("w_fat", () => ({ color: "#f1c9bd" })), meat = lam("w_meat", () => ({ color: "#c2433f" }));
    for (let r = 0; r < 6; r++) { const t = 0.44 + r * 0.045, x = X0 + t * HL, rr = 0.9 + 0.35 * Math.sin(r * 0.5); const rib = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.075, 6, 16, Math.PI * 0.8), bone); rib.position.set(x, yAxis(t) + 0.1, bendZ(t) + 0.05); rib.rotation.set(0, Math.PI / 2, 0.15 - r * 0.05); rib.rotation.z = 0.5; rib.castShadow = true; this.crater.add(rib); }
    // hanging torn blubber strips along the lower lip of the wound + a few bits on the sand (no separate disc: the wound is cut into the body mesh)
    const gx = X0 + 0.525 * HL, gy = yAxis(0.525) + 0.75;
    for (let r = 0; r < 6; r++) { const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.07 + 0.05 * hsh(r, 15), 0.5 + 0.5 * hsh(r, 16), 4, 8), r % 3 === 2 ? meat : fat); st.position.set(gx - 0.9 + 1.8 * r / 5, gy - 0.35 - 0.2 * hsh(r, 17), 1.18 + 0.1 * hsh(r, 18) + bendZ(0.525)); st.rotation.set(0.25 + 0.2 * hsh(r, 19), 0, (hsh(r, 20) - 0.5) * 0.5); st.castShadow = true; this.crater.add(st); }
    for (let r = 0; r < 4; r++) { const lb = new THREE.Mesh(new THREE.SphereGeometry(0.2 + 0.16 * hsh(r, 25), 10, 8), r % 2 ? fat : meat); lb.scale.set(1.5, 0.7, 1); lb.position.set(gx - 1.6 + 3.2 * hsh(r, 26), 0.2, 1.9 + 0.8 * hsh(r, 28) + bendZ(0.525)); lb.castShadow = true; this.crater.add(lb); }
    this.inner.add(this.intact, this.crater); this.g.add(this.inner);
    this.crater.visible = false;
    // flies (shot 4)
    const fm = new THREE.MeshBasicMaterial({ color: "#101014" });
    for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 4), fm); f.layers.set(NOINK); this.flies.push(f); this.g.add(f); }
    this.g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; });
    // contact shadow decal on the sand (follows the terrain + crater bowl)
    const cg = new THREE.PlaneGeometry(1, 1, CS_X, CS_Z); cg.rotateX(-Math.PI / 2);
    this.contact = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: contactTex(), color: "#241a22", transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.g.add(this.contact); this.contact.layers.set(NOINK); this.contact.frustumCulled = false; this.contact.renderOrder = 1; this.cgx = new Float32Array((CS_X + 1) * (CS_Z + 1));
  }
  private contact: THREE.Mesh; private cgx: Float32Array;

  private flies: THREE.Mesh[] = [];
  private updateContact(s: WhaleState) {
    const cg = this.contact.geometry as THREE.BufferGeometry, pos = cg.attributes.position as THREE.BufferAttribute;
    const cz = s.z - 0.15, hw = 2.35 * (1 + (1 - s.squash) * 0.5), hl = 8.1;
    for (let j = 0; j <= CS_Z; j++) for (let i = 0; i <= CS_X; i++) {
      const lx = (i / CS_X - 0.5) * 2 * hl, lz = (j / CS_Z - 0.5) * 2 * hw + (cz - s.z), c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
      const x = s.x + lx * c + lz * sn, z = s.z - lx * sn + lz * c;
      pos.setXYZ(j * (CS_X + 1) + i, lx, sandY(x, z) + (s.mode === "crater" ? craterDrop(x, z) : 0) + 0.035 - s.y, lz);
    }
    pos.needsUpdate = true;
  }
  /** s = pose; f = frame (flies buzz around the head 300-440 and 1400-1470) */
  pose(s: WhaleState, f: number) {
    SOLID_U.uGY.value = s.y + 0.12 * s.squash;
    this.updateContact(s);
    this.g.position.set(s.x, s.y, s.z); this.g.rotation.set(0, s.yaw, s.roll * 0.15);
    this.inner.scale.set(1 + (1 - s.squash) * 0.35, s.squash, 1 + (1 - s.squash) * 0.5);
    const crater = s.mode === "crater"; this.intact.visible = !crater; this.crater.visible = crater;
    const fv = (f >= 296 && f < 444) || (f >= 1380 && f < 1480);
    this.flies.forEach((m, i) => { m.visible = fv; const a = f * (0.22 + 0.1 * hsh(i, 1)) + i * 2.1, r = 0.5 + 0.7 * hsh(i, 2); m.position.set(X0 + 0.82 * HL + Math.cos(a) * r + 0.3 * Math.sin(f * 0.5 + i), 3.0 + 0.6 * Math.sin(a * 1.7 + i) + 0.5 * hsh(i, 3), Math.sin(a) * r * 0.8 + 0.2 * Math.cos(f * 0.43 + i)); });
  }
}
const CS_X = 28, CS_Z = 8;
const contactTex = () => ctex("w_whalecontact", 256, 64, (g) => {
  const im = g.createImageData(256, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) {
    const nx = Math.abs(x / 255 - 0.5) * 2, nz = Math.abs(y / 63 - 0.5) * 2;
    const core = 1 - smooth((Math.pow(nx / 0.82, 6) + Math.pow(nz / 0.42, 2) - 0.2) / 0.9), halo = 1 - smooth((Math.pow(nx, 6) + Math.pow(nz, 2)) / 1.0);
    const a = Math.min(1, Math.max(0, core) * 0.95 + Math.max(0, halo) * 0.38), i = (y * 256 + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * a);
  }
  g.putImageData(im, 0, 0);
});
void mesh; void merge; void P; void lam; void hsh;
