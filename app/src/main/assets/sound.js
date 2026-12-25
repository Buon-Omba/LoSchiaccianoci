/* Suoni e musiche sintetizzati al volo: nessun file audio.

   VOLUME LIMITATO. Tutto passa da: compressore -> passa-basso -> taglio netto a ±1 -> master.
   Il master ha un tetto: a volume di sistema massimo l'uscita non supera mai CAP (-30 dB sotto
   il fondo scala). Su Android il guscio comunica quanti dB toglie il volume di sistema: se il
   telefono è basso il gioco recupera, se è al massimo si abbassa. Il risultato all'altoparlante
   resta circa costante. Il giocatore può solo scendere sotto il tetto, mai superarlo. */
const CAP = 0.0316;
const Snd = {
  ctx: null, on: true, music: true, timer: 0, level: 1, sysDb: 0, tune: null,
  chain(c, to) {
    const i = c.createGain(), k = c.createDynamicsCompressor(), l = c.createBiquadFilter(), s = c.createWaveShaper(), m = c.createGain();
    i.gain.value = 2.2; k.threshold.value = -20; k.ratio.value = 14; k.attack.value = .003; k.release.value = .15;
    l.type = 'lowpass'; l.frequency.value = 5200; s.curve = new Float32Array([-1, 0, 1]);
    m.gain.value = this.gain(); i.connect(k).connect(l).connect(s).connect(m).connect(to); return [i, m, s];
  },
  gain() { const l = Math.max(0, Math.min(1, this.level)), db = Math.max(-40, Math.min(0, Number.isFinite(this.sysDb) ? this.sysDb : 0)); return Math.min(1, CAP * l * l * Math.pow(10, -db / 20)); },
  system() { // volume di sistema (0 dB = massimo). Nel browser non si può sapere: si assume il massimo.
    if (window.Android && window.Android.volumeDb) { try { this.sysDb = window.Android.volumeDb(); } catch (e) { this.sysDb = 0; } }
    if (this.master) { const g = this.gain(), t = this.ctx.currentTime, p = this.master.gain; if (Math.abs(g - this.last) > 1e-6) { p.cancelScheduledValues(t); if (g < this.last) p.setValueAtTime(g, t); else p.setTargetAtTime(g, t, .08); this.last = g; } }
  },
  init() {
    if (!this.ctx) { try { const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C(); [this.out, this.master, this.tetto] = this.chain(this.ctx, this.ctx.destination); this.last = this.gain(); setInterval(() => this.system(), 300); } catch (e) { return; } this.system(); this.play(); }
    if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume();
  },
  tone(f, t, len, type, vol, slide) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type || 'triangle';
    o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .15, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + len + .03);
  },
  noise(t, len, f0, f1, vol) {
    const c = this.ctx; if (!this.nb) { this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; q.type = 'bandpass'; q.Q.value = .8;
    q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(q).connect(g).connect(this.out); s.start(t); s.stop(t + len);
  },
  fx(k, n) {
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime, S = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const nt = x => 392 * Math.pow(2, S[Math.min(x, 10)] / 12);
    if (k === 'pop') { this.tone(nt(n || 0), t, .16, 'triangle', .2); this.tone(nt(n || 0) * 1.5, t + .05, .14, 'sine', .1); }
    if (k === 'swap') this.tone(300, t, .09, 'sine', .12, 420);
    if (k === 'bad') this.tone(210, t, .18, 'triangle', .16, 140);
    if (k === 'tap') this.tone(520, t, .06, 'sine', .12);
    if (k === 'make') [0, 2, 4].forEach((x, i) => this.tone(nt(x + 3), t + i * .05, .18, 'triangle', .13));
    if (k === 'line') this.noise(t, .4, 900, 4200, .3);
    if (k === 'blast') { this.noise(t, .45, 900, 90, .6); this.tone(130, t, .3, 'sine', .35, 45); }
    if (k === 'zap') for (let i = 0; i < 8; i++) this.tone(nt(i + 1), t + i * .035, .14, 'triangle', .1);
    if (k === 'bee') [6, 8, 10].forEach((x, i) => this.tone(nt(x), t + i * .06, .2, 'sine', .1));
    if (k === 'crate') this.noise(t, .12, 1500, 500, .5);
    if (k === 'crack') { this.noise(t, .05, 2600, 700, .9); this.noise(t + .07, .05, 2000, 500, .7); [4, 5, 7].forEach((x, i) => this.tone(nt(x), t + .15 + i * .08, .3, 'sine', .18)); }
    if (k === 'clock') for (let i = 0; i < 4; i++) this.tone(196, t + i * .28, .6, 'sine', .3);
    if (k === 'win') [0, 2, 3, 5, 4, 7].forEach((x, i) => this.tone(nt(x), t + i * .11, .35, 'triangle', .18));
    if (k === 'lose') [5, 3, 1, 0].forEach((x, i) => this.tone(nt(x) / 2, t + i * .17, .35, 'triangle', .16));
    if (k === 'test') this.confetto(t, 1);
  },
  /* Tema della Danza della Fata Confetto (Čajkovskij, 1892, pubblico dominio):
     [semitoni da Mi, durata in sedicesimi]. Il resto delle musiche è originale. */
  FATA: [[null, 2], [15, 1], [12, 1], [15, 2], [14, 2], [11, 2], [12, 2], [10, 1], [10, 1], [10, 2], [9, 1], [9, 1], [9, 2], [8, 1], [8, 1], [8, 2], [7, 1], [12, 1], [8, 1], [12, 1], [7, 4],
    [null, 2], [3, 1], [0, 1], [3, 2], [2, 2], [8, 2], [7, 2], [15, 1], [15, 1], [15, 2], [14, 1], [14, 1], [14, 2], [12, 1], [12, 1], [12, 2], [11, 1], [14, 1], [12, 1], [14, 1], [11, 4]],
  confetto(t0, part) {
    const st = .19, hz = s => 659.26 * Math.pow(2, s / 12); let t = t0; const N = part ? this.FATA.slice(0, 21) : this.FATA;
    for (const [s, d] of N) { if (s !== null) { this.tone(hz(s), t, .4, 'sine', .15); this.tone(hz(s) * 2, t, .22, 'sine', .045); this.tone(hz(s) * 4, t, .08, 'sine', .02); } t += d * st; }
    const bars = part ? 4 : 8; for (let b = 0; b < bars; b++) for (let q = 0; q < 4; q++) { const u = t0 + (b * 8 + q * 2) * st, five = b % 4 === 3; if (q % 2) { this.tone(hz(five ? -17 : -21), u, .12, 'triangle', .035); this.tone(hz(five ? -13 : -17), u, .12, 'triangle', .035); } else this.tone(hz(five ? -29 : -24) / 1, u, .16, 'triangle', .07); }
    return bars * 8 * st;
  },
  /* Uno stile per ogni danza: n = ottavi per battuta, st = durata, sc = scala, pr = gradi degli accordi,
     bs/ac = dove cadono basso e accordi, rh = ritmi della melodia. */
  STILI: {
    valzer: { n: 6, st: .19, sc: 'M', pr: [0, 0, 4, 4, 3, 1, 4, 0], bs: 'x.....', ac: '..x.x.', rh: ['x...x.', 'x.x.x.', 'x.....', 'x..xx.'] },
    marcia: { n: 8, st: .17, sc: 'M', pr: [0, 4, 0, 3, 0, 1, 4, 0], bs: 'x...x...', ac: '..x...x.', rh: ['x.xxx.x.', 'x..xx.x.', 'xxx.x...'], w: 'square' },
    mistero: { n: 6, st: .24, sc: 'm', pr: [0, 5, 3, 4, 0, 1, 4, 0], bs: 'x..x..', ac: '.....x', rh: ['x..x.x', 'x.....', '..xx.x'] },
    nonno: { n: 6, st: .25, sc: 'M', pr: [0, 3, 4, 0, 5, 1, 4, 0], bs: 'x.....', ac: '..x.x.', rh: ['x...x.', 'x.x.x.', 'x..xx.'] },
    notte: { n: 8, st: .3, sc: 'm', pr: [0, 5, 2, 6, 3, 0, 4, 0], bs: 'x.......', ac: '..x.x.x.', rh: ['x.......', 'x...x...', '..x.x...'] },
    battaglia: { n: 8, st: .135, sc: 'm', pr: [0, 0, 5, 4, 0, 3, 4, 0], bs: 'x.x.x.x.', ac: '...x...x', rh: ['x.xxx.x.', 'xxxxx...', 'x..x..x.'], w: 'square' },
    barcarola: { n: 6, st: .25, sc: 'M', pr: [0, 5, 3, 4, 0, 2, 4, 0], bs: 'x..x..', ac: '.xx.xx', rh: ['x..x..', 'x.xx..', 'x.....'] },
    spagna: { n: 6, st: .145, sc: 'f', pr: [0, 1, 2, 1, 0, 1, 1, 0], bs: 'x..x..', ac: '.xx.xx', rh: ['x.xxxx', 'x..x.x', 'xxx.x.'] },
    arabia: { n: 6, st: .3, sc: 'a', pr: [0, 0, 0, 0, 0, 0, 4, 0], bs: 'x..x..', ac: '......', rh: ['x..xxx', 'x.....', 'xxxx..'] },
    te: { n: 8, st: .15, sc: 'P', pr: [0, 0, 0, 0, 0, 0, 0, 0], bs: 'x.x.x.x.', ac: '.x.x.x.x', rh: ['x..xxxx.', '..xxx.x.', 'x.x.x...'] },
    trepak: { n: 4, st: .125, sc: 'M', pr: [0, 0, 4, 4, 3, 0, 4, 0], bs: 'x...', ac: '..x.', rh: ['xxx.', 'x.x.', 'xxxx'], w: 'square' },
    zufoli: { n: 8, st: .18, sc: 'M', pr: [0, 0, 4, 0, 3, 0, 4, 0], bs: 'x...x...', ac: '..x...x.', rh: ['x.x.xxx.', 'xxx.x...', 'x.xxx.x.'], w: 'sine' },
    galop: { n: 4, st: .14, sc: 'M', pr: [0, 4, 0, 4, 3, 0, 4, 0], bs: 'x.x.', ac: '.x.x', rh: ['x.xx', 'xx.x', 'x.x.'] },
  },
  /* Brani suonati con strumenti campionati (assets/musica, creati da tools/musica). Entrano prima del
     limitatore finale, quindi il tetto CAP vale anche per loro. Finito un brano parte la variante successiva. */
  BRANI: { valzer: 5, notte: 4, confetto: 1, marcia: 3, mistero: 3, nonno: 3, battaglia: 3, barcarola: 3, spagna: 3, arabia: 3, te: 3, trepak: 3, zufoli: 3, galop: 3 }, FORZA: 1, giro: 0, nastro: null,
  async leggi(f) {
    let b; if (window.Android && window.Android.musica) { const t = atob(window.Android.musica(f)); b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); b = b.buffer; }
    else { const r = await fetch('musica/' + f + '.opus'); if (!r.ok) throw Error(f); b = await r.arrayBuffer(); }
    if (!b.byteLength) throw Error(f); return this.ctx.decodeAudioData(b);
  },
  ferma() { this.giro++; const n = this.nastro; this.nastro = null; if (n) { const t = this.ctx.currentTime; n.s.onended = null; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, .15); n.s.stop(t + .9); } },
  async suona(k, v) {
    const id = this.giro, N = this.BRANI[k], b = await this.leggi(k + '_' + v % N); if (id !== this.giro) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; g.gain.value = this.FORZA; s.connect(g).connect(this.tetto); s.start(this.ctx.currentTime + .12); this.nastro = { s, g };
    s.onended = () => { if (id === this.giro) { this.nastro = null; this.suona(k, v + 1).catch(() => {}); } };
  },
  play(tune) { // tune = {k: stile, seed}: ogni livello parte da una variante diversa
    if (tune) { if (this.tune && this.tune.k === tune.k && this.tune.seed === tune.seed && (this.timer || this.nastro)) return; this.tune = tune; }
    clearInterval(this.timer); this.timer = 0; if (this.ctx) this.ferma(); if (!this.music || !this.ctx || !this.tune) return;
    const k = this.BRANI[this.tune.k] ? this.tune.k : 'valzer', id = this.giro; this.suona(k, this.tune.seed).catch(() => { if (id === this.giro) this.sintetica(); });
  },
  sintetica(tune) { // riserva: la vecchia musica sintetizzata, se un brano non si può leggere
    if (tune) { if (this.tune && this.tune.k === tune.k && this.tune.seed === tune.seed && this.timer) return; this.tune = tune; }
    clearInterval(this.timer); this.timer = 0; if (!this.music || !this.ctx || !this.tune) return;
    const T = this.tune; let next = this.ctx.currentTime + .15; const live = () => this.ctx && this.ctx.state === 'running';
    if (T.k === 'confetto') { let b = null; const run = () => { if (!live()) return; if (next < this.ctx.currentTime) next = this.ctx.currentTime + .05; if (next < this.ctx.currentTime + .5) next += this.confetto(next, 0) + (b = 1.5); }; this.timer = setInterval(run, 150); return; }
    const Z = this.STILI[T.k] || this.STILI.valzer, r = Engine.rng(T.seed * 977 + 3), key = 246.9 * Math.pow(2, ((r() * 7) | 0) / 12);
    const SC = { M: [0, 2, 4, 5, 7, 9, 11], m: [0, 2, 3, 5, 7, 8, 11], f: [0, 1, 4, 5, 7, 8, 10], a: [0, 1, 4, 5, 7, 8, 11], P: [0, 2, 4, 7, 9, 12, 14] }[Z.sc], hz = d => key * Math.pow(2, (SC[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)) / 12);
    // due frasi di 8 battute (A e B), eseguite A A B A
    const frase = up => { const o = []; let d = up; for (let b = 0; b < 8; b++) { const R = b === 7 ? 'x' + '.'.repeat(Z.n - 1) : Z.rh[(r() * Z.rh.length) | 0], c = Z.pr[b]; for (let s = 0; s < Z.n; s++) { if (R[s] !== 'x') { o.push(null); continue; } if (s === 0) { const tg = [c, c + 2, c + 4, c + 7, c - 3]; d = b === 7 ? 7 : tg.reduce((a, x) => Math.abs(x - d) + r() * 2 < Math.abs(a - d) ? x : a, tg[1]); } else d += r() < .5 ? 1 : r() < .75 ? -1 : -2; d = Math.max(0, Math.min(11, d)); o.push(d); } } return o; };
    const A = frase(4), B = frase(7), form = [A, A, B, A], L = Z.n * 8; let k = 0;
    this.timer = setInterval(() => {
      if (!live()) return; if (next < this.ctx.currentTime) next = this.ctx.currentTime + .05;
      while (next < this.ctx.currentTime + .4) {
        const F = form[((k / L) | 0) % 4], i = k % L, s = i % Z.n, c = Z.pr[(i / Z.n) | 0], n = F[i];
        if (Z.bs[s] === 'x') this.tone(hz(c) / 2, next, .3, 'triangle', .07);
        if (Z.ac[s] === 'x') for (const q of [2, 4]) this.tone(hz(c + q), next, .13, 'triangle', .026);
        if (n !== null) { this.tone(hz(n) * 2, next, Math.max(.16, Z.st * 1.7), Z.w || 'triangle', Z.w === 'square' ? .035 : .075); if (T.k === 'zufoli') this.tone(hz(n + 2) * 2, next, .22, 'sine', .04); }
        next += Z.st; k++;
      }
    }, 120);
  },
};
document.addEventListener('visibilitychange', () => { if (Snd.ctx) document.hidden ? Snd.ctx.suspend() : Snd.ctx.resume(); });
document.addEventListener('pointerup', () => Snd.init(), true);
window.Snd0 = Snd; // usato dal guscio Android
