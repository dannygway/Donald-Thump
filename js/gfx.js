// Rendering: materials that can lose and regain their colour, geometry builder,
// particles, sky, water, and a small HDR post chain (bloom + grade + vignette).
import * as T from '../vendor/three.js';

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
  uFocus: { value: new T.Vector3() }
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

export function dress(mat, { wind = 0, rim = 0, drain = 1 } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uDrain: { value: drain } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uTime; uniform vec3 uFocus;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${wind ? `{ vec3 o = vec3(0.);
        #ifdef USE_INSTANCING
          o = instanceMatrix[3].xyz;
        #endif
        float k = ${wind.toFixed(3)} * max(0., position.y);
        transformed.x += k * (sin(uTime * 1.6 + o.x * .35 + o.z * .2) + .4 * sin(uTime * 4.1 + o.z + position.y));
        transformed.z += k * .6 * cos(uTime * 1.3 + o.z * .3);
        ${wind > .1 ? `vec2 away = o.xz - uFocus.xz; float dd = length(away); if (dd < 1.4) transformed.xz += normalize(away + .001) * (1.4 - dd) * .5 * position.y;` : ''}
      }` : ''}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT_WP);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform vec4 uZones[4]; uniform float uDrain; uniform vec3 uFocus;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      ${drain ? `{ float near = distance(vWP, cameraPosition); if (near < 3.4 && vWP.y > uFocus.y + 1.) { vec2 c = mod(floor(gl_FragCoord.xy), 4.); float th = fract((c.x * 5. + c.y * 11. + c.x * c.y * 3.) / 16.); if (near < 1.2 + th * 2.2) discard; } }` : ''}`)
      .replace('#include <opaque_fragment>', `${rim ? `outgoingLight += diffuseColor.rgb * ${rim.toFixed(2)} * pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.5);` : ''}\n#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', '#include <fog_fragment>\n' + FRAG_DRAIN);
  };
  mat.customProgramCacheKey = () => `hb${wind}|${rim}|${drain}`;
  return mat;
}

let ramp;
function gradientMap() {
  if (!ramp) { ramp = new T.DataTexture(new Uint8Array([90, 150, 215, 255]), 4, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true; }
  return ramp;
}
export const mats = {
  world: dress(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })),
  smooth: dress(new T.MeshLambertMaterial({ vertexColors: true })),
  leaf: dress(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { wind: .018 }),
  grass: dress(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { wind: .16 }),
  glow: dress(new T.MeshBasicMaterial({ vertexColors: true })),
  glowAlive: dress(new T.MeshBasicMaterial({ vertexColors: true }), { drain: 0 }), // flames and eyes keep their colour
  toon: dress(new T.MeshToonMaterial({ vertexColors: true, gradientMap: gradientMap() }), { rim: .7, drain: 0 }),
  toonAlive: dress(new T.MeshToonMaterial({ vertexColors: true, gradientMap: gradientMap() }), { rim: .55, drain: 0 })
};

// ---- geometry builder: everything merges into one vertex-coloured mesh ----
const _c = new T.Color(), _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
export class Build {
  constructor(seed = 7) { this.pos = []; this.nor = []; this.col = []; this.stack = [new T.Matrix4()]; this.r = seeded(seed); }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) {
    const m = new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, s, s));
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); return this;
  }
  pop() { this.stack.pop(); return this; }
  // hex colour, optional brightness multiplier (>1 blooms) and per-face jitter
  add(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, boost = 1, jit = .05, top = null } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)).premultiply(this.stack[this.stack.length - 1]);
    g.applyMatrix4(_m);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    _c.set(color); const base = [_c.r * boost, _c.g * boost, _c.b * boost];
    const tc = top !== null ? (_c.set(top), [_c.r * boost, _c.g * boost, _c.b * boost]) : null;
    for (let i = 0; i < p.length; i += 9) {
      const j = 1 + (this.r() - .5) * 2 * jit;
      const c = tc && n[i + 1] > .6 ? tc : base;
      for (let k = 0; k < 9; k++) { this.pos.push(p[i + k]); this.nor.push(n[i + k]); }
      for (let k = 0; k < 3; k++) this.col.push(c[0] * j, c[1] * j, c[2] * j);
    }
    g.dispose(); return this;
  }
  box(w, h, d, c, o = {}) { return this.add(new T.BoxGeometry(w, h, d), c, { ...o, y: (o.y || 0) + (o.mid ? 0 : h / 2) }); }
  cyl(r1, r2, h, c, o = {}) { return this.add(new T.CylinderGeometry(r1, r2, h, o.n || 8, 1, !!o.open), c, { ...o, y: (o.y || 0) + (o.mid ? 0 : h / 2) }); }
  cone(r, h, c, o = {}) { return this.add(new T.ConeGeometry(r, h, o.n || 8), c, { ...o, y: (o.y || 0) + (o.mid ? 0 : h / 2) }); }
  ball(r, c, o = {}) { return this.add(o.smooth ? new T.SphereGeometry(r, 14, 10) : new T.IcosahedronGeometry(r, o.d ?? 1), c, o); }
  roof(w, h, d, c, o = {}) { // gable running along z
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return this.add(g, c, o);
  }
  arch(w, h, c, o = {}) { // flat pointed window, faces +z
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * .6); s.quadraticCurveTo(w / 2, h * .85, 0, h); s.quadraticCurveTo(-w / 2, h * .85, -w / 2, h * .6); s.closePath();
    return this.add(new T.ShapeGeometry(s, 5), c, o);
  }
  bell(r, c, o = {}) {
    const pts = [[0, 1.05], [.22, 1.03], [.42, .92], [.52, .7], [.6, .38], [.78, .12], [1, 0], [.94, -.03], [.7, .1], [.5, .4], [.42, .8], [0, .92]].map(p => new T.Vector2(p[0] * r, p[1] * r * 1.25));
    return this.add(new T.LatheGeometry(pts, o.n || 18), c, o);
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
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
      c=mix(c,mix(mid*1.15,sunC,.35)+.03,cl*cloud*smoothstep(.02,.25,y));
      vec2 g=floor(q.xz/(abs(y)+.4)*90.); float st=step(.9965,h(g));
      c+=st*stars*smoothstep(.05,.4,y)*(1.-cl*cloud)*(.5+.5*sin(t*2.+h(g+3.)*40.))*1.4;
      float band=fbm(vec2(q.x*3.+t*.03,q.z*1.2)); float a=smoothstep(.42,.55,band)*smoothstep(.75,.55,band);
      c+=aurora*a*smoothstep(.1,.35,y)*smoothstep(.95,.4,y)*mix(vec3(.1,.9,.55),vec3(.7,.25,.9),smoothstep(.2,.7,y))*(.6+.4*sin(q.x*40.+t*.8));
      gl_FragColor=vec4(c,1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; m.u = u; return m;
}

// ---- sea -----------------------------------------------------------------------
export function makeWater(heightAt) {
  const g = new T.PlaneGeometry(900, 900, 150, 150); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, dep = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { // squeeze vertices toward the island
    let x = p.getX(i) / 450, z = p.getZ(i) / 450; x = Math.sign(x) * (.36 * Math.abs(x) + .64 * Math.abs(x) ** 4) * 450; z = Math.sign(z) * (.36 * Math.abs(z) + .64 * Math.abs(z) ** 4) * 450;
    p.setX(i, x); p.setZ(i, z); dep[i] = clamp(-heightAt(x, z) / 5, -.4, 1);
  }
  g.setAttribute('dep', new T.BufferAttribute(dep, 1));
  const u = { t: U.uTime, sun: { value: new T.Vector3() }, sunC: { value: new T.Color() }, sky: { value: new T.Color() }, deep: { value: new T.Color(0x0b3b46) }, shal: { value: new T.Color(0x2f9c95) }, fogC: { value: new T.Color() }, fogR: { value: new T.Vector2(60, 260) }, uZones: U.uZones, light: { value: 1 } };
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true,
    vertexShader: 'attribute float dep; varying float vD; varying vec3 w; uniform float t; void main(){ vD=dep; vec4 p=modelMatrix*vec4(position,1.); p.y+=(sin(p.x*.25+t)+cos(p.z*.21+t*.8))*.07; w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying float vD; varying vec3 w; uniform float t,light; uniform vec3 sun,sunC,sky,deep,shal,fogC; uniform vec2 fogR; uniform vec4 uZones[4];
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float wv(vec2 p){ return n(p*.55+t*.35)+.5*n(p*1.3-t*.5)+.25*n(p*3.1+t*.8); }
    void main(){ vec3 v=normalize(cameraPosition-w); float dist=length(cameraPosition-w); float k=.35/(1.+dist*.02);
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
    const o = { type: T.HalfFloatType, depthBuffer: false }; this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); this.a = new T.WebGLRenderTarget(4, 4, o); this.b = new T.WebGLRenderTarget(4, 4, o);
    const v = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
    this.bright = new T.ShaderMaterial({ depthTest: false, uniforms: { m: { value: null } }, vertexShader: v, fragmentShader: 'varying vec2 u; uniform sampler2D m; void main(){ vec3 c=min(texture2D(m,u).rgb,vec3(6.)); float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.8,1.5,l),1.); }' });
    this.blur = new T.ShaderMaterial({ depthTest: false, uniforms: { m: { value: null }, d: { value: new T.Vector2() } }, vertexShader: v, fragmentShader: 'varying vec2 u; uniform sampler2D m; uniform vec2 d; void main(){ vec3 c=texture2D(m,u).rgb*.227; c+=(texture2D(m,u+d*1.385).rgb+texture2D(m,u-d*1.385).rgb)*.316; c+=(texture2D(m,u+d*3.231).rgb+texture2D(m,u-d*3.231).rgb)*.0702; gl_FragColor=vec4(c,1.); }' });
    this.fin = new T.ShaderMaterial({ depthTest: false, uniforms: { m: { value: null }, b: { value: null }, bloom: { value: .8 }, sat: { value: 1.08 }, vig: { value: .32 }, tint: { value: new T.Color(1, 1, 1) }, flash: { value: 0 }, hurt: { value: 0 }, focus: { value: 0 }, exp: { value: 1 }, t: U.uTime }, vertexShader: v,
      fragmentShader: `varying vec2 u; uniform sampler2D m,b; uniform float bloom,sat,vig,flash,hurt,focus,exp,t; uniform vec3 tint;
      void main(){ vec2 d=u-.5; float r=dot(d,d); vec3 c=texture2D(m,u).rgb; c+=texture2D(b,u).rgb*bloom; c*=tint*exp;
        c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=clamp(c,0.,1.); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat*(1.-focus*.55)); c=mix(c,c*vec3(.62,.78,1.05),focus*.7);
        c*=1.-r*(vig+focus)*1.9; c=mix(c,vec3(.75,.12,.1),hurt*smoothstep(.08,.5,r)); c=mix(c,vec3(1.,.97,.88),flash);
        c=mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(u+t*.01,vec2(12.9,78.2)))*43758.5)-.5)/200.; gl_FragColor=vec4(c,1.); }` });
    this.on = true;
  }
  size(w, h) { this.main.setSize(w, h); const q = Math.max(2, w >> 2), s = Math.max(2, h >> 2); this.a.setSize(q, s); this.b.setSize(q, s); this.q = [1 / q, 1 / s]; }
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.scene, this.cam); }
  render(scene, cam) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, cam); const f = this.fin.uniforms;
    if (this.on) {
      this.bright.uniforms.m.value = this.main.texture; this.pass(this.bright, this.a);
      for (let i = 0; i < 2; i++) { const k = 1 + i * 1.6; this.blur.uniforms.m.value = this.a.texture; this.blur.uniforms.d.value.set(this.q[0] * k, 0); this.pass(this.blur, this.b); this.blur.uniforms.m.value = this.b.texture; this.blur.uniforms.d.value.set(0, this.q[1] * k); this.pass(this.blur, this.a); }
      f.b.value = this.a.texture;
    }
    f.bloom.value = this.on ? .75 : 0; f.m.value = this.main.texture; this.pass(this.fin, null);
  }
}
export { T };
