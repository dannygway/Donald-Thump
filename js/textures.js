// Surface detail, generated at load: a stack of tiling textures.
// R = brightness, G/B = surface slope (a normal map), A = roughness.
import * as T from '../vendor/three.js';
export const L = { plain: 0, stone: 1, tile: 2, plank: 3, metal: 4, rock: 5, plaster: 6, cloth: 7, grass: 8, sand: 9, cobble: 10, snow: 11, bark: 12, ash: 13, hair: 14, skin: 15 };
export const SCALE = [.5, .32, .5, .4, .8, .22, .4, 3.2, .3, .16, .3, .14, .6, .24, 5, 2]; // repeats per metre
const N = 256, H = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 974711); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const mod = (a, b) => ((a % b) + b) % b, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const vn = (u, v, p, s) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const h = (a, b) => H(mod(a, p), mod(b, p), s); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
const fb = (u, v, p, s, o = 4) => { let a = .5, t = 0, n = 0; for (let i = 0; i < o; i++) { t += a * vn(u, v, p << i, s + i); n += a; a *= .55; } return t / n; };
// cellular: distance to nearest and second nearest feature point
const cell = (u, v, p, s) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0; for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const cx = i + n, cy = j + m, q = H(mod(cx, p), mod(cy, p), s), r = H(mod(cx, p), mod(cy, p), s + 9), d = Math.hypot(cx + .15 + .7 * q - x, cy + .15 + .7 * r - y); if (d < a) { b = a; a = d; id = q; } else if (d < b) b = d; } return [a, b, id]; };
// each returns [height, brightness, roughness]
const F = [
  (u, v) => { const n = fb(u, v, 8, 1); return [n * .15, .5 + (n - .5) * .25, .8]; },
  (u, v) => { const rows = 6, y = v * rows, r = Math.floor(y), cols = 3, x = u * cols + (r % 2) * .5, c = Math.floor(x), fx = x - c, fy = y - r, id = H(mod(c, cols), r, 3), wob = (fb(u, v, 16, 5) - .5) * .12, e = Math.min(fx * 2, (1 - fx) * 2, fy, 1 - fy) + wob, m = ss(.03, .13, e), n = fb(u, v, 24, 7); return [m * (.7 + id * .25) + n * .2, .36 + m * (.1 + id * .16) + (n - .5) * .3, .88]; },
  (u, v) => { const rows = 8, y = v * rows, r = Math.floor(y), x = u * 6 + (r % 2) * .5, c = Math.floor(x), fx = x - c, fy = y - r, id = H(mod(c, 6), r, 11), round = fy + (Math.abs(fx - .5) * 2) ** 3 * .22, lip = ss(.02, .2, fy) * ss(.0, .1, Math.min(fx, 1 - fx)); return [(1 - fy) * .8 * lip + .2 + id * .1, .33 + lip * .16 + (id - .5) * .2 + (fb(u, v, 32, 2) - .5) * .14 - round * .06, .6 + id * .15]; },
  (u, v) => { const x = u * 5, c = Math.floor(x), f = x - c, id = H(c, Math.floor(v * 2 + H(c, 1, 5)) % 2, 13), e = ss(.0, .06, Math.min(f, 1 - f)), g = fb(u * 1, v * .125 + id, 64, 17 + c, 2), k = vn(u, v * .5, 24, 4); return [e * .6 + g * .3, .34 + e * .14 + (id - .5) * .16 + (g - .5) * .3 + (k - .5) * .08, .72]; },
  (u, v) => { const n = fb(u, v * .1, 128, 19, 2), d = fb(u, v, 6, 23); return [n * .06 + d * .1, .5 + (n - .5) * .1 + (d - .5) * .25, .28 + d * .35]; },
  (u, v) => { const [a, b, id] = cell(u + fb(u, v, 4, 1) * .06, v, 5, 29), n = fb(u, v, 12, 31, 5), k = ss(0, .16, b - a); return [k * .5 + n * .7, .3 + n * .36 + k * .06 + (id - .5) * .1, .92]; },
  (u, v) => { const n = fb(u, v, 10, 37, 5), c = Math.abs(fb(u, v, 5, 41) - .5), k = ss(.0, .012, c); return [n * .35 + k * .06, .45 + (n - .5) * .24 - (1 - k) * .1, .93]; },
  (u, v) => { const w = Math.sin(u * TAU * 32) * Math.sin(v * TAU * 32), n = fb(u, v, 8, 43); return [w * .22 + n * .3, .5 + w * .05 + (n - .5) * .2, .9]; },
  (u, v) => { const n = fb(u, v, 8, 47, 5), g = fb(u, v, 64, 53, 2); return [n * .3 + g * .5, .3 + g * .3 + n * .12, .96]; },
  (u, v) => { const n = fb(u, v, 8, 59), r = .5 + .5 * Math.sin((v * 12 + n * 1.4) * TAU), g = vn(u, v, 128, 61); return [r * .25 + g * .12 + n * .2, .44 + r * .06 + g * .08, .95]; },
  (u, v) => { const [a, b, id] = cell(u, v, 7, 67), k = ss(.02, .2, b - a), n = fb(u, v, 24, 71); return [k * .8 + n * .15, .27 + k * .2 + (id - .5) * .2 + (n - .5) * .14, .85]; },
  (u, v) => { const n = fb(u, v, 5, 73), g = vn(u, v, 128, 79); return [n * .5 + g * .06, .55 + n * .08 + (g > .93 ? .3 : 0), .55 + g * .3]; },
  (u, v) => { const n = fb(u * 1, v * .25, 16, 83, 4), r = Math.abs(Math.sin((u * 8 + n * 1.6) * Math.PI)); return [r * .8 + n * .3, .28 + r * .26 + (n - .5) * .2, .95]; },
  (u, v) => { const n = fb(u, v, 10, 89, 5), [a, b] = cell(u, v, 9, 97), k = ss(0, .1, b - a); return [n * .5 + k * .3, .3 + n * .3 + k * .07, .9]; },
  (u, v) => { const n = fb(u, v * .06, 64, 101, 2), q = fb(u, v * .1, 16, 103, 2); return [n * .5 + q * .4, .3 + n * .26 + q * .2, .5 + n * .2]; },
  (u, v) => { const n = fb(u, v, 32, 107, 3); return [n * .08, .48 + (n - .5) * .06, .62]; }
], TAU = Math.PI * 2, STR = [.6, 3.4, 3.2, 2, .6, 4.2, 1.2, .9, 2.4, 1.6, 3.6, 1.2, 3.4, 3.2, 2, .5];
export function surfaces() {
  const data = new Uint8Array(N * N * 4 * F.length), h = new Float32Array(N * N), br = new Float32Array(N * N), ro = new Float32Array(N * N);
  F.forEach((f, k) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const r = f(i / N, j / N), q = j * N + i; h[q] = r[0]; br[q] = r[1]; ro[q] = r[2]; } const o = k * N * N * 4, s = STR[k] * 1.6; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * N + i, dx = h[j * N + (i + 1) % N] - h[j * N + (i + N - 1) % N], dy = h[((j + 1) % N) * N + i] - h[((j + N - 1) % N) * N + i], p = o + q * 4; data[p] = cl(br[q]) * 255; data[p + 1] = cl(.5 - dx * s) * 255; data[p + 2] = cl(.5 - dy * s) * 255; data[p + 3] = cl(ro[q]) * 255; } });
  const t = new T.DataArrayTexture(data, N, N, F.length); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// foliage cards
export function leafTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = (a, b) => a + Math.random() * (b - a); x.clearRect(0, 0, 256, 256);
  const leaf = (px, py, a, l, w, s) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = `rgb(${s},${s},${s})`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(w, l * .45, 0, l); x.quadraticCurveTo(-w, l * .45, 0, 0); x.fill(); x.strokeStyle = `rgba(0,0,0,.22)`; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 2); x.lineTo(0, l * .9); x.stroke(); x.restore(); };
  if (kind === 'broad') for (let i = 0; i < 190; i++) { const a = r(0, 6.28), d = Math.sqrt(Math.random()) * 92, s = 120 + i * .55 + r(-25, 25) | 0; leaf(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r(0, 6.28), r(22, 38), r(8, 14), s); }
  else for (let b = 0; b < 9; b++) { const y0 = 20 + b * 25, len = 118 - Math.abs(b - 3) * 7; for (const d of [-1, 1]) for (let i = 0; i < 46; i++) { const t = i / 46, px = 128 + d * t * len, py = y0 + t * t * 34; leaf(px, py, r(-.5, .5) - d * .5, r(14, 26) * (1 - t * .4), 2.6, 105 + b * 8 + r(-20, 50) | 0); } }
  const im = x.getImageData(0, 0, 256, 256), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = d[i + 1] = d[i + 2] = 150; } // avoid dark fringes in the mips
  const t = new T.DataTexture(new Uint8Array(d.buffer.slice(0)), 256, 256, T.RGBAFormat); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 2; t.needsUpdate = true; return t;
}
