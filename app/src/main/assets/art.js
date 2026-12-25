/* Compone gli sprite (sprites.js) nei pezzi del tabellone. */
const INK = '#2c281c', COL = ['#ff4d63', '#ff8a2a', '#ffd23a', '#4cc06a', '#4d9bff', '#dd62c4'], LIGHT = ['#ff8d78', '#ffc07a', '#fff3a3', '#a9e07e', '#9dc1ff', '#cf93e6'];
const TAU = Math.PI * 2;
function pen(g, fill, w) { if (fill) { g.fillStyle = fill; g.fill(); } if (w !== 0) { g.strokeStyle = INK; g.lineWidth = w || 5; g.lineJoin = g.lineCap = 'round'; g.stroke(); } }
function ell(g, x, y, a, b, r) { g.beginPath(); g.ellipse(x, y, a, b, r || 0, 0, TAU); }
function star(g, x, y, n, R, r, rot) { g.beginPath(); for (let k = 0; k < n * 2; k++) { const a = rot + k * Math.PI / n, q = k % 2 ? r : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
const pic = (g, n, z, x, y) => { g.imageSmoothingQuality = 'high'; g.drawImage(IMG[n], (x || 0) - z / 2, (y || 0) - z / 2, z, z); };
function drawPiece(g, c, s, egg) {
  if (egg) return pic(g, 'nut', 104); if (s === 'p') return pic(g, 'arco', 98);
  if (s === 'n') { pic(g, 'boom', 112); return pic(g, 'p' + c, 62); }
  if (s === 'b') { pic(g, 'ali', 108, 0, -3); return pic(g, 'p' + c, 62, 0, 4); }
  if (s === 'h' || s === 'v') { g.save(); if (s === 'v') g.rotate(Math.PI / 2); g.scale(1, 1.9); g.shadowColor = '#fff6c8'; g.shadowBlur = 9; pic(g, 'lama', 116); g.restore(); return pic(g, 'p' + c, 54); }
  pic(g, 'p' + c, 90);
}
const fade = (g, a, b) => { const q = g.createLinearGradient(0, -50, 0, 50); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
const THINGS = {
  soil1: g => { g.fillStyle = fade(g, '#d5e8ff', '#94bdec'); g.fillRect(-50, -50, 100, 100); goo(g, '#f4faff'); },
  soil2: g => { g.fillStyle = fade(g, '#ffffff', '#dcebfd'); g.fillRect(-50, -50, 100, 100); goo(g, '#a9cbf2'); g.strokeStyle = '#6fa5e6'; g.lineWidth = 11; g.strokeRect(-46, -46, 92, 92); },
  weed: g => { g.beginPath(); g.roundRect(-46, -46, 92, 92, 18); g.fillStyle = fade(g, '#7a5a8e', '#463058'); g.fill(); pic(g, 'mouse', 82, 0, 2); },
  net: g => { g.lineCap = 'butt'; for (const [w, c] of [[15, '#b3123f'], [9, '#ff5f86']]) { g.beginPath(); g.moveTo(-44, -44); g.lineTo(44, 44); g.moveTo(44, -44); g.lineTo(-44, 44); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } pic(g, 'fiocco', 50); },
  score: g => pic(g, 'score', 98), crate1: g => pic(g, 'crate1', 96), crate2: g => pic(g, 'crate2', 96), crate3: g => pic(g, 'crate3', 96),
  hole: g => { ell(g, 0, 0, 44, 20); g.fillStyle = '#1c1128'; g.fill(); g.strokeStyle = '#a874f2'; g.lineWidth = 6; g.stroke(); },
  basket: g => pic(g, 'cuscino', 100),
  belt: g => { g.fillStyle = fade(g, '#6d7f9c', '#47566f'); g.fillRect(-50, -50, 100, 100); for (const x of [-34, 0, 34]) { g.fillStyle = '#a4714a'; g.fillRect(x - 8, -42, 16, 84); } for (const y of [-29, 23]) { g.fillStyle = '#e4ebf5'; g.fillRect(-50, y, 100, 6); g.fillStyle = 'rgba(20,20,50,.35)'; g.fillRect(-50, y + 6, 100, 4); } },
};
function goo(g, c) { for (const [x, y, a, b] of [[-27, -26, 13, 6], [20, -34, 9, 4], [29, 24, 13, 6], [-22, 31, 8, 4]]) { ell(g, x, y, a, b, -.3); g.fillStyle = c; g.fill(); } }
let sprites = {}, spriteSize = 0;
function sprite(key, size) {
  if (size && size !== spriteSize) { sprites = {}; spriteSize = size; }
  let s = sprites[key]; if (s) return s;
  s = document.createElement('canvas'); s.width = s.height = Math.ceil(spriteSize * 1.1);
  const g = s.getContext('2d'); g.translate(s.width / 2, s.height / 2); g.scale(spriteSize / 108, spriteSize / 108);
  if (key === 'fata') pic(g, key, 100); else if (THINGS[key]) { if (/soil|belt/.test(key)) g.scale(1.09, 1.09); THINGS[key](g); } else { const [c, sp] = key.split('/'); drawPiece(g, +c, sp || null, c === 'egg'); }
  return (sprites[key] = s);
}
const icons = {};
function icon(key) {
  if (icons[key]) return icons[key];
  const s = document.createElement('canvas'); s.width = s.height = 144; const g = s.getContext('2d'); g.translate(72, 72); g.scale(1.38, 1.38);
  if (IMG[key]) drawProp(g, key); else if (THINGS[key]) { if (/soil/.test(key)) g.scale(.85, .85); THINGS[key](g); } else { const [c, sp] = key.split('/'); drawPiece(g, +c, sp || null, c === 'egg'); }
  return (icons[key] = s.toDataURL());
}
const keyOf = p => p.egg ? 'egg' : p.s === 'p' ? '0/p' : p.c + (p.s ? '/' + p.s : '');
