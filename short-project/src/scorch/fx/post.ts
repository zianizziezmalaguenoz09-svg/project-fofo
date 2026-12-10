// LOOK post effects (postprocessing 6 Effects, all deterministic in the frame number; pixel sizes scale with output height / 1920):
//   SpotlightEffect  screen-space subject spotlight: lifts the hero by `lift`, darkens outside by `dark`, warm rim ring (after tone map)
//   HazeCAEffect     heat-haze UV wobble (hazeAmp px, lower part of frame) + radial chromatic aberration (caPx px at the edge)
//   GodRaysEffect    radial light-shaft blur of the bright pixels away from a source (sun or the tower facade)
//   FlareEffect      ghost discs + anamorphic streak + core glow for up to two sources, gated by the brightness found at the source
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";
import { Uniform, Vector2, Vector3 } from "three";

const U = (o: Record<string, unknown>) => new Map<string, Uniform>(Object.entries(o).map(([k, v]) => [k, new Uniform(v)]));
const get = <T,>(e: Effect, k: string) => e.uniforms.get(k)!.value as T;

const spotFrag = /* glsl */ `
uniform vec2 heroUV; uniform float heroR; uniform float strength; uniform float dark; uniform float lift; uniform vec3 rim; uniform vec3 glow;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float aspect = resolution.x / resolution.y;
  float d = length(vec2((uv.x - heroUV.x) * aspect, uv.y - heroUV.y)) / max(heroR, 1e-3);
  float inside = 1.0 - smoothstep(0.5, 2.1, d);
  float gain = mix(1.0 - dark * strength, 1.0 + lift * strength, inside);
  vec3 c = inputColor.rgb * gain;
  float ring = exp(-pow((d - 1.15) / 0.45, 2.0));
  c += rim * ring * strength * (0.25 + dot(inputColor.rgb, vec3(0.33)));
  c += glow * max(dot(c, vec3(0.3333)) - 0.7, 0.0);   // warm highlight bloom tint (golden)
  outputColor = vec4(c, inputColor.a);
}`;
export class SpotlightEffect extends Effect {
  constructor() { super("SpotlightEffect", spotFrag, { blendFunction: BlendFunction.NORMAL, uniforms: U({ heroUV: new Vector2(0.5, 0.5), heroR: 0.4, strength: 0, dark: 0.27, lift: 0.16, rim: new Vector3(0.05, 0.028, 0.006), glow: new Vector3() }) }); }
  setGlow(r: number, g: number, b: number) { get<Vector3>(this, "glow").set(r, g, b); }
  set(u: number, v: number, r: number, strength: number) { (get<Vector2>(this, "heroUV")).set(u, v); this.uniforms.get("heroR")!.value = r; this.uniforms.get("strength")!.value = strength; }
}

const hazeFrag = /* glsl */ `
uniform float t; uniform float hazeAmp; uniform float caPx;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float s = resolution.y / 1920.0, aspect = resolution.x / resolution.y;
  vec2 d = vec2(0.0);
  if (hazeAmp > 0.001) {
    float m = smoothstep(0.78, 0.12, uv.y);
    float w1 = sin(uv.y * 46.0 - t * 0.5 + sin(uv.x * 7.0 + t * 0.11) * 2.2);
    float w2 = sin(uv.y * 19.0 + uv.x * 11.0 + t * 0.33);
    d = vec2(w1 * 0.75 + w2 * 0.5, w2 * 0.35) * hazeAmp * s * m * texelSize;
  }
  vec2 c = uv - 0.5; vec2 o = c * 2.0 * (caPx * s) * texelSize * (0.15 + length(c * vec2(aspect, 1.0)) * 1.4);
  vec2 p = uv + d;
  float r = texture2D(inputBuffer, p + o).r, g = texture2D(inputBuffer, p).g, b = texture2D(inputBuffer, p - o).b;
  outputColor = vec4(r, g, b, inputColor.a);
}`;
export class HazeCAEffect extends Effect {
  constructor() { super("HazeCAEffect", hazeFrag, { blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.CONVOLUTION, uniforms: U({ t: 0, hazeAmp: 0, caPx: 1 }) }); }
  set(t: number, hazeAmp: number, caPx: number) { this.uniforms.get("t")!.value = t; this.uniforms.get("hazeAmp")!.value = hazeAmp; this.uniforms.get("caPx")!.value = caPx; }
}

const rayFrag = /* glsl */ `
uniform vec2 lightUV; uniform float intensity; uniform float thr; uniform vec3 tint;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  if (intensity < 0.002) { outputColor = inputColor; return; }
  const int N = 28;
  vec2 delta = (lightUV - uv) * (0.85 / float(N));
  vec2 p = uv + delta * fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453); // fixed per-pixel jitter hides banding
  float decay = 1.0; vec3 acc = vec3(0.0);
  for (int i = 0; i < N; i++) {
    p += delta;
    if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) { decay *= 0.96; continue; }
    vec3 s = texture2D(inputBuffer, p).rgb;
    float l = max(dot(s, vec3(0.2126, 0.7152, 0.0722)) - thr, 0.0);
    acc += min(s, vec3(6.0)) * min(l, 3.0) * decay; decay *= 0.955;
  }
  outputColor = vec4(inputColor.rgb + acc * tint * intensity / float(N), inputColor.a);
}`;
export class GodRaysEffect extends Effect {
  constructor() { super("GodRaysEffect", rayFrag, { blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.CONVOLUTION, uniforms: U({ lightUV: new Vector2(0.5, 1.2), intensity: 0, thr: 0.9, tint: new Vector3(1.0, 0.86, 0.6) }) }); }
  set(u: number, v: number, intensity: number, thr = 0.9) { get<Vector2>(this, "lightUV").set(u, v); this.uniforms.get("intensity")!.value = intensity; this.uniforms.get("thr")!.value = thr; }
}

const flareFrag = /* glsl */ `
uniform vec3 L0; uniform vec3 L1; uniform float gateLo; uniform float gateHi;
float lumAt(vec2 p) { return dot(texture2D(inputBuffer, clamp(p, 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722)); }
vec3 flare(vec2 uv, vec3 L) {
  if (L.z < 0.002) return vec3(0.0);
  float aspect = resolution.x / resolution.y;
  float lm = 0.0; for (int i = 0; i < 5; i++) { float a = float(i) * 1.2566; lm = max(lm, lumAt(L.xy + vec2(cos(a), sin(a)) * 0.012 * float(i > 0))); }
  float gate = smoothstep(gateLo, gateHi, lm) * L.z;
  if (gate < 0.002) return vec3(0.0);
  vec2 Lc = L.xy - 0.5, v = uv - 0.5;
  vec2 vA = vec2(v.x * aspect, v.y), LA = vec2(Lc.x * aspect, Lc.y);
  float off = smoothstep(0.0, 0.35, length(LA));
  vec3 col = vec3(0.0);
  float ks[4] = float[4](-0.45, 0.35, 0.8, 1.6);
  vec3 cs[4] = vec3[4](vec3(1.0, 0.55, 0.3), vec3(0.4, 0.9, 0.7), vec3(0.45, 0.55, 1.0), vec3(1.0, 0.85, 0.4));
  for (int i = 0; i < 4; i++) {
    float dd = length(vA + LA * ks[i]); float sz = 0.045 + 0.035 * abs(ks[i]);
    col += cs[i] * (smoothstep(sz, sz * 0.8, dd) * 0.10 + exp(-pow((dd - sz) / (sz * 0.12), 2.0)) * 0.22) * off;
  }
  vec2 dl = uv - L.xy; dl.x *= aspect;
  col += vec3(1.0, 0.85, 0.6) * exp(-abs(dl.y) * 120.0) * exp(-abs(dl.x) * 2.4) * 0.55;       // anamorphic streak
  col += vec3(1.0, 0.8, 0.55) * exp(-length(dl) * 16.0) * 0.5;                                   // core glow
  return col * gate;
}
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  outputColor = vec4(inputColor.rgb + flare(uv, L0) + flare(uv, L1), inputColor.a);
}`;
export class FlareEffect extends Effect {
  constructor() { super("FlareEffect", flareFrag, { blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.CONVOLUTION, uniforms: U({ L0: new Vector3(0.5, 0.5, 0), L1: new Vector3(0.5, 0.5, 0), gateLo: 1.4, gateHi: 3.6 }) }); }
  set(i: 0 | 1, u: number, v: number, k: number) { get<Vector3>(this, i ? "L1" : "L0").set(u, v, k); }
}
