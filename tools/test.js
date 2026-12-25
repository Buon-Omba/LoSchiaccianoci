// node tools/test.js : partite complete su tutti i livelli, verificando gli invarianti
const A = '../app/src/main/assets/', E = require(A + 'engine.js'), L = require(A + 'levels.js'), assert = require('assert');
const flat = g => { // a riposo: niente buchi raggiungibili, id unici, nessuna tripletta
  const ids = g.p.filter(Boolean).map(p => p.id); assert.equal(new Set(ids).size, ids.length, 'id duplicati');
  for (let i = 0; i < g.N; i++) { if (g.hole[i] || g.crate[i] || g.weed[i]) assert(!g.p[i], 'pezzo dentro ostacolo'); assert(!(g.p[i] && g.p[i].armed), 'armato a riposo'); }
};
// combinazioni di speciali
for (const a of 'hvnbp') for (const b of 'hvnbp') {
  const lv = L.raw(2, 0); lv.moves = 5; const g = new E.Game(lv, E.rng(a.charCodeAt(0) * 99 + b.charCodeAt(0)));
  g.p[31] = g.mk(a === 'p' ? -1 : 0, a); g.p[32] = g.mk(b === 'p' ? -1 : 1, b); const s = g.score;
  assert(g.valid(31, 32)); for (const _ of g.play(31, 32)); flat(g); assert(g.score > s, a + b);
}
// forme -> speciali
const shape = (cells, want) => { const lv = { mask: Array(8).fill('#########'), colors: 6, moves: 5, goals: [{ k: 'score', n: 1e9 }] }; const g = new E.Game(lv, E.rng(1));
  for (let i = 0; i < g.N; i++) g.p[i] = g.mk((i % 9 + 2 * ((i / 9) | 0)) % 5 + 1); for (const i of cells) g.p[i] = g.mk(0);
  const m = g.findMatches().filter(m => m.c === 0); assert.equal(m.length, 1); assert.equal(m[0].s, want); };
shape([10, 11, 12], null); shape([10, 11, 12, 13], 'v'); shape([10, 19, 28, 37], 'h'); shape([10, 11, 12, 13, 14], 'p'); shape([10, 11, 12, 19, 28], 'n'); shape([10, 11, 19, 20], 'b');
let games = 0, moves = 0, stall = 0;
for (let n = 1; n <= 400; n++) { const lv = L.raw(n, n % 3);
  const g = new E.Game(Object.assign({}, lv, { moves: 30 }), E.rng(n)); 
  while (g.moves > 0 && !g.won() && !g.burnt) { const m = g.best(5); if (!m) { stall++; break; } for (const _ of g.play(m[0], m[1])); flat(g); moves++; if (!g.won() && !g.burnt) assert(!g.findMatches().length, 'tripletta a riposo');
    const s = g.goal('soil'); if (s) assert.equal(s.left, g.soil.reduce((a, b) => a + b, 0)); const c = g.goal('crate'); if (c) assert.equal(c.left, g.crate.reduce((a, b) => a + b, 0)); const w = g.goal('weed'); if (w) assert.equal(w.left, g.weed.filter(Boolean).length); }
  if (g.won()) { for (const _ of g.bonus()); flat(g); assert.equal(g.moves, 0); } games++; }
assert.equal(stall, 0); console.log(`ok: ${games} partite, ${moves} mosse`);
