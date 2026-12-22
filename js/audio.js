// All sound is made here: instruments are synthesised into buffers at load, then
// a step sequencer plays an original score whose layers come and go with the story.
const SR = 32000, TAU = Math.PI * 2;
const mtof = m => 440 * 2 ** ((m - 69) / 12);
const R = Math.random;

function bake(ctx, dur, fn, ch = 1, rate = SR) {
  const b = ctx.createBuffer(ch, Math.floor(dur * rate), rate);
  for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); fn(d, c); let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); if (m) for (let i = 0; i < d.length; i++) d[i] *= .9 / m; const f = Math.min(300, d.length); if (!fn.loop) for (let i = 0; i < f; i++) d[d.length - 1 - i] *= i / f; }
  return b;
}
const loop = f => { f.loop = true; return f; };
const string = (m, bright) => d => { // plucked string
  const n = Math.round(SR / mtof(m)), k = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) { lp += ((R() * 2 - 1) - lp) * bright; k[i] = lp; }
  for (let i = 0; i < d.length; i++) { const j = i % n, a = k[j]; d[i] = a; k[j] = (a * .5 + k[(j + 1) % n] * .5) * .9972; }
};
const bell = (m, dec) => d => { const f = mtof(m); const P = [[.5, .5, 1.3], [1, 1, 1], [1.19, .55, .8], [1.5, .3, .7], [2, .7, .55], [2.51, .3, .4], [3.01, .25, .3], [4.1, .2, .18], [5.4, .12, .1]];
  for (let i = 0; i < d.length; i++) { const t = i / SR; let s = 0; for (const [r, a, k] of P) s += a * Math.sin(TAU * f * r * t) * Math.exp(-t / (dec * k)); d[i] = s * Math.min(1, t * 400); } };
const partials = (m, harm, spread, amp) => loop((d, c) => { // seamless looping ensemble: every partial fits the loop exactly
  const f = mtof(m), dur = d.length / SR; for (let h = 1; h <= harm; h++) for (let v = 0; v < 3; v++) { const ff = Math.round(f * h * (1 + (v - 1) * spread + (c ? .0006 : 0)) * dur) / dur, a = amp(h, ff) * (.7 + .3 * R()), ph = R() * TAU, w = TAU * ff / SR; if (ff > SR * .45 || a < .002) continue; for (let i = 0; i < d.length; i++) d[i] += a * Math.sin(w * i + ph); } });
const formant = f => .15 + Math.exp(-(((f - 750) / 260) ** 2)) * 2.2 + Math.exp(-(((f - 1180) / 260) ** 2)) * 1.4 + Math.exp(-(((f - 2700) / 500) ** 2)) * .5;

// ---- the score --------------------------------------------------------------
// Chords are [root offset, third, fifth, colour] in semitones from the track root.
const C = { i: [0, 3, 7, 14], VI: [-4, 0, 3, 7], III: [3, 7, 10, 14], VII: [-2, 2, 5, 9], iv: [5, 8, 12, 15], v: [7, 10, 14, 17], V: [7, 11, 14, 19], IV: [5, 9, 12, 16], I: [0, 4, 7, 14], ii: [2, 5, 9, 12], vi: [-3, 0, 4, 7], N: [1, 5, 8, 12] };
// Gran's tune: [step in 16ths, semitones from root, length]. It always stops one note short, until it doesn't.
const TUNE = [[0, 7, 4], [6, 12, 2], [8, 10, 4], [12, 7, 4], [16, 8, 6], [22, 7, 2], [24, 5, 4], [28, 3, 4], [32, 7, 4], [36, 10, 4], [40, 15, 6], [46, 14, 2], [48, 12, 4], [52, 10, 8],
  [64, 7, 4], [70, 12, 2], [72, 14, 4], [76, 15, 4], [80, 17, 6], [86, 15, 2], [88, 14, 4], [92, 10, 4], [96, 12, 4], [100, 8, 4], [104, 7, 6], [110, 5, 2], [112, 7, 4], [116, 11, 8]];
const LAST = [124, 12, 16];
const HOOK = [[0, 12, 3], [3, 12, 3], [6, 15, 2], [8, 14, 3], [11, 10, 3], [14, 12, 2], [16, 8, 3], [19, 8, 3], [22, 12, 2], [24, 10, 6], [30, 7, 2], [32, 12, 3], [35, 12, 3], [38, 15, 2], [40, 17, 3], [43, 19, 3], [46, 17, 2], [48, 15, 3], [51, 14, 3], [54, 11, 2], [56, 7, 8]];
const TR = {
  title:   { bpm: 76, root: 50, ch: ['i', 'VI', 'III', 'VII', 'i', 'iv', 'VI', 'V'], tune: 1, harp: 'roll', pad: .8, choir: .35, drums: 0, bass: .35 },
  harbour: { bpm: 96, root: 50, ch: ['i', 'VII', 'VI', 'VII', 'III', 'VII', 'iv', 'V'], harp: 'jig', pad: .45, drums: 'shaker', bass: .7, reed: 1 },
  school:  { bpm: 88, root: 50, ch: ['i', 'VI', 'III', 'VII', 'i', 'iv', 'VI', 'V'], tune: 1, harp: 'arp', pad: .6, drums: 'soft', bass: .6, choir: .25 },
  garden:  { bpm: 104, root: 53, ch: ['I', 'vi', 'IV', 'ii', 'I', 'vi', 'ii', 'IV'], harp: 'jig', pad: .5, drums: 'shaker', bass: .7, reed: .6 },
  wood:    { bpm: 78, root: 45, ch: ['i', 'N', 'i', 'VI', 'i', 'iv', 'N', 'V'], harp: 'drip', pad: .8, drums: 'heart', bass: .55, choir: .5 },
  cliff:   { bpm: 112, root: 52, ch: ['i', 'III', 'VII', 'IV', 'i', 'VI', 'VII', 'v'], harp: 'sixteen', pad: .7, drums: 'pulse', bass: .7, choir: .3 },
  hall:    { bpm: 72, root: 50, ch: ['i', 'VI', 'III', 'VII', 'i', 'iv', 'VI', 'V'], tune: 1, harp: 'roll', pad: .7, drums: 0, bass: .3, choir: .4 },
  under:   { bpm: 66, root: 43, ch: ['i', 'i', 'N', 'N', 'i', 'VI', 'iv', 'N'], harp: 'drip', pad: .9, drums: 'heart', bass: .6, choir: .6 },
  cinder:  { bpm: 92, root: 45, ch: ['i', 'i', 'VI', 'VII', 'i', 'iv', 'VI', 'v'], harp: 'arp', pad: .6, drums: 'anvil', bass: .9, reed: .4, choir: .3, air: [[0, 0, 6], [8, 3, 4], [14, 5, 2], [16, 7, 10], [32, 8, 6], [40, 7, 4], [46, 5, 2], [48, 3, 12]], inst: 'reed' },
  marsh:   { bpm: 63, root: 43, ch: ['i', 'iv', 'i', 'VI', 'i', 'N', 'iv', 'v'], harp: 'drip', pad: .9, drums: 'heart', bass: .5, choir: .45, air: [[4, 12, 8], [20, 15, 6], [28, 14, 4], [36, 10, 14]], inst: 'reed' },
  snow:    { bpm: 84, root: 52, ch: ['VI', 'III', 'VII', 'i', 'VI', 'III', 'iv', 'VII'], harp: 'roll', pad: .9, drums: 'soft', bass: .45, choir: .7, air: [[0, 19, 6], [8, 22, 4], [16, 24, 12], [32, 19, 6], [40, 17, 4], [48, 15, 12]], inst: 'bell' },
  dunes:   { bpm: 100, root: 50, ch: ['i', 'N', 'i', 'VII', 'i', 'N', 'iv', 'i'], harp: 'jig', pad: .55, drums: 'dune', bass: .75, choir: .35, air: [[0, 12, 3], [3, 13, 3], [6, 12, 2], [8, 10, 3], [11, 8, 5], [16, 7, 10], [32, 7, 3], [35, 8, 3], [38, 10, 2], [40, 13, 4], [44, 12, 12]], inst: 'reed' },
  still:   { bpm: 54, root: 41, ch: ['i', 'i', 'N', 'i', 'i', 'VI', 'N', 'i'], harp: 0, pad: 1, drums: 0, bass: .3, choir: .8 },
  delve:   { bpm: 74, root: 45, ch: ['i', 'N', 'i', 'iv', 'i', 'N', 'VI', 'V'], harp: 'drip', pad: .8, drums: 'heart', bass: .8, choir: .4 },
  fly:     { bpm: 126, root: 50, ch: ['VI', 'VII', 'i', 'III', 'VI', 'VII', 'I', 'I'], tune: 1, harp: 'sixteen', pad: .9, drums: 'pulse', bass: .9, choir: .7, reed: .5 },
  fight:   { bpm: 138, root: 50, ch: ['i', 'VI', 'III', 'VII', 'i', 'VI', 'iv', 'V'], hook: 1, harp: 'sixteen', pad: .5, drums: 'bang', bass: 1.1, choir: .5, combat: 1 },
  boss:    { bpm: 150, root: 48, ch: ['i', 'i', 'VI', 'VII', 'i', 'N', 'iv', 'V'], hook: 1, harp: 'sixteen', pad: .5, drums: 'huge', bass: 1.25, choir: 1, combat: 1, stab: 1 },
  final:   { bpm: 156, root: 50, ch: ['i', 'VI', 'III', 'VII', 'i', 'iv', 'VI', 'V'], hook: 1, tune: 1, harp: 'sixteen', pad: .7, drums: 'huge', bass: 1.25, choir: 1.1, combat: 1, stab: 1 },
  ending:  { bpm: 80, root: 50, ch: ['i', 'VI', 'III', 'VII', 'i', 'iv', 'VI', 'V'], tune: 1, whole: 1, harp: 'arp', pad: .9, drums: 'soft', bass: .7, choir: .8 }
};

export class Sound {
  constructor() { this.ok = false; this.track = null; this.want = 'title'; this.layers = 5; this.vol = { music: 1, sfx: 1 }; this.step = 0; this.chord = C.i; this.root = 50; this.hush = 0; this.last = {}; }
  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    this.init(new AC({ latencyHint: 'interactive' })); this.ctx.resume();
    this.next = this.ctx.currentTime + .15; this.timer = setInterval(() => this.pump(), 40);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.ctx.suspend(); else { this.ctx.resume(); } });
  }
  init(ctx) {
    this.ctx = ctx; const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = .004; comp.release.value = .18;
    this.master = g(.8); comp.connect(this.master); this.master.connect(ctx.destination);
    this.music = g(this.vol.music * .8); this.filter = ctx.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 18000; this.duck = g(1);
    this.trim = g(1); this.air = ctx.createBiquadFilter(); this.air.type = 'highshelf'; this.air.frequency.value = 3200; this.air.gain.value = 7; this.duck.connect(this.air); this.air.connect(this.filter); this.filter.connect(this.trim); this.trim.connect(this.music); this.music.connect(comp);
    this.sfx = g(this.vol.sfx); this.sfx.connect(comp);
    this.verb = ctx.createConvolver(); this.verb.buffer = bake(ctx, 3.2, d => { let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; lp += ((R() * 2 - 1) - lp) * (.12 + .75 * Math.exp(-t * 2)); d[i] = lp * Math.exp(-t * 2.1) * Math.min(1, t * 60); } }, 2, ctx.sampleRate); // a convolver must match the device rate
    this.wetM = g(.34); this.wetS = g(.4); const vo = g(.8); this.wetM.connect(this.verb); this.wetS.connect(this.verb); this.verb.connect(vo); vo.connect(comp); this.trim.connect(this.wetM); this.sfx.connect(this.wetS);
    this.L = {}; for (const k of ['pad', 'harp', 'bass', 'drums', 'lead', 'choir', 'reed', 'bells']) { const n = this.L[k] = g(k === 'pad' || k === 'harp' ? .7 : 0); n.connect(k === 'drums' ? this.air : this.duck); }
    const B = this.B = {};
    for (const m of [38, 50, 62, 74]) B['harp' + m] = bake(ctx, m > 60 ? 1.8 : 2.6, string(m, .55));
    for (const m of [48, 60, 72]) B['bell' + m] = bake(ctx, 3, bell(m, 1));
    B.great = bake(ctx, 7, bell(38, 3.2), 1);
    for (const m of [48, 62]) { B['pad' + m] = bake(ctx, 3, partials(m, 9, .0045, (h, f) => 1 / h ** 1.35 * Math.exp(-f / 2600)), 2); B['choir' + m] = bake(ctx, 3, partials(m, 16, .006, (h, f) => formant(f) / h ** .7), 2); }
    B.reed = bake(ctx, 2, partials(62, 14, .003, h => (h % 2 ? 1 : .55) / h ** .95));
    B.bass = bake(ctx, 1.2, d => { const f = mtof(38); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, s = (t * f % 1) * 2 - 1, q = (t * f * 1.006 % 1) * 2 - 1; lp += ((s + q) * .5 - lp) * (.06 + .4 * Math.exp(-t * 9)); d[i] = Math.tanh((lp + .8 * Math.sin(TAU * f * t)) * 1.6) * Math.min(1, t * 300) * Math.exp(-t * 1.6); } });
    B.kick = bake(ctx, .42, d => { let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; p += TAU * (46 + 150 * Math.exp(-t * 34)) / SR; d[i] = Math.tanh(Math.sin(p) * 1.9) * Math.exp(-t * 9) + (R() - .5) * .5 * Math.exp(-t * 260); } });
    B.taiko = bake(ctx, .9, d => { let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; p += TAU * (72 + 60 * Math.exp(-t * 22)) / SR; d[i] = Math.sin(p) * Math.exp(-t * 5) + .3 * Math.sin(p * 1.6) * Math.exp(-t * 11) + (R() - .5) * .6 * Math.exp(-t * 70); } });
    B.snare = bake(ctx, .3, d => { let hp = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, n = R() * 2 - 1; hp += (n - hp) * .35; d[i] = (n - hp) * Math.exp(-t * 15) + .7 * Math.sin(TAU * (190 + 60 * Math.exp(-t * 40)) * t) * Math.exp(-t * 22); } });
    B.hat = bake(ctx, .09, d => { let hp = 0; for (let i = 0; i < d.length; i++) { const n = R() * 2 - 1; hp += (n - hp) * .7; d[i] = (n - hp) * Math.exp(-i / SR * 60); } });
    B.noise = bake(ctx, 2, loop(d => { for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; }));
    // ambience: sea + wind, always gently there unless the silence has it
    this.amb = {}; for (const [k, f, q] of [['sea', 420, .4], ['wind', 700, 1.4]]) { const s = ctx.createBufferSource(); s.buffer = B.noise; s.loop = true; const bf = ctx.createBiquadFilter(); bf.type = k === 'sea' ? 'lowpass' : 'bandpass'; bf.frequency.value = f; bf.Q.value = q; const l = ctx.createOscillator(), lg = g(k === 'sea' ? .5 : .4), a = g(.6), o = g(0); l.frequency.value = k === 'sea' ? .11 : .07; l.connect(lg); lg.connect(a.gain); s.connect(bf); bf.connect(a); a.connect(o); o.connect(this.sfx); s.start(); l.start(); this.amb[k] = o; }
    this.ok = true;
  }
  setVol(k, v) { this.vol[k] = v; if (this.ok) (k === 'music' ? this.music : this.sfx).gain.setTargetAtTime(v * (k === 'music' ? .8 : 1), this.ctx.currentTime, .05); }
  setAmb(sea, wind) { if (!this.ok) return; const t = this.ctx.currentTime; this.amb.sea.gain.setTargetAtTime(sea * .22, t, .8); this.amb.wind.gain.setTargetAtTime(wind * .16, t, .8); }
  play(name) { this.want = name; }
  // how much the silence is smothering the mix right now, 0..1
  setHush(v) { if (!this.ok || Math.abs(v - this.hush) < .02) return; this.hush = v; this.filter.frequency.setTargetAtTime(18000 * (420 / 18000) ** v, this.ctx.currentTime, .25); }

  hit(buf, dest, t, { rate = 1, vol = 1, dur = 0, rel = .08, loop: lp = false, att = 0, pan = 0 } = {}) {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.B[buf]; s.loop = lp; s.playbackRate.value = rate; s.start(t, lp ? R() : 0);
    g.gain.setValueAtTime(att ? 0.0001 : vol, t); if (att) g.gain.linearRampToValueAtTime(vol, t + att);
    if (dur) { g.gain.setValueAtTime(vol, t + Math.max(att, dur)); g.gain.linearRampToValueAtTime(0.0001, t + Math.max(att, dur) + rel); s.stop(t + Math.max(att, dur) + rel + .02); }
    s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(dest); } else g.connect(dest);
    return s;
  }
  note(inst, m, dest, t, o = {}) { const S = { harp: [38, 50, 62, 74], bell: [48, 60, 72], pad: [48, 62], choir: [48, 62] }[inst]; const b = S.reduce((a, c) => Math.abs(c - m) < Math.abs(a - m) ? c : a); return this.hit(inst + b, dest, t, { rate: 2 ** ((m - b) / 12), ...o }); }

  pump() { if (this.ctx.state !== 'running') return; if (this.next < this.ctx.currentTime - .3) this.next = this.ctx.currentTime + .05; while (this.next < this.ctx.currentTime + .18) this.tick(this.next); }
  tick(t) {
    const s = this.step % 128;
    if (this.want !== this.track && (!this.track || s % 16 === 0 || (TR[this.want]?.combat && s % 4 === 0))) { this.track = this.want; this.step = 0; this.mix(t); return this.tick(t); }
    const k = TR[this.track], six = 60 / k.bpm / 4, bar = s >> 4, q = s % 16, L = this.L, root = k.root, ch = C[k.ch[bar]];
    this.chord = ch; this.root = root; this.beatLen = six * 4; if (q % 4 === 0) this.lastBeat = t;
    const barLen = six * 16;
    if (q === 0) {
      for (const [i, n] of ch.entries()) this.note('pad', root + n + (i === 3 ? 0 : 0), L.pad, t, { loop: true, vol: .13, att: k.combat ? .04 : barLen * .3, dur: barLen * .9, rel: barLen * .35, pan: (i - 1.5) * .3 });
      for (const [i, n] of ch.slice(0, 3).entries()) this.note('choir', root + 12 + n, L.choir, t, { loop: true, vol: .1, att: k.combat ? .06 : barLen * .35, dur: barLen * .85, rel: barLen * .3, pan: (i - 1) * .5 });
    }
    // harp / pluck patterns
    const N = (i, o = 0) => root + ch[((i % 4) + 4) % 4] + 12 * (Math.floor(i / 4) + o);
    const H = (n, v, p = 0) => this.note('harp', n, L.harp, t + R() * .006, { vol: v, pan: p });
    if (k.harp === 'arp' && q % 2 === 0) H(N([0, 2, 3, 4, 5, 4, 3, 2][q / 2], q ? 1 : 0), q % 8 ? .24 : .34, Math.sin(q) * .4);
    if (k.harp === 'roll' && [0, 1, 2, 3, 8, 11].includes(q)) H(N(q < 4 ? q : q === 8 ? 5 : 4, q ? 1 : 0), .28, q * .06 - .3);
    if (k.harp === 'jig' && [0, 3, 6, 8, 11, 14].includes(q)) H(N([0, 2, 3, 1, 4, 2][[0, 3, 6, 8, 11, 14].indexOf(q)], 1), q % 8 ? .24 : .32, q % 2 ? .3 : -.3);
    if (k.harp === 'drip' && [3, 10].includes(q) && R() < .7) H(N(Math.floor(R() * 4), 2), .22, R() * 1.4 - .7);
    if (k.harp === 'sixteen') { const p = [0, 2, 3, 2, 4, 3, 2, 3]; H(N(p[(s + bar) % 8], 1), q % 4 ? .14 : .24, Math.sin(s * .7) * .6); }
    // bass
    const b = n => this.hit('bass', L.bass, t, { rate: 2 ** ((root + n - (root > 47 ? 12 : 0) - 38) / 12), vol: .5, dur: six * (k.combat ? 1.4 : 4.5), rel: .08 });
    if (k.combat ? (k.stab ? [0, 2, 3, 6, 8, 10, 11, 14] : [0, 3, 6, 8, 11, 14]).includes(q) : k.harp === 'jig' ? q === 0 || q === 6 || q === 10 : q === 0 || q === 10) b(ch[0] + (k.combat && [3, 11, 14].includes(q) ? 12 : !k.combat && q === 10 ? 7 : 0));
    // drums
    const D = (n, v, r = 1, p = 0) => this.hit(n, L.drums, t, { vol: v, rate: r, pan: p });
    const pumpDuck = a => { const g = this.duck.gain; g.cancelScheduledValues(t); g.setValueAtTime(a, t); g.linearRampToValueAtTime(1, t + six * 3); };
    const fill = bar % 4 === 3 && q >= 12;
    switch (k.drums) {
      case 'shaker': if (q % 2 === 0) D('hat', q % 4 === 2 ? .3 : .14, 1.2, .3); if (q === 0) D('kick', .45); if (q === 10) D('kick', .3); if (q === 6 || q === 12) D('taiko', .16, 1.9, -.3); break;
      case 'soft': if (q === 0 || q === 7) D('kick', .45); if (q === 8) D('snare', .2, .85); if (q % 4 === 2) D('hat', .16, 1, .25); break;
      case 'heart': if (q === 0) D('taiko', .5, .7); if (q === 3) D('taiko', .3, .65); break;
      case 'pulse': if (q % 4 === 0) D('kick', .45); if (q % 4 === 2) D('hat', .24, 1, .2); if (q === 12) D('snare', .2); break;
      case 'anvil': if (q === 0 || q === 8) D('taiko', .55, .75); if (q === 6) D('taiko', .3, 1.1, -.3); if (q === 4 || q === 12) { D('snare', .22, 1.7, .3); this.note('bell', root + 36, L.drums, t, { vol: .1, dur: .12, rel: .1 }); } if (q % 4 === 2) D('hat', .14, .8, -.2); break;
      case 'dune': if ([0, 6, 10].includes(q)) D('taiko', q ? .28 : .5, q ? 1.5 : 1); if ([3, 7, 12, 14].includes(q)) D('snare', .1, 2.1, .3); if (q % 2 === 0) D('hat', q % 4 === 2 ? .22 : .1, 1.4, -.25); break;
      case 'bang': if (q % 4 === 0) { D('kick', .85); pumpDuck(.45); } if (q === 4 || q === 12) D('snare', .5); if (q % 2 === 0) D('hat', q % 4 === 2 ? .38 : .16, 1, .25); if ([3, 6, 11].includes(q)) D('taiko', .32, 1.4, -.35); if (fill) D('snare', .2 + (q - 12) * .1, 1.15); break;
      case 'huge': if ([0, 4, 8, 12].includes(q) || (bar % 2 && q === 14)) { D('kick', .95); pumpDuck(.4); } if (q === 4 || q === 12) { D('snare', .6, .9); } D('hat', q % 4 === 2 ? .36 : .12, 1.05, q % 2 ? .35 : -.35); if ([0, 3, 6, 10, 13].includes(q)) D('taiko', .5, q === 0 ? .8 : 1.15, q % 2 ? .4 : -.4); if (fill) { D('taiko', .5, 1.7 - (q - 12) * .2); D('snare', .3, 1.2); } break;
    }
    // melody lines
    if (k.tune) for (const [st, n, len] of k.whole ? [...TUNE, LAST] : TUNE) if (st === s) { this.note('bell', root + 12 + n, L.bells, t, { vol: k.combat ? .22 : .3 }); this.hit('reed', L.lead, t, { rate: 2 ** ((root + n - 62) / 12), loop: true, att: .05, vol: .07, dur: len * six * .85, rel: .15 }); }
    if (k.air) for (const [st, n, len] of k.air) if (st === s % 64) { if (k.inst === 'bell') this.note('bell', root + n, L.bells, t, { vol: .24 }); else this.hit('reed', L.lead, t, { rate: 2 ** ((root + n - 62) / 12), loop: true, att: .06, vol: .1, dur: len * six * .85, rel: .2 }); }
    if (k.hook) for (const [st, n, len] of HOOK) if (st === s % 64) { this.hit('reed', L.lead, t, { rate: 2 ** ((root + n - 62) / 12), loop: true, att: .012, vol: .17, dur: len * six * .8, rel: .06, pan: .12 }); if (s >= 64) this.note('bell', root + 12 + n, L.bells, t, { vol: .2, pan: -.2 }); }
    if (k.reed && (bar % 4 < 2 || bar === 7) && [0, 6, 8, 12].includes(q)) this.hit('reed', L.reed, t, { rate: 2 ** ((N([2, 3, 4, 1][[0, 6, 8, 12].indexOf(q)], 0) - 62) / 12), loop: true, att: .03, vol: .07, dur: six * (q ? 2 : 5), rel: .1 });
    if (k.stab && q === 0 && bar % 2 === 0) this.note('bell', root - 2 + ch[0], L.bells, t, { vol: .5 });
    this.step++; this.next = t + six * (q % 2 === 0 && !k.combat && k.harp === 'jig' ? 1.12 : q % 2 && !k.combat && k.harp === 'jig' ? .88 : 1);
  }
  // Layers: 1 = pad and harp only, +1 bass and drums, +2 choir and reed, +3 the bells. Fights always get a beat.
  mix(t = this.ctx?.currentTime) {
    if (!this.ok || !this.track) return; const k = TR[this.track], n = this.layers, on = (l, v) => this.L[l].gain.setTargetAtTime(v, t, k.combat ? .05 : .6);
    this.trim.gain.setTargetAtTime(k.combat ? .72 : 1.3, t, .1); on('pad', k.pad); on('harp', n < 2 ? .6 : .9); on('bass', n >= 2 || k.combat ? k.bass : 0); on('drums', n >= 2 || k.combat ? 1 : 0);
    on('choir', n >= 3 || k.stab ? k.choir || 0 : 0); on('reed', n >= 3 ? k.reed || 0 : 0); on('lead', n >= 3 || k.combat ? 1 : 0); on('bells', n >= 4 || this.track === 'title' || k.stab ? 1 : n < 2 ? .5 : .75);
  }
  setLayers(n) { this.layers = n; this.mix(); }

  // ---- effects. Anything musical is tuned to whatever chord is playing. ----
  env(type, f0, f1, dur, vol, { t = 0, dest = this.sfx, q = 1, noise = 0, att = .005 } = {}) {
    const c = this.ctx, at = c.currentTime + t, g = c.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + att); g.gain.exponentialRampToValueAtTime(.0001, at + dur); g.connect(dest); let s;
    if (noise) { s = c.createBufferSource(); s.buffer = this.B.noise; s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + dur); s.connect(f); f.connect(g); s.start(at, R()); }
    else { s = c.createOscillator(); s.type = type; s.frequency.setValueAtTime(f0, at); s.frequency.exponentialRampToValueAtTime(f1, at + dur); s.connect(g); s.start(at); }
    s.stop(at + dur + .05);
  }
  tone(i, oct = 1) { const c = this.chord; return this.root + c[((i % 4) + 4) % 4] + 12 * (oct + Math.floor(i / 4)); }
  fx(name, a = 0) {
    if (!this.ok || this.ctx.state !== 'running') return; const t = this.ctx.currentTime, S = this.sfx, n = this.B; const nz = (ty, f0, f1, d, v, o = {}) => this.env(ty, f0, f1, d, v, { ...o, noise: 1 });
    if (this.last[name] && t - this.last[name] < .035) return; this.last[name] = t;
    switch (name) {
      case 'step': { const [f, v] = a === 'wood' ? [500, .13] : a === 'stone' ? [1500, .07] : [900, .06]; nz('bandpass', f * (.8 + R() * .4), f * .5, .09, v, { q: 1.2 }); if (a === 'wood') this.env('sine', 130 + R() * 30, 80, .07, .1); break; }
      case 'strike': this.note('bell', this.tone(a, 2), S, t, { vol: .26, dur: .5, rel: .4 }); nz('highpass', 3000, 6000, .1, .07); break;
      case 'hit': nz('lowpass', 900, 160, .16, .5); this.env('sine', 190, 60, .14, .4); break;
      case 'crit': this.hit('taiko', S, t, { vol: .5, rate: 1.4 }); this.note('bell', this.tone(4, 2), S, t, { vol: .3 }); break;
      case 'kill': nz('lowpass', 1600, 100, .4, .4); [0, 2, 4].forEach((i, j) => this.note('harp', this.tone(i, 2), S, t + j * .05, { vol: .28 })); break;
      case 'hurt': this.env('sawtooth', 170, 60, .22, .2); nz('lowpass', 700, 120, .22, .5); break;
      case 'dodge': nz('bandpass', 500, 2200, .22, .22, { q: 1 }); break;
      case 'perfect': this.note('bell', this.tone(6, 1), S, t, { vol: .4 }); nz('highpass', 7000, 1500, .5, .1); break;
      case 'warn': this.env('triangle', 520, 380, .22, .13); break;
      case 'thud': this.hit('taiko', S, t, { vol: .8, rate: .7 }); nz('lowpass', 500, 60, .5, .5); break;
      case 'shot': this.env('sine', 300, 130, .25, .22); nz('lowpass', 700, 250, .2, .2); break;
      case 'open': this.env('sine', 220, 440, .35, .1); nz('bandpass', 400, 2400, .4, .06); break;
      case 'draw': this.note('harp', this.tone(a, 2), S, t, { vol: .22, dur: .5, rel: .3 }); break;
      case 'fizzle': this.env('triangle', 300, 90, .35, .16); nz('lowpass', 900, 200, .3, .12); break;
      case 'kindle': nz('bandpass', 300, 2600, .55, .5, { q: .7 }); nz('lowpass', 900, 200, .8, .3); this.note('bell', this.tone(2, 1), S, t, { vol: .2 }); break;
      case 'heave': this.env('sine', 90, 38, .6, .7); nz('lowpass', 300, 1500, .35, .4); this.hit('taiko', S, t + .06, { vol: .6, rate: .8 }); break;
      case 'frost': [0, 2, 3, 5, 7].forEach((i, j) => this.note('bell', this.tone(i, 3), S, t + j * .035, { vol: .13 })); nz('highpass', 5000, 9000, .5, .14); break;
      case 'ward': this.note('choir', this.tone(0, 1), S, t, { loop: true, vol: .3, att: .05, dur: .35, rel: .5 }); this.note('bell', this.tone(4, 1), S, t, { vol: .28 }); break;
      case 'block': this.note('bell', this.tone(3, 2), S, t, { vol: .4, dur: .3, rel: .3 }); this.hit('snare', S, t, { vol: .15, rate: 1.6 }); break;
      case 'spark': for (let j = 0; j < 5; j++) this.env('sawtooth', 900 + R() * 1600, 120, .09, .14, { t: j * .045 }); nz('highpass', 2500, 5000, .3, .2); break;
      case 'mend': [0, 1, 2, 3, 4, 5].forEach((i, j) => this.note('harp', this.tone(i, 1), S, t + j * .06, { vol: .28 })); this.note('choir', this.tone(2, 1), S, t, { loop: true, vol: .15, att: .2, dur: .7, rel: .7 }); break;
      case 'lamp': this.note('bell', this.tone(a + 2, 1), S, t, { vol: .32 }); nz('bandpass', 500, 1600, .3, .18); break;
      case 'jar': [4, 5, 6].forEach((i, j) => this.note('bell', this.tone(i + a, 1), S, t + j * .07, { vol: .22 })); break;
      case 'level': [0, 1, 2, 4, 5, 6, 8].forEach((i, j) => this.note('harp', this.tone(i, 1), S, t + j * .07, { vol: .4 })); this.note('bell', this.tone(4, 1), S, t + .5, { vol: .4 }); break;
      case 'quest': [0, 2, 4].forEach((i, j) => this.note('bell', this.tone(i, 1), S, t + j * .11, { vol: .26 })); break;
      case 'ui': this.note('harp', this.tone(4, 1), S, t, { vol: .2, dur: .15, rel: .1 }); break;
      case 'rod': this.note('bell', [62, 65, 69, 74][a], S, t, { vol: .5 }); break;
      case 'crack': this.hit('great', S, t, { vol: 1, rate: .97 }); for (let j = 0; j < 7; j++) nz('bandpass', 1800 + R() * 3000, 500, .12, .5, { t: .6 + j * .06 * R() * 2, q: 2 }); this.env('sawtooth', 160, 28, 2.4, .35, { t: .6 }); nz('lowpass', 1500, 60, 2.6, .8, { t: .6 }); break;
      case 'toll': this.hit('great', S, t, { vol: 1.1, rate: 2 ** (a / 12) }); this.hit('taiko', S, t, { vol: .7, rate: .6 }); break;
      case 'ice': nz('highpass', 3000, 7000, .25, .25); this.note('bell', this.tone(2, 3) - 12, S, t, { vol: .25 }); break;
      case 'coin': this.note('bell', this.tone(6 + (R() * 3 | 0), 2), S, t, { vol: .13, dur: .12, rel: .15 }); nz('highpass', 6000, 9000, .05, .08); break;
      case 'loot': [0, 2, 4, 6].slice(0, 2 + a).forEach((i, j) => this.note('harp', this.tone(i + 2, 2), S, t + j * .06, { vol: .3 })); if (a > 1) this.note('bell', this.tone(4, 2), S, t + .2, { vol: .3 }); break;
      case 'chest': this.env('sawtooth', 90, 190, .4, .1); nz('bandpass', 700, 300, .3, .2, { q: 3 }); [0, 2, 4, 7].forEach((i, j) => this.note('bell', this.tone(i, 1), S, t + .25 + j * .08, { vol: .26 })); break;
      case 'smash': for (let j = 0; j < 4; j++) nz('bandpass', 500 + R() * 1500, 200, .12, .45, { t: j * .025, q: 1.5 }); this.hit('snare', S, t, { vol: .4, rate: .7 }); this.env('sine', 160, 60, .12, .3); break;
      case 'land': { const v = Math.min(1, a / 14); nz('lowpass', 500, 90, .18, .2 + v * .5); this.env('sine', 110, 45, .15, .2 + v * .4); break; }
      case 'splash': nz('lowpass', 2600, 300, .7, .7); nz('highpass', 1800, 4200, .4, .2, { t: .06 }); this.env('sine', 180, 60, .2, .3); break;
      case 'whoosh': nz('bandpass', 260, 1900, .6, .5, { q: .8 }); this.note('choir', this.tone(2, 1), S, t, { loop: true, vol: .2, att: .15, dur: .4, rel: .6 }); break;
      case 'anvil': [0, .16, .32].forEach((q, j) => { this.note('bell', 86, S, t + q, { vol: .2 + j * .08, dur: .2, rel: .3 }); nz('highpass', 3500, 6000, .05, .2, { t: q }); }); break;
      case 'equip': nz('bandpass', 1400, 500, .18, .25, { q: 1.4 }); this.note('harp', this.tone(2, 1), S, t, { vol: .2, dur: .3 }); break;
      case 'purr': for (let j = 0; j < 14; j++) this.env('triangle', 52, 40, .05, .35, { t: j * .055 }); break;
      case 'meow': this.env('triangle', 620, 900, .16, .12, { att: .04 }); this.env('triangle', 900, 520, .3, .12, { t: .14 }); break;
    }
  }
  // wind in your ears while you fly
  setFly(v) { if (!this.ok) return; const n = performance.now(); if (n - (this.fl || 0) < 200) return; this.fl = n; this.amb.wind.gain.setTargetAtTime(.05 + v * .3, this.ctx.currentTime, .25); }
  // Speech: short pitched syllables, tuned to the current chord, one timbre per person
  voice(v, i) { if (!this.ok || this.ctx.state !== 'running') return; const t = this.ctx.currentTime, m = v.p + [0, 3, 7, 5, 2][(i * 7 + (R() * 2 | 0)) % 5]; const inst = v.i || 'reed'; if (inst === 'reed') this.hit('reed', this.sfx, t, { rate: 2 ** ((m - 62) / 12), loop: true, att: .012, vol: .09, dur: .05, rel: .05 }); else this.note(inst, m, this.sfx, t, { vol: inst === 'choir' ? .22 : .16, dur: .08, rel: .08, loop: inst === 'choir', att: .01 }); }
}
export const sound = new Sound();
