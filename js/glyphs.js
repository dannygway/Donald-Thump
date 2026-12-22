// Spells and the one-stroke glyphs that cast them.
const circ = n => Array.from({ length: n + 1 }, (_, i) => [.5 + .5 * Math.sin(i / n * 6.283), .5 - .5 * Math.cos(i / n * 6.283)]);
export const SPELLS = {
  kindle: { name: 'Kindle', color: '#ff9a3c', cd: 3, glyph: [[0, 1], [.5, 0], [1, 1]], text: 'A bolt of flame that keeps burning. Lights lamps and braziers.', up: 'More damage, longer burn' },
  ward:   { name: 'Ward', color: '#ffe08a', cd: 7, glyph: circ(24), closed: true, text: 'A ring of sound that turns blows aside.', up: 'Lasts longer, throws blows back harder' },
  heave:  { name: 'Heave', color: '#7fe0c0', cd: 4, glyph: [[0, 0], [1, .5], [0, 1]], text: 'A shove of low notes. Throws creatures, shifts rubble, shatters the frozen.', up: 'Wider, heavier' },
  frost:  { name: 'Stillwater', color: '#8fd4ff', cd: 6, glyph: [[0, 0], [.5, 1], [1, 0]], text: 'Freezes what it touches. Turns water into a path.', up: 'Longer freeze, bigger reach' },
  spark:  { name: 'Tremolo', color: '#d6a2ff', cd: 5, glyph: [[0, 0], [1, 0], [0, 1], [1, 1]], text: 'Leaps between enemies. Double to anything burning. Wakes brass rods.', up: 'More leaps, more damage' },
  mend:   { name: 'Mend', color: '#a8f08a', cd: 12, glyph: [[1, .08], [.7, 0], [.3, 0], [.05, .2], [.2, .42], [.8, .58], [.95, .8], [.7, 1], [.3, 1], [0, .92]], text: 'A kind chord. Knits you back together.', up: 'Heals more' },
  toll:   { name: 'Toll', color: '#ffffff', cd: 1, glyph: [[.5, 0], [1, 1], [0, 1], [.5, 0]], closed: true, text: 'Not a spell for hurting. It says: I hear you.', up: '' }
};
export const ORDER = ['kindle', 'ward', 'heave', 'frost', 'spark', 'mend', 'toll'];
const N = 40;
export function resample(p, n = N) {
  let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  const step = len / (n - 1), out = [p[0].slice()]; let d = 0, a = p[0];
  for (let i = 1; i < p.length;) { const b = p[i], s = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d + s >= step && s > 0) { const t = (step - d) / s, q = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; out.push(q); a = q; d = 0; if (out.length >= n) break; } else { d += s; a = b; i++; } }
  while (out.length < n) out.push(p[p.length - 1].slice()); return out;
}
function norm(p) { const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = Math.max(x1 - x0, 1e-6), h = Math.max(y1 - y0, 1e-6), m = Math.max(w, h), sx = Math.max(w, m * .45), sy = Math.max(h, m * .45);
  return p.map(q => [(q[0] - (x0 + x1) / 2) / sx, (q[1] - (y0 + y1) / 2) / sy]); }
const T = {}; for (const k in SPELLS) T[k] = norm(resample(SPELLS[k].glyph));
const dist = (a, b, off = 0) => { let s = 0; for (let i = 0; i < N; i++) { const q = b[(i + off) % N]; s += Math.hypot(a[i][0] - q[0], a[i][1] - q[1]); } return s / N; };
// Returns { id, score 0..1 }. Works drawn in either direction; closed shapes can start anywhere.
export function recognise(points, allowed) {
  if (points.length < 4) return { id: null, score: 0 };
  const a = norm(resample(points)), b = a.slice().reverse(); let best = { id: null, score: 0 };
  const ends = Math.hypot(a[0][0] - a[N - 1][0], a[0][1] - a[N - 1][1]);
  for (const k of allowed) {
    let d = 9; if (SPELLS[k].closed) { for (let o = 0; o < N; o += 2) d = Math.min(d, dist(a, T[k], o), dist(b, T[k], o)); d += Math.max(0, ends - .35) * .35; } else d = Math.min(dist(a, T[k]), dist(b, T[k]));
    const score = Math.max(0, Math.min(1, 1 - (d - .035) / .26)); if (score > best.score) best = { id: k, score };
  } return best;
}
export function glyphPath(id, size, pad) { const g = SPELLS[id].glyph; return g.map((p, i) => (i ? 'L' : 'M') + (pad + p[0] * (size - 2 * pad)).toFixed(1) + ' ' + (pad + p[1] * (size - 2 * pad)).toFixed(1)).join(''); }
export const glyphSVG = (id, s = 48) => `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" aria-hidden="true"><path d="${glyphPath(id, s, s * .2)}" fill="none" stroke="${SPELLS[id].color}" stroke-width="${s * .075}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
