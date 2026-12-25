/* Generatore deterministico: lo stesso numero dà sempre lo stesso livello. */
(function (root) {
'use strict';
const E = typeof module !== 'undefined' ? require('./engine.js') : root.Engine;
const W = 9;
const F = '#########';
const MASKS = [
  [F, F, F, F, F, F, F, F],
  ['.#######.', F, F, F, F, F, F, '.#######.'],
  ['..#####..', '.#######.', F, F, F, F, F, '.#######.', '..#####..'],
  ['.#######.', '.#######.', '.#######.', '.#######.', '.#######.', '.#######.', '.#######.', '.#######.'],
  [F, F, F, '###...###', '###...###', F, F, F],
  ['###...###', '####.####', F, F, F, F, '####.####', '###...###'],
  ['####.####', '####.####', '####.####', F, F, F, '####.####', '####.####', '####.####'],
  ['..#####..', '..#####..', F, F, F, F, F, '..#####..', '..#####..'],
  [F, '.#######.', '.#######.', '..#####..', '..#####..', '.#######.', '.#######.', F],
  ['#.#####.#', F, F, F, '####.####', F, F, F, '#.#####.#'],
  [F, F, '##.###.##', F, F, F, '##.###.##', F, F],
  ['....#....', '...###...', '..#####..', '.#######.', F, F, F, F, F],
  [F, F, F, F, F, '.#######.', '..#####..', '...###...'],
  ['###.#.###', F, F, F, F, F, F, F, '###.#.###'],
  ['######...', '#######..', '########.', F, F, F, '.########', '..#######', '...######'],
  [F, F, '#..###..#', F, F, F, F, F],
  ['.###.###.', F, F, F, F, '.#######.', '..#####..', '...###...'],
  [F, F, F, F, '##.....##', F, F, F, F],
];
const PER = 15;
// primo livello in cui compare ogni novità
const NEW = { soil: 3, bee: 5, crate: 7, egg: 11, net: 16, weed: 22, pepper: 31, portal: 41, belt: 53 };

function raw(n, variant) {
  const r = E.rng(n * 7919 + variant * 104729 + 17), int = (a, b) => a + ((r() * (b - a + 1)) | 0);
  const pick = a => a[(r() * a.length) | 0];
  const hard = n % 10 === 0 && n > 15, just = k => NEW[k] === n, on = k => n >= NEW[k];
  const easy = Object.keys(NEW).some(just) || n < 6;
  let mask = n < 3 ? MASKS[n === 1 ? 3 : 0] : easy ? MASKS[int(0, 3)] : pick(MASKS);
  const lv = { n, hard, colors: n < 12 ? 5 : r() < 0.35 && !hard ? 5 : 6, goals: [], soil: [], crate: [], weed: [], net: [], belts: [], portals: [] };
  if (n < 3) lv.colors = 4;
  const usePortal = just('portal') || (on('portal') && r() < 0.16);
  if (usePortal) mask = [F, F, F, F, '.........', F, F, F, F].slice(0, 9);
  const useBelt = !usePortal && (just('belt') || (on('belt') && r() < 0.18));
  if (useBelt) mask = MASKS[pick([0, 1, 3])];
  lv.mask = mask; const H = mask.length;
  if (usePortal) {
    // i tubi mescolano le colonne: ognuno sbuca altrove
    const sh = pick([1, 2, 4]); lv.portals = [];
    for (let x = 0; x < W; x++) lv.portals.push([3 * W + x, 5 * W + (x + sh) % W]);
  }
  const ok = (x, y) => x >= 0 && x < W && y >= 0 && y < H && mask[y][x] === '#';
  const cells = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ok(x, y)) cells.push(y * W + x);
  if (useBelt) {
    const y = H - 2, xs = []; for (let x = 0; x < W; x++) if (ok(x, y)) xs.push(y * W + x);
    if (r() < 0.5) xs.reverse(); lv.belts = [xs];
    if (r() < 0.4) { const u = []; for (let x = 0; x < W; x++) if (ok(x, 2)) u.push(2 * W + x); lv.belts.push(u); }
  }
  const used = new Set([].concat(...lv.belts));
  const sym = r() < 0.75; // disposizione speculare
  const spots = (k, y0, y1) => {
    const o = []; let t = 0;
    while (o.length < k && t++ < 300) {
      const i = pick(cells), x = i % W, y = (i / W) | 0; if (y < y0 || y > y1) continue;
      for (const j of sym ? [i, y * W + W - 1 - x] : [i]) if (ok(j % W, y) && !used.has(j) && o.length < k + 1) { used.add(j); o.push(j); }
    }
    return o;
  };
  const p = Math.min(1, n / 200), kinds = ['collect'];
  if (on('soil')) kinds.push('soil', 'soil'); if (on('crate')) kinds.push('crate'); if (on('egg')) kinds.push('egg', 'egg'); if (on('weed')) kinds.push('weed'); 
  if (n > 5) kinds.push('score');
  let main = pick(kinds);
  if (n < 3) main = n === 1 ? 'score' : 'collect';
  if (n === 5) main = 'collect';
  for (const k of ['soil', 'crate', 'egg', 'weed']) if (just(k)) main = k;
  const mains = [main];
  if (n > 25 && r() < 0.4 && main !== 'score') { const q = pick(kinds.filter(k => k !== main && k !== 'score')); if (q) mains.push(q); }
  for (const g of mains) {
    if (g === 'score') lv.goals.push({ k: 'score', n: n === 1 ? 1500 : Math.round((lv.colors === 5 ? 9000 : 6000) * (1 + p)) });
    if (g === 'collect') {
      const cs = [0, 1, 2, 3, 4, 5].slice(0, lv.colors).sort(() => r() - 0.5), k = n < 5 ? 2 : int(1, 3);
      for (let q = 0; q < k; q++) lv.goals.push({ k: 'collect', c: cs[q], n: n === 2 ? 12 : int(14, 20 + ((p * 14) | 0)) });
      if (n > 9 && mains.length === 1 && r() < 0.35) lv.goals[lv.goals.length - 1] = { k: 'collect', c: pick(['h', 'n', 'b']), n: int(2, 3 + ((p * 2) | 0)) };
    }
    if (g === 'soil') {
      const pat = int(0, 4), mid = (H - 1) / 2;
      const inside = i => { const x = i % W, y = (i / W) | 0; return [Math.abs(x - 4) + Math.abs(y - mid) < 4.5, x > 1 && x < 7 && y > 1 && y < H - 1, (x + y) % 2 === 0, y >= H - 3, x < 2 || x > 6][pat]; };
      const two = r() < p * 0.8; let c = cells.filter(inside); if (just('soil')) c = c.slice(0, 14);
      lv.soil = c.map(i => [i, two && r() < 0.5 ? 2 : 1]); lv.goals.push({ k: 'soil' });
    }
    if (g === 'egg') { lv.goals.push({ k: 'egg', n: just('egg') ? 2 : int(2, 3 + ((p * 2) | 0)) }); lv.maxEggs = 2; }
    if (g === 'crate') { for (const i of spots(int(8, 14), 2, H - 1)) lv.crate.push([i, 1 + ((r() * (1 + p * 1.8)) | 0)]); lv.goals.push({ k: 'crate' }); }
    if (g === 'weed') { lv.weed = spots(int(5, 9), 3, H - 1); lv.goals.push({ k: 'weed', n: lv.weed.length }); }
  }
  // ostacoli di contorno
  const extra = just('net') || just('pepper') ? 0 : n < 9 ? 0 : (r() < 0.55 ? 1 : 0) + (r() < p ? 1 : 0);
  if (just('net')) lv.net = spots(8, 2, H - 1);
  if (just('pepper')) { lv.peppers = 1; lv.fuse = 15; }
  for (let k = 0; k < extra; k++) {
    const o = ['crate']; if (on('net')) o.push('net'); if (on('weed')) o.push('weed'); if (on('pepper')) o.push('pepper');
    const e = pick(o);
    if (e === 'crate' && !lv.crate.length) lv.crate = spots(int(4, 9), 2, H - 2).map(i => [i, 1 + ((r() * (1 + p)) | 0)]);
    if (e === 'net' && !lv.net.length) lv.net = spots(int(6, 12), 1, H - 1);
    if (e === 'weed' && !lv.weed.length) lv.weed = spots(int(2, 4), 3, H - 1);
    if (e === 'pepper' && !lv.peppers) { lv.peppers = 1 + (r() < p ? 1 : 0); lv.fuse = int(12, 15); }
  }
  lv.moves = 99; return lv;
}

function run(lv, seed, moves, noise) { // una partita del bot
  const g = new E.Game(Object.assign({}, lv, { moves }), E.rng(seed));
  while (g.moves > 0 && !g.won() && !g.burnt) { const m = g.best(noise); if (!m) return null; for (const _ of g.play(m[0], m[1])); }
  return g;
}
/* Il bot gioca il livello più volte e ne ricava mosse e soglie delle stelle. */
function calibrate(n, games) {
  for (let v = 0; v < 12; v++) {
    const lv = raw(n, v), need = [];
    for (let k = 0; k < games; k++) { const g = run(lv, n * 1000 + k, 70, 5); need.push(g && g.won() ? g.used : 999); }
    need.sort((a, b) => a - b);
    const q = n < 12 ? 0.95 : lv.hard ? 0.5 : 0.82 - Math.min(0.14, n / 1500);
    let mv = need[Math.min(games - 1, (q * games) | 0)] + (n < 12 ? 5 : 1);
    if (mv > 45 || (mv < 9 && v < 8)) continue;
    mv = Math.max(12, mv);
    const sc = []; let win = 0;
    for (let k = 0; k < games; k++) { const g = run(lv, n * 1000 + 500 + k, mv, 5); if (g && g.won()) { win++; for (const _ of g.bonus()); sc.push(g.score); } }
    if (!win) continue;
    sc.sort((a, b) => a - b); const rd = x => Math.round(x / 500) * 500;
    const s2 = rd(sc[(sc.length * 0.35) | 0]), s3 = Math.max(s2 + 500, rd(sc[(sc.length * 0.75) | 0]));
    return [v, mv, s2, s3, Math.round(100 * win / games)];
  }
  return [0, 40, 10000, 20000, 0];
}
const cache = {};
function get(n) {
  const t = (root.TUNED || [])[n - 1] || cache[n] || (cache[n] = calibrate(n, 10));
  const lv = raw(n, t[0]); lv.moves = t[1]; lv.stars = [0, t[2], t[3]]; return lv;
}
const api = { raw, get, calibrate, run, PER, NEW, MASKS };
if (typeof module !== 'undefined') module.exports = api; else root.Levels = api;
})(typeof window !== 'undefined' ? window : globalThis);
