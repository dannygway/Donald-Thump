// Rendering: materials that can lose and regain their colour, geometry builder,
// particles, sky, water, and a small HDR post chain (bloom + grade + vignette).
import * as T from '../vendor/three.js';
import { L, SCALE, surfaces, leafTexture } from './textures.js';
export { L };

export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- shared uniforms: the "drain" that silence leaves on the world -------
export const U = {
  uTime: { value: 0 },
  // x, z, zone radius, restored radius (grows outward when a bell rings)
  uZones: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 0)) },
  uFocus: { value: new T.Vector3() },
  uTex: { value: surfaces() },
  uH: { value: null }, // height (R) and grass density (G) of the island underfoot
  uHR: { value: new T.Vector4(0, 0, 1, 0) }, // centre x, z, size
  uGrass: { value: new T.Color(1, 1, 1) }
};

const VERT_WP = `
  vec4 hbW = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    hbW = instanceMatrix * hbW;
  #endif
  vWP = (modelMatrix * hbW).xyz;`;
const FRAG_DRAIN = `
  { float g = 0.; float glow = 0.;
    for (int i = 0; i < 4; i++) { vec4 z = uZones[i]; if (z.z > 0.) {
      float d = distance(vWP.xz, z.xy);
      float inside = 1. - smoothstep(z.z * .72, z.z, d);
      float back = 1. - smoothstep(z.w - 5., z.w, d);
      g = max(g, inside * (1. - back));
      glow += inside * smoothstep(z.w - 6., z.w - 1., d) * (1. - smoothstep(z.w - 1., z.w, d)) * step(.5, z.w) * step(z.w, z.z);
    } }
    float l = dot(gl_FragColor.rgb, vec3(.3, .59, .11));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.80, .86, .95) * l * 1.08 + .016, g * uDrain);
    gl_FragColor.rgb += vec3(1.5, .95, .35) * glow;
  }`;

const SC = `const float SC[${SCALE.length}] = float[${SCALE.length}](${SCALE.map(v => v.toFixed(3)).join(',')});`;
// detail: 'uv' samples one surface layer per vertex group, 'ground' blends layers by weight
export function dress(mat, { wind = 0, rim = 0, drain = 1, detail = null, field = 0, sss = 0 } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uDrain: { value: drain } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; varying vec3 vWN; uniform float uTime; uniform vec3 uFocus; uniform sampler2D uH; uniform vec4 uHR;
      ${detail === 'uv' ? 'attribute float aM; attribute vec2 aU; varying vec2 vU; varying float vM;' : ''}${detail === 'ground' ? 'attribute vec4 aW; varying vec4 vW;' : ''}${field ? 'varying float vTip;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${detail === 'uv' ? 'vU = aU; vM = aM;' : ''}${detail === 'ground' ? 'vW = aW;' : ''}
      vWN = normalize(normal);
      ${wind ? `{ vec3 o = vec3(0.);
        #ifdef USE_INSTANCING
          o = instanceMatrix[3].xyz;
        #endif
        float k = ${wind.toFixed(3)} * max(0., position.y);
        transformed.x += k * (sin(uTime * 1.6 + o.x * .35 + o.z * .2) + .4 * sin(uTime * 4.1 + o.z + position.y * 2. + position.x));
        transformed.z += k * .6 * cos(uTime * 1.3 + o.z * .3 + position.x);
      }` : ''}`)
      .replace('#include <project_vertex>', field ? `
        vec4 mvPosition = instanceMatrix * vec4(transformed, 1.); vec2 o = instanceMatrix[3].xz;
        vec2 c = mod(o - uFocus.xz + ${(field / 2).toFixed(1)}, ${field.toFixed(1)}) - ${(field / 2).toFixed(1)} + uFocus.xz;
        vec4 g = texture2D(uH, (c - uHR.xy) / uHR.z + .5); vec2 q = abs(c - uHR.xy) / uHR.z;
        float hs = fract(sin(dot(o, vec2(12.98, 78.23))) * 4375.5), dd = distance(c, uFocus.xz);
        float sz = step(hs, g.g) * (1. - smoothstep(${(field * .34).toFixed(1)}, ${(field * .5).toFixed(1)}, dd)) * step(max(q.x, q.y), .49) * uHR.w;
        vec3 loc = mvPosition.xyz - instanceMatrix[3].xyz; vTip = position.y * 1.8;
        float bend = position.y * position.y * 1.5; loc.x += bend * (sin(uTime * 1.7 + c.x * .3 + c.y * .17) * .3 + .16 * sin(uTime * 4.3 + c.y)); loc.z += bend * .22 * cos(uTime * 1.4 + c.y * .33);
        if (dd < 1.3) loc.xz += normalize(c - uFocus.xz + .001) * (1.3 - dd) * position.y;
        mvPosition.xyz = vec3(c.x, g.r - .04, c.y) + loc * sz; vWP = mvPosition.xyz; mvPosition = viewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;` : '#include <project_vertex>\n' + VERT_WP);
    if (field) s.vertexShader = s.vertexShader.replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(vWP, 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; varying vec3 vWN; uniform vec4 uZones[4]; uniform float uDrain; uniform vec3 uFocus; uniform highp sampler2DArray uTex; uniform vec3 uGrass;
      ${SC} vec4 dT = vec4(.5); float dMetal = 0.; vec2 dUV = vec2(0.);
      ${detail === 'uv' ? 'varying vec2 vU; varying float vM;' : ''}${detail === 'ground' ? 'varying vec4 vW;' : ''}${field ? 'varying float vTip;' : ''}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      ${drain && detail !== 'ground' && !field ? `{ float near = distance(vWP, cameraPosition); if (near < 3.4 && vWP.y > uFocus.y + 1.) { vec2 c = mod(floor(gl_FragCoord.xy), 4.); float th = fract((c.x * 5. + c.y * 11. + c.x * c.y * 3.) / 16.); if (near < 1.2 + th * 2.2) discard; } }` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${detail === 'uv' ? `{ float l = floor(vM + .5); dUV = vU * SC[int(l)]; dT = texture(uTex, vec3(dUV, l)); dMetal = step(3.5, l) * step(l, 4.5); diffuseColor.rgb *= .42 + dT.r * 1.2; }` : ''}
      ${detail === 'ground' ? `{ vec3 an = abs(vWN); vec2 ru = an.y > .72 ? vWP.xz : an.x > an.z ? vWP.zy : vWP.xy; dUV = vWP.xz * .3; float gw = max(0., 1. - dot(vW, vec4(1.)));
        vec4 g = texture(uTex, vec3(vWP.xz * .3, 8.)), sa = texture(uTex, vec3(vWP.xz * .16, 9.)), ro = texture(uTex, vec3(ru * .2, 5.)), pa = texture(uTex, vec3(vWP.xz * .3, 10.)), sp = texture(uTex, vec3(vWP.xz * .14, 11.));
        float big = texture(uTex, vec3(vWP.xz * .013, 5.)).r;
        float w0 = gw * (.4 + g.r), w1 = vW.x * (.4 + sa.r), w2 = vW.y * (.4 + ro.r), w3 = vW.z * (.3 + pa.r * 1.2), w4 = vW.w * (.4 + sp.r); float mx = max(max(max(w0, w1), max(w2, w3)), w4) - .16;
        w0 = max(0., w0 - mx); w1 = max(0., w1 - mx); w2 = max(0., w2 - mx); w3 = max(0., w3 - mx); w4 = max(0., w4 - mx); float t = w0 + w1 + w2 + w3 + w4;
        dT = (g * w0 + sa * w1 + ro * w2 + pa * w3 + sp * w4) / t; diffuseColor.rgb *= (.42 + dT.r * 1.2) * (.72 + big * .62); }` : ''}
      ${field ? 'diffuseColor.rgb *= uGrass * mix(.42, 1.15, clamp(vTip, 0., 1.)); dT.a = .9;' : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${detail ? 'roughnessFactor = dT.a;' : ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${detail === 'uv' ? 'metalnessFactor = dMetal * .85;' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (!(dot(normal, normal) > .01)) normal = vec3(0., 0., 1.);
      ${detail ? `{ vec3 q0 = dFdx(vWP), q1 = dFdy(vWP); vec2 s0 = dFdx(dUV), s1 = dFdy(dUV); vec3 wn = inverseTransformDirection(normal, viewMatrix), a = cross(q1, wn), b = cross(wn, q0); vec3 tt = a * s0.x + b * s1.x, bb = a * s0.y + b * s1.y; float dt = max(dot(tt, tt), dot(bb, bb)); float k = dt == 0. ? 0. : inversesqrt(dt); vec2 m = (dT.gb * 2. - 1.) * (1. - smoothstep(18., 60., length(vViewPosition))); normal = normalize((viewMatrix * vec4(tt * k * m.x + bb * k * m.y + wn * 1., 0.)).xyz); }` : ''}`)
      .replace('#include <opaque_fragment>', `${rim ? `outgoingLight += diffuseColor.rgb * ${rim.toFixed(2)} * pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 3.);` : ''}${sss ? `outgoingLight += diffuseColor.rgb * ${sss.toFixed(2)};` : ''}\n#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', '#include <fog_fragment>\n' + FRAG_DRAIN);
  };
  mat.customProgramCacheKey = () => `hb${wind}|${rim}|${drain}|${detail}|${field}|${sss}`;
  return mat;
}
const std = o => new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, ...o });
const card = k => dress(std({ map: leafTexture(k), alphaTest: .42, alphaToCoverage: true, side: T.DoubleSide, vertexColors: true }), { wind: .02, sss: .1 });
export const mats = {
  world: dress(std(), { detail: 'uv' }), ground: dress(std(), { detail: 'ground' }), smooth: dress(std(), { detail: 'uv' }),
  leaf: card('broad'), needle: card('pine'),
  grass: dress(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { field: 46 }),
  glow: dress(new T.MeshBasicMaterial({ vertexColors: true })),
  glowAlive: dress(new T.MeshBasicMaterial({ vertexColors: true }), { drain: 0 }), // flames and eyes keep their colour
  toon: dress(std(), { rim: .5, drain: 0, detail: 'uv' }), toonAlive: dress(std(), { rim: .4, drain: 0, detail: 'uv' })
};
// which surface a colour is made of, unless the call says otherwise
const MADE = {}; for (const [k, v] of Object.entries({ stone: '#cdbb9f #a8957c #8f9484 #a0a594 #68748c #4f5a70 #5b6678 #4c566a #b8a58f #c4ae8c #a8604c #38425a #3c3a40 #5a5560 #d8d2c4 #b8a07c', tile: '#4fa392 #3b8577', plank: '#7a5438 #a98258 #94704a #8a6040 #94673f #5d3c2a #7d6350 #6c5546 #5a4148 #46505a #4d6f74 #6b5a48', metal: '#d9a441 #e6b850 #3b3440 #a87c30 #8a6a34 #b08a4a #7c8494', rock: '#8c8078 #75706c #7a7674 #7a7078 #bba888 #d6c4a4 #4a4448', bark: '#6a4a3a #54403a #4c4350' })) for (const c of v.split(' ')) MADE[c] = L[k];

// ---- geometry builder: everything merges into one vertex-coloured mesh ----
const _c = new T.Color(), _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
export class Build {
  constructor(seed = 7) { this.m0 = 0; this.uv = []; this.lay = []; this.pos = []; this.nor = []; this.col = []; this.stack = [new T.Matrix4()]; this.r = seeded(seed); }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) {
    const m = new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, s, s));
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); return this;
  }
  pop() { this.stack.pop(); return this; }
  // hex colour, optional brightness multiplier (>1 blooms) and per-face jitter
  add(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, boost = 1, jit = .05, top = null, m = null, paint = null } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)).premultiply(this.stack[this.stack.length - 1]);
    g.applyMatrix4(_m);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    const lay = m ?? MADE[color] ?? this.m0, ox = _m.elements[12], oy = 0, oz = _m.elements[14];
    _c.set(color); const base = [_c.r * boost, _c.g * boost, _c.b * boost];
    const tc = top !== null ? (_c.set(top), [_c.r * boost, _c.g * boost, _c.b * boost]) : null;
    for (let i = 0; i < p.length; i += 9) {
      const j = 1 + (this.r() - .5) * jit, ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      let fx = ay * bz - az * by, fy = az * bx - ax * bz, fz = ax * by - ay * bx; const fl = Math.hypot(fx, fy, fz) || 1, hz = Math.hypot(fx, fz) / fl; fx /= fl; fz /= fl;
      for (let k = 0; k < 9; k += 3) { const x = p[i + k] - ox, y = p[i + k + 1], z = p[i + k + 2] - oz; if (hz < .35) this.uv.push(x, z); else this.uv.push((-fz * x + fx * z) / hz, y / hz); this.lay.push(lay); }
      const c = tc && n[i + 1] > .6 ? tc : base;
      for (let k = 0; k < 9; k++) { this.pos.push(p[i + k]); this.nor.push(n[i + k]); }
      if (paint) for (let k = 0; k < 9; k += 3) { const q = [c[0] * j, c[1] * j, c[2] * j]; paint(p[i + k], p[i + k + 1], p[i + k + 2], q); this.col.push(...q); } else for (let k = 0; k < 3; k++) this.col.push(c[0] * j, c[1] * j, c[2] * j);
    }
    g.dispose(); return this;
  }
  box(w, h, d, c, o = {}) { return this.add(new T.BoxGeometry(w, h, d), c, { ...o, y: (o.y || 0) + (o.mid ? 0 : h / 2) }); }
  cyl(r1, r2, h, c, o = {}) { return this.add(new T.CylinderGeometry(r1, r2, h, Math.max(o.n || 0, 12), 1, !!o.open), c, { ...o, y: (o.y || 0) + (o.mid ? 0 : h / 2) }); }
  cone(r, h, c, o = {}) { return this.add(new T.ConeGeometry(r, h, Math.max(o.n || 0, 10)), c, { ...o, y: (o.y || 0) + (o.mid ? 0 : h / 2) }); }
  ball(r, c, o = {}) { return this.add(o.smooth ? new T.SphereGeometry(r, 14, 10) : new T.IcosahedronGeometry(r, Math.max(2, o.d ?? 1)), c, o); }
  roof(w, h, d, c, o = {}) { // gable running along z
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return this.add(g, c, { m: L.tile, ...o });
  }
  arch(w, h, c, o = {}) { // flat pointed window, faces +z
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * .6); s.quadraticCurveTo(w / 2, h * .85, 0, h); s.quadraticCurveTo(-w / 2, h * .85, -w / 2, h * .6); s.closePath();
    return this.add(new T.ShapeGeometry(s, 5), c, o);
  }
  bell(r, c, o = {}) {
    const pts = [[0, 1.05], [.22, 1.03], [.42, .92], [.52, .7], [.6, .38], [.78, .12], [1, 0], [.94, -.03], [.7, .1], [.5, .4], [.42, .8], [0, .92]].map(p => new T.Vector2(p[0] * r, p[1] * r * 1.25));
    return this.add(new T.LatheGeometry(pts, o.n || 18), c, o);
  }
  boulder(r, c, o = {}) { const g = new T.IcosahedronGeometry(r, 4), p = g.attributes.position, s = this.r() * 50; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, n = 1 + .2 * Math.sin(x * 2.7 + s) * Math.cos(z * 2.3 + s * 2) + .12 * Math.sin(y * 5 + s * 3 + x * 3) + .06 * Math.sin(z * 11 + s) * Math.sin(x * 9); const f = Math.max(-.75, y); p.setXYZ(i, x * r * n, f * r * n, z * r * n); } g.computeVertexNormals(); return this.add(g, c, { m: L.rock, jit: .03, ...o }); }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3)); g.setAttribute('aU', new T.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aM', new T.Float32BufferAttribute(this.lay, 1));
    return g;
  }
  mesh(mat = mats.world, cast = true, recv = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}

// ---- soft glow texture -----------------------------------------------------
let glowTex;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return glowTex = new T.CanvasTexture(c);
}
export function glow(color, size, opacity = .6) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(), color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false }));
  s.scale.setScalar(size); return s;
}

// ---- particles: one Points cloud, ring buffer --------------------------------
export class Particles {
  constructor(scene, n = 900) {
    this.n = n; this.i = 0; this.live = new Float32Array(n); this.max = new Float32Array(n).fill(1); this.v = new Float32Array(n * 3); this.g = new Float32Array(n); this.drag = new Float32Array(n);
    this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n); this.s0 = new Float32Array(n);
    const g = this.geo = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('aC', new T.BufferAttribute(this.c, 4)); g.setAttribute('aS', new T.BufferAttribute(this.s, 1));
    this.mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { map: { value: glowTexture() }, h: { value: 800 } },
      vertexShader: 'attribute vec4 aC; attribute float aS; varying vec4 vC; uniform float h; void main(){ vC=aC; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=aS*h/max(.1,-m.z); }',
      fragmentShader: 'uniform sampler2D map; varying vec4 vC; void main(){ gl_FragColor=vec4(vC.rgb, vC.a*texture2D(map,gl_PointCoord).a); }' });
    const pts = new T.Points(g, this.mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  }
  emit(x, y, z, color, { n = 1, speed = 2, up = 0, life = .7, size = .35, grav = 0, spread = .1, drag = 2, dir = null, boost = 1.6 } = {}) {
    _c.set(color);
    for (let k = 0; k < n; k++) {
      const i = this.i = (this.i + 1) % this.n, a = rnd(6.283), u = rnd(-1, 1), q = Math.sqrt(1 - u * u), sp = speed * rnd(.4, 1);
      this.p[i * 3] = x + rnd(-spread, spread); this.p[i * 3 + 1] = y + rnd(-spread, spread); this.p[i * 3 + 2] = z + rnd(-spread, spread);
      this.v[i * 3] = Math.cos(a) * q * sp + (dir ? dir.x : 0); this.v[i * 3 + 1] = u * sp + up + (dir ? dir.y : 0); this.v[i * 3 + 2] = Math.sin(a) * q * sp + (dir ? dir.z : 0);
      this.live[i] = this.max[i] = life * rnd(.6, 1.2); this.g[i] = grav; this.drag[i] = drag; this.s0[i] = size * rnd(.6, 1.3);
      this.c[i * 4] = _c.r * boost; this.c[i * 4 + 1] = _c.g * boost; this.c[i * 4 + 2] = _c.b * boost;
    }
  }
  tick(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.live[i] <= 0) { this.s[i] = 0; this.c[i * 4 + 3] = 0; continue; }
      this.live[i] -= dt; const f = Math.max(0, this.live[i] / this.max[i]), d = Math.max(0, 1 - this.drag[i] * dt);
      this.v[i * 3] *= d; this.v[i * 3 + 1] = this.v[i * 3 + 1] * d - this.g[i] * dt; this.v[i * 3 + 2] *= d;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      this.s[i] = this.s0[i] * (.4 + .6 * f); this.c[i * 4 + 3] = Math.min(1, f * 1.8);
    }
    for (const k of ['position', 'aC', 'aS']) this.geo.attributes[k].needsUpdate = true;
  }
}

// ---- sky ---------------------------------------------------------------------
export function makeSky() {
  const u = { top: { value: new T.Color() }, mid: { value: new T.Color() }, bot: { value: new T.Color() }, sun: { value: new T.Vector3(0, 1, 0) }, sunC: { value: new T.Color() }, stars: { value: 0 }, aurora: { value: 0 }, cloud: { value: .5 }, t: U.uTime };
  const m = new T.Mesh(new T.SphereGeometry(420, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 top,mid,bot,sun,sunC; uniform float stars,aurora,cloud,t;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ return .55*n(p)+.28*n(p*2.1+3.)+.17*n(p*4.3+7.); }
    void main(){ vec3 q=normalize(d); float y=q.y;
      vec3 c=mix(bot,mid,smoothstep(-.02,.22,y)); c=mix(c,top,smoothstep(.15,.75,y));
      float s=max(0.,dot(q,normalize(sun)));
      c+=sunC*(pow(s,900.)*7.+pow(s,24.)*.28+pow(s,5.)*.14);
      vec2 uv=q.xz/(max(.06,y)+.18);
      float cl=smoothstep(.48,.78,fbm(uv*1.5+t*.006)); 
      float c2=fbm((uv+normalize(sun).xz*.16)*1.5+t*.006); vec3 lit=mix(mix(mid*.75,top*.6+mid*.3,.4),mix(mid*1.25,sunC*1.15,.45)+.05,clamp(.62+(fbm(uv*1.5+t*.006)-c2)*3.4+.35*(1.-cl),0.,1.)); c=mix(c,lit,cl*cloud*smoothstep(.02,.25,y));
      vec2 g=floor(q.xz/(abs(y)+.4)*90.); float st=step(.9965,h(g));
      c+=st*stars*smoothstep(.05,.4,y)*(1.-cl*cloud)*(.5+.5*sin(t*2.+h(g+3.)*40.))*1.4;
      float band=fbm(vec2(q.x*3.+t*.03,q.z*1.2)); float a=smoothstep(.42,.55,band)*smoothstep(.75,.55,band);
      c+=aurora*a*smoothstep(.1,.35,y)*smoothstep(.95,.4,y)*mix(vec3(.1,.9,.55),vec3(.7,.25,.9),smoothstep(.2,.7,y))*(.6+.4*sin(q.x*40.+t*.8));
      gl_FragColor=vec4(c,1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; m.u = u; return m;
}

// ---- sea -----------------------------------------------------------------------
export function makeWater() { // follows the camera; depth comes from the island height map
  const g = new T.PlaneGeometry(1600, 1600, 110, 110); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i) / 800, z = p.getZ(i) / 800; p.setX(i, Math.sign(x) * (.12 * Math.abs(x) + .88 * Math.abs(x) ** 3) * 800); p.setZ(i, Math.sign(z) * (.12 * Math.abs(z) + .88 * Math.abs(z) ** 3) * 800); }
  const u = { t: U.uTime, sun: { value: new T.Vector3() }, sunC: { value: new T.Color() }, sky: { value: new T.Color() }, deep: { value: new T.Color(0x0b3b46) }, shal: { value: new T.Color(0x2f9c95) }, fogC: { value: new T.Color() }, fogR: { value: new T.Vector2(60, 260) }, uZones: U.uZones, uH: U.uH, uHR: U.uHR, light: { value: 1 } };
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true,
    vertexShader: 'varying vec3 w; uniform float t; void main(){ vec4 p=modelMatrix*vec4(position,1.); p.y+=(sin(p.x*.25+t)+cos(p.z*.21+t*.8))*.07; w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform sampler2D uH; uniform vec4 uHR; uniform float t,light; uniform vec3 sun,sunC,sky,deep,shal,fogC; uniform vec2 fogR; uniform vec4 uZones[4];
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float wv(vec2 p){ return n(p*.55+t*.35)+.5*n(p*1.3-t*.5)+.25*n(p*3.1+t*.8); }
    void main(){ vec2 hu=(w.xz-uHR.xy)/uHR.z+.5; float vD=(min(hu.x,hu.y)<0.||max(hu.x,hu.y)>1.)?1.:clamp(-texture2D(uH,hu).r/5.,-.4,1.); vec3 v=normalize(cameraPosition-w); float dist=length(cameraPosition-w); float k=.35/(1.+dist*.02);
      float a=wv(w.xz),bx=wv(w.xz+vec2(.15,0.)),bz=wv(w.xz+vec2(0.,.15)); vec3 nn=normalize(vec3((a-bx)*k*5.,1.,(a-bz)*k*5.));
      float fr=pow(1.-max(0.,dot(v,nn)),4.); vec3 c=mix(shal,deep,smoothstep(0.,.8,vD))*light; c=mix(c,sky,clamp(.12+fr*.8,0.,1.));
      float sp=pow(max(0.,dot(reflect(-normalize(sun),nn),v)),140.); c+=sunC*sp*2.2;
      float f=smoothstep(.16,.0,vD+.05*sin(t*1.2+w.x*.3+w.z*.22)-.05*a); f*=step(.55,n(w.xz*2.2+t*.3)+f*.55); c=mix(c,vec3(.92,.97,1.)*(.35+.65*light),f*.8);
      float gz=0.; for(int i=0;i<4;i++){ vec4 z=uZones[i]; if(z.z>0.){ float d=distance(w.xz,z.xy); gz=max(gz,(1.-smoothstep(z.z*.72,z.z,d))*smoothstep(z.w-5.,z.w,d)); } }
      c=mix(c,vec3(.8,.86,.95)*dot(c,vec3(.3,.59,.11)),gz);
      c=mix(c,fogC,smoothstep(fogR.x,fogR.y,dist)); gl_FragColor=vec4(c,mix(.72,.97,smoothstep(.0,.35,vD))); }` }));
  m.u = u; m.frustumCulled = false; return m;
}

// ---- post ------------------------------------------------------------------------
export class Post {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new T.Scene(); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const o = { type: T.HalfFloatType, depthBuffer: false }; this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4) }); this.ao = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.ray = new T.WebGLRenderTarget(4, 4, o); this.rich = true; this.sun = new T.Vector3(); this.sunC = new T.Color(); this.a = new T.WebGLRenderTarget(4, 4, o); this.b = new T.WebGLRenderTarget(4, 4, o);
    const v = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
    this.bright = new T.ShaderMaterial({ depthTest: false, uniforms: { m: { value: null } }, vertexShader: v, fragmentShader: 'varying vec2 u; uniform sampler2D m; void main(){ vec3 c=min(texture2D(m,u).rgb,vec3(6.)); float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.8,1.5,l),1.); }' });
    this.blur = new T.ShaderMaterial({ depthTest: false, uniforms: { m: { value: null }, d: { value: new T.Vector2() } }, vertexShader: v, fragmentShader: 'varying vec2 u; uniform sampler2D m; uniform vec2 d; void main(){ vec3 c=texture2D(m,u).rgb*.227; c+=(texture2D(m,u+d*1.385).rgb+texture2D(m,u-d*1.385).rgb)*.316; c+=(texture2D(m,u+d*3.231).rgb+texture2D(m,u-d*3.231).rgb)*.0702; gl_FragColor=vec4(c,1.); }' });
    this.fin = new T.ShaderMaterial({ depthTest: false, uniforms: { m: { value: null }, b: { value: null }, ao: { value: null }, ry: { value: null }, rich: { value: 0 }, rc: { value: new T.Color() }, apx: { value: new T.Vector2() }, bloom: { value: .8 }, sat: { value: 1.02 }, vig: { value: .32 }, tint: { value: new T.Color(1, 1, 1) }, flash: { value: 0 }, hurt: { value: 0 }, focus: { value: 0 }, exp: { value: 1 }, t: U.uTime }, vertexShader: v,
      fragmentShader: `varying vec2 u; uniform sampler2D m,b,ao,ry; uniform vec3 rc; uniform vec2 apx; uniform float rich,bloom,sat,vig,flash,hurt,focus,exp,t; uniform vec3 tint;
      void main(){ vec2 d=u-.5; float r=dot(d,d); vec3 c=texture2D(m,u).rgb; if(rich>.5){ float o=0.; for(int i=0;i<4;i++) for(int j=0;j<4;j++) o+=texture2D(ao,u+(vec2(float(i),float(j))-1.5)*apx).r; o/=16.; c*=mix(vec3(o),vec3(1.),.12+.3*clamp(dot(c,vec3(.33))-.5,0.,1.)); c+=texture2D(ry,u).r*rc; } c+=texture2D(b,u).rgb*bloom; c*=tint*exp;
        c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=clamp(c,0.,1.); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat*(1.-focus*.55)); c=mix(c,c*vec3(.62,.78,1.05),focus*.7);
        c*=1.-r*(vig+focus)*1.9; c=mix(c,vec3(.75,.12,.1),hurt*smoothstep(.08,.5,r)); c=mix(c,vec3(1.,.97,.88),flash);
        c=mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(u+t*.01,vec2(12.9,78.2)))*43758.5)-.5)/200.; gl_FragColor=vec4(c,1.); }` });
    this.on = true;
    // ambient occlusion from depth: compares each pixel with pairs of opposite neighbours, so flat planes never darken
    this.aoM = new T.ShaderMaterial({ depthTest: false, uniforms: { d: { value: null }, nf: { value: new T.Vector2(.15, 900) }, px: { value: new T.Vector2() }, asp: { value: 1 } }, vertexShader: v, fragmentShader: `varying vec2 u; uniform sampler2D d; uniform vec2 nf; uniform float asp;
      float iz(vec2 p){ float z=texture2D(d,p).r; return (1.-z)/nf.x+z/nf.y; }
      void main(){ float c=iz(u); if(c<.012){ gl_FragColor=vec4(1.); return; } float o=0.; vec2 q=mod(floor(gl_FragCoord.xy),4.); float r0=fract((q.x*5.+q.y*11.+q.x*q.y*3.)/16.)*6.283; float R=clamp(.42*c,.004,.09);
        for(int i=0;i<7;i++){ float a=r0+float(i)*2.4, r=R*(.18+.82*float(i)/6.); vec2 k=vec2(cos(a)*asp,sin(a))*r; float m=(iz(u+k)+iz(u-k))*.5/c-1.; o+=smoothstep(.004,.05,m)*(1.-smoothstep(.07,.2,m)); }
        gl_FragColor=vec4(vec3(1.-o/7.*.95*smoothstep(.012,.04,c)),1.); }` });
    this.rayM = new T.ShaderMaterial({ depthTest: false, uniforms: { m: { value: null }, d: { value: null }, s: { value: new T.Vector2() }, k: { value: 0 } }, vertexShader: v, fragmentShader: `varying vec2 u; uniform sampler2D m,d; uniform vec2 s; uniform float k; void main(){ vec2 st=(s-u)/22.; vec2 p=u+st*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*437.5); float a=0.,w=1.; for(int i=0;i<18;i++){ float z=texture2D(d,p).r; vec3 c=texture2D(m,p).rgb; a+=step(.9999,z)*min(1.5,dot(c,vec3(.33)))*w; w*=.94; p+=st; } gl_FragColor=vec4(vec3(a/11.*k*(1.-smoothstep(.15,1.1,distance(u,s)))),1.); }` });
  }
  size(w, h) { this.main.setSize(w, h); const q = Math.max(2, w >> 2), s = Math.max(2, h >> 2); this.a.setSize(q, s); this.b.setSize(q, s); this.q = [1 / q, 1 / s]; const e = w >> 1, f = h >> 1; this.ao.setSize(e, f); this.ray.setSize(q, s); this.fin.uniforms.apx.value.set(1 / e, 1 / f); this.aoM.uniforms.asp.value = h / w; }
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam); }
  render(scene, cam) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, cam); const f = this.fin.uniforms, rich = this.rich && this.on; f.rich.value = rich ? 1 : 0;
    if (rich) { const D = this.main.depthTexture; this.aoM.uniforms.d.value = D; this.aoM.uniforms.nf.value.set(cam.near, cam.far); this.pass(this.aoM, this.ao); f.ao.value = this.ao.texture; const p = this.sun.clone().multiplyScalar(400).add(cam.position).project(cam), q = this.rayM.uniforms; const vis = this.sun.lengthSq() > .1 && p.z < 1 ? clamp(1.5 - Math.max(Math.abs(p.x), Math.abs(p.y)) * .7) : 0; q.m.value = this.main.texture; q.d.value = D; q.s.value.set(p.x * .5 + .5, p.y * .5 + .5); q.k.value = vis; this.pass(this.rayM, this.ray); f.ry.value = this.ray.texture; f.rc.value.copy(this.sunC).multiplyScalar(.42); }
    if (this.on) {
      this.bright.uniforms.m.value = this.main.texture; this.pass(this.bright, this.a);
      for (let i = 0; i < 2; i++) { const k = 1 + i * 1.6; this.blur.uniforms.m.value = this.a.texture; this.blur.uniforms.d.value.set(this.q[0] * k, 0); this.pass(this.blur, this.b); this.blur.uniforms.m.value = this.b.texture; this.blur.uniforms.d.value.set(0, this.q[1] * k); this.pass(this.blur, this.a); }
      f.b.value = this.a.texture;
    }
    f.bloom.value = this.on ? .75 : 0; f.m.value = this.main.texture; this.pass(this.fin, null);
  }
}
export { T };
