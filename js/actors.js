// People and creatures, built from code and animated by hand-written motion.
import { T, Build, mats, glow, lerp, clamp, rnd } from './gfx.js';
const V = (a) => a.map(p => new T.Vector2(p[0], p[1]));

// ---- people ----------------------------------------------------------------
export const CAST = {
  hero:    { skin: '#d9a07a', hair: '#4a2f26', style: 'mop', coat: '#f0b429', trim: '#3f6f78', leg: '#39485a', fork: 1 },
  pip:     { skin: '#8a5a3c', hair: '#2a1c1c', style: 'puffs', coat: '#f0b429', trim: '#c9604a', leg: '#5a4148', s: .92, voice: { p: 74 } },
  oona:    { skin: '#e4bfa4', hair: '#e9e6e0', style: 'bun', coat: '#2f5f68', trim: '#d9a441', leg: '#2c2f3c', s: 1.04, long: 1, trumpet: 1, voice: { p: 57 } },
  bastian: { skin: '#5f3f2e', hair: '#1c1718', style: 'beard', coat: '#8a4a5a', trim: '#e0b04a', leg: '#33303c', s: 1.1, long: 1, fork: 1, voice: { p: 45 } },
  sable:   { skin: '#eccdb4', hair: '#1f2a44', style: 'long', coat: '#4a4f8a', trim: '#cfd6ee', leg: '#262a3c', s: 1.02, fork: 1, voice: { p: 66 } },
  corrie:  { skin: '#c98f72', hair: '#c9c4bc', style: 'souwester', coat: '#d9803c', trim: '#46505a', leg: '#46505a', voice: { p: 48 } },
  bibi:    { skin: '#c68a5e', hair: '#7a2f2a', style: 'bob', coat: '#f0b429', trim: '#6fb0a4', leg: '#4a3f52', s: .86, voice: { p: 78 } },
  ignace:  { skin: '#7a4d36', hair: '#d9a441', style: 'crop', coat: '#c9604a', trim: '#f0dfb8', leg: '#3a3440', s: 1.05, fork: 1, voice: { p: 60 } },
  tock:    { skin: '#ead0ba', hair: '#8a7f78', style: 'bald', coat: '#6a7a4a', trim: '#e8d6b4', leg: '#4a4238', s: .95, long: 1, voice: { p: 69 } }
};
export function person(id, over = {}) {
  const o = { ...CAST[id], ...over }, g = new T.Group(), mat = mats.toonAlive, P = {};
  const add = (name, b, x, y, z, parent = g) => { const m = b.mesh(mat); m.receiveShadow = false; m.position.set(x, y, z); parent.add(m); return P[name] = m; };
  for (const [n, s] of [['legL', -1], ['legR', 1]]) { const b = new Build(1); b.cyl(.1, .095, .46, o.leg, { y: -.46, n: 9, jit: 0 }).add(new T.CapsuleGeometry(.105, .13, 3, 8), '#3a3036', { y: -.5, z: .06, rx: 1.45, jit: 0 }).cyl(.125, .115, .2, '#3a3036', { y: -.5, n: 9, jit: 0 }); add(n, b, s * .125, .6, 0); }
  const hem = o.long ? .22 : .5; // oilskin: a bell of a coat
  const B = new Build(2); B.add(new T.LatheGeometry(V([[.02, 1.36], [.12, 1.35], [.2, 1.27], [.25, 1.1], [.28, .85], [.36, hem + .08], [.4, hem], [.37, hem - .01], [.27, .85]]), 16), o.coat, { jit: 0 }); B.add(new T.TorusGeometry(.385, .026, 6, 20), o.trim, { y: hem + .02, rx: Math.PI / 2, jit: 0 }); B.add(new T.TorusGeometry(.17, .06, 7, 14), o.trim, { y: 1.31, rx: Math.PI / 2 + .12, jit: 0 }); for (let i = 0; i < 3; i++) B.ball(.03, '#d9a441', { y: 1.12 - i * .17, z: .265 + i * .028, d: 1, jit: 0 }); B.ball(.17, o.coat, { y: 1.27, z: -.17, sy: .8, sz: .6, smooth: 1, jit: 0 }); add('body', B, 0, 0, 0);
  const H = new Build(3), sk = o.skin, hr = o.hair; H.cyl(.075, .08, .14, sk, { y: -.06, n: 8, jit: 0 }); H.ball(.235, sk, { y: .22, sy: 1.06, smooth: 1, jit: 0 }); for (const s of [-1, 1]) { H.ball(.05, sk, { x: s * .232, y: .2, sz: .6, smooth: 1, jit: 0 }); H.ball(.036, '#1d1822', { x: s * .088, y: .225, z: .212, sy: 1.35, sz: .5, smooth: 1, jit: 0 }); H.ball(.011, '#ffffff', { x: s * .088 + .012, y: .247, z: .231, smooth: 1, jit: 0, boost: 1.5 }); H.box(.085, .017, .02, hr, { x: s * .09, y: .305, z: .216, rz: s * -.12, jit: 0 }); H.ball(.035, '#e07a6a', { x: s * .145, y: .165, z: .172, sz: .25, smooth: 1, jit: 0 }); } H.ball(.032, sk, { y: .18, z: .24, smooth: 1, jit: 0 });
  const cap = (r = .252, y = .25, cut = 1.75, tilt = -.35) => H.add(new T.SphereGeometry(r, 16, 10, 0, 6.283, 0, cut), hr, { y, rx: tilt, jit: .03 });
  switch (o.style) {
    case 'mop': cap(); for (const [x, y, z, r] of [[-.12, .42, .12, .1], [.05, .45, .13, .11], [.16, .39, .1, .09], [0, .48, -.04, .13], [-.17, .36, -.02, .1], [.18, .34, -.06, .1], [0, .3, -.2, .14]]) H.ball(r, hr, { x, y, z, d: 1, jit: .06 }); break;
    case 'puffs': cap(); for (const s of [-1, 1]) { H.ball(.15, hr, { x: s * .23, y: .42, z: -.05, d: 2, jit: .1 }); H.add(new T.TorusGeometry(.07, .022, 6, 10), '#c9604a', { x: s * .16, y: .37, z: -.03, ry: s * .9, jit: 0 }); } break;
    case 'bun': cap(); H.ball(.14, hr, { y: .5, z: -.08, d: 2, jit: .05 }); H.cyl(.012, .012, .4, '#d9a441', { y: .5, z: -.08, rz: 1.2, mid: 1, jit: 0 }); break;
    case 'beard': cap(.25, .25, 1.5, -.3); H.ball(.17, hr, { y: .06, z: .11, sy: 1.1, sz: .75, d: 2, jit: .08 }); H.add(new T.TorusGeometry(.062, .009, 5, 14), '#d9a441', { x: .09, y: .225, z: .222, jit: 0 }); break;
    case 'long': cap(.255, .25, 1.8, -.3); H.ball(.2, hr, { y: .08, z: -.14, sy: 1.7, sz: .6, sx: 1.15, d: 2, jit: .05 }); H.ball(.09, hr, { x: -.13, y: .35, z: .17, sy: 1.3, d: 1, jit: .04 }); H.box(.06, .3, .03, '#cfd6ee', { x: -.19, y: .08, z: .14, rz: .1, jit: 0 }); break;
    case 'souwester': cap(); H.add(new T.LatheGeometry(V([[0, .25], [.13, .23], [.24, .1], [.27, 0], [.42, -.07], [.41, -.09], [.25, -.03]]), 16), '#e6b23c', { y: .34, rx: -.18, jit: 0 }); H.ball(.13, hr, { y: .06, z: .13, sy: .9, sz: .7, d: 2, jit: .08 }); break;
    case 'bob': cap(.262, .25, 2.0, -.28); for (const s of [-1, 1]) H.ball(.12, hr, { x: s * .19, y: .13, z: .03, sy: 1.3, d: 2, jit: .04 }); H.ball(.045, '#6fb0a4', { x: .2, y: .37, z: .1, jit: 0 }); break;
    case 'crop': cap(.248, .26, 1.5, -.3); break;
    case 'bald': for (const s of [-1, 1]) H.ball(.09, hr, { x: s * .2, y: .22, z: -.07, sy: 1.3, d: 1, jit: .06 }); for (const s of [-1, 1]) H.add(new T.TorusGeometry(.06, .012, 5, 14), '#d9a441', { x: s * .088, y: .225, z: .225, jit: 0 }); H.ball(.06, hr, { y: .13, z: .22, sx: 1.7, sy: .5, d: 1, jit: 0 }); break;
  }
  add('head', H, 0, 1.33, 0); { const b = new Build(4); b.ball(.03, '#6a2f30', { sx: 1.4, sy: .5, sz: .4, smooth: 1, jit: 0 }); add('mouth', b, 0, .1, .222, P.head); }
  for (const [n, s] of [['armL', -1], ['armR', 1]]) { const b = new Build(5); b.cyl(.075, .125, .46, o.coat, { y: -.46, n: 10, jit: 0 }).cyl(.128, .128, .04, o.trim, { y: -.46, n: 10, jit: 0 }).ball(.07, sk, { y: -.52, smooth: 1, jit: 0 }); add(n, b, s * .24, 1.23, 0); }
  if (o.fork) { const b = new Build(6); b.cyl(.025, .03, 1.15, '#5d3c2a', { y: -.62, n: 7, jit: 0 }).box(.25, .045, .045, '#e6b850', { y: .52, jit: 0 }).box(.042, .4, .042, '#e6b850', { x: -.105, y: .54, jit: 0 }).box(.042, .4, .042, '#e6b850', { x: .105, y: .54, jit: 0 }); add('fork', b, 0, -.52, .04, P.armR); P.fork.rotation.x = 1.35; P.tip = new T.Object3D(); P.tip.position.set(0, .9, 0); P.fork.add(P.tip); P.gl = glow(0xffd890, .9, 0); P.tip.add(P.gl); }
  if (o.trumpet) { const b = new Build(6); b.cyl(.13, .02, .4, '#e6b850', { jit: 0, n: 10 }); add('horn', b, .27, .22, .05, P.head); P.horn.rotation.set(.3, 0, -.9); }
  g.scale.setScalar(o.s || 1); g.userData = { P, t: rnd(9), blink: 2, talk: 0, cast: 0, sit: 0, walk: 0, id }; return g;
}
// speed 0..1+, plus one-shot poses held in userData (cast, roll, block, hurt)
export function animPerson(g, dt, speed) {
  const u = g.userData, P = u.P; u.walk = lerp(u.walk, speed, 1 - Math.exp(-dt * 10)); u.t += dt * (2 + u.walk * 9); const w = u.walk, s = Math.sin(u.t), c = Math.cos(u.t);
  P.legL.rotation.x = s * .85 * w; P.legR.rotation.x = -s * .85 * w; P.legL.position.y = .6 + Math.max(0, c) * .07 * w; P.legR.position.y = .6 + Math.max(0, -c) * .07 * w;
  const bob = Math.abs(c) * .055 * w + Math.sin(u.t * .8) * .008 * (1 - w); P.body.position.y = bob; P.body.rotation.set(w * .13, s * .07 * w, s * .03 * w); P.body.scale.set(1 - .02 * w * Math.abs(s), 1, 1 + .05 * w * Math.abs(s));
  P.head.position.set(0, 1.33 + bob, w * .1); P.head.rotation.x = lerp(P.head.rotation.x, (u.look || 0) + (u.talk > 0 ? Math.sin(u.t * 5) * .05 : 0), .2); P.head.rotation.y = lerp(P.head.rotation.y, u.turn || 0, .1);
  P.armL.position.y = P.armR.position.y = 1.23 + bob; P.armL.rotation.set(-s * .8 * w, 0, -.16 - .05 * w); P.armR.rotation.set(s * .5 * w - .12, 0, .16);
  if (u.talk > 0) { u.talk -= dt; P.armL.rotation.x = -.5 + Math.sin(u.t * 2.3) * .28; P.armL.rotation.z = -.4; P.mouth.scale.y = 1 + 2.6 * Math.abs(Math.sin(u.t * 9)); } else P.mouth.scale.y = 1;
  if (u.cast > 0) { u.cast -= dt; const k = clamp(u.cast * 3.2); P.armR.rotation.set(-1.75 * k, 0, .1); if (P.fork) P.fork.rotation.x = lerp(1.35, 1.6, k); P.body.rotation.y -= .25 * k; }
  if (u.block > 0) { u.block -= dt; P.armR.rotation.x = -1.4; P.armL.rotation.x = -1.2; }
  if (u.aim) { P.armR.rotation.x = -2.3; }
  g.children[0] && (u.blink -= dt) < 0 && (u.blink = rnd(1.5, 5)); P.head.scale.y = 1;
}

// ---- Moss, the gardener: a topiary with opinions ------------------------------
export function moss() {
  const g = new T.Group(), b = new Build(8), P = {}; b.cyl(.55, .4, .5, '#c4704c', { n: 12, jit: .02 }).cyl(.6, .6, .12, '#d48460', { y: .45, n: 12, jit: .02 }).ball(.72, '#5a8f52', { y: 1.15, d: 2, jit: .22 }); const m = b.mesh(mats.toonAlive); g.add(m); P.body = m;
  const h = new Build(9); h.ball(.48, '#6aa35a', { d: 2, jit: .22 }); for (const s of [-1, 1]) { h.ball(.06, '#1d1822', { x: s * .16, y: .05, z: .43, smooth: 1, jit: 0 }); h.ball(.018, '#fff', { x: s * .16 + .02, y: .08, z: .485, jit: 0, boost: 1.5 }); h.ball(.14, '#5a8f52', { x: s * .17, y: .17, z: .38, sy: .5, d: 1, jit: .2 }); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; h.ball(.07, '#ef6f6c', { x: .22 + Math.cos(a) * .09, y: .42 + Math.sin(a) * .06, z: .12, d: 1, jit: 0 }); } h.ball(.05, '#ffe08a', { x: .22, y: .43, z: .17, jit: 0 }); P.head = h.mesh(mats.toonAlive); P.head.position.y = 2.1; g.add(P.head);
  for (const s of [-1, 1]) { const a = new Build(10); a.cyl(.07, .1, .8, '#6a4a3a', { y: -.8, n: 6 }).ball(.2, '#5a8f52', { y: -.85, d: 1, jit: .2 }).ball(.2, '#6aa35a', { d: 1, jit: .2 }); const q = a.mesh(mats.toonAlive); q.position.set(s * .7, 1.45, 0); q.rotation.z = s * .35; g.add(q); P[s < 0 ? 'armL' : 'armR'] = q; }
  g.userData = { P, t: 0, talk: 0, id: 'moss' }; return g;
}
export function animMoss(g, dt) { const u = g.userData, P = u.P; u.t += dt; const k = u.talk > 0 ? 1 : 0; u.talk -= dt; P.head.position.y = 2.1 + Math.sin(u.t * 1.7) * .04 + k * Math.abs(Math.sin(u.t * 9)) * .07; P.head.rotation.z = Math.sin(u.t * .9) * .08; P.armL.rotation.x = -k * .8 + Math.sin(u.t * 1.3) * .1; P.armR.rotation.x = Math.sin(u.t * 1.1) * .1 - k * .4 * Math.abs(Math.sin(u.t * 4)); }

export function cat() {
  const g = new T.Group(), b = new Build(14), c = '#e08a4a', d = '#f5e6c8'; b.add(new T.CapsuleGeometry(.13, .28, 4, 10), c, { y: .28, rx: Math.PI / 2, jit: .08 }).ball(.14, c, { y: .43, z: .25, smooth: 1, jit: .05 }).ball(.07, d, { y: .39, z: .35, smooth: 1, jit: 0 }); for (const s of [-1, 1]) { b.cone(.05, .11, c, { x: s * .08, y: .52, z: .24, n: 4, jit: 0 }); b.ball(.022, '#1d1822', { x: s * .055, y: .45, z: .378, smooth: 1, jit: 0 }); for (const z of [-.14, .14]) b.cyl(.035, .035, .22, z > 0 ? d : c, { x: s * .08, z, n: 6, jit: 0 }); } g.add(b.mesh(mats.toonAlive)); const t = new Build(15); t.cyl(.025, .04, .42, c, { n: 6, jit: .05 }); const q = t.mesh(mats.toonAlive); q.position.set(0, .34, -.25); q.rotation.x = -.5; g.add(q); g.scale.setScalar(1.35); g.userData = { t: 0, tail: q, id: 'cat' }; return g;
}

// ---- the Muffled: creatures of felt, cork and lint, spun out of silence ---------
const wool = (r, d = 2, amt = .16, seed = 1) => { const g = new T.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + amt * Math.sin(x * 9 / r + seed) * Math.cos(y * 8 / r) * Math.sin(z * 9 / r + seed * 2); p.setXYZ(i, x * n, y * n, z * n); } g.computeVertexNormals(); return g; };
const EYE = '#ffcf5a';
export const FOES = {
  muffle: { name: 'Muffle', hp: 34, dmg: 9, speed: 3.6, r: .65, reach: 2, wind: .65, xp: 14, kind: 'hop' },
  moth:   { name: 'Felt moth', hp: 26, dmg: 8, speed: 3.2, r: .55, reach: 12, wind: .8, xp: 16, kind: 'shoot', fly: 1.7 },
  damper: { name: 'Damper', hp: 95, dmg: 18, speed: 2.1, r: 1.05, reach: 3.4, wind: 1.05, xp: 34, kind: 'slam', armour: .45 },
  bramble: { name: 'The Overgrown Quiet', hp: 420, dmg: 17, speed: 2.8, r: 1.7, reach: 5, wind: 1, xp: 130, kind: 'slam', boss: 1 },
  velvet: { name: 'Velvet, Who Ate the Dusk', hp: 520, dmg: 13, speed: 4, r: 1.5, reach: 15, wind: .75, xp: 170, kind: 'shoot', fly: 2.7, boss: 1 },
  sable:  { name: 'Sable, Muffled', hp: 560, dmg: 14, speed: 5, r: .5, reach: 13, wind: .6, xp: 210, kind: 'duel', boss: 1 },
  hollow: { name: 'The Hollow Bell', hp: 1150, dmg: 16, speed: 2.4, r: 2.4, reach: 18, wind: .9, xp: 0, kind: 'bell', fly: 1.4, boss: 1 },
  dummy:  { name: 'Practice buoy', hp: 1e9, dmg: 0, speed: 0, r: .5, reach: 0, wind: 9, xp: 0, kind: 'none' },
  rival:  { name: 'Ignace', hp: 260, dmg: 11, speed: 5, r: .5, reach: 12, wind: .7, xp: 80, kind: 'duel', boss: 1 }
};
export function creature(k) {
  const g = new T.Group(), b = new Build(40), e = new Build(41), P = {}; const eyes = (x, y, z, r) => { for (const s of [-1, 1]) { e.cyl(r * (s < 0 ? 1 : .8), r * (s < 0 ? 1 : .8), .06, EYE, { x: s * x, y, z, rx: Math.PI / 2, mid: 1, n: 12, boost: 2.6, jit: 0 }); for (const q of [-.3, .3]) e.ball(r * .16, '#2a2030', { x: s * x + q * r, y, z: z + .045, jit: 0 }); } };
  const stitch = (w, y, z) => { b.box(w, .03, .03, '#241c2c', { y, z, jit: 0 }); for (let i = 0; i < 5; i++) b.box(.03, .13, .035, '#241c2c', { x: (i / 4 - .5) * w * .9, y: y - .05, z, jit: 0 }); };
  if (k === 'muffle') { b.add(wool(.6), '#8f7f9c', { y: .62, sy: .92, jit: .16 }); for (const s of [-1, 1]) { b.cyl(.07, .13, .34, '#c49a6c', { x: s * .3, y: 1.02, rz: -s * .5, n: 7, jit: .06 }); b.ball(.16, '#6f6080', { x: s * .28, y: .1, z: .1, sy: .6, d: 1, jit: .1 }); } eyes(.2, .74, .55, .115); stitch(.36, .5, .6); }
  if (k === 'moth' || k === 'velvet') { const c = k === 'moth' ? '#b08a94' : '#6a3f66', c2 = k === 'moth' ? '#d9b8a4' : '#c46a7c'; b.add(wool(.34, 2, .2), c, { sz: 1.5, jit: .14 }); b.add(wool(.26, 2, .2, 3), c2, { z: .5, y: .08, jit: .1 }); for (const s of [-1, 1]) b.cyl(.012, .03, .5, '#c49a6c', { x: s * .12, y: .3, z: .62, rz: -s * .4, rx: .5, n: 5 }); eyes(.12, .13, .74, .075); for (const s of [-1, 1]) { const w = new Build(42), sh = new T.Shape(); sh.moveTo(0, .35); sh.quadraticCurveTo(.8, .9, 1.35, .55); sh.quadraticCurveTo(1.3, .05, .7, -.05); sh.quadraticCurveTo(1.05, -.6, .55, -.85); sh.quadraticCurveTo(.1, -.7, 0, -.25); const G = new T.ExtrudeGeometry(sh, { depth: .04, bevelEnabled: false, curveSegments: 6 }); w.add(G, c, { rx: Math.PI / 2, sx: s, jit: .08 }); w.cyl(.2, .2, .07, c2, { x: s * .85, z: -.32 * -1, n: 12, mid: 1, jit: 0 }); w.cyl(.1, .1, .09, EYE, { x: s * .85, z: .32, n: 12, mid: 1, jit: 0 }); const m = w.mesh(new T.MeshToonMaterial({ vertexColors: true, side: T.DoubleSide, gradientMap: mats.toon.gradientMap })); m.position.set(s * .15, .1, 0); g.add(m); P[s < 0 ? 'wL' : 'wR'] = m; } if (k === 'velvet') g.scale.setScalar(2.5); }
  if (k === 'damper') { b.box(1.7, 1.5, 1.1, '#5f6478', { y: .6, jit: .1 }).add(wool(.75, 2, .12), '#a49ab0', { y: 2, sx: 1.15, sy: .6, jit: .14 }); b.box(1.8, .25, 1.2, '#c49a6c', { y: 1.15 }); eyes(.33, 1.65, .72, .15); for (const s of [-1, 1]) { b.cyl(.25, .3, .6, '#4a4e60', { x: s * .5, n: 7 }); const a = new Build(43); a.cyl(.16, .2, 1, '#4a4e60', { y: -1, n: 7 }).box(.75, .6, .75, '#a8604c', { y: -1.5, jit: .1 }); const m = a.mesh(mats.toon); m.position.set(s * 1.12, 1.9, 0); g.add(m); P[s < 0 ? 'aL' : 'aR'] = m; } }
  if (k === 'bramble') { b.add(wool(1.6, 3, .1), '#7a8a6a', { y: 1.65, jit: .16 }); for (let i = 0; i < 8; i++) b.add(new T.TorusGeometry(1.55, .09, 5, 22, 4.6), '#54403a', { y: 1.65, rx: i * .8, ry: i * 1.3, jit: .05 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.acos(1 - 2 * (i + .5) / 26); b.cone(.12, .5, '#c4704c', { x: Math.sin(q) * Math.cos(a) * 1.7, y: 1.65 + Math.cos(q) * 1.7, z: Math.sin(q) * Math.sin(a) * 1.7, n: 5, rz: -Math.cos(a) * q, rx: Math.sin(a) * q, mid: 1 }); } eyes(.55, 2, 1.5, .28); stitch(.9, 1.4, 1.62); for (const s of [-1, 1]) b.cyl(.14, .3, .9, '#c49a6c', { x: s * .8, y: 2.8, rz: -s * .5, n: 7 }); }
  if (k === 'hollow') { const pts = [[0, 4.4], [.8, 4.3], [1.5, 3.8], [1.9, 2.8], [2.2, 1.4], [2.9, .4], [3.5, 0], [3.3, -.1], [2.5, .3], [1.9, 1.5], [1.5, 3.4], [0, 4]].map(p => new T.Vector2(p[0] * .8, p[1] * .8)); b.add(new T.LatheGeometry(pts, 22), '#7c8494', { jit: .06 }); for (let i = 0; i < 4; i++) b.add(new T.TorusGeometry([1.35, 1.72, 2.1, 2.55][i], .07, 5, 28), '#b08a4a', { y: [2.9, 1.9, 1, .32][i], rx: Math.PI / 2, jit: 0 }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; b.add(wool(.3 + (i % 3) * .09, 1, .2, i), '#a9a4b0', { x: Math.cos(a) * 2.6, y: -.1 - (i % 4) * .22, z: Math.sin(a) * 2.6, sy: 1.8, jit: .12 }); } eyes(.55, 2.3, 1.62, .3); const i = new Build(44); i.ball(.9, '#8fd4ff', { boost: 2, d: 2, y: .4, jit: 0 }); P.core = i.mesh(mats.glowAlive, false, false); g.add(P.core); const q = glow(0x8fd4ff, 9, .5); q.position.y = .2; g.add(q); }
  if (k === 'dummy') { b.cyl(.06, .06, 1, '#7a5438').ball(.45, '#e0673c', { y: 1.15, d: 2, jit: .03 }).add(new T.TorusGeometry(.45, .07, 6, 18), '#f5e6c8', { y: 1.15, rx: Math.PI / 2, jit: 0 }).cone(.12, .3, '#d9a441', { y: 1.55 }); }
  if (b.pos.length) { P.body = b.mesh(mats.toon); g.add(P.body); } if (e.pos.length) { P.eyes = e.mesh(mats.glowAlive, false, false); g.add(P.eyes); }
  g.userData.P = P; return g;
}
