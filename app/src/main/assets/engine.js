/* Schiaccianoci Match 3 - motore di gioco (nessuna dipendenza, nessun accesso al DOM).
   Lo stesso file gira nell'app e in Node, per test e bilanciamento livelli. */
(function (root) {
'use strict';
const W = 9;
const NAMES = ['bastoncino', 'noce', 'stella', 'abete', 'cristallo', 'prugna'];

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Pezzo: {id, c: colore 0-5 (-1 = fiore/Schiaccianoci), s: speciale, egg, timer, armed}
   Speciali: h/v = sciabola, n = cannone (esplode due volte),
             p = fiore, b = fatina */
class Game {
  constructor(level, rand) {
    this.lv = level;
    this.r = rand || Math.random;
    this.H = level.mask.length;
    const N = this.N = W * this.H;
    this.hole = new Array(N); this.soil = new Array(N).fill(0);
    this.crate = new Array(N).fill(0); this.weed = new Array(N).fill(false);
    this.net = new Array(N).fill(false); this.p = new Array(N).fill(null);
    this.nid = 1; this.score = 0; this.moves = level.moves; this.used = 0;
    this.colors = level.colors;
    for (let i = 0; i < N; i++) this.hole[i] = level.mask[(i / W) | 0][i % W] === '.';
    for (const [i, n] of level.soil || []) this.soil[i] = n;
    for (const [i, n] of level.crate || []) this.crate[i] = n;
    for (const i of level.weed || []) this.weed[i] = true;
    for (const i of level.net || []) this.net[i] = true;
    this.belts = level.belts || [];
    this.portals = level.portals || [];
    this.beltSet = new Set([].concat(...this.belts));
    // Grafo di caduta: above[i] = cella che alimenta i (-1 = sorgente)
    this.above = new Array(N).fill(-1); this.below = new Array(N).fill(-1);
    for (let x = 0; x < W; x++) {
      let prev = -1;
      for (let y = 0; y < this.H; y++) {
        const i = y * W + x; if (this.hole[i]) continue;
        this.above[i] = prev; prev = i;
      }
    }
    for (const [a, b] of this.portals) this.above[b] = a;
    for (let i = 0; i < N; i++) if (!this.hole[i] && this.above[i] >= 0) this.below[this.above[i]] = i;
    this.order = []; // celle dal basso verso l'alto
    for (let i = N - 1; i >= 0; i--) if (!this.hole[i]) this.order.push(i);
    this.goals = JSON.parse(JSON.stringify(level.goals));
    for (const g of this.goals) if (g.k === 'soil') g.n = this.soil.reduce((a, b) => a + b, 0);
      else if (g.k === 'crate') g.n = this.crate.reduce((a, b) => a + b, 0);
    for (const g of this.goals) g.left = g.n;
    const eg = this.goal('egg');
    this.eggsToSpawn = eg ? eg.n : 0; this.maxEggs = level.maxEggs || 2;
    this.fillStart();
  }
  goal(k, c) { return this.goals.find(g => g.k === k && (c === undefined || g.c === c)); }
  rand(n) { return (this.r() * n) | 0; }
  free(i) { return !this.hole[i] && !this.crate[i] && !this.weed[i]; }
  mk(c, s) { return { id: this.nid++, c, s: s || null }; }

  fillStart() {
    for (let t = 0; t < 200; t++) {
      for (let i = 0; i < this.N; i++) if (this.free(i)) {
        const x = i % W, y = (i / W) | 0;
        let c, k = 0;
        do {
          c = this.rand(this.colors);
          this.p[i] = this.mk(c);
        } while (k++ < 30 && this.matchAt(i, x, y));
      }
      if (!this.findMatches().length && this.anyMove()) break;
    }
    if (this.eggsToSpawn) {
      const tops = this.order.filter(i => this.above[i] < 0 && this.p[i] && !this.net[i] && this.below[i] >= 0);
      const n = Math.min(this.eggsToSpawn, this.maxEggs, tops.length);
      for (let k = 0; k < n; k++) {
        const i = tops.splice(this.rand(tops.length), 1)[0];
        this.p[i] = { id: this.nid++, c: -1, s: null, egg: true }; this.eggsToSpawn--;
      }
    }
    for (let k = 0; k < (this.lv.peppers || 0); k++) {
      const c = this.order.filter(i => this.p[i] && this.p[i].c >= 0 && !this.p[i].timer);
      if (c.length) this.p[c[this.rand(c.length)]].timer = this.lv.fuse || 12;
    }
    if (!this.anyMove()) this.shuffle();
  }
  col(x, y) {
    if (x < 0 || y < 0 || x >= W || y >= this.H) return -9;
    const p = this.p[y * W + x];
    return p && p.c >= 0 ? p.c : -9;
  }
  matchAt(i, x, y) {
    if (x === undefined) { x = i % W; y = (i / W) | 0; }
    const c = this.col(x, y); if (c < 0) return false;
    let a = 0, b = 0, k;
    for (k = x - 1; this.col(k, y) === c; k--) a++;
    for (k = x + 1; this.col(k, y) === c; k++) a++;
    for (k = y - 1; this.col(x, k) === c; k--) b++;
    for (k = y + 1; this.col(x, k) === c; k++) b++;
    if (a >= 2 || b >= 2) return a + b + 1;
    for (const dx of [-1, 1]) for (const dy of [-1, 1])
      if (this.col(x + dx, y) === c && this.col(x, y + dy) === c && this.col(x + dx, y + dy) === c) return 4;
    return false;
  }
  findMatches() {
    const H = this.H, N = this.N, hr = new Array(N).fill(0), vr = new Array(N).fill(0);
    const par = new Array(N).fill(-1);
    const find = a => { while (par[a] !== a) a = par[a]; return a; };
    const join = cells => {
      for (const c of cells) if (par[c] < 0) par[c] = c;
      const r = find(cells[0]); for (const c of cells) par[find(c)] = r;
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) {
      const c = this.col(x, y); let e = x + 1;
      while (c >= 0 && this.col(e, y) === c) e++;
      if (e - x >= 3) { const l = []; for (let k = x; k < e; k++) { l.push(y * W + k); hr[y * W + k] = e - x; } join(l); }
      x = e;
    }
    for (let x = 0; x < W; x++) for (let y = 0; y < H;) {
      const c = this.col(x, y); let e = y + 1;
      while (c >= 0 && this.col(x, e) === c) e++;
      if (e - y >= 3) { const l = []; for (let k = y; k < e; k++) { l.push(k * W + x); vr[k * W + x] = e - y; } join(l); }
      y = e;
    }
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      const c = this.col(x, y), i = y * W + x;
      if (c >= 0 && this.col(x + 1, y) === c && this.col(x, y + 1) === c && this.col(x + 1, y + 1) === c) join([i, i + 1, i + W, i + W + 1]);
    }
    const m = new Map();
    for (let i = 0; i < N; i++) if (par[i] >= 0) { const r = find(i); if (!m.has(r)) m.set(r, []); m.get(r).push(i); }
    return [...m.values()].map(cells => {
      let mh = 0, mv = 0, cross = -1;
      for (const i of cells) { mh = Math.max(mh, hr[i]); mv = Math.max(mv, vr[i]); if (hr[i] && vr[i]) cross = i; }
      let s = null;
      if (mh >= 5 || mv >= 5) s = 'p'; else if (cross >= 0) s = 'n';
      else if (mh === 4) s = 'v'; else if (mv === 4) s = 'h'; else if (cells.length >= 4) s = 'b';
      return { cells, s, cross, c: this.p[cells[0]].c };
    });
  }

  // ---------- mosse ----------
  movable(i) { return i >= 0 && i < this.N && this.p[i] && !this.net[i] && !this.p[i].armed; }
  adj(a, b) { const d = Math.abs(a - b); return d === W || (d === 1 && ((a / W) | 0) === ((b / W) | 0)); }
  isCombo(a, b) {
    const A = this.p[a], B = this.p[b];
    if (A.egg || B.egg) return false;
    return A.s === 'p' || B.s === 'p' || !!(A.s && B.s);
  }
  sw(a, b) { const t = this.p[a]; this.p[a] = this.p[b]; this.p[b] = t; }
  valid(a, b) {
    if (!this.movable(a) || !this.movable(b) || !this.adj(a, b)) return false;
    if (this.isCombo(a, b)) return true;
    this.sw(a, b); const ok = this.matchAt(a) || this.matchAt(b); this.sw(a, b);
    return !!ok;
  }
  allMoves() {
    const o = [];
    for (let i = 0; i < this.N; i++) {
      if (i % W < W - 1 && this.valid(i, i + 1)) o.push([i, i + 1]);
      if (this.valid(i, i + W)) o.push([i, i + W]);
    }
    return o;
  }
  anyMove() {
    for (let i = 0; i < this.N; i++)
      if ((i % W < W - 1 && this.valid(i, i + 1)) || this.valid(i, i + W)) return true;
    return false;
  }
  shuffle() {
    const cells = this.order.filter(i => this.movable(i) && !this.p[i].egg);
    for (let t = 0; t < 300; t++) {
      if (t > 150) for (const i of cells) if (!this.p[i].s) this.p[i].c = this.rand(this.colors);
      const ps = cells.map(i => this.p[i]);
      for (let k = ps.length - 1; k > 0; k--) { const j = this.rand(k + 1), q = ps[k]; ps[k] = ps[j]; ps[j] = q; }
      cells.forEach((i, k) => { this.p[i] = ps[k]; });
      if (!this.findMatches().length && this.anyMove()) return true;
    }
    // caso estremo: una girandola garantisce sempre una mossa
    const e = cells.find(i => cells.includes(i - 1) && this.adj(i, i - 1)) || cells[0];
    if (e !== undefined) this.p[e] = this.mk(-1, 'p');
    return this.anyMove();
  }

  // ---------- eliminazioni ----------
  begin() { this.ph = { t: 'clear', cells: [], fx: [], made: [], pts: 0 }; this.hitSet = new Map(); this.q = []; }
  add(k, n) { const g = this.goals.find(g => g.k === k); if (g && g.left > 0) g.left = Math.max(0, g.left - n); }
  bump(what) { for (const g of this.goals) if (g.k === 'collect' && g.c === what && g.left > 0) g.left--; }
  pts(n) { n = Math.round(n * (1 + 0.5 * (this.cascade || 0))); this.score += n; this.ph.pts += n; const g = this.goal('score'); if (g) g.left = Math.max(0, g.n - this.score); }
  wet(i) { if (this.soil[i] > 0) { this.soil[i]--; this.add('soil', 1); this.pts(100); this.ph.cells.push({ i, k: 'soil', d: this.d || 0 }); } }
  block(i, d) { // colpisce regali o topi
    if (this.crate[i]) { this.crate[i]--; this.add('crate', 1); this.pts(60); this.ph.cells.push({ i, k: 'crate', d }); return true; }
    if (this.weed[i]) { this.weed[i] = false; this.weedHit = true; this.add('weed', 1); this.pts(60); this.ph.cells.push({ i, k: 'weed', d }); return true; }
    return false;
  }
  hit(i, d) { // colpo diretto di uno speciale o di una combinazione
    if (i < 0 || i >= this.N || this.hole[i]) return;
    if (this.hitSet.has(i)) return;
    this.hitSet.set(i, d); this.d = d;
    if (this.block(i, d)) return;
    const p = this.p[i];
    if (this.net[i]) { this.net[i] = false; this.pts(40); this.ph.cells.push({ i, k: 'net', d }); this.wet(i); return; }
    if (!p) { this.wet(i); return; }
    if (p.egg) { this.wet(i); return; }
    this.wet(i);
    if (p.s === 'n' && !p.armed) { p.armed = true; this.q.push({ i, p, d }); return; }
    this.p[i] = null; this.pts(20);
    if (p.c >= 0) this.bump(p.c);
    if (p.s) this.bump(p.s === 'v' ? 'h' : p.s);
    this.ph.cells.push({ i, k: 'piece', p, d });
    if (p.s) this.q.push({ i, p, d });
  }
  neigh(i) {
    const x = i % W, o = []; if (x) o.push(i - 1); if (x < W - 1) o.push(i + 1);
    if (i >= W) o.push(i - W); if (i + W < this.N) o.push(i + W); return o;
  }
  line(i, dir, d) {
    const x = i % W, y = (i / W) | 0; this.ph.fx.push({ k: 'line', i, dir, d });
    if (dir === 'h') for (let k = 0; k < W; k++) this.hit(y * W + k, d + Math.abs(k - x));
    else for (let k = 0; k < this.H; k++) this.hit(k * W + x, d + Math.abs(k - y));
  }
  blast(i, r, d) {
    const x = i % W, y = (i / W) | 0; this.ph.fx.push({ k: 'blast', i, r, d });
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++)
      if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < this.H) this.hit((y + b) * W + x + a, d + Math.max(Math.abs(a), Math.abs(b)) * 0.5);
  }
  drain() {
    while (this.q.length) {
      const { i, p, d } = this.q.shift();
      if (p.s === 'h' || p.s === 'v') this.line(i, p.s, d);
      else if (p.s === 'n') this.blast(i, p.big ? 2 : 1, d);
      else if (p.s === 'b') this.bee(i, d);
      else if (p.s === 'p') this.pin(i, this.common(), d);
    }
  }
  common() {
    const n = [0, 0, 0, 0, 0, 0]; for (const p of this.p) if (p && p.c >= 0) n[p.c]++;
    return n.indexOf(Math.max(...n));
  }
  pin(i, c, d) {
    const to = this.order.filter(k => this.p[k] && this.p[k].c === c && !this.p[k].armed);
    this.ph.fx.push({ k: 'zap', i, to, d });
    for (const k of to) this.hit(k, d + 3);
  }
  beeTarget() {
    const w = []; let best = 0;
    const need = c => this.goals.some(g => g.k === 'collect' && g.c === c && g.left > 0);
    const soilG = this.goal('soil'), crG = this.goal('crate'), wdG = this.goal('weed'), eggs = this.goal('egg');
    const under = new Set();
    if (eggs) this.p.forEach((p, i) => { if (p && p.egg) for (let b = this.below[i]; b >= 0; b = this.below[b]) under.add(b); });
    for (const i of this.order) {
      if (this.hitSet.has(i) || (this.p[i] && this.p[i].egg)) continue;
      let v = 1;
      if (soilG && this.soil[i]) v = 6;
      if (this.crate[i]) v = crG ? 7 : 4;
      if (this.weed[i]) v = wdG ? 7 : 5;
      if (this.p[i]) {
        if (this.p[i].timer) v = this.p[i].timer < 5 ? 9 : 5;
        if (this.p[i].c >= 0 && need(this.p[i].c)) v = Math.max(v, 5);
      }
      if (this.net[i]) v = Math.max(v, 4);
      if (under.has(i)) v = Math.max(v, 7);
      if (v > best) { best = v; w.length = 0; } if (v === best) w.push(i);
    }
    return w.length ? w[this.rand(w.length)] : -1;
  }
  bee(i, d, load) {
    const t = this.beeTarget(); if (t < 0) return;
    this.ph.fx.push({ k: 'bee', i, to: t, d });
    this.hit(t, d + 6);
    if (load === 'n') this.blast(t, 1, d + 6); else if (load) this.line(t, load, d + 6);
  }
  matchClear(ms, at) {
    for (const m of ms) {
      let place = -1;
      if (m.s) {
        place = at.find(i => m.cells.includes(i)); if (place === undefined) place = m.cross >= 0 ? m.cross : m.cells[m.cells.length >> 1];
        if (this.net[place]) { const f = m.cells.find(i => !this.net[i]); place = f === undefined ? -1 : f; }
        if (this.swipe && at.includes(place) && (m.s === 'h' || m.s === 'v')) m.s = this.swipe;
      }
      for (const i of m.cells) {
        const seen = new Set();
        for (const n of this.neigh(i)) if (!this.hitSet.has(n) && !seen.has(n) && (this.crate[n] || this.weed[n])) { this.hitSet.set(n, 0); this.block(n, 0); }
        this.hit(i, 0);
      }
      this.pts(m.cells.length * 10);
      if (place >= 0 && !this.p[place]) {
        const np = this.mk(m.s === 'p' ? -1 : m.c, m.s); this.p[place] = np;
        this.ph.made.push({ i: place, p: np, from: m.cells }); this.hitSet.set(place, 0);
      }
    }
    this.drain();
  }
  combo(a, b) { // b = cella di arrivo
    const A = this.p[a], B = this.p[b], line = s => s === 'h' || s === 'v';
    const take = () => { for (const i of [a, b]) { const p = this.p[i]; this.p[i] = null; this.hitSet.set(i, 0); this.wet(i); if (p.c >= 0) this.bump(p.c); if (p.s) this.bump(p.s === 'v' ? 'h' : p.s); this.ph.cells.push({ i, k: 'piece', p, d: 0 }); } };
    this.ph.combo = true;
    if (A.s === 'p' && B.s === 'p') {
      take(); this.ph.fx.push({ k: 'wave', i: b, d: 0 });
      for (const i of this.order) this.hit(i, 2 + Math.hypot(i % W - b % W, ((i / W) | 0) - ((b / W) | 0)));
    } else if (A.s === 'p' || B.s === 'p') {
      const o = A.s === 'p' ? B : A, c = o.c, os = o.s;
      take();
      if (!os) this.pin(b, c, 0);
      else {
        const to = this.order.filter(k => this.p[k] && this.p[k].c === c && !this.p[k].s);
        this.ph.fx.push({ k: 'zap', i: b, to, d: 0 });
        to.forEach(k => { this.p[k].s = line(os) ? (this.r() < 0.5 ? 'h' : 'v') : os; });
        this.ph.turned = to.map(i => ({ i, s: this.p[i].s }));
        to.forEach((k, n) => this.hit(k, 5 + n * 0.6));
        if (!to.length) this.pin(b, this.common(), 0);
      }
    } else if (A.s === 'b' || B.s === 'b') {
      const o = A.s === 'b' ? B.s : A.s; take();
      const n = o === 'b' ? 3 : 1;
      for (let k = 0; k < n; k++) this.bee(b, k, o === 'b' ? null : o);
      for (const i of this.neigh(b)) this.hit(i, 1);
    } else if (line(A.s) && line(B.s)) { take(); this.line(b, 'h', 0); this.line(b, 'v', 0); }
    else if (A.s === 'n' && B.s === 'n') { take(); const p = this.mk(B.c, 'n'); p.big = true; p.armed = true; this.p[b] = p; this.blast(b, 2, 0); }
    else {
      take(); const x = b % W, y = (b / W) | 0;
      for (let k = -1; k <= 1; k++) { if (y + k >= 0 && y + k < this.H) this.line((y + k) * W + x, 'h', 0); if (x + k >= 0 && x + k < W) this.line(y * W + x + k, 'v', 0); }
    }
    this.drain();
  }

  // ---------- caduta ----------
  gravity() {
    const paths = new Map(); let tick = 0, moved = true;
    const go = (p, i, from) => {
      let e = paths.get(p.id); if (!e) paths.set(p.id, e = { p, steps: [], start: from });
      e.steps.push([tick, i, from]);
    };
    while (moved && tick < 200) {
      moved = false; const done = new Set();
      for (const i of this.order) {
        if (this.p[i] || !this.free(i)) continue;
        const a = this.above[i];
        if (a < 0) { this.p[i] = this.spawn(i); done.add(this.p[i].id); go(this.p[i], i, -1); moved = true; continue; }
        if (this.p[a]) {
          if (!this.net[a]) { if (!done.has(this.p[a].id)) { const p = this.p[a]; this.p[i] = p; this.p[a] = null; done.add(p.id); go(p, i, a); } moved = true; continue; }
        }
        // la colonna sopra è ostruita? allora scivola in diagonale
        let k = a, stuck = false;
        while (k >= 0) { if (this.crate[k] || this.weed[k] || (this.net[k] && this.p[k])) { stuck = true; break; } if (this.p[k]) break; k = this.above[k]; }
        if (!stuck) continue;
        const x = i % W, s = this.r() < 0.5 ? 1 : -1;
        for (const dx of [s, -s]) {
          const j = i - W + dx;
          if (j < 0 || x + dx < 0 || x + dx >= W || !this.p[j] || this.net[j] || done.has(this.p[j].id)) continue;
          const b = this.below[j]; if (b >= 0 && !this.p[b] && this.free(b)) continue;
          const p = this.p[j]; this.p[i] = p; this.p[j] = null; done.add(p.id); go(p, i, j); moved = true; break;
        }
      }
      tick++;
    }
    return { t: 'fall', paths: [...paths.values()], ticks: tick };
  }
  spawn(i) {
    if (this.eggsToSpawn > 0 && this.p.filter(p => p && p.egg).length < this.maxEggs && this.r() < 0.12) {
      this.eggsToSpawn--; return { id: this.nid++, c: -1, s: null, egg: true };
    }
    const p = this.mk(this.rand(this.colors));
    if (this.lv.peppers && !this.finale && this.r() < 0.012 * this.lv.peppers && this.p.filter(q => q && q.timer).length < this.lv.peppers + 1) p.timer = (this.lv.fuse || 12) + 2;
    return p;
  }
  *settle(at) { // cade, controlla, ripete finché tutto è fermo
    let first = at;
    for (let guard = 0; guard < 120; guard++) {
      const ms = this.findMatches().filter(m => m.cells.some(i => !this.p[i].armed));
      if (first && ms.length) { this.begin(); this.matchClear(ms, first); yield this.ph; }
      else if (!first) {
        const f = this.gravity(); if (f.paths.length) yield f;
        const got = [];
        for (const i of this.order) if (this.p[i] && this.p[i].egg && this.below[i] < 0) { got.push({ i, p: this.p[i] }); this.p[i] = null; }
        if (got.length) { this.begin(); this.add('egg', got.length); this.pts(1000 * got.length); this.ph.t = 'egg'; this.ph.got = got; yield this.ph; continue; }
        const arm = this.order.filter(i => this.p[i] && this.p[i].armed);
        if (arm.length) {
          this.begin();
          for (const i of arm) {
            const p = this.p[i]; if (!p || !p.armed) continue;
            this.p[i] = null; this.hitSet.set(i, 0); this.wet(i); this.pts(20);
            if (p.c >= 0) this.bump(p.c); this.bump('n');
            this.ph.cells.push({ i, k: 'piece', p, d: 0 }); this.blast(i, p.big ? 2 : 1, 0);
          }
          this.drain(); yield this.ph; this.cascade++; continue;
        }
        const m2 = this.findMatches(); if (!m2.length) return;
        this.cascade++; this.begin(); this.matchClear(m2, []); yield this.ph;
      }
      first = null; this.swipe = null;
    }
  }
  /* Esegue una mossa intera. Genera le fasi da animare. */
  *play(a, b, gratis) {
    this.cascade = 0; this.weedHit = false; const sp = this.isCombo(a, b);
    if (!gratis) { this.moves--; this.used++; }
    this.swipe = Math.abs(a - b) === 1 ? 'h' : 'v';
    if (sp) { this.begin(); this.combo(a, b); yield this.ph; this.swipe = null; yield* this.settle(null); }
    else { this.sw(a, b); yield* this.settle(this.findMatches().length ? [b, a] : null); }
    if (!gratis) yield* this.after();
  }
  *after() {
    if (this.won()) return;
    let burnt = false; const old = [];
    for (const p of this.p) if (p && p.timer) { p.timer--; if (p.timer <= 0) { burnt = true; old.push(p); } }
    if (burnt) { this.burnt = true; yield { t: 'burn', ps: old }; return; }
    if (this.belts.length) {
      const mv = [];
      for (const b of this.belts) {
        const ps = b.map(i => this.p[i]), ns = b.map(i => this.net[i]);
        b.forEach((_, k) => { const to = b[(k + 1) % b.length]; this.p[to] = ps[k]; this.net[to] = ns[k]; if (ps[k]) mv.push({ p: ps[k], from: b[k], to }); });
      }
      yield { t: 'belt', mv }; yield* this.settle(null);
    }
    if (!this.weedHit && this.weed.some(Boolean)) {
      const o = [];
      this.weed.forEach((w, i) => { if (w) for (const n of this.neigh(i)) if (this.p[n] && !this.p[n].egg && !this.p[n].s && !this.net[n] && !this.beltSet.has(n)) o.push([i, n]); });
      if (o.length) { const [f, i] = o[this.rand(o.length)]; const p = this.p[i]; this.p[i] = null; this.weed[i] = true; const g = this.goal('weed'); if (g) { g.left++; } yield { t: 'spread', from: f, i, p }; }
    }
    if (!this.won() && !this.anyMove()) { this.shuffle(); yield { t: 'shuffle' }; }
  }
  *hammer(i) {
    this.cascade = 0; this.weedHit = true; this.begin(); this.hit(i, 0); this.drain(); yield this.ph; yield* this.settle(null);
    if (!this.won() && !this.anyMove()) { this.shuffle(); yield { t: 'shuffle' }; }
  }
  *bonus() { // Gran Finale: le mosse avanzate diventano getti
    this.finale = true; this.cascade = 0;
    for (const p of this.p) if (p) delete p.timer;
    let n = Math.min(this.moves, 25); const turned = []; const extra = this.moves - n;
    const c = this.order.filter(i => this.p[i] && this.p[i].c >= 0 && !this.p[i].s);
    while (n-- > 0 && c.length) {
      const i = c.splice(this.rand(c.length), 1)[0]; this.p[i].s = this.r() < 0.5 ? 'h' : 'v'; turned.push(i);
      this.score += 500; this.moves--;
    }
    this.score += extra * 500; this.moves = 0;
    yield { t: 'turn', cells: turned };
    for (let g = 0; g < 40; g++) {
      const s = this.order.filter(i => this.p[i] && this.p[i].s && !this.p[i].armed); if (!s.length) break;
      this.cascade = 0; this.begin();
      s.sort(() => this.r() - 0.5).slice(0, 6).forEach((i, k) => this.hit(i, k * 2)); this.drain(); yield this.ph; yield* this.settle(null);
    }
  }
  won() { return this.goals.every(g => g.left <= 0); }
  lost() { return !this.won() && (this.moves <= 0 || this.burnt); }
  plant(kinds) { // booster di inizio partita
    const c = this.order.filter(i => this.p[i] && this.p[i].c >= 0 && !this.p[i].s && !this.net[i] && !this.p[i].timer);
    for (const s of kinds) { if (!c.length) return; const i = c.splice(this.rand(c.length), 1)[0]; this.p[i].s = s; if (s === 'p') this.p[i].c = -1; }
  }
  // Valuta una mossa: usata per i suggerimenti e dal bot di bilanciamento
  rate(a, b) {
    if (this.isCombo(a, b)) { const s = this.p[a].s, t = this.p[b].s; return 40 + (s === 'p' ? 15 : 0) + (t === 'p' ? 15 : 0) + (s && t ? 20 : 0); }
    this.sw(a, b); let v = 0;
    for (const e of [a, b]) {
      const m = this.matchAt(e); if (!m) continue;
      const x = e % W, y = (e / W) | 0, c = this.col(x, y), cells = [e];
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const l = []; for (const s of [-1, 1]) for (let k = 1; this.col(x + dx * k * s, y + dy * k * s) === c; k++) l.push((y + dy * k * s) * W + x + dx * k * s);
        if (l.length >= 2) cells.push(...l);
      }
      v += cells.length >= 5 ? 26 : m >= 4 ? 12 : 3; v += y * 0.25;
      for (const i of cells) {
        if (this.soil[i]) v += 5; if (this.net[i]) v += 3; if (this.p[i].s) v += 9; if (this.p[i].timer) v += 26 - 2 * this.p[i].timer;
        for (const n of this.neigh(i)) if (this.crate[n] || this.weed[n]) v += this.weed[n] ? 5 : 4;
        for (let k = this.above[i], q = 0; k >= 0 && q < 9; k = this.above[k], q++) if (this.p[k] && this.p[k].egg) v += 7;
      }
      if (this.goals.some(g => g.k === 'collect' && g.c === c && g.left > 0)) v += cells.length * 2;
    }
    this.sw(a, b); return v;
  }
  best(noise) {
    let b = null, bv = -1;
    for (const m of this.allMoves()) { const v = this.rate(m[0], m[1]) + this.r() * (noise || 0); if (v > bv) { bv = v; b = m; } }
    return b;
  }
}
const api = { W, NAMES, rng, Game };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
