// The island of Hollowbell: terrain, buildings, planting, interiors, light.
import { T, U, Build, L, mats, glow, makeSky, makeWater, seeded, clamp, lerp, smooth, rnd } from './gfx.js';
import { ISLES, HALL, UNDER, DELVE, areaOf, hash, noise, pathNear, rawIsle, scatter, LAND, board } from './islands.js';
export { HALL, UNDER, DELVE, ISLES, areaOf };

export const SITES = {
  quay: { x: 0, z: 90, r: 11, h: 1.5 }, village: { x: 0, z: 62, r: 15, h: 3 }, court: { x: 0, z: 10, r: 25, h: 8 }, school: { x: 0, z: -34, r: 27, h: 8 },
  garden: { x: -64, z: 14, r: 21, h: 6 }, wood: { x: 62, z: -34, r: 21, h: 4 }, islet: { x: 105, z: -67, r: 8, h: 2.2 }, cliff: { x: -30, z: -84, r: 13, h: 21 }, duel: { x: 48, z: 42, r: 11, h: 6 }
};
export const PATHS = [
  [[0, 90, 1.5], [0, 62, 3], [0, 34, 8], [0, 10, 8]], [[-20, 10, 8], [-44, 14, 6.4], [-64, 14, 6]], [[20, 6, 8], [42, -14, 5], [62, -34, 4], [82, -51, 1.3]],
  [[-20, 0, 8], [-40, -22, 10], [-52, -52, 15], [-30, -84, 21]], [[4, 60, 3], [28, 54, 5], [48, 42, 6]]
];
// Zones that silence can drain: garden, wood, cliff, school. Same order as the bells.
export const ZONES = [[-64, 14, 46], [72, -44, 56], [-34, -76, 44], [0, -4, 46]];
const ROOMS = {
  hall: [[-9, 9, -22, 16]],
  under: [[-4, 4, 40, 54], [-2, 2, 26, 40], [-9, 9, 8, 26], [-2, 2, -6, 8], [-7, 7, -22, -6], [-2, 2, -34, -22]]
};
const ARENA = { x: UNDER.x, z: -52, r: 19 };

const pathInfo = (x, z) => pathNear(PATHS, x, z);
function rawHeight(x, z) {
  const d = Math.hypot(x, z), a = Math.atan2(z, x), R = 104 + 9 * Math.sin(a * 3 + 1) + 6 * Math.sin(a * 7 + 2) + 4 * noise(x * .08, z * .08), e = (R - d) / 22;
  let h = e < 0 ? Math.max(-7, e * 5) : Math.min(1, e) * 3.2 + e * .6 * Math.min(1, e) + (noise(x * .035 + 9, z * .035) - .35) * 9 * clamp(e) + (noise(x * .11, z * .11) - .5) * 1.6 * clamp(e);
  { const w = 1 - smooth(16, 44, Math.hypot(x + 34, z + 78)); h = lerp(h, Math.max(h, 18 + noise(x * .1, z * .1) * 3), w * clamp(e * 2 + 1)); }
  { const w = 1 - smooth(5, 11, Math.hypot(x - 91, z + 57)); h = lerp(h, -2.6, w); }
  const [pd, ph] = pathInfo(x, z); h = lerp(h, ph, 1 - smooth(2.6, 9, pd));
  for (const k in SITES) { const s = SITES[k], w = 1 - smooth(s.r, s.r * (k === 'islet' ? 1.45 : 1.55), Math.hypot(x - s.x, z - s.z)); h = lerp(h, s.h, w); }
  return h;
}
ISLES.main.raw = rawHeight;
export function isleAt(x, z) { for (const k in ISLES) { const I = ISLES[k]; if (Math.abs(x - I.x) < I.half && Math.abs(z - I.z) < I.half) return I; } return null; }
export function nearIsle(x, z) { let b = null, m = 1e9; for (const k in ISLES) { const I = ISLES[k], d = Math.hypot(x - I.x, z - I.z) - I.r; if (d < m) { m = d; b = I; } } return b; }
function gridOf(I) { if (I.grid) return I.grid; const n = I.n, c = I.half * 2 / n, g = new Float32Array((n + 1) ** 2); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = i * c - I.half, z = j * c - I.half; g[j * (n + 1) + i] = I.raw ? I.raw(x, z) : rawIsle(I, x, z); } I.cell = c; return I.grid = g; }
export function terrain(x, z) { const I = isleAt(x, z); if (!I) return -7; const g = gridOf(I), n = I.n, u = clamp((x - I.x + I.half) / I.cell, 0, n - .001), v = clamp((z - I.z + I.half) / I.cell, 0, n - .001), i = Math.floor(u), j = Math.floor(v), f = u - i, h = v - j, k = j * (n + 1) + i; return lerp(lerp(g[k], g[k + 1], f), lerp(g[k + n + 1], g[k + n + 2], f), h); }

export const PRESETS = {
  ember: { top: 0x2c2430, mid: 0x9a5c4c, bot: 0xe8a070, sun: [-.6, .5, .55], sunC: 0xffb07a, si: 2.7, hs: 0xb08a90, hg: 0x5a3a34, hi: 1.35, fog: 0xa8705c, near: 45, far: 300, stars: .1, aurora: 0, cloud: .95, water: .7 },
  mire: { top: 0x3a5a5c, mid: 0x9ab4a0, bot: 0xd0d4a8, sun: [.5, .4, .6], sunC: 0xf4e4a8, si: 1.9, hs: 0xa4c0b0, hg: 0x4a5a44, hi: 1.5, fog: 0xa8b89c, near: 18, far: 190, stars: 0, aurora: 0, cloud: .9, water: .7 },
  frost: { top: 0x2f5c9c, mid: 0xa8cce8, bot: 0xf0f0f4, sun: [.7, .42, -.4], sunC: 0xffe4c4, si: 2.9, hs: 0xb8d4f8, hg: 0x8a94a8, hi: 1.4, fog: 0xc4d8ec, near: 50, far: 340, stars: 0, aurora: .25, cloud: .6, water: .85 },
  mirage: { top: 0x3a70b0, mid: 0xf0c49c, bot: 0xffe4b8, sun: [-.5, .55, -.5], sunC: 0xffdca4, si: 3.5, hs: 0xc4c8e0, hg: 0xb88a5c, hi: 1.35, fog: 0xf0d0a8, near: 60, far: 340, stars: 0, aurora: 0, cloud: .3, water: 1.05 },
  still: { top: 0x0c1020, mid: 0x3a4a68, bot: 0x8a9ab4, sun: [.2, .5, .7], sunC: 0xc4d8ff, si: 1.8, hs: 0x8a9cc4, hg: 0x3a4050, hi: 1.3, fog: 0x55657f, near: 25, far: 200, stars: 1, aurora: .6, cloud: .8, water: .5 },
  delve: { top: 0x0a0c18, mid: 0x101a2c, bot: 0x1e2c48, sun: [.3, .9, .3], sunC: 0xb4c8f4, si: 1.3, hs: 0x7a90c0, hg: 0x40465c, hi: 1.5, fog: 0x18243c, near: 12, far: 52, stars: 0, aurora: 0, cloud: 0, water: 0 },
  golden: { top: 0x3f78b8, mid: 0xf6b98a, bot: 0xffdca8, sun: [-.75, .42, .5], sunC: 0xffc27a, si: 3.1, hs: 0xa9c4e8, hg: 0xa07a5a, hi: 1.5, fog: 0xf3cfa6, near: 55, far: 270, stars: 0, aurora: 0, cloud: .75, water: 1 },
  dusk: { top: 0x1c2258, mid: 0xc0567a, bot: 0xf79a6b, sun: [-.85, .3, .25], sunC: 0xff8a5c, si: 2.1, hs: 0x7a7cc8, hg: 0x5a4058, hi: 1.35, fog: 0x9a5f7c, near: 40, far: 220, stars: .5, aurora: 0, cloud: .8, water: .7 },
  morning: { top: 0x4c8fc4, mid: 0xbfe0e6, bot: 0xf4f0dc, sun: [.6, .7, .45], sunC: 0xfff0cc, si: 2.8, hs: 0xc4e0f4, hg: 0x8a9468, hi: 1.6, fog: 0xd6e8e4, near: 50, far: 260, stars: 0, aurora: 0, cloud: .9, water: 1.05 },
  night: { top: 0x070d2c, mid: 0x1f3468, bot: 0x3f6a94, sun: [.4, .62, -.55], sunC: 0xa9c8ff, si: 1.7, hs: 0x5a7cc4, hg: 0x2e3a58, hi: 1.25, fog: 0x24406a, near: 26, far: 170, stars: 1, aurora: 0, cloud: .45, water: .42 },
  aurora: { top: 0x060a26, mid: 0x18305c, bot: 0x3c7a8c, sun: [.5, .6, .4], sunC: 0xb4d4ff, si: 1.8, hs: 0x5c9cc4, hg: 0x3a3a64, hi: 1.35, fog: 0x1f4a64, near: 34, far: 210, stars: 1, aurora: 1, cloud: .2, water: .45 },
  dawn: { top: 0x5a8fd0, mid: 0xffc2b0, bot: 0xfff0c4, sun: [.7, .36, .55], sunC: 0xffd49a, si: 3.3, hs: 0xc4d0f4, hg: 0xb08a6a, hi: 1.7, fog: 0xffdcc0, near: 60, far: 290, stars: 0, aurora: 0, cloud: .8, water: 1.1 },
  hall: { top: 0x241a2c, mid: 0x3a2836, bot: 0x3a2836, sun: [-.6, .8, .35], sunC: 0xffe2bc, si: 1.7, hs: 0xc4b8c0, hg: 0x5c566c, hi: 1.45, fog: 0x4a3a44, near: 22, far: 72, stars: 0, aurora: 0, cloud: 0, water: 0 },
  under: { top: 0x080b16, mid: 0x0c1424, bot: 0x1c3050, sun: [.3, .9, .3], sunC: 0xb4d4f4, si: 1.5, hs: 0x7ea4d0, hg: 0x46506c, hi: 1.75, fog: 0x1c3050, near: 14, far: 60, stars: 0, aurora: 0, cloud: 0, water: 0 }
};

const TMP = new T.Color(); const TG = [];
function treeGeo(k) {
  if (TG[k]) return TG[k]; const b = new Build(110 + k), r = seeded(40 + k), P = [], N = [], V = [], K = [], limb = (x, y, z, h, a, t, w) => b.push(x, y, z, a, 1, 0, t).cyl(w * .5, w, h, '#6a4a3a').pop();
  if (k === 0) { b.cyl(.15, .34, 3.2, '#6a4a3a'); for (let i = 0; i < 5; i++) limb(0, 1.9 + i * .28, 0, 2, i * 1.3, .75, .1); } if (k === 1) b.cyl(.06, .3, 7.4, '#54403a'); if (k === 2) { b.cyl(.18, .46, 2.6, '#4c4350', { rz: .12 }); limb(-.25, 2.3, 0, 2.6, .3, .7, .2); limb(-.25, 2.4, 0, 2.2, 3.3, .6, .17); limb(-.2, 2.3, 0, 2, 1.8, .9, .13); }
  const quad = (c, u, v, n, s) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, d]) => [c[0] + u[0] * a + v[0] * d, c[1] + u[1] * a + v[1] * d, c[2] + u[2] * a + v[2] * d]); for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...q[i]); N.push(...n); V.push([0, 1, 1, 0][i], [1, 1, 0, 0][i]); K.push(s, s, s); } };
  const puff = (cx, cy, cz, rx, ry, n, size) => { for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - y * y), a = i * 2.4 + r(), d = [Math.cos(a) * q, y, Math.sin(a) * q], m = .55 + r() * .45, t = r() * 6.28, up = [-Math.sin(a) * Math.cos(t) - d[0] * y * Math.sin(t), q * Math.sin(t), Math.cos(a) * Math.cos(t) - d[2] * y * Math.sin(t)], ri = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]], s = size * (.75 + r() * .5); quad([cx + d[0] * rx * m, cy + d[1] * ry * m, cz + d[2] * rx * m], ri.map(v => v * s), up.map(v => v * s), [d[0], d[1] + .45, d[2]], .5 + .32 * m + .26 * y); } };
  if (k === 0) { puff(0, 4.4, 0, 1.75, 1.45, 34, .95); puff(1.2, 3.5, .5, 1, .8, 11, .8); puff(-1.1, 3.6, -.4, 1.05, .85, 11, .8); } if (k === 2) { puff(-1.9, 4.6, .4, 1.5, .55, 17, .8); puff(1.1, 4.4, -.4, 1.4, .5, 15, .8); puff(0, 3.9, 1.5, 1, .4, 9, .7); }
  if (k === 1) for (let t = 0; t < 8; t++) { const y = 1.3 + t * .78, R = 2 - t * .225, n = t < 5 ? 7 : 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + t * .7 + r() * .3, c = Math.cos(a), s = Math.sin(a), w = R * .62; quad([c * R * .52, y, s * R * .52], [-s * w, 0, c * w], [-c * R * .55, .34 * R, -s * R * .55], [c * .8, .75, s * .8], .55 + t * .055); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return TG[k] = [b.geo(), g];
}
const STONE = '#cdbb9f', STONE2 = '#a8957c', COPPER = '#4fa392', COPPER2 = '#3b8577', BRASS = '#d9a441', DARK = '#3b3440', WOOD = '#7a5438', WARM = '#ffc46b';

const NONE = [];
import { BELLS } from './quests.js';
export class World {
  constructor(scene) {
    this.scene = scene; this.U = U; this.terrain = terrain; this.mainPaths = PATHS; this.hash = new Map(); this.mouths = {}; this.wisps = []; this.camps = []; this.chests = []; this.chimes = []; ISLES.main.seed = 1; this.far = new T.Group(); this.sea = new T.Group(); this.delve = new T.Group(); scene.add(this.far, this.sea, this.delve); this.out = new T.Group(); this.hall = new T.Group(); this.under = new T.Group(); scene.add(this.out, this.hall, this.under);
    this.area = 'out'; this.col = []; this.decks = []; this.lamps = {}; this.bells = []; this.spin = []; this.time = 0;
    this.sky = makeSky(); scene.add(this.sky);
    this.sun = new T.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); const c = this.sun.shadow.camera; c.left = c.bottom = -32; c.right = c.top = 32; c.near = 1; c.far = 160; this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .06;
    this.hemi = new T.HemisphereLight(0xffffff, 0x888888, 1.4); scene.add(this.sun, this.sun.target, this.hemi); scene.fog = new T.Fog(0xffffff, 50, 250);
    this.cur = null; this.water = makeWater(); this.sea.add(this.water); this.grassField();
    this.ground(ISLES.main, this.out); this.school(); this.village(); this.garden(); this.woodland(); this.cliff(); this.duel(); this.planting(); this.interiors(); this.extras(ISLES.main, this.out); ISLES.main.g = this.out; this.setIsle(ISLES.main);
    ZONES.forEach((z, i) => U.uZones.value[i].set(z[0], z[1], z[2], 999)); this.preset('golden', 0);
  }
  // ---- queries ----
  height(x, z) { if (x > 4000) return 0; let h = terrain(x, z); for (const d of this.decks) if (x > d[0] && x < d[1] && z > d[2] && z < d[3]) h = Math.max(h, d[4]); return h; }
  surface(x, z) { if (x > 4000) return areaOf(x) === 'hall' ? 'wood' : 'stone'; for (const d of this.decks) if (x > d[0] && x < d[1] && z > d[2] && z < d[3]) return d[5] || 'wood'; const I = isleAt(x, z); if (!I) return 'grass'; return I.id === 'main' ? Math.hypot(x, z - 10) < 24 || pathInfo(x, z)[0] < 2.2 ? 'stone' : 'grass' : pathNear(I.P, x - I.x, z - I.z)[0] < 2.2 ? 'stone' : 'grass'; }
  inRoom(x, z) { const n = areaOf(x), o = n === 'hall' ? HALL : n === 'under' ? UNDER : DELVE; if (n === 'under' && Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.r - .5) return true; return (ROOMS[n] || []).some(r => x - o.x >= r[0] && x - o.x <= r[1] && z - o.z >= r[2] && z - o.z <= r[3]); }
  // slide a circle through the world; returns the resolved [x, z]
  move(x, z, nx, nz, r = .45, swim = false) {
    const ok = (a, b) => { if (a > 4000) return this.inRoom(a + r, b) && this.inRoom(a - r, b) && this.inRoom(a, b + r) && this.inRoom(a, b - r); const h = this.height(a, b), h0 = this.height(x, z); return (swim || h > .12) && (h - h0 < .22 + Math.hypot(a - x, b - z) * 1.15 || h < h0); };
    if (!ok(nx, nz)) { if (ok(nx, z)) nz = z; else if (ok(x, nz)) nx = x; else { nx = x; nz = z; } }
    for (const c of this.near(nx, nz)) { if (c.off) continue; const dx = nx - c.x, dz = nz - c.z; if (c.r) { const d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { const k = d > .001 ? m / d : 1; nx = c.x + (d > .001 ? dx : m) * k; nz = c.z + dz * k; } }
      else { if (Math.abs(dx) > c.w + c.d + r || Math.abs(dz) > c.w + c.d + r) continue; const s = Math.sin(c.a), k = Math.cos(c.a), lx = dx * k - dz * s, lz = dx * s + dz * k, ox = c.w + r - Math.abs(lx), oz = c.d + r - Math.abs(lz); if (ox > 0 && oz > 0) { let px = lx, pz = lz; if (ox < oz) px = Math.sign(lx || 1) * (c.w + r); else pz = Math.sign(lz || 1) * (c.d + r); nx = c.x + px * k + pz * s; nz = c.z - px * s + pz * k; } } }
    return [nx, nz];
  }
  blocked(x, y, z) { if (x > 4000) return !this.inRoom(x, z); if (terrain(x, z) > y - .25) return true; for (const c of this.near(x, z)) if (c.r) { if (y < c.top && Math.hypot(x - c.x, z - c.z) < c.r + .3) return true; } else if (!c.off && y < c.top) { const dx = x - c.x, dz = z - c.z, s = Math.sin(c.a), k = Math.cos(c.a); if (Math.abs(dx * k - dz * s) < c.w + .3 && Math.abs(dx * s + dz * k) < c.d + .3) return true; } return false; }
  boxCol(x, z, w, d, a = 0, h = 12) { const c = { x, z, w: w / 2, d: d / 2, a, top: terrain(x, z) + h }; return this.addCol(c, Math.hypot(w, d) / 2); }
  cirCol(x, z, r) { return this.addCol({ x, z, r }, r); }
  addCol(c, R) { this.col.push(c); R += 1.6; for (let i = Math.floor((c.x - R) / 8); i <= Math.floor((c.x + R) / 8); i++) for (let j = Math.floor((c.z - R) / 8); j <= Math.floor((c.z + R) / 8); j++) { const k = i * 8192 + j; const l = this.hash.get(k); if (l) l.push(c); else this.hash.set(k, [c]); } return c; }
  near(x, z) { return this.hash.get(Math.floor(x / 8) * 8192 + Math.floor(z / 8)) || NONE; }

  // ---- land ----
  ground(I, parent) {
    const g = gridOf(I), n = I.n, c = I.cell, N = n + 1, V = N * N, pos = new Float32Array(V * 3), nor = new Float32Array(V * 3), col = new Float32Array(V * 3), W = new Float32Array(V * 4), idx = [], H = new Uint16Array(V * 2), main = I.id === 'main', P = {}, C = new T.Color(); for (const k in I.pal) P[k] = new T.Color(I.pal[k]);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i, x = i * c - I.half, z = j * c - I.half, h = g[q], a = g[j * N + Math.max(0, i - 1)], b = g[j * N + Math.min(n, i + 1)], d = g[Math.max(0, j - 1) * N + i], e = g[Math.min(n, j + 1) * N + i]; let nx = a - b, ny = 2 * c, nz = d - e; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; pos.set([x + I.x, h, z + I.z], q * 3); nor.set([nx, ny, nz], q * 3);
      const wob = noise(x * .4, z * .4), pd = pathNear(main ? PATHS : I.P, x, z)[0], court = main ? 1 - smooth(21, 24, Math.hypot(x, z - 10)) : 0; let town = 0; if (!main && I.sites.town) town = 1 - smooth(8, 17, Math.hypot(x - I.sites.town[0], z - I.sites.town[1]) + wob * 5);
      let path = Math.max(1 - smooth(1.5, 3.4, pd + wob * 1.4), court, town * .8), sand = Math.max(1 - smooth(1.1, 2.4, h + wob * .8), I.dune ? .75 - .4 * smooth(.45, .6, noise(x * .05, z * .05)) : 0), rock = smooth(.86, .7, ny), top = I.topF ? I.topF(x, z, h) : 0; if (I.id === 'cinder') { rock = Math.max(rock, top); top = 0; } rock *= 1 - path; top *= (1 - rock) * (1 - path * .7); sand *= (1 - rock) * (1 - path) * (1 - top); const gr = Math.max(0, 1 - rock - path - sand - top); W.set([sand, rock, path, top], q * 4);
      const woods = main ? 1 - smooth(26, 46, Math.hypot(x - 66, z + 38)) : 0, moor = main ? 1 - smooth(20, 44, Math.hypot(x + 34, z + 80)) : 0; C.copy(P.grass).lerp(P.grass2, noise(x * .05 + 3, z * .05)); if (woods) C.lerp(TMP.set('#46683f'), woods); if (moor) C.lerp(TMP.set('#8a7f5c'), moor * .8); C.multiplyScalar(gr); C.add(TMP.copy(P.sand).multiplyScalar(sand)).add(TMP.copy(P.rock).multiplyScalar(rock)).add(TMP.copy(P.path).multiplyScalar(path)).add(TMP.copy(P.top).multiplyScalar(top)); col.set([C.r, C.g, C.b], q * 3);
      let dens = clamp(gr * 1.25 - .12) * (I.bare ? 1 - I.bare : 1) * smooth(.12, .42, noise(x * .13 + 7, z * .13)) + (top > .3 ? .05 : 0); if (main && Math.abs(x) < 29 && z < -10 && z > -53 || main && Math.hypot(x - 48, z - 42) < 10) dens = 0; H[q * 2] = T.DataUtils.toHalfFloat(h); H[q * 2 + 1] = T.DataUtils.toHalfFloat(dens);
      if (i < n && j < n) { const k = q + N; idx.push(q, k, q + 1, q + 1, k, k + 1); } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('color', new T.BufferAttribute(col, 3)); G.setAttribute('aW', new T.BufferAttribute(W, 4)); G.setIndex(idx); const m = new T.Mesh(G, mats.ground); m.receiveShadow = true; m.castShadow = !main; parent.add(m);
    const t = new T.DataTexture(H, N, N, T.RGFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.needsUpdate = true; I.tex = t;
  }
  setIsle(I) { if (this.isle === I || !I.tex) return; this.isle = I; U.uH.value = I.tex; const s = I.half * 2 * (I.n + 1) / I.n; U.uHR.value.set(I.x, I.z, s, I.tall); U.uGrass.value.set(I.grass); }
  grassField() { // clumps that wrap round the player, rooted by the height map in the vertex shader
    const r = seeded(9), P = [], N = [], K = []; for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = r() * .28, x = Math.cos(a) * d, z = Math.sin(a) * d, f = r() * 6.28, w = .022 + r() * .014, h = .34 + r() * .34, cx = Math.cos(f) * w, cz = Math.sin(f) * w, l = .1 + r() * .16, lx = Math.cos(f + 1.57) * l, lz = Math.sin(f + 1.57) * l, m = [[x - cx, 0, z - cz], [x + cx, 0, z + cz], [x - cx * .7 + lx * .3, h * .55, z - cz * .7 + lz * .3], [x + cx * .7 + lx * .3, h * .55, z + cz * .7 + lz * .3], [x + lx, h, z + lz]]; for (const t of [[0, 1, 2], [1, 3, 2], [2, 3, 4]]) for (const q of t) { P.push(...m[q]); N.push(lx * .8, 1, lz * .8); const v = .82 + r() * .1 + i * .03; K.push(v, v, v * .92); } }
    const g = new T.BufferGeometry(); for (const [n, v] of [['position', P], ['normal', N], ['color', K]]) g.setAttribute(n, new T.Float32BufferAttribute(v, 3)); const G = 11000, m = new T.InstancedMesh(g, mats.grass, G), o = new T.Object3D(), c = new T.Color(); for (let i = 0; i < G; i++) { o.position.set(r() * 46, 0, r() * 46); o.rotation.y = r() * 6.28; o.scale.setScalar(.75 + r() * .75); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const f = r(); m.setColorAt(i, f < .025 ? c.set('#fff4d8').multiplyScalar(1.5) : f < .045 ? c.set('#ff9a78').multiplyScalar(1.4) : c.setRGB(.8 + r() * .4, .85 + r() * .3, .7 + r() * .3)); } m.frustumCulled = false; m.receiveShadow = true; this.sea.add(m); this.grass = m;
  }
  // trees in 90 m cells so off-screen woods cost nothing
  forest(list, pal, parent) {
    const cells = {}; for (const t of list) { const k = Math.floor(t[0] / 90) + '|' + Math.floor(t[1] / 90) + '|' + t[3]; (cells[k] ||= []).push(t); } const o = new T.Object3D(), c = new T.Color(), r = seeded(5);
    for (const k in cells) { const S = cells[k], kind = +k.split('|')[2], [tr, ca] = treeGeo(kind), a = new T.InstancedMesh(tr, mats.world, S.length), b = new T.InstancedMesh(ca, kind === 1 ? mats.needle : mats.leaf, S.length); S.forEach(([x, z, s], i) => { o.position.set(x, terrain(x, z) - .15, z); o.rotation.set((r() - .5) * .08, r() * 6.28, (r() - .5) * .08); o.scale.set(s, s * (.85 + r() * .4), s); o.updateMatrix(); a.setMatrixAt(i, o.matrix); b.setMatrixAt(i, o.matrix); a.setColorAt(i, c.setScalar(.8 + r() * .3)); b.setColorAt(i, c.set(pal[kind][Math.floor(r() * pal[kind].length)]).multiplyScalar(1.15)); this.cirCol(x, z, .38 * s); }); for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.boundingSphere.radius += 5; parent.add(m); } }
  }
  boulders(I, parent, n) { const r = seeded(I.seed * 31 + 2), b = new Build(I.seed + 120), pts = scatter({ terrain, mainPaths: PATHS }, I, n, 4, 6, .4); for (const [x, z] of pts) { if (I.id === 'main' && (this.stands.some(q => Math.hypot(x - q.x, z - q.z) < 15) || ['garden', 'cliff', 'duel', 'islet', 'wood'].some(k => Math.hypot(x - SITES[k].x, z - SITES[k].z) < SITES[k].r + 2) || Math.abs(x) < 9 && z > 80)) continue; const s = .5 + r() ** 2 * 2.4, h = terrain(x, z); b.boulder(s, I.pal.rock, { x, y: h, z, sy: .75, ry: r() * 6 }); if (s > .8) this.cirCol(x, z, s * .85).top = h + s * .8; } parent.add(b.mesh()); }
  jetty(I, b) { const [qx, qz] = I.quay, x = I.x + qx, z0 = I.z + qz; for (let i = 0; i < 22; i++) b.box(4.4, .16, 1.1, i % 3 ? '#a98258' : '#94704a', { x, y: 1.34, z: z0 + 6 + i * 1.2 }); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b.cyl(.16, .2, 5, '#7a5438', { x: x + s * 2.2, y: -3, z: z0 + 7 + i * 4 }); this.decks.push([x - 2.1, x + 2.1, z0 + 1, z0 + 32.6, 1.5]); b.push(x + 5.4, .1, z0 + 25, .1); this.boat(b); b.pop(); I.ferry = [x, z0 + 27]; }
  boat(b) { b.add(new T.SphereGeometry(1, 20, 10, 0, 6.283, Math.PI / 2, Math.PI / 2), '#c9604a', { y: 1, sx: 1.6, sy: 1.3, sz: 4, m: L.plank }); b.box(2.6, .1, 6, '#a98258', { y: .8 }); b.cyl(.09, .11, 6, WOOD, { y: .8, z: .8 }); const s = new T.PlaneGeometry(4.4, 4, 8, 8), p = s.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .7 * (1 - (p.getX(i) / 2.2) ** 2) * (1 - ((p.getY(i)) / 2.6) ** 2)); s.computeVertexNormals(); for (const f of [0, Math.PI]) b.add(f ? s.clone().scale(-1, 1, 1) : s, '#f0dfb8', { y: 4.3, z: .7, m: L.cloth, jit: 0 }); }
  town(I, b, g, style, list) { list.forEach(([x, z, a], i) => this.house(b, g, I.x + x, I.z + z, a, i + I.seed, 5.6 + i % 3 * .7, 6.4 + i % 2 * 1.4, style)); for (const [x, z] of [[-5, 12], [5, -2], [-5, -14]]) this.post(`${I.id}${x}${z}`, I.x + I.sites.town[0] + x, I.z + I.sites.town[1] + z, 'town', true); }
  // camps, chests and hidden chimes
  extras(I, parent) {
    const F = { terrain, mainPaths: PATHS }, main = I.id === 'main'; scatter(F, I, main ? 4 : I.id === 'still' ? 0 : 7, 1, main ? 30 : 46).filter(([x, z]) => { const S = I.sites || {}; return !(main ? [[4.6, 80], [0, 105]] : ['delve', 'forge', 'shop', 'abbey', 'church', 'quay'].map(k => S[k]).filter(Boolean)).some(d => Math.hypot(x - I.x - d[0], z - I.z - d[1]) < 27); }).forEach(([x, z], i) => { const b = new Build(200 + i), y = terrain(x, z), a = i * 1.9; b.push(x, y, z, a); for (let k = 0; k < 3; k++) { b.push(Math.cos(k * 2.1) * 3.6, 0, Math.sin(k * 2.1) * 3.6, k * 2); b.cone(1.5, 2.3, ['#8f7f9c', '#6f6080', '#a49ab0'][k], { n: 7, m: L.cloth }).cyl(.05, .05, 2.8, '#7a5438'); b.pop(); this.cirCol(x + Math.cos(a) * Math.cos(k * 2.1) * 3.6 + Math.sin(a) * Math.sin(k * 2.1) * 3.6, z - Math.sin(a) * Math.cos(k * 2.1) * 3.6 + Math.cos(a) * Math.sin(k * 2.1) * 3.6, 1.2); } b.pop(); parent.add(b.mesh()); this.camps.push({ id: I.id + i, isle: I.id, x, z, chest: this.chest('c' + I.id + i, x, z, parent, true) }); });
    scatter(F, I, main ? 6 : I.id === 'still' ? 3 : 9, 2, 26).forEach(([x, z], i) => this.chest(I.id + i, x, z, parent)); scatter(F, I, I.id === 'still' ? 4 : 12, 3, 20).forEach(([x, z], i) => { const m = new Build(3); m.bell(.22, '#ffd070', { boost: 1.4 }); const q = new T.Group(); q.add(m.mesh(mats.glowAlive, false, false), glow(0xffd070, 2, .4)); q.position.set(x, terrain(x, z) + 1.1, z); parent.add(q); this.chimes.push({ id: I.id + i, isle: I.id, x, z, g: q }); });
  }
  chest(id, x, z, parent, locked) { const b = new Build(1), l = new Build(2); b.box(1.1, .5, .7, '#94673f').box(1.14, .1, .74, '#d9a441', { y: .42 }).box(.12, .5, .74, '#d9a441', { x: -.4 }).box(.12, .5, .74, '#d9a441', { x: .4 }); l.add(new T.CylinderGeometry(.36, .36, 1.1, 14, 1, false, 0, Math.PI), '#94673f', { rz: Math.PI / 2, ry: 0, z: .35 }).box(.16, .2, .06, '#e6b850', { z: .72, y: -.08 }); const g = new T.Group(), lid = l.mesh(); lid.position.set(0, .52, -.35); g.add(b.mesh(), lid); g.position.set(x, x > 4000 ? 0 : terrain(x, z), z); g.rotation.y = x * 7 % 6.28; parent.add(g); const c = { id, x, z, g, lid, locked, col: this.cirCol(x, z, .6) }; this.chests.push(c); return c; }
  loadIsle(I) { // built the first time you come near
    if (I.g) return; const G = I.g = new T.Group(); this.far.add(G); this.ground(I, G); const b = new Build(I.seed + 300), g = new Build(I.seed + 301); if (I.quay) this.jetty(I, b); LAND[I.id](this, I, b, g, G); for (const i in BELLS) if (BELLS[i][0] === I.id) this.bellStand(+i, I.x + BELLS[i][1], I.z + BELLS[i][2], BELLS[i][3], G); if (I.sites.delve) { const [x, z] = [I.x + I.sites.delve[0], I.z + I.sites.delve[1]]; this.mouth(b, g, I, x, terrain(x, z), z); } G.add(b.mesh(), g.mesh(mats.glow, false, false)); this.extras(I, G);
    const r = seeded(I.seed), keep = [...this.camps, ...this.chests].filter(c => isleAt(c.x, c.z) === I); this.forest(scatter({ terrain, mainPaths: PATHS }, I, I.dens, 6, 3.4).filter(([x, z]) => !keep.some(c => Math.hypot(c.x - x, c.z - z) < 7) && (noise(x * .03, z * .03) > .34 || r() < .2)).map(([x, z]) => { const q = r(); return [x, z, .75 + r() * .75, q < I.mix[0] ? 0 : q < I.mix[0] + I.mix[1] ? 1 : 2]; }), I.trees, G); this.boulders(I, G, 45);
  }
  mouth(b, g, I, x, y, z) { b.push(x, y, z, .4); for (const s of [-1, 1]) b.boulder(2, '#75706c', { x: s * 2.7, y: 1.2 }); b.boulder(2.4, '#8c8078', { y: 3.9, z: -.6 }); b.box(3.4, 3.2, .5, '#4a4448', { z: -.4 }); b.pop(); g.push(x, y, z, .4).arch(2.2, 2.9, '#5a94d8', { z: -.12, boost: .9 }).pop(); this.boxCol(x, z, 7.6, 2.4, .4, 5); this.mouths[I.id] = [x + Math.sin(.4) * 2.8, z + Math.cos(.4) * 2.8]; }
  // a fresh set of rooms under the hill
  makeDelve(seed, depth) {
    this.delve.traverse(m => m.geometry?.dispose()); this.delve.clear(); if (this.delveCol) for (const c of this.delveCol) c.off = true; const n0 = this.col.length, r = seeded(seed), R = [[-5, 5, -5, 5]], C = [[0, 0]]; let x = 0, z = 0; const n = 4 + Math.min(3, depth >> 1);
    for (let i = 0; i < n; i++) { const dir = i % 2 ? [r() < .5 ? -1 : 1, 0] : [0, -1], len = 17 + Math.floor(r() * 5), nx = x + dir[0] * len, nz = z + dir[1] * len, w = 6 + Math.floor(r() * 3), h = 6 + Math.floor(r() * 3); R.push([Math.min(x, nx) - 2, Math.max(x, nx) + 2, Math.min(z, nz) - 2, Math.max(z, nz) + 2], [nx - w, nx + w, nz - h, nz + h]); x = nx; z = nz; C.push([x, z]); } ROOMS.delve = R;
    const pal = [['#4f5a70', '#5b6678', '#4c566a'], ['#5a5560', '#4a4448', '#3c3a40'], ['#68748c', '#5b6678', '#4f5a70']][seed % 3], b = this.rooms('delve', DELVE, 6, ...pal, null, [-85, 85, -110, 12]), g = new Build(8); C.forEach(([cx, cz], i) => { for (const s of [-1, 1]) for (const q of [-1, 1]) { if (r() < .35) continue; const X = DELVE.x + cx + s * 4, Z = DELVE.z + cz + q * 4; b.cyl(.35, .45, 6, '#68748c', { x: X, z: Z }); this.cirCol(X, Z, .5); g.ball(.13, ['#8fd4ff', '#d6a2ff', '#ffd890'][seed % 3], { x: X, y: 2.6, z: Z + .5, boost: 2.4 }); } if (i % 2) for (let k = 0; k < 6; k++) b.ball(.2 + r() * .4, '#a9a4b0', { x: DELVE.x + cx + (r() - .5) * 9, z: DELVE.z + cz + (r() - .5) * 9, sy: .4, m: L.cloth }); }); this.delve.add(b.mesh(), g.mesh(mats.glow, false, false)); this.chests = this.chests.filter(c => !c.id.startsWith('d_')); const e = C[C.length - 1]; this.delveChest = this.chest('d_' + seed, DELVE.x + e[0], DELVE.z + e[1] - 3, this.delve, true); this.delveCol = this.col.slice(n0); return C.map(c => [DELVE.x + c[0], DELVE.z + c[1]]);
  }
  rooms(name, o, H, wallC, floorC, floorC2, extra, [x0, x1, z0, z1]) { const b = new Build(130), seen = (x, z) => ROOMS[name].some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]) || extra?.(x, z); b.push(o.x, 0, o.z); for (let x = x0 + .5; x < x1; x++) for (let z = z0 + .5; z < z1; z++) { if (!seen(x, z)) continue; b.box(1, .3, 1, (Math.floor(x / 2) + Math.floor(z / 2)) % 2 ? floorC : floorC2, { x, y: -.3, z, jit: .05 }); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!seen(x + dx, z + dz)) b.box(dx ? .5 : 1, H, dz ? .5 : 1, wallC, { x: x + dx * .75, z: z + dz * .75, jit: .03 }); } b.pop(); return b; }
  emit(b, w, h, x, y, z, ry = 0, c = WARM, k = 2.4) { b.push(x, y, z, ry).arch(w, h, c, { boost: k, jit: .15 }).pop(); }
  bellRoof(b, r, h, c = COPPER) { const pts = [[1.22, 0], [1.02, .1], [.86, .28], [.74, .5], [.5, .72], [.2, .88], [.07, 1], [0, 1.25]].map(p => new T.Vector2(p[0] * r, p[1] * h)); b.add(new T.LatheGeometry(pts, 10), c, { jit: .1 }); b.ball(r * .1, BRASS, { y: h * 1.28 }); }

  school() {
    const b = new Build(11), g = new Build(12), Y = 8; b.push(0, Y, 0); g.push(0, Y, 0);
    // long hall behind
    b.box(20, 13, 30, STONE, { z: -36 }); b.roof(23, 9, 32, COPPER, { y: 13, z: -36, jit: .12 }); b.box(.8, .8, 33, COPPER2, { y: 21.6, z: -36 });
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = -24 - i * 5; b.box(1.4, 10, 1.3, STONE2, { x: s * 10.6, z }); b.box(1, 3, 1, STONE2, { x: s * 10.4, y: 10, z }); if (i < 5) this.emit(g, 2, 6, s * 10.06, 4, z - 2.5, s * Math.PI / 2, i % 2 ? '#ffb35c' : '#8fe0d0', 1.9); }
    // great bell tower
    b.box(10, 25, 9, STONE, { z: -18 }); b.box(11, 1, 10, STONE2, { y: 12, z: -18 }); b.box(11.4, 1.2, 10.4, STONE2, { y: 24.4, z: -18 });
    for (const [x, z] of [[-4.4, -22], [4.4, -22], [-4.4, -14], [4.4, -14]]) { b.box(1.5, 9, 1.5, STONE, { x, y: 25, z }); b.box(1.6, 25, 1.6, STONE2, { x: x * 1.12, z: z < -18 ? -22.6 : -13.4 }); }
    b.box(11.4, 1.2, 10.4, STONE2, { y: 33.5, z: -18 }); b.push(0, 34.7, -18); this.bellRoof(b, 6.3, 14); b.pop();
    b.box(9, .6, .8, WOOD, { y: 32, z: -18 });
    this.emit(g, 2.2, 5, 0, 15, -13.45); this.emit(g, 1.2, 3, -3, 14, -13.45); this.emit(g, 1.2, 3, 3, 14, -13.45);
    // door
    b.box(6, 7.4, 1.4, STONE2, { z: -13 }); b.arch(4.2, 6.6, '#5d3c2a', { z: -12.25 }); b.box(.12, 5.6, .1, BRASS, { z: -12.2 }); for (const y of [1.6, 3.8]) b.box(3.7, .18, .1, BRASS, { y, z: -12.2 }); b.box(8, .3, 3, STONE2, { z: -11.4 });
    // wings
    for (const s of [-1, 1]) {
      b.box(13, 9, 9, STONE, { x: s * 15, z: -20 }); b.push(s * 15, 9, -20, Math.PI / 2).roof(11, 5, 14.5, COPPER, { jit: .12 }).pop(); for (let i = 0; i < 4; i++) { this.emit(g, 1.3, 3, s * (10 + i * 3.2), 4.6, -15.45); this.emit(g, 1, 1.8, s * (10 + i * 3.2), 1.2, -15.45, 0, '#ffd99a', 1.7); }
      const h = s < 0 ? 19 : 14; b.cyl(3.6, 4, h, STONE, { x: s * 24, z: -19, n: 10 }); b.cyl(4.2, 3.7, 1.2, STONE2, { x: s * 24, y: h, z: -19, n: 10 }); b.push(s * 24, h + 1.2, -19); this.bellRoof(b, 3.9, 8, s < 0 ? COPPER : '#c9604a'); b.pop();
      for (let i = 0; i < 3; i++) this.emit(g, 1, 2.4, s * 24, 3 + i * 5 - (s > 0 && i === 2 ? 3 : 0), -15.1 + (.1 * i));
      b.box(1.2, 12, .1, s < 0 ? '#c9604a' : '#e0b04a', { x: s * 6.5, y: 8, z: -15.3 });
      this.boxCol(s * 15, -20, 13, 9); this.cirCol(s * 24, -19, 4.1);
    }
    this.boxCol(0, -36, 22, 30, 0, 20); this.boxCol(0, -18, 11.4, 10.2, 0, 30);
    // courtyard: low walls, gate, well-head sundial, benches
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, x = Math.sin(a) * 25, z = 10 + Math.cos(a) * 25; if (z < -10 || Math.abs(x) < 4 && z > 0 || Math.abs(Math.abs(x) - 24) < 3 && z < 17 && z > -7) continue; b.push(x, 0, z, a); b.box(4.1, 1.3, .7, STONE2, { jit: .1 }); b.box(4.2, .2, .95, STONE, { y: 1.3 }); b.pop(); this.boxCol(x, z, 4.1, .8, a, 1.5); }
    for (const s of [-1, 1]) { b.box(1.6, 6, 1.6, STONE, { x: s * 4, z: 34.6 }); b.push(s * 4, 6, 34.6); this.bellRoof(b, 1.1, 1.8); b.pop(); this.boxCol(s * 4, 34.6, 1.6, 1.6, 0, 6); }
    b.box(8.6, .8, 1, STONE2, { y: 5.4, z: 34.6 }); b.push(0, 4, 34.6).bell(.7, BRASS).pop();
    for (const [r, y] of [[4, 0], [3.2, .3]]) b.cyl(r, r, .3, STONE2, { y, z: 10, n: 14 });
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 6 + (i * 37 % 15); b.cyl(1 + i % 3 * .3, 1 + i % 3 * .3, .07, i % 2 ? '#bba888' : '#d6c4a4', { x: Math.sin(a) * r, z: 10 + Math.cos(a) * r, n: 6, ry: i }); }
    // a big tuning fork monument
    b.cyl(.16, .22, 2.6, BRASS, { y: .6, z: 10 }); b.box(1.5, .22, .22, BRASS, { y: 3.1, z: 10 }); for (const s of [-1, 1]) b.box(.22, 3.4, .22, BRASS, { x: s * .65, y: 3.1, z: 10 }); this.cirCol(0, 10, 1.1);
    for (const [x, z, a] of [[-14, 22, .6], [14, 22, -.6], [-18, 4, 1.4], [18, 14, -1.7]]) { b.push(x, 0, z, a).box(2.6, .14, .7, WOOD, { y: .5 }).box(.2, .5, .6, STONE2, { x: -1 }).box(.2, .5, .6, STONE2, { x: 1 }).pop(); this.boxCol(x, z, 2.6, .8, a, 1); }
    this.out.add(b.mesh(), g.mesh(mats.glow, false, false));
    this.great = this.bellObj(2.6, 0, Y + 28.4, -18); this.crackLine = this.great.userData.crack;
    this.brazier('court0', -11, 8, 'court'); this.brazier('court1', 11, 8, 'court'); this.brazier('court2', 0, 22, 'court');
  }
  bellObj(r, x, y, z, parent = this.out) { // hung from its top so it can swing
    const p = new T.Group(); p.position.set(x, y + r * 1.35, z); const b = new Build(5); b.push(0, -r * 1.35, 0).bell(r, BRASS, { jit: .03 }).ball(r * .2, '#8a6a34', { y: 0 }).cyl(.05 * r, .05 * r, r * 1.1, '#8a6a34', { y: .05 }).pop(); p.add(b.mesh(mats.smooth));
    const c = new Build(6); let px = .3, py = -r * .4; for (let i = 0; i < 6; i++) { const nx = px + (i % 2 ? .22 : -.18) * r * .5; c.add(new T.BoxGeometry(.09 * r, .24 * r, .05), '#1a1420', { x: (px + nx) / 2, y: py - r * 1.35 + r * .95, z: r * (.62 + i * .035) + .02, rz: i % 2 ? .6 : -.5 }); px = nx; py -= .15 * r; } const cm = c.mesh(mats.glow, false, false); cm.visible = false; p.add(cm); p.userData = { crack: cm, swing: 0, sp: 0 }; parent.add(p); this.bells.push(p); return p;
  }
  bellStand(i, x, z, a, parent = this.out) { // the lost bells, each in a mossy arch
    const y = terrain(x, z), b = new Build(20 + i), g = new T.Group(); b.push(x, y, z, a); for (const s of [-1, 1]) { b.box(1, 4.6, 1, STONE2, { x: s * 2, jit: .1 }); b.box(1.4, .5, 1.4, STONE, { x: s * 2 }); } b.box(5.6, .8, 1.2, STONE2, { y: 4.6 }); b.push(0, 5.4, 0); this.bellRoof(b, 1.9, 1.7); b.pop(); b.cyl(3.4, 3.6, .25, STONE, { n: 12 }); b.pop(); parent.add(b.mesh()); this.boxCol(x + Math.cos(a) * 2, z - Math.sin(a) * 2, 1.2, 1.2, a); this.boxCol(x - Math.cos(a) * 2, z + Math.sin(a) * 2, 1.2, 1.2, a);
    const o = this.bellObj(1.05, x, y + 2.7, z, parent); o.rotation.y = a; (this.stands ||= [])[i] = { x, z, bell: o }; return g;
  }
  brazier(id, x, z, grp, parent = this.out, y = this.height(x, z)) {
    const b = new Build(31); b.push(x, y, z).cyl(.18, .4, 1, DARK, { n: 6 }).cyl(.7, .3, .5, BRASS, { y: 1, n: 8 }).cyl(.55, .55, .1, '#2a2020', { y: 1.45, n: 8 }).pop(); parent.add(b.mesh()); this.cirCol(x, z, .6); return this.lamp(id, x, y + 1.7, z, grp, parent, 1.2);
  }
  post(id, x, z, grp, lit = false) { const y = this.height(x, z), b = new Build(32); b.push(x, y, z).cyl(.08, .13, 2.8, DARK, { n: 6 }).box(.9, .08, .08, DARK, { x: .3, y: 2.7 }).cyl(.2, .26, .5, BRASS, { x: .65, y: 2.05, n: 6 }).cone(.34, .3, COPPER2, { x: .65, y: 2.55, n: 6 }).pop(); this.out.add(b.mesh()); this.cirCol(x, z, .2); const l = this.lamp(id, x + .65, y + 2.3, z, grp, this.out, .7); if (lit) this.light(id, true); return l; }
  lamp(id, x, y, z, grp, parent, s) {
    const g = new T.Group(); g.position.set(x, y, z); const f = new Build(33); f.cone(.26 * s, .9 * s, '#ff8a2c', { boost: 3, n: 6, y: -.1 }).cone(.15 * s, .55 * s, '#ffe08a', { boost: 3.4, n: 6 }); const m = f.mesh(mats.glowAlive, false, false), h = glow(0xff9a40, 3.4 * s, .55); g.add(m, h); g.visible = false; parent.add(g); return this.lamps[id] = { id, x, y, z, grp, g, m, h, lit: false };
  }
  light(id, on = true) { const l = this.lamps[id]; if (l) { l.lit = on; l.g.visible = on; } }

  house(b, g, x, z, a, i, w, d, style) {
    const walls = { boat: ['#e8d6b4', '#d98f6f', '#8fb8b0', '#e6c06a', '#c7a0a8', '#dfe0cc', '#7fa3b8'], stepped: ['#7a6a68', '#8a6a5c', '#6a6468'], stilt: ['#8a9a84', '#a89a78', '#7a8a8c', '#94806a'], steep: ['#c4b49c', '#a88a78', '#b0b8c0'], dome: ['#e4c4a0', '#d8a888', '#ecdcc0', '#c4a4b0'] }[style], y = terrain(x, z) - .3, up = style === 'stilt' ? 1.1 : 0, wc = walls[i % walls.length], S = { m: L.plaster };
    for (const q of [b, g]) q.push(x, y + up, z, a); if (up) for (const p of [-1, 1]) for (const q of [-1, 1]) b.cyl(.16, .18, 2.4, WOOD, { x: p * w * .42, y: -1.7, z: q * d * .42 });
    b.box(w, 3.6, d, wc, S); b.box(w + .3, .7, d + .3, up ? WOOD : STONE2); for (const p of [-1, 1]) for (const q of [-1, 1]) b.box(.28, 3.6, .28, style === 'dome' ? wc : WOOD, { x: p * w / 2, z: q * d / 2 }); if (style !== 'dome') { b.box(w + .1, .2, d + .1, WOOD, { y: 2.1 }); b.box(w + .2, .24, d + .2, WOOD, { y: 3.45 }); }
    if (style === 'boat') { b.add(new T.SphereGeometry(1, 22, 12, 0, 6.283, 0, Math.PI / 2), i % 2 ? '#5a4148' : '#46505a', { y: 3.5, sx: w * .62, sy: 2.7, sz: d * .72, jit: .03, m: L.plank }); b.box(.24, .4, d * 1.2, WOOD, { y: 6 }); } else if (style === 'dome') { b.add(new T.SphereGeometry(1, 22, 12, 0, 6.283, 0, Math.PI / 2), i % 2 ? '#c4705a' : '#5a9a98', { y: 3.5, sx: w * .5, sy: 2.6, sz: d * .5, jit: .02, m: L.tile }); b.box(w + .4, .5, d + .4, wc, { y: 3.4, ...S }); b.ball(.22, BRASS, { y: 6.3 }); } else { const h = { stepped: 2.6, stilt: 3, steep: 4.8 }[style]; b.roof(w + 1.3, h, d + 1.2, { stepped: '#4a4448', stilt: '#6b5a48', steep: '#46505a' }[style], { y: 3.4, m: style === 'stilt' ? L.bark : L.tile }); b.box(.3, .3, d + 1.4, WOOD, { y: 3.25 + h }); if (style === 'steep') b.roof(w + 1.5, h * .5, d + 1.1, '#eef3fa', { y: 3.55 + h * .5, sx: .5, m: L.snow }); }
    b.box(w * .16, 2.4, .8, STONE2, { x: w * .25, y: 4.6, z: -d * .15 }); b.box(1.7, 2.7, .16, WOOD, { z: d / 2 }); b.arch(1.3, 2.4, '#4d6f74', { y: .2, z: d / 2 + .1 }); b.ball(.06, BRASS, { x: .4, y: 1.2, z: d / 2 + .14 }); b.box(1.8, .2, .7, STONE2, { z: d / 2 + .3 }); if (up) for (let k = 0; k < 4; k++) b.box(1.6, .12, .4, WOOD, { y: -.2 - k * .3, z: d / 2 + .7 + k * .35 });
    for (const s of [-1, 1]) { b.box(1.2, 1.7, .1, WOOD, { x: s * w * .33, y: 1.2, z: d / 2 }); this.emit(g, .9, 1.4, s * w * .33, 1.3, d / 2 + .06, 0); b.box(.1, 1.7, 1.2, WOOD, { x: s * w / 2, y: 1.2 }); this.emit(g, .9, 1.4, s * (w / 2 + .06), 1.3, 0, s * Math.PI / 2); b.box(1.1, .3, .35, '#a8604c', { x: s * w * .33, y: .95, z: d / 2 + .2, m: L.plank }); for (let k = 0; k < 4; k++) b.ball(.14, ['#e0673c', '#e6b23c', '#6a9a4c', '#d987c9'][(k + i) % 4], { x: s * w * .33 - .4 + k * .27, y: 1.32, z: d / 2 + .2, d: 1 }); }
    b.pop(); g.pop(); this.boxCol(x, z, w + .3, d + .3, a, 6);
  }
  village() {
    const b = new Build(41), g = new Build(42);
    const house = (x, z, a, i, w = 6, d = 7) => this.house(b, g, x, z, a, i, w, d, 'boat');
    house(-9, 74, 1.4, 0); house(9.5, 72, -1.5, 1); house(-10, 62, 1.6, 2, 6, 8); house(10, 59, -1.6, 3); house(-9.5, 49, 1.7, 4); house(10, 47, -1.7, 5, 5.5, 6.5); house(-20, 78, .9, 6, 5, 6);
    // jetty and ferry
    const deck = 1.5; b.push(0, 0, 0); for (let i = 0; i < 22; i++) b.box(4.4, .16, 1.1, i % 3 ? '#a98258' : '#94704a', { y: deck - .16, z: 98 + i * 1.2, jit: .1 }); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { b.cyl(.16, .2, 5, WOOD, { x: s * 2.2, y: -3, z: 99 + i * 4, n: 6 }); if (i < 6) b.box(.08, .08, 4, '#e6d9bc', { x: s * 2.2, y: 1.95, z: 101 + i * 4 }); } this.decks.push([-2.1, 2.1, 93, 124.6, deck]);
    b.push(5.4, .1, 117, .1); this.boat(b); b.pop(); ISLES.main.ferry = [0, 119]; board(b, this, 4.6, terrain(4.6, 80), 80, -1.2);
    for (const [x, z, k] of [[-3.4, 94, 0], [-4.2, 93, 1], [3.6, 95, 1], [4.6, 92.4, 0], [-6, 88, 0], [6.8, 86, 1], [7.6, 87, 0]]) { const y = terrain(x, z); if (k) b.cyl(.45, .45, 1, '#8a6040', { x, y, z, n: 9 }).cyl(.48, .48, .1, DARK, { x, y: y + .3, z, n: 9 }); else b.box(1, .9, 1, '#a98258', { x, y, z, ry: x }); this.cirCol(x, z, .6); }
    for (const [x, z, c] of [[-3, 97, '#e0673c'], [3, 97.4, '#e6b23c'], [-7, 86, '#e0673c']]) b.ball(.5, c, { x, y: terrain(x, z) + .5, z, d: 2 });
    b.pop(); this.out.add(b.mesh(), g.mesh(mats.glow, false, false));
    this.post('v0', -3.6, 84, 'village', true); this.post('v1', 3.6, 68, 'village', true); this.post('v2', -3.8, 54, 'village', true); this.post('v3', 3.8, 42, 'village', true); this.post('v4', -2.4, 110, 'village', true);
    // shore lanterns: walk in from the sea until there is dry ground
    [[2.35], [.85], [-.35], [3.35], [3.95]].forEach(([a], i) => { let d = 125; while (d > 60 && terrain(Math.cos(a) * d, Math.sin(a) * d) < 1.5) d -= .5; d -= 1.5; this.post('shore' + i, Math.cos(a) * d, Math.sin(a) * d, 'shore'); });
  }
  garden() {
    const { x: X, z: Z, h: Y } = SITES.garden, b = new Build(51), g = new Build(52); b.push(X, Y, Z); g.push(X, Y, Z);
    // glasshouse: brass ribs like a stranded whale
    const G = -9; for (let i = 0; i < 9; i++) { const z = G + (i - 4) * 2.2, r = 6.2 - Math.abs(i - 4) * .22; b.add(new T.TorusGeometry(r, .13, 5, 16, Math.PI), BRASS, { z, sy: 1.15 }); } for (const a of [.35, .8, 1.57, 2.34, 2.79]) b.box(.1, .1, 17.6, COPPER, { x: Math.cos(a) * 6.1, y: Math.sin(a) * 7, z: G });
    for (const s of [-1, 1]) { b.box(.8, .9, 18, STONE2, { x: s * 6.1, z: G }); this.boxCol(X + s * 6.1, Z + G, .9, 18, 0, 2); }
    const glass = new T.Mesh(new T.CylinderGeometry(6, 6, 17.4, 18, 1, true, -Math.PI / 2, Math.PI), new T.MeshLambertMaterial({ color: 0x9fe0d4, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false })); glass.rotation.x = -Math.PI / 2; glass.scale.z = 1.15; glass.position.set(X, Y, Z + G); this.out.add(glass);
    const petals = ['#ef6f6c', '#f2b84b', '#d987c9', '#f5e6c8', '#6fc2c9']; const flower = (x, z, h, c, r) => { b.cyl(.06, .1, h, '#5a8a4a', { x, z, n: 5 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.ball(r * .5, c, { x: x + Math.cos(a) * r * .7, y: h, z: z + Math.sin(a) * r * .7, sy: .35, d: 1 }); } g.ball(r * .38, '#ffe08a', { x, y: h + .08, z, boost: 2 }); b.ball(r * .6, '#6a9a4c', { x: x + .3, y: h * .4, z, sy: .2, d: 0 }); };
    const r = seeded(9); for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = 9 + r() * 10, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(z) < 3 && x > 0 || Math.abs(x) < 8 && z < 2 || Math.hypot(x + 13, z) < 5) continue; flower(x, z, 1 + r() * 2.2, petals[i % 5], .4 + r() * .5); }
    for (const x of [-3.6, 3.6]) { b.box(2, .7, 15, '#8a6040', { x, z: G }); b.box(1.8, .1, 14.8, '#4a3428', { x, y: .7, z: G }); this.boxCol(X + x, Z + G, 2, 15, 0, 1); for (let i = 0; i < 7; i++) { b.push(0, .7, 0); flower(x, G - 6 + i * 2, .7 + r(), petals[(i + 2) % 5], .4); b.pop(); } }
    this.out.add(b.mesh(), g.mesh(mats.glow, false, false)); this.bellStand(0, X - 14, Z, Math.PI / 2);
    this.rubble = [this.rock('garden0', -41.5, 14, 2), this.rock('garden1', X + 3, Z + 16, 1.5)];
  }
  rock(id, x, z, s, parent = this.out) { const b = new Build(Math.floor(x + 99)), n = this.height(x, z); for (let i = 0; i < 6; i++) b.boulder(s * (.55 + b.r() * .4), i % 2 ? '#8c8078' : '#75706c', { x: (b.r() - .5) * s * .8, y: s * (.3 + b.r() * .5), z: (i - 2.5) * s * .62 }); const m = b.mesh(); m.position.set(x, n, z); parent.add(m); return { id, x, z, m, y: n, col: this.boxCol(x, z, s * 1.7, s * 4.6, 0, 3), gone: false }; }
  woodland() {
    const b = new Build(61), g = new Build(62), r = seeded(61); // glowing toadstools, ruins
    for (let i = 0; i < 60; i++) { const a = r() * 6.283, d = 6 + r() * 26, x = 64 + Math.cos(a) * d, z = -36 + Math.sin(a) * d, y = terrain(x, z); if (y < 1.6 || pathInfo(x, z)[0] < 2.4) continue; const s = .25 + r() * .6; b.cyl(.09 * s * 2, .13 * s * 2, s, '#e6dcc4', { x, y, z, n: 6 }); g.add(new T.SphereGeometry(s * .6, 8, 4, 0, 6.283, 0, Math.PI / 2), i % 3 ? '#4fd0c4' : '#c480e0', { x, y: y + s, z, sy: .7, boost: 1.5 }); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + .3, x = 62 + Math.cos(a) * 14, z = -34 + Math.sin(a) * 14; if (pathInfo(x, z)[0] < 3) continue; const h = 2 + r() * 3; b.push(x, terrain(x, z), z, a, 1, (r() - .5) * .2).cyl(.55, .65, h, '#8f9484', { n: 8 }).cyl(.8, .8, .3, '#a0a594', { n: 8 }).pop(); this.cirCol(x, z, .75); }
    this.out.add(b.mesh(), g.mesh(mats.glow, false, false)); this.bellStand(1, 107, -69, -2.2 + Math.PI);
    this.ice = [[86.6, -54], [90.8, -56.8], [96, -60.6]].map(([x, z], i) => { const s = i === 2 ? 1.4 : 1, m = new Build(70 + i); m.push(0, 0, 0, 0, s); m.cyl(3.1, 2.7, .5, '#bfeaff', { n: 9, jit: .06, y: -.2 }); for (let k = 0; k < 6; k++) m.cone(.3, .9, '#e4f8ff', { x: Math.cos(k * 1.05) * 2.7, z: Math.sin(k * 1.05) * 2.7, n: 5 }); const o = m.mesh(); o.position.set(x, .1, z); o.visible = false; this.out.add(o); const w = glow(0x8fd4ff, 5, .35); w.position.set(x, .6, z); this.out.add(w); return { id: 'ice' + i, x, z, s, m: o, w, on: false }; });
  }
  freeze(i, on = true) { const c = this.ice[i]; if (c.on || !on) return; c.on = true; c.m.visible = true; c.w.visible = false; this.decks.push([c.x - 3 * c.s, c.x + 3 * c.s, c.z - 2.7 * c.s, c.z + 2.7 * c.s, .42, 'stone']); }
  cliff() {
    const { x: X, z: Z, h: Y } = SITES.cliff, b = new Build(81), g = new Build(82); b.push(X, Y, Z - 6); g.push(X, Y, Z - 6);
    b.cyl(4.6, 5.2, 8, STONE, { n: 14 }); b.cyl(5.3, 5, .8, STONE2, { y: 8, n: 14 }); b.add(new T.SphereGeometry(4.7, 14, 8, .5, 5.2, 0, Math.PI / 2), COPPER, { y: 8.7, jit: .12 }); b.push(0, 10.5, 0, Math.PI * .47, 1, -.65).cyl(.8, 1.1, 8, BRASS, { n: 10, mid: 1 }).cyl(1, 1, .5, '#a87c30', { y: 3.6, n: 10 }).cyl(.75, .75, .1, '#a8e4ff', { y: 4.1, n: 10, boost: 1.6 }).pop(); b.arch(2, 3.6, '#5d3c2a', { z: 5.2 }); for (const a of [-1, 1]) this.emit(g, 1, 2.4, Math.sin(a) * 4.98, 3.6, Math.cos(a) * 4.98, a); this.cirCol(X, Z - 6, 5.4);
    this.out.add(b.mesh(), g.mesh(mats.glow, false, false));
    const o = new T.Group(); o.position.set(X, Y + 5.2, Z + 5); for (let i = 0; i < 3; i++) { const q = new Build(83 + i); q.add(new T.TorusGeometry(1.5 + i * .75, .07, 6, 36), BRASS); q.ball(.22 + i * .09, ['#e0673c', '#4fa392', '#d6a2ff'][i], { x: 1.5 + i * .75, d: 2, boost: 1.4 }); const m = q.mesh(mats.smooth); m.rotation.set(1.2 + i * .3, i, 0); o.add(m); this.spin.push([m, .3 + i * .17]); } const sn = new Build(90); sn.ball(.6, '#ffd27a', { boost: 3, d: 2 }); o.add(sn.mesh(mats.glow, false, false), glow(0xffc060, 5, .5)); this.out.add(o);
    this.rods = [0, 1, 2, 3].map(i => { const a = -.95 + i * .63, x = X + Math.sin(a) * 8.5, z = Z + 3 + Math.cos(a) * 6.5, y = this.height(x, z), q = new Build(91 + i), c = ['#ff8a6b', '#ffd46b', '#6be0c4', '#c79aff'][i]; q.cyl(.5, .7, .4, STONE2, { n: 8 }).cyl(.09, .12, 1.5 + i * .35, BRASS, { y: .4 }); this.cirCol(x, z, .55); const m = q.mesh(); m.position.set(x, y, z); const t = new Build(95); t.ball(.3, c, { boost: 1.5, d: 2 }); const tip = t.mesh(mats.glow, false, false); tip.position.set(x, y + 2.05 + i * .35, z); const gl = glow(new T.Color(c), 3, .25); gl.position.copy(tip.position); this.out.add(m, tip, gl); return { id: 'rod' + i, i, x, z, y: tip.position.y, gl, tip, c }; });
    this.bellStand(2, X - 11.5, Z + 1, Math.PI / 2 - .3);
  }
  duel() {
    const { x, z, h } = SITES.duel, b = new Build(101); b.push(x, h, z); b.cyl(9.4, 9.6, .12, '#c4ae8c', { n: 24 }); b.cyl(3, 3, .14, '#a8604c', { n: 24 }); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + .3; if (Math.abs(a - 2.5) < .5) continue; b.push(Math.cos(a) * 10.2, 0, Math.sin(a) * 10.2, -a); b.box(.9, 2.2, 1.2, STONE2, { jit: .1 }); if (i % 2) { b.cyl(.05, .07, 5, WOOD, { x: 0 }); b.box(.05, 2, 1, i % 4 === 1 ? '#c9604a' : '#e0b04a', { y: 2.9, z: .55 }); } b.pop(); this.cirCol(x + Math.cos(a) * 10.2, z + Math.sin(a) * 10.2, .8); } this.out.add(b.mesh());
  }
  planting() {
    const r = seeded(77), clear = (x, z, m) => { const h = terrain(x, z); if (h < 1.9 || pathInfo(x, z)[0] < 3 + m) return false; if (Math.hypot(x, z - 10) < 28 || Math.abs(x) < 32 && z < -6 && z > -56) return false; for (const k of ['quay', 'village', 'garden', 'cliff', 'duel', 'islet']) { const s = SITES[k]; if (Math.hypot(x - s.x, z - s.z) < s.r + m) return false; } if (Math.hypot(x - 62, z + 34) < 13) return false; return Math.abs(terrain(x + 1, z) - terrain(x - 1, z)) + Math.abs(terrain(x, z + 1) - terrain(x, z - 1)) < 2.6; };
    const kinds = [[], [], []]; for (let i = 0; i < 1700 && kinds[0].length + kinds[1].length + kinds[2].length < 330; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 112, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!clear(x, z, 2)) continue; const wood = Math.hypot(x - 66, z + 38) < 42; if (!wood && noise(x * .06 + 5, z * .06) < .42 && r() < .75) continue; const k = wood ? (r() < .8 ? 1 : 2) : r() < .72 ? 0 : 1; kinds[k].push([x, z, .8 + r() * .7]); }
    this.forest(kinds.flatMap((K, k) => K.map(([x, z, q]) => [x, z, q, k])), ISLES.main.trees, this.out); this.boulders(ISLES.main, this.out, 60);
    const rb = new Build(120); for (let i = 0; i < 14; i++) { const a = i * 2.7, d = 128 + r() * 50, s = 2 + r() * 5; if (Math.sin(a) > .8) continue; rb.boulder(s, '#7a7078', { x: Math.cos(a) * d, y: 0, z: Math.sin(a) * d, sy: 1.6 }); } this.out.add(rb.mesh());
  }
  interiors() {
    const walls = (n, o, H, a, b, c, e) => { const q = this.rooms(n, o, H, a, b, c, e, [-23, 23, -75, 58]); q.push(o.x, 0, o.z); return q; };
    { const b = walls('hall', HALL, 11, '#b8a58f', '#7d6350', '#6c5546'), g = new Build(131); g.push(HALL.x, 0, HALL.z);
      for (let i = 0; i < 6; i++) { const z = 13 - i * 6.6; for (const s of [-1, 1]) { b.box(1, 11, 1, STONE, { x: s * 8.6, z }); b.push(s * 4.4, 11, z, 0, 1, 0, s * -.62).box(11, .5, .6, WOOD, { mid: 1 }).pop(); if (i < 5) { this.emit(g, 2.4, 6, s * 8.94, 3, z - 3.3, -s * Math.PI / 2, ['#ffb35c', '#6fd0c0', '#ef8a7a', '#ffe08a', '#9ab4f0'][(i + (s > 0 ? 2 : 0)) % 5], 1.5); } }
        b.cyl(.03, .03, 5, DARK, { y: 7, z: z - 2 }); b.push(0, 6, z - 2).bell(.55 + (i % 2) * .25, BRASS).pop(); g.ball(.2, '#ffd890', { y: 5.95, z: z - 2, boost: 3.4 }); const h = glow(0xffb860, 5, .3); h.position.set(HALL.x, 6, HALL.z + z - 2); this.hall.add(h); }
      for (const x of [-4.8, 4.8]) for (const z of [9, 1, -7]) { b.box(2, .14, 6, '#94673f', { x, y: .95, z }); for (const q of [-2.4, 2.4]) b.box(1.4, .95, .3, WOOD, { x, z: z + q }); for (const s of [-1.6, 1.6]) b.box(.5, .5, 5.6, WOOD, { x: x + s, z }); this.boxCol(HALL.x + x, HALL.z + z, 2.2, 6.2, 0, 1); for (let i = 0; i < 4; i++) b.box(.4, .1 + i % 2 * .1, .55, ['#c9604a', '#4fa392', '#e0b04a', '#7a5f94'][i], { x: x + (i % 2 - .5), y: 1.09, z: z - 2 + i * 1.2, ry: i }); }
      b.box(12, .4, 6, '#94673f', { z: -18.4 }); b.box(12, 6, .5, '#c9604a', { y: 1.6, z: -22.4 }); b.push(0, 3.2, -22).bell(1.3, BRASS).pop();
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { b.box(1.2, 4, 2.6, WOOD, { x: s * 8.2, z: -12 - k * 3 }); for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) b.box(.3, .7, .28, ['#c9604a', '#4fa392', '#e0b04a', '#7a5f94', '#e8d6b4'][(i * 3 + j + k) % 5], { x: s * 7.55, y: .3 + j * .95, z: -13.1 - k * 3 + i * .36 }); this.boxCol(HALL.x + s * 8.2, HALL.z - 12 - k * 3, 1.6, 2.6, 0, 4); }
      b.box(2.4, .2, 2.4, DARK, { x: 5.6, z: -18, y: .32 }); b.box(.3, .12, 1, BRASS, { x: 5.6, y: .52, z: -18 });
      this.hall.add(b.mesh(), g.mesh(mats.glow, false, false)); this.hatch = [HALL.x + 5.6, HALL.z - 17]; }
    { const inA = (x, z) => Math.hypot(x, z + 52) < ARENA.r + .4, b = walls('under', UNDER, 7, '#4f5a70', '#5b6678', '#4c566a', inA), g = new Build(132); b.push(UNDER.x, 0, UNDER.z); g.push(UNDER.x, 0, UNDER.z); const r = seeded(133);
      for (const [x, z] of [[-3, 50], [3, 44], [-7.5, 23], [7.5, 23], [-7.5, 11], [7.5, 11], [-5.6, -8.5], [5.6, -8.5], [-5.6, -19.5], [5.6, -19.5]]) { b.cyl(.5, .7, 7, '#68748c', { x, z, n: 8 }); this.cirCol(UNDER.x + x, UNDER.z + z, .7); }
      // shelves of stoppered jars: every sound the school ever threw away
      for (const s of [-1, 1]) for (let i = 0; i < 24; i++) { const y = .5 + (i % 3) * 1.4, z = -20.6 + Math.floor(i / 3) * 1.8; if (i % 3 === 0) for (let k = 0; k < 3; k++) b.box(.7, .1, 1.8, WOOD, { x: s * 6.5, y: .4 + k * 1.4, z }); b.cyl(.2, .24, .5, '#6f93a8', { x: s * 6.4, y, z, n: 8 }); b.cyl(.12, .12, .14, '#a98258', { x: s * 6.4, y: y + .5, z }); g.ball(.12, ['#8fd4ff', '#ffd890', '#d6a2ff'][i % 3], { x: s * 6.4, y: y + .25, z, boost: 1.7 }); }
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; if (Math.abs(a - Math.PI / 2) < .3) continue; b.cyl(.7, 1, 9, '#68748c', { x: Math.cos(a) * 18, z: -52 + Math.sin(a) * 18, n: 6 }); if (i % 2) g.ball(.16, '#8fd4ff', { x: Math.cos(a) * 17, y: 3, z: -52 + Math.sin(a) * 17, boost: 2.5 }); }
      b.cyl(5, 5, .1, '#38425a', { z: -52, n: 24 }); g.add(new T.RingGeometry(4.8, 5, 40), '#8fd4ff', { y: .12, z: -52, rx: -Math.PI / 2, boost: 1.4 }); for (let i = 0; i < 40; i++) b.ball(.2 + r() * .5, '#a9a4b0', { x: (r() - .5) * 30, z: -52 + (r() - .5) * 30, y: 0, sy: .4, d: 1 });
      this.under.add(b.mesh(), g.mesh(mats.glow, false, false)); this.brazier('under0', UNDER.x - 5.5, 17, 'under', this.under, 0); this.brazier('under1', UNDER.x + 5.5, 17, 'under', this.under, 0); this.rubble.push(this.rock('under2', UNDER.x, 6.6, 1.1, this.under)); this.rubble[2].m.rotation.y = Math.PI / 2; this.rubble[2].col.a = Math.PI / 2; }
    this.arena = ARENA; this.setArea('out');
  }
  clearRock(id, on = true) { const k = this.rubble.find(r => r.id === id); k.gone = on; k.m.visible = !on; k.col.off = on; }
  setArea(a) { this.area = a; this.out.visible = this.far.visible = this.sea.visible = a === 'out'; this.delve.visible = a === 'delve'; this.hall.visible = a === 'hall'; this.under.visible = a === 'under'; }

  // ---- light ----
  preset(name, dur = 4) { const p = PRESETS[name], C = v => new T.Color(v), to = { top: C(p.top), mid: C(p.mid), bot: C(p.bot), sun: new T.Vector3(...p.sun).normalize(), sunC: C(p.sunC), hs: C(p.hs), hg: C(p.hg), fog: C(p.fog), n: [p.si, p.hi, p.near, p.far, p.stars, p.aurora, p.cloud, p.water] }; this.to = to; this.presetName = name; if (!this.cur || !dur) { this.cur = to; this.to = null; } else { this.from = this.cur; this.k = 0; this.dur = dur; } this.apply(); }
  // a tiny blurred copy of the sky lights metal, water-worn stone and glass
  env(renderer) { if (!this.envDirty || this.to) return; this.envDirty = false; this.pm ||= new T.PMREMGenerator(renderer); const sc = new T.Scene(), old = this.sky.parent, p = this.sky.position.clone(); this.sky.position.set(0, 0, 0); sc.add(this.sky); const rt = this.pm.fromScene(sc, 0, .1, 2000); old.add(this.sky); this.sky.position.copy(p); this.envRT?.dispose(); this.envRT = rt; this.scene.environment = rt.texture; this.scene.environmentIntensity = this.area === 'out' ? .32 : .2; }
  apply() { const c = this.cur, u = this.sky.u, w = this.water.u; this.envDirty = true; u.top.value.copy(c.top); u.mid.value.copy(c.mid); u.bot.value.copy(c.bot); u.sun.value.copy(c.sun); u.sunC.value.copy(c.sunC); const [si, hi, near, far, st, au, cl, wl] = c.n; u.stars.value = st; u.aurora.value = au; u.cloud.value = cl; this.sun.color.copy(c.sunC); this.sun.intensity = si; this.hemi.color.copy(c.hs); this.hemi.groundColor.copy(c.hg); this.hemi.intensity = hi; this.scene.fog.color.copy(c.fog); this.scene.fog.near = near; this.scene.fog.far = far; w.sun.value.copy(c.sun); w.sunC.value.copy(c.sunC); w.sky.value.copy(c.mid); w.fogC.value.copy(c.fog); w.fogR.value.set(near, far); w.light.value = wl; }
  tick(dt, focus, cam) {
    this.time += dt; U.uTime.value = this.time; if (!this.lift) U.uFocus.value.copy(focus);
    if (this.to) { this.k = Math.min(1, this.k + dt / this.dur); const f = this.from, t = this.to, k = smooth(0, 1, this.k), c = {}; for (const n of ['top', 'mid', 'bot', 'sunC', 'hs', 'hg', 'fog']) c[n] = f[n].clone().lerp(t[n], k); c.sun = f.sun.clone().lerp(t.sun, k).normalize(); c.n = f.n.map((v, i) => lerp(v, t.n[i], k)); this.cur = c; if (this.k >= 1) this.to = null; this.apply(); }
    if (this.area === 'out') { const I = nearIsle(focus.x, focus.z); for (const k in ISLES) { const J = ISLES[k], d = Math.hypot(focus.x - J.x, focus.z - J.z) - J.r; if (d < 150) this.loadIsle(J); if (J.g) J.g.visible = d < 420; } this.setIsle(I); const q = 40; this.water.position.set(Math.round(cam.position.x / q) * q, 0, Math.round(cam.position.z / q) * q); for (const w of this.wisps) w.material.opacity = .35 + .25 * Math.sin(this.time * 1.3 + w.position.x); if (this.stillBell) this.stillBell.position.y = 27 + Math.sin(this.time * .5) * .8; }
    this.sky.position.copy(cam.position); const s = this.cur.sun, q = 64 / 1024; this.sun.target.position.set(Math.round(focus.x / q) * q, focus.y, Math.round(focus.z / q) * q); this.sun.position.copy(this.sun.target.position).addScaledVector(s, 70);
    for (const id in this.lamps) { const l = this.lamps[id]; if (l.lit) { const f = .85 + .2 * Math.sin(this.time * 11 + l.x) + .1 * Math.sin(this.time * 23 + l.z); l.m.scale.set(1, f, 1); l.m.rotation.y += dt * 2; l.h.material.opacity = .45 * f; } }
    for (const [m, v] of this.spin) m.rotation.z += dt * v;
    for (const b of this.bells) { const u = b.userData; u.sp += -u.swing * 14 * dt; u.sp *= 1 - .35 * dt; u.swing += u.sp * dt; b.rotation.x = u.swing; }
    for (const i of this.ice) i.w.material.opacity = .25 + .15 * Math.sin(this.time * 3 + i.x);
  }
}
export { ROOMS, pathInfo };
