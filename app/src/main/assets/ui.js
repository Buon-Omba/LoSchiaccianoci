const $ = s => document.querySelector(s), { W } = Engine, wait = ms => new Promise(r => setTimeout(r, ms));
const fmt = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

// ---------- salvataggio (solo sul dispositivo) ----------
const KEY = 'schiaccianoci1', fresh = () => ({ v: 1, max: 1, lv: {}, inv: { hand: 3, glove: 3, rake: 2, five: 2, p: 2, hn: 2, b: 2 }, day: '', seen: {}, opt: { vol: 1, fx: true, music: true, buzz: true } });
let S = fresh();
function merge(o) { const f = fresh(); return Object.assign(f, o, { inv: Object.assign(f.inv, o.inv), opt: Object.assign(f.opt, o.opt) }); }
try { const t = localStorage.getItem(KEY); if (t) S = merge(JSON.parse(t)); } catch (e) { /* storage non disponibile */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* idem */ } };
const buzz = ms => { if (!S.opt.buzz) return; if (window.Android) window.Android.buzz(); else if (navigator.vibrate) navigator.vibrate(ms); };
Snd.on = S.opt.fx; Snd.music = S.opt.music; Snd.level = S.opt.vol;

const TOOLS = {
  hand: { n: 'Scarpetta', d: 'Lanciala su una casella per liberarla', i: 'slipper' },
  glove: { n: 'Bacchetta', d: 'Scambia due vicini qualsiasi', i: 'wand' },
  rake: { n: 'Ventaglio', d: 'Rimescola tutto', i: 'fan' },
  five: { n: '+5 mosse', d: 'Cinque mosse in più', i: 'clock' },
};
const PRE = { p: { n: 'Arcobaleno', k: ['p'], i: '0/p' }, hn: { n: 'Sciabola e cannone', k: ['h', 'n'], i: '1/n' }, b: { n: 'Tre fatine', k: ['b', 'b', 'b'], i: '2/b' } };

// ---------- finestre ----------
let onClose = null;
function sheet(html, acts, close) {
  $('#card').innerHTML = html; $('#veil').hidden = false; $('#card').scrollTop = 0; onClose = close || null;
  for (const k in acts) $('#card').querySelectorAll(`[data-a="${k}"]`).forEach(b => { b.onclick = () => { Snd.fx('tap'); acts[k](b); }; });
}
const hide = () => { $('#veil').hidden = true; onClose = null; };
$('#veil').onclick = e => { if (e.target.id === 'veil' && onClose) onClose(); };
const goalIcon = g => g.k === 'collect' ? (typeof g.c === 'number' ? g.c + '' : g.c === 'p' ? '0/p' : '0/' + g.c) : { soil: 'soil1', egg: 'egg', crate: 'crate1', weed: 'weed', score: 'score' }[g.k];
const goalHtml = (g, n) => `<div class="goal${n <= 0 ? ' ok' : ''}"><img alt="" src="${icon(goalIcon(g))}">${n <= 0 ? '✓' : g.k === 'score' && n > 9999 ? Math.ceil(n / 1000) + 'k' : fmt(n)}</div>`;
const starsHtml = n => `<div class="stars" aria-label="${n} stelle su 3">${[1, 2, 3].map(k => k <= n ? '★' : '<s>★</s>').join('')}</div>`;

// ---------- mappa ----------
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function showMap() {
  G = null; $('#game').hidden = true; $('#map').hidden = false; hide();
  const P = Levels.PER, eps = ((S.max - 1) / P | 0) + 2, SP = 82, EH = P * SP + 90, H = eps * EH + 60, w = $('#app').clientWidth;
  const pos = n => { const e = (n - 1) / P | 0, k = (n - 1) % P; return [w / 2 + Math.sin(n * .95) * w * .31, H - 60 - e * EH - 92 - k * SP]; };
  let h = '', path = '';
  for (let e = 0; e < eps; e++) {
    const A = ACTS[e % 20], rp = e / 20 | 0; h += `<div class="ep" style="bottom:${e ? 60 + e * EH : 0}px;height:${e ? EH : EH + 60}px;background:linear-gradient(${A.top},${A.low})"><h2 role="button" tabindex="0" data-e="${e}">${ROM[e % 20]}. ${A.title}${rp ? ` (replica ${rp + 1})` : ''}</h2></div>`;
    for (let k = 1; k <= P; k++) { const n = e * P + k, [x, y] = pos(n); { const o = sceneOf(n).lead; h += `<img class="deco" alt="" draggable="false" data-o="${o}" src="${icon(o)}" style="left:${x > w / 2 ? Math.max(8, x * .32 - 30) : Math.min(w - 74, x + (w - x) * .62 - 30)}px;top:${y - 34}px">`; } }
  }
  for (let n = 1; n <= eps * P; n++) { const [x, y] = pos(n); if (n === 1) path = `M${x} ${y}`; else { const [a, b] = pos(n - 1); path += `C${a} ${b - 45} ${x} ${y + 45} ${x} ${y}`; } }
  h += `<svg><path d="${path}" fill="none" stroke="rgba(40,20,70,.35)" stroke-width="19"/><path d="${path}" fill="none" stroke="#fff6e0" stroke-width="13"/></svg>`;
  for (let n = 1; n <= eps * P; n++) {
    const [x, y] = pos(n), r = S.lv[n], c = n === S.max ? 'now' : r ? 'done' : n < S.max ? '' : 'lock';
    h += `<button class="node ${c} ${n % 10 === 0 && n > 15 ? 'hard' : ''}" ${c === 'lock' ? 'disabled' : ''} data-n="${n}" aria-label="Livello ${n}" style="left:${x}px;top:${y}px">${n}${r ? `<small>${'★'.repeat(r.s)}</small>` : ''}</button>`;
  }
  { const [x, y] = pos(S.max); h += `<img id="me" alt="" src="${icon('nut')}" style="left:${x > w / 2 ? x - 106 : x + 30}px;top:${y - 40}px">`; }
  const L = $('#land'); L.style.height = H + 'px'; L.innerHTML = h;
  L.onclick = e => { const o = e.target.closest('.deco, #me'); if (o) return anima(o);
    const t = e.target.closest('h2'); if (t && +t.dataset.e * 15 < S.max) { Snd.fx('tap'); return racconta(+t.dataset.e, hide); } const b = e.target.closest('.node'); if (b) { Snd.fx('tap'); intro(+b.dataset.n); } };
  $('#scroll').scrollTop = pos(S.max)[1] - $('#scroll').clientHeight * .55;
  Snd.play({ k: 'confetto', seed: 0 });
  $('#total').textContent = '★ ' + Object.values(S.lv).reduce((a, b) => a + b.s, 0);
  $('#bPlay').textContent = 'Livello ' + S.max; $('#bWheel').classList.toggle('on', S.day !== today());
}
$('#bPlay').onclick = () => intro(S.max);

// Gli oggetti della mappa rispondono al tocco: ognuno ha sempre la stessa mossa
const MOSSE = {
  dondola: [{ transform: 'rotate(0)' }, { transform: 'rotate(22deg)' }, { transform: 'rotate(-18deg)' }, { transform: 'rotate(11deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' }],
  salta: [{ transform: 'none' }, { transform: 'scale(1.18,.8) translateY(6px)' }, { transform: 'scale(.9,1.14) translateY(-24px)' }, { transform: 'scale(1.1,.9)' }, { transform: 'none' }],
  gira: [{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(180deg) scale(1.25)' }, { transform: 'rotate(360deg) scale(1)' }],
  trema: [{ transform: 'none' }, { transform: 'translateX(-7px) rotate(-7deg)' }, { transform: 'translateX(7px) rotate(7deg)' }, { transform: 'translateX(-5px) rotate(-4deg)' }, { transform: 'translateX(5px) rotate(4deg)' }, { transform: 'none' }],
};
function anima(o) {
  if (o.getAnimations().length) return; const k = Object.keys(MOSSE), h = [...(o.dataset.o || '')].reduce((a, c) => a + c.charCodeAt(0), 0);
  o.style.transformOrigin = '50% 50%'; const m = o.id === 'me' ? 'salta' : k[h % k.length]; if (m === 'dondola') o.style.transformOrigin = '50% 0';
  o.animate(MOSSE[m], { duration: 650, easing: 'ease-in-out' }); if (o.id === 'me') Snd.fx('crack'); else Snd.fx('pop', h % 8); buzz(8);
}

function intro(n) {
  const lv = Levels.get(n), r = S.lv[n], sel = new Set();
  const sc = sceneOf(n); sheet(`<canvas id="thumb" width="680" height="300"></canvas><p class="act">${sc.act.title}</p><h2>${n}. ${sc.title}</h2>${lv.hard ? '<p><b>Livello difficile</b></p>' : ''}${r ? starsHtml(r.s) + `<p>Record: ${fmt(r.p)}</p>` : ''}
    <div class="row">${new Engine.Game(lv, Engine.rng(n)).goals.map(g => goalHtml(g, g.n)).join('')}</div><p>${goalText(lv)} in ${lv.moves} mosse.</p>
    <h3>Vuoi un aiuto in partenza?</h3><div class="row">${Object.keys(PRE).map(k => `<button class="slot ${S.inv[k] ? '' : 'none'}" data-a="pre" data-k="${k}" aria-pressed="false"><img alt="" src="${icon(PRE[k].i)}">${PRE[k].n}<i>${S.inv[k]}</i></button>`).join('')}</div>
    <div class="col"><button class="big" data-a="go">Gioca</button><button class="big alt" data-a="x">Chiudi</button></div>`, {
    pre: b => { const k = b.dataset.k; if (!S.inv[k]) return; sel.has(k) ? sel.delete(k) : sel.add(k); b.classList.toggle('sel', sel.has(k)); b.setAttribute('aria-pressed', sel.has(k)); },
    go: () => { hide(); start(n, [...sel]); }, x: () => G ? showMap() : hide(),
  }, () => G ? showMap() : hide());
  const tg = $('#thumb').getContext('2d'); paintScene(tg, sc, 680, 300, 262, 8); drawCast(tg, sc, 680, 262, 250, 0, lv.weed.length > 0);
  if ((n - 1) % 15 === 0 && !S.seen['q' + n]) { S.seen['q' + n] = 1; save(); racconta((n - 1) / 15 | 0, () => intro(n)); }
}
const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
function racconta(e, next) { // il narratore: una pagina per ogni quadro
  const a = e % 20; sheet(`<canvas id="thumb" width="680" height="360"></canvas><p class="act">Quadro ${ROM[a]}</p><h2>${ACTS[a].title}</h2><p>${STORIA[a]}</p><div class="col"><button class="big" data-a="x">Avanti</button></div>`, { x: next }, next);
  const g = $('#thumb').getContext('2d'), sc = sceneOf(a * 15 + 1); paintScene(g, sc, 680, 360, 320, 8); drawCast(g, sc, 680, 320, 310, 0);
}
function marchio(poi) { // il logo di Buon-Omba Games: un tocco lo salta. L'audio passa dal limitatore, come tutto il resto
  const v = document.createElement('div'); v.id = 'marchio'; v.innerHTML = '<video src="marchio.mp4" muted playsinline autoplay></video>'; $('#app').append(v);
  let fine = false, nota = null; const k = v.querySelector('video');
  const via = () => { if (fine) return; fine = true; clearTimeout(t); if (nota) nota.stop(); v.remove(); poi(); }, t = setTimeout(via, 15000);
  v.onclick = via; k.onended = k.onerror = via; k.play().catch(via);
  if (Snd.on || Snd.music) { Snd.init(); if (Snd.ctx) Snd.leggi('marchio').then(b => { if (fine) return; nota = Snd.ctx.createBufferSource(); nota.buffer = b; nota.connect(Snd.tetto); nota.start(0, Math.min(k.currentTime, b.duration)); }).catch(() => {}); }
}
function sipario() { // schermata d'apertura
  const v = document.createElement('div'); v.id = 'open'; v.innerHTML = '<canvas></canvas><div class="tl"><b>Lo Schiaccianoci</b><span>e il Regno dei Dolci</span></div><button class="big">Si apra il sipario</button><small>Dal racconto di E.T.A. Hoffmann e dal balletto di P.I. Čajkovskij</small><i class="cu"></i><i class="cu dx"></i>'; $('#app').append(v);
  const c = v.querySelector('canvas'), w = v.clientWidth, h = v.clientHeight, D = Math.min(2, devicePixelRatio || 1), g = c.getContext('2d'); c.width = w * D; c.height = h * D; g.scale(D, D);
  const fl = h * .7, z = Math.min(w * .72, h * .44), t0 = performance.now(), bg = document.createElement('canvas'); bg.width = w * D; bg.height = h * D; const b = bg.getContext('2d'); b.scale(D, D);
  { const k = sceneOf(76); k.lead = 'tree'; paintScene(b, k, w, h, fl, h * .22); } const put = (n, x, q, y) => { b.save(); b.translate(x, y - q * .47); b.scale(q / 100, q / 100); drawProp(b, n, 3); b.restore(); };
  put('marie', w * .19, z * .56, fl + 34); put('king', w * .8, z * .56, fl + 34);
  const anim = t => { if (!v.isConnected) return; const q = (t - t0) % 2600, o = q < 420 ? Math.sin(q / 420 * Math.PI) : 0; g.drawImage(bg, 0, 0, w, h); drawNut(g, w / 2, fl + 14 - (frame.calm ? 0 : o * 6), z, frame.calm ? 0 : o); requestAnimationFrame(anim); }; requestAnimationFrame(anim);
  requestAnimationFrame(() => v.classList.add('su'));
  v.querySelector('button').onclick = () => { Snd.init(); Snd.fx('crack'); v.classList.add('via'); setTimeout(() => v.remove(), 450); };
}
function goalText(lv) {
  const T = { score: 'fai punti', soil: 'sciogli la neve', egg: 'porta lo Schiaccianoci sul cuscino', crate: 'scarta i regali', weed: 'scaccia i topi', collect: 'raccogli i dolci' };
  const t = [...new Set(lv.goals.map(g => T[g.k]))].join(' e '); return t[0].toUpperCase() + t.slice(1);
}

// ---------- partita ----------
let G = null, V = null, busy = false, tool = null, seln = -1, lastAct = 0, hint = null, run = 0;
const cv = $('#cv'), cx = cv.getContext('2d'); let CS = 40, DPR = 1, OY = 0;
function start(n, pre) {
  run++; const lv = Levels.get(n); $('#map').hidden = true; $('#game').hidden = false;
  G = new Engine.Game(lv); G.n = n; const ks = []; for (const k of pre) if (S.inv[k] > 0) { S.inv[k]--; ks.push(...PRE[k].k); } save(); G.plant(ks);
  V = { ps: new Map(), parts: [], fx: [], shake: 0 }; busy = false; tool = null; seln = -1; hint = null; lastAct = performance.now();
  const sc = G.sc = sceneOf(n); $('#plate').textContent = sc.title; $('#air').innerHTML = '<i></i>'.repeat(16); $('#air').className = sc.act.air; Snd.play({ k: sc.act.music, seed: n });
  sync(); hud(); tray(); layout(); tutorial(); const now = performance.now(); V.ps.forEach(v => { v.drop = now + (v.x + (G.H - v.y)) * 22; });
}
function sync() { // la vista torna a coincidere con il motore
  V.soil = G.soil.slice(); V.crate = G.crate.slice(); V.weed = G.weed.slice(); V.net = G.net.slice();
  const old = V.ps; V.ps = new Map();
  G.p.forEach((p, i) => { if (p) { const v = old.get(p.id) || { sc: 1 }; v.p = p; v.x = i % W; v.y = (i / W) | 0; v.sc = 1; v.al = 1; v.path = null; V.ps.set(p.id, v); } });
}
function layout() {
  if (!G) return; const b = $('#stage').getBoundingClientRect(); DPR = Math.min(3, window.devicePixelRatio || 1);
  CS = Math.max(20, Math.floor(Math.min((b.width - 10) / W, (b.height - Math.min(104, b.height * .24)) / (G.H + .5)))); OY = CS * .1;
  cv.width = CS * W * DPR + 8 * DPR; cv.height = (CS * (G.H + .45)) * DPR; cv.style.width = CS * W + 8 + 'px'; cv.style.height = CS * (G.H + .45) + 'px';
  sprite('0', Math.round(CS * DPR));
  const bg = $('#bg'), W0 = $('#game').clientWidth, H0 = $('#game').clientHeight, g = bg.getContext('2d'), a = $('#game').getBoundingClientRect(), fl = cv.getBoundingClientRect().top - a.top - 2, D = Math.min(2, DPR);
  V.st = { w: W0, fl, S: fl - (b.top - a.top + 24), D, sc: G.sc, king: G.lv.weed.length > 0 }; V.castOff = false; const K = $('#cast'); K.width = W0 * D; K.height = Math.max(1, (fl + 4) * D); K.style.height = fl + 4 + 'px'; bg.width = W0 * D; bg.height = H0 * D; g.setTransform(D, 0, 0, D, 0, 0); paintScene(g, G.sc, W0, H0, fl, b.top - a.top + 24);
}
addEventListener('resize', () => { if (G) layout(); else { clearTimeout(layout.t); layout.t = setTimeout(showMap, 150); } });
function hud() {
  $('#goals').innerHTML = G.goals.map(g => goalHtml(g, g.left)).join('');
  $('#moves b').textContent = G.moves; $('#moves').classList.toggle('low', G.moves <= 5);
  const st = G.lv.stars, top = st[2] * 1.12, f = x => Math.min(100, x / top * 100); $('#meter i').style.width = f(G.score) + '%'; $('#score').textContent = fmt(G.score);
  document.querySelectorAll('#meter em').forEach((e, k) => { const s = k ? st[k] : st[1] * .35; e.style.left = f(s) + '%'; e.classList.toggle('on', G.score >= s); });
}
function tray() {
  $('#tray').innerHTML = Object.keys(TOOLS).map(k => `<button class="slot ${S.inv[k] ? '' : 'none'} ${tool === k ? 'sel' : ''}" data-k="${k}"><img alt="" src="${icon(TOOLS[k].i)}">${TOOLS[k].n}<i>${S.inv[k]}</i></button>`).join('');
}
$('#tray').onclick = async e => {
  const b = e.target.closest('.slot'); if (!b || busy || !G) return; const k = b.dataset.k; Snd.fx('tap');
  if (!S.inv[k]) return tip('Finiti!', 'Ne trovi altri con la ruota di Drosselmeyer, con le tre stelle e completando i quadri.');
  if (k === 'rake') { use(k); G.shuffle(); await shuffled(); return; }
  if (k === 'five') { use(k); G.moves += 5; hud(); return; }
  tool = tool === k ? null : k; tray(); if (tool) tip(TOOLS[k].n, TOOLS[k].d + '.'); else $('#tip').hidden = true;
};
const use = k => { S.inv[k]--; tool = null; save(); tray(); $('#tip').hidden = true; };
let tipT; function tip(t, d, long) { const e = $('#tip'); e.innerHTML = `<b>${t}</b>${d}`; e.hidden = false; clearTimeout(tipT); if (!long) tipT = setTimeout(() => { e.hidden = true; }, 3500); }
$('#tip').onclick = () => { $('#tip').hidden = true; };

const TUT = {
  1: ['Scambia due vicini', 'Trascina un dolce verso quello accanto: tre uguali in fila e li raccogli.'],
  2: ['Fanne quattro', 'Quattro in fila creano una sciabola che spazza la riga o la colonna. In alto vedi cosa raccogliere.'],
  3: ['Neve', 'Raccogli dolci sopra le caselle innevate per scioglierla.'], 4: ['Prova a L o a T', 'Cinque pezzi a L o a T caricano il cannone: spara due volte.'],
  5: ['Quadrato: arriva la fatina', 'Quattro in quadrato creano una fatina, che vola dove serve di più. Cinque in fila fanno il lecca-lecca arcobaleno.'], 6: ['Unisci gli speciali', 'Scambia due speciali vicini: ogni coppia ha un effetto diverso.'],
  7: ['Regali', 'Raccogli lì accanto per scartarli. Le stelle dicono quanti colpi servono.'], 11: ['Lo Schiaccianoci', 'È ferito: libera le caselle sotto di lui e accompagnalo fino al cuscino rosso.'],
  16: ['Nastri rossi', 'Un dolce legato non si sposta. Usalo in un tris per slegarlo.'], 22: ['I topi', 'Se in una mossa non ne scacci nessuno, rosicchiano un’altra casella.'],
  31: ['Quasi mezzanotte', 'Il numero cala a ogni mossa: raccogli quel dolce prima dello zero.'], 41: ['Tane dei topi', 'Quello che cade in una tana sbuca da quella con il bordo dello stesso colore.'], 53: ['Il trenino', 'Dopo ogni mossa i binari spostano tutto di una casella.'],
};
function tutorial() { const t = TUT[G.n]; $('#tip').hidden = true; if (t && !S.seen[G.n]) { tip(t[0], t[1], true); S.seen[G.n] = 1; save(); } }

// ---------- comandi ----------
let down = null;
const cellAt = e => { const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left - 4) / CS), y = Math.floor((e.clientY - r.top - OY) / CS); return x >= 0 && y >= 0 && x < W && y < G.H ? y * W + x : -1; };
cv.addEventListener('pointerdown', e => {
  if (!G || busy) return; const i = cellAt(e); if (i < 0 || G.hole[i]) return; $('#tip').hidden = true; hint = null; lastAct = performance.now();
  if (tool === 'hand') { if (G.p[i] && G.p[i].egg) return tip('Lo Schiaccianoci no!', 'Scegli un’altra casella.'); use('hand'); drive(G.hammer(i)); return; }
  if (seln >= 0 && G.adj(seln, i)) { const a = seln; seln = -1; attempt(a, i); return; }
  if (!G.movable(i)) { seln = -1; return; }
  down = { i, x: e.clientX, y: e.clientY }; seln = i; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* puntatore già rilasciato */ }
});
cv.addEventListener('pointermove', e => {
  if (!down || busy) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < CS * .38) return;
  const h = Math.abs(dx) > Math.abs(dy), a = down.i, x = a % W; down = null; seln = -1;
  if (h && (dx > 0 ? x === W - 1 : x === 0)) return; attempt(a, a + (h ? Math.sign(dx) : Math.sign(dy) * W));
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { down = null; });

const vat = i => G.p[i] && V.ps.get(G.p[i].id);
function slide(v, x, y, ms) { v.tw = { x0: v.x, y0: v.y, x, y, t: performance.now(), ms }; }
async function attempt(a, b) {
  if (!G.movable(a) || !G.movable(b)) return; const id = run, A = vat(a), B = vat(b), free = tool === 'glove' && !G.isCombo(a, b), ok = G.valid(a, b); busy = true;
  const ax = a % W, ay = a / W | 0, bx = b % W, by = b / W | 0; slide(A, bx, by, 130); slide(B, ax, ay, 130); Snd.fx(ok || free ? 'swap' : 'bad'); await wait(140); if (id !== run) return;
  if (!ok && !free) { slide(A, ax, ay, 130); slide(B, bx, by, 130); await wait(140); if (id === run) busy = false; return; }
  const glove = tool === 'glove'; if (glove) use('glove'); drive(G.play(a, b, glove));
}
const YELL = ['Brava!', 'Che ballo!', 'Da applausi!', 'Bis! Bis!'];
function shout(t) { const e = $('#shout'); e.textContent = t; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }

async function drive(gen, bonus) {
  const id = run; busy = true; let chain = 0; 
  for (const ph of gen) {
    if (id !== run) return; hud();
    if (ph.t === 'clear' || ph.t === 'egg') { chain++; await clear(ph, chain, bonus); }
    else if (ph.t === 'fall') {
      const now = performance.now(), T = bonus ? 48 : 60;
      for (const q of ph.paths) { let v = V.ps.get(q.p.id); if (!v) { v = { p: q.p, sc: 1, al: 1, x: q.steps[0][1] % W, y: -1 }; V.ps.set(q.p.id, v); } v.p = q.p; v.path = { t: now, T, s: q.steps }; }
      await wait(ph.ticks * T + 20); if (id !== run) return; V.ps.forEach(v => { if (v.path) { v.land = performance.now(); v.path = null; } }); sync();
    } else if (ph.t === 'belt') { for (const m of ph.mv) { const v = V.ps.get(m.p.id); if (!v) continue; if (G.adj(m.from, m.to)) slide(v, m.to % W, m.to / W | 0, 200); else { v.x = m.to % W; v.y = m.to / W | 0; v.born = performance.now(); } } V.net = G.net.slice(); await wait(220); if (id !== run) return; sync(); }
    else if (ph.t === 'spread') { puff(ph.i, '#8a8f9f', 8); await wait(120); if (id !== run) return; sync(); }
    else if (ph.t === 'shuffle') { await shuffled(true); if (id !== run) return; }
    else if (ph.t === 'turn') { for (const i of ph.cells) { const v = vat(i); if (v) v.born = performance.now(); } Snd.fx('make'); await wait(650); }
    else if (ph.t === 'burn') { Snd.fx('clock'); V.shake = performance.now(); for (const p of ph.ps) { const i = G.p.indexOf(p); if (i >= 0) puff(i, '#e23c2a', 20); } await wait(600); }
  }
  if (id !== run) return; sync(); hud(); lastAct = performance.now();
  if (bonus) return; if (chain >= 3) shout(YELL[Math.min(3, chain - 3 >> 1)]);
  if (G.won()) return victory(); if (G.lost()) { await wait(500); if (id === run) defeat(); return; } busy = false;
}
async function shuffled(auto) { const id = run; busy = true; if (auto) shout('Cambio scena!'); Snd.fx('line'); G.p.forEach((p, i) => { const v = p && V.ps.get(p.id); if (v) slide(v, i % W, i / W | 0, 380); }); await wait(420); if (id !== run) return; sync(); if (!auto) busy = false; }
async function clear(ph, chain, bonus) {
  if (!V.crac || performance.now() - V.crac > 340) { V.crac = performance.now(); V.castOff = false; }
  const id = run, U = bonus ? 24 : 34; let end = 0; if (ph.t === 'egg') { Snd.fx('crack'); for (const g of ph.got) { puff(g.i, '#fbe3c2', 12); V.ps.delete(g.p.id); } }
  if (ph.cells.some(c => c.k === 'piece') && !ph.fx.length) Snd.fx('pop', chain - 1); if (ph.cells.some(c => c.k === 'crate' || c.k === 'net')) Snd.fx('crate'); buzz(ph.fx.length ? 25 : 8);
  if (ph.turned) await wait(260); if (id !== run) return; const t0 = performance.now(), goTo = new Map(); for (const m of ph.made) for (const i of m.from) goTo.set(i, m.i);
  for (const f of ph.fx) { V.fx.push(Object.assign({ t: t0 + f.d * U, U }, f)); setTimeout(() => { if (id !== run) return; Snd.fx({ wave: 'zap', line: 'line', blast: 'blast', zap: 'zap', bee: 'bee' }[f.k]); if (f.k === 'blast' || f.k === 'wave') V.shake = performance.now(); }, f.d * U); end = Math.max(end, f.d + (f.k === 'bee' ? 6 : 3)); }
  for (const c of ph.cells) {
    end = Math.max(end, c.d); setTimeout(() => {
      if (id !== run) return;
      if (c.k === 'piece') { const v = V.ps.get(c.p.id); if (!v) return; const to = goTo.get(c.i); if (to !== undefined) slide(v, to % W, to / W | 0, 110); v.die = performance.now(); if (to === undefined) puff(c.i, c.p.c >= 0 ? COL[c.p.c] : '#fff1b0', 5); }
      else if (c.k === 'soil') { V.soil[c.i]--; puff(c.i, '#ffffff', 5); } else if (c.k === 'crate') { V.crate[c.i]--; puff(c.i, '#ffe08a', 7); } else if (c.k === 'weed') { V.weed[c.i] = false; puff(c.i, '#8a8f9f', 8); } else V.net[c.i] = false;
    }, c.d * U);
  }
  if (ph.pts) { const c = ph.made[0] || ph.cells[0] || (ph.got && ph.got[0]); if (c) V.fx.push({ k: 'pts', i: c.i, n: ph.pts, t: t0 + 60 }); }
  await wait(end * U + 125); if (id !== run) return; if (ph.made.length) Snd.fx('make'); for (const m of ph.made) V.ps.set(m.p.id, { p: m.p, x: m.i % W, y: m.i / W | 0, sc: 1, al: 1, born: performance.now() });
  V.ps.forEach((v, k) => { if (v.die) V.ps.delete(k); }); if (ph.made.length) await wait(60);
}
function puff(i, c, n) { const x = i % W + .5, y = (i / W | 0) + .5; for (let k = 0; k < n; k++) { const a = Math.random() * TAU, s = 1 + Math.random() * 3.4; if (V.parts.length < 260) V.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, c, r: .05 + Math.random() * .07, t: performance.now() }); } }

// ---------- disegno ----------
const PC = ['#e23c2a', '#f68a1e', '#ffd52e', '#62b53a', '#5cc4f2', '#cf93e6', '#fff', '#ff9bb5', '#a87b4a'];
function cast(now) { // si ridisegna solo durante il crac
  const s = V.st, t = V.crac ? (now - V.crac) / 340 : 1; if (!s || (t >= 1 && V.castOff)) return; const g = $('#cast').getContext('2d');
  g.setTransform(s.D, 0, 0, s.D, 0, 0); g.clearRect(0, 0, s.w, s.fl + 8); drawCast(g, s.sc, s.w, s.fl, s.S, t < 1 && !frame.calm ? t : 0, s.king); V.castOff = t >= 1;
}
function frame(now) {
  requestAnimationFrame(frame); if (!G || !V || document.hidden) return; const g = cx, dt = Math.min(.05, (now - (frame.p || now)) / 1000); frame.p = now; cast(now);
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, cv.width, cv.height); let sx = 0, sy = 0; const sk = now - V.shake; if (sk < 260 && !frame.calm) { sx = Math.sin(sk * .09) * 4 * (1 - sk / 260); sy = Math.cos(sk * .11) * 3 * (1 - sk / 260); }
  g.translate(4 + sx, OY + sy); const im = (k, x, y, s, a, r) => { const c = sprite(k), z = CS * 1.1 * (s === undefined ? 1 : s); if (a !== undefined) g.globalAlpha = a; if (r) { g.save(); g.translate((x + .5) * CS, (y + .5) * CS); g.rotate(r); g.drawImage(c, -z / 2, -z / 2, z, z); g.restore(); } else g.drawImage(c, (x + .5) * CS - z / 2, (y + .5) * CS - z / 2, z, z); g.globalAlpha = 1; };
  // bordo del vassoio e caselle
  for (const [e, c] of [[5, '#f3c55c'], [1, '#2b1c4d']]) { g.fillStyle = c; for (let i = 0; i < G.N; i++) if (!G.hole[i]) { g.beginPath(); g.roundRect(i % W * CS - e, (i / W | 0) * CS - e, CS + e * 2, CS + e * 2, 8); g.fill(); } }
  for (let i = 0; i < G.N; i++) { if (G.hole[i]) continue; const x = i % W, y = i / W | 0; g.save(); g.beginPath(); g.roundRect(x * CS + 1, y * CS + 1, CS - 2, CS - 2, 6); g.fillStyle = (x + y) % 2 ? '#3a2a66' : '#443377'; g.fill(); if (V.soil[i] || G.beltSet.has(i)) { g.clip(); if (V.soil[i]) im('soil' + Math.min(2, V.soil[i]), x, y); if (G.beltSet.has(i)) im('belt', x, y); } g.restore(); }
  for (const b of G.belts) { g.strokeStyle = '#ffd52e'; g.lineWidth = 3; const dir = b[1] > b[0] ? 1 : -1, o = (now / 40) % CS * dir; g.save(); g.beginPath(); const y = b[0] / W | 0, x0 = Math.min(...b) % W; g.rect(x0 * CS, y * CS, b.length * CS, CS); g.clip(); g.beginPath(); for (let k = -1; k <= b.length; k++) { const x = (x0 + k + .5) * CS + o; g.moveTo(x - 5 * dir, (y + .25) * CS); g.lineTo(x + 5 * dir, (y + .5) * CS); g.lineTo(x - 5 * dir, (y + .75) * CS); } g.stroke(); g.restore(); }
  if (G.goal('egg')) for (let i = 0; i < G.N; i++) if (!G.hole[i] && G.below[i] < 0) im('basket', i % W, (i / W | 0) + .66, .62);
  G.portals.forEach(([a, b], k) => { for (const [i, dy] of [[a, .5], [b, -.5]]) { const x = (i % W + .5) * CS, y = ((i / W | 0) + .5 + dy) * CS; g.beginPath(); g.ellipse(x, y, CS * .42, CS * .16, 0, 0, TAU); g.fillStyle = '#140e0a'; g.fill(); g.strokeStyle = PC[k]; g.lineWidth = 4; g.stroke(); } });
  if (!busy && !hint && now - lastAct > 6000 && $('#veil').hidden) { const b = G.best(0); if (b) hint = b.map(i => G.p[i].id); }
  // dolci
  V.ps.forEach(v => {
    let { x, y } = v, sc = 1, al = 1, qx = 1, qy = 1, r = 0; const p = v.p;
    if (v.tw) { const t = Math.min(1, (now - v.tw.t) / v.tw.ms), e = Math.max(0, t * (2 - t)); x = v.tw.x0 + (v.tw.x - v.tw.x0) * e; y = v.tw.y0 + (v.tw.y - v.tw.y0) * e; if (t >= 1) { v.x = v.tw.x; v.y = v.tw.y; v.tw = null; } }
    if (v.path) { const T = (now - v.path.t) / v.path.T, s = v.path.s; let q = null, f = 0;
      if (T < s[0][0]) { if (s[0][2] < 0) return; x = s[0][2] % W; y = s[0][2] / W | 0; }
      else { for (const k of s) if (k[0] <= T) q = k; f = Math.min(1, T - q[0]); const tx = q[1] % W, ty = q[1] / W | 0; let fx = tx, fy = ty - 1; if (q[2] >= 0) { fx = q[2] % W; fy = q[2] / W | 0; } else al = f;
        if (q[2] >= 0 && G.portals.some(o => o[0] === q[2] && o[1] === q[1])) { if (f < .5) { x = fx; y = fy + f; sc = 1 - f * 1.4; } else { x = tx; y = ty - (1 - f); sc = .3 + (f - .5) * 1.4; } } else { x = fx + (tx - fx) * f; y = fy + (ty - fy) * f; } }
      v.x = x; v.y = y; }
    if (v.drop) { const t = (now - v.drop) / 260; if (t < 0) return; if (t < 1) { y -= (1 - t) * (1 - t) * 3; al = t; } else { v.drop = 0; v.land = now; } }
    if (v.land) { const t = (now - v.land) / 190; if (t < 1) { const q = Math.sin(t * Math.PI) * .13; qx = 1 + q; qy = 1 - q; } else v.land = 0; }
    if (v.born) { const t = (now - v.born) / 240; if (t < 1) sc = .4 + .6 * t + Math.sin(t * Math.PI) * .35; else v.born = 0; }
    if (v.die) { const t = (now - v.die) / 120; if (t >= 1) return; sc = 1 - t * .7; al = 1 - t; }
    const i = Math.round(y) * W + Math.round(x);
    if (p.armed) sc *= 1.06 + Math.sin(now * .03) * .1; if (seln >= 0 && G.p[seln] === p) sc *= 1.12 + Math.sin(now * .012) * .04; if (p.s === 'p') r = now * .0011; if (p.s === 'b') y += Math.sin(now * .006 + x) * .04;
    if (hint && hint.includes(p.id) && !busy) r += Math.sin(now * .014) * .16;
    if (qx !== 1) { g.save(); g.translate((x + .5) * CS, (y + 1) * CS); g.scale(qx, qy); g.translate(-(x + .5) * CS, -(y + 1) * CS); im(keyOf(p), x, y, sc, al, r); g.restore(); } else im(keyOf(p), x, y, sc, al, r);
    if (p.timer && !v.die) { const X = (x + .74) * CS, Y = (y + .74) * CS; g.beginPath(); g.arc(X, Y, CS * .25, 0, TAU); g.fillStyle = p.timer < 5 && now % 500 < 250 ? '#ffd52e' : '#fff8e4'; g.fill(); g.strokeStyle = '#ff4d63'; g.lineWidth = 3; g.stroke(); g.fillStyle = INK; g.font = `800 ${CS * .31}px Grandstander,sans-serif`; g.textAlign = 'center'; g.fillText(p.timer, X, Y + CS * .125); }
  });
  for (let i = 0; i < G.N; i++) { const x = i % W, y = i / W | 0; if (V.net[i]) im('net', x, y, .95); if (V.crate[i]) im('crate' + Math.min(3, V.crate[i]), x, y, .98); if (V.weed[i]) im('weed', x, y, .98); }
  // effetti
  V.fx = V.fx.filter(f => now - f.t < 1100); g.lineCap = 'round';
  for (const f of V.fx) {
    const t = now - f.t; if (t < 0) continue; const X = (f.i % W + .5) * CS, Y = ((f.i / W | 0) + .5) * CS;
    if (f.k === 'line' && t < 380) { const u = t / f.U * CS, a = 1 - t / 380; for (const [w, c] of [[.5, '#5cc4f2'], [.2, '#fff']]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = CS * w; g.beginPath(); if (f.dir === 'h') { g.moveTo(Math.max(0, X - u), Y); g.lineTo(Math.min(W * CS, X + u), Y); } else { g.moveTo(X, Math.max(0, Y - u)); g.lineTo(X, Math.min(G.H * CS, Y + u)); } g.stroke(); } }
    if ((f.k === 'blast' || f.k === 'wave') && t < 420) { const q = t / 420, R = (f.k === 'wave' ? 10 : f.r + .7) * CS * (1 - (1 - q) * (1 - q)); g.globalAlpha = 1 - q; g.beginPath(); g.arc(X, Y, R, 0, TAU); g.fillStyle = 'rgba(255,241,176,.55)'; g.fill(); g.strokeStyle = '#f3b61f'; g.lineWidth = 6; g.stroke(); }
    if (f.k === 'zap' && t < 420) { g.globalAlpha = 1 - t / 420; f.to.forEach((k, n) => { const q = Math.min(1, t / 100), a = (k % W + .5) * CS, b = ((k / W | 0) + .5) * CS; g.strokeStyle = PC[n % 6]; g.lineWidth = 4; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo((X + a) / 2 + (b - Y) * .2, (Y + b) / 2 - (a - X) * .2, X + (a - X) * q, Y + (b - Y) * q); g.stroke(); }); }
    if (f.k === 'bee' && t < f.U * 6) { const q = t / (f.U * 6), a = f.to % W, b = f.to / W | 0, x = f.i % W, y = f.i / W | 0; im('fata', x + (a - x) * q, y + (b - y) * q - Math.sin(q * Math.PI) * 1.1, .9 + Math.sin(q * Math.PI) * .4); }
    if (f.k === 'pts' && t < 800) { g.globalAlpha = Math.min(1, 2 - t / 400); g.font = `800 ${CS * .52}px Grandstander,sans-serif`; g.textAlign = 'center'; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = INK; const x = Math.max(CS, Math.min((W - 1) * CS, X)); g.strokeText(f.n, x, Y - t * .03); g.fillStyle = '#fff8e4'; g.fillText(f.n, x, Y - t * .03); }
    g.globalAlpha = 1;
  }
  V.parts = V.parts.filter(p => now - p.t < 520); for (const p of V.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 11 * dt; g.globalAlpha = 1 - (now - p.t) / 520; g.fillStyle = p.c; g.beginPath(); g.arc(p.x * CS, p.y * CS, p.r * CS, 0, TAU); g.fill(); } g.globalAlpha = 1;
}
frame.calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- fine partita ----------
const PRIZE = Object.keys(TOOLS).concat(Object.keys(PRE)), pname = k => (TOOLS[k] || PRE[k]).n, pick = () => PRIZE[Math.random() * PRIZE.length | 0];
async function victory() {
  const id = run, n = G.n; busy = true; Snd.fx('win'); if (G.moves > 0) { shout('Apoteosi!'); await wait(900); if (id !== run) return; await drive(G.bonus(), true); } else await wait(500); if (id !== run) return;
  const st = G.score >= G.lv.stars[2] ? 3 : G.score >= G.lv.stars[1] ? 2 : 1, old = S.lv[n], got = [];
  if (st === 3 && (!old || old.s < 3)) got.push(pick()); if (!old && n % Levels.PER === 0) got.push(pick(), pick(), pick()); for (const k of got) S.inv[k]++;
  S.lv[n] = { s: Math.max(st, old ? old.s : 0), p: Math.max(G.score, old ? old.p : 0) }; S.max = Math.max(S.max, n + 1); save();
  sheet(`<img class="face" alt="" src="${icon('nut')}"><h2>Crac! Livello ${n} superato</h2>${starsHtml(st)}<p><b>${fmt(G.score)}</b> punti${!old || G.score > old.p ? ', nuovo record' : ''}</p>${n % Levels.PER === 0 && !old ? '<p>Quadro completato!</p>' : ''}${got.length ? `<p>Hai trovato: ${got.map(pname).join(', ')}</p>` : ''}
    <div class="col"><button class="big" data-a="n">Livello ${n + 1}</button><button class="big alt" data-a="r">Rigioca</button><button class="big alt" data-a="m">Mappa</button></div>`, { n: () => intro(n + 1), r: () => intro(n), m: showMap }, showMap);
}
function defeat() {
  Snd.fx('lose'); const n = G.n, b = G.burnt;
  sheet(`<img class="face" alt="" src="${icon('king')}"><p class="act">Il Re dei Topi se la ride</p><h2>${b ? 'Mezzanotte!' : 'Mosse finite'}</h2><p>${b ? 'I dodici rintocchi sono finiti.' : 'Ti mancava:'}</p><div class="row">${G.goals.filter(g => g.left > 0).map(g => goalHtml(g, g.left)).join('')}</div>
    <div class="col">${!b && S.inv.five ? `<button class="big" data-a="f">Usa +5 mosse (ne hai ${S.inv.five})</button>` : ''}<button class="big ${!b && S.inv.five ? 'alt' : ''}" data-a="r">Riprova</button><button class="big alt" data-a="m">Mappa</button></div>`,
  { f: () => { use('five'); G.moves += 5; hide(); busy = false; hud(); lastAct = performance.now(); }, r: () => intro(n), m: showMap });
}

// ---------- pausa, impostazioni, almanacco, ruota ----------
const opts = () => [['fx', 'Effetti sonori'], ['music', 'Musica'], ['buzz', 'Vibrazione']].map(([k, t]) => `<button class="opt" role="switch" aria-checked="${S.opt[k]}" data-a="o" data-k="${k}">${t}<u></u></button>`).join('') + `<label class="vol">Volume<input id="vol" type="range" min="0.3" max="1" step="0.05" value="${S.opt.vol}"></label>`;
document.addEventListener('input', e => { if (e.target.id !== 'vol') return; S.opt.vol = Snd.level = Math.max(0, Math.min(1, +e.target.value || 0)); Snd.system(); save(); });
document.addEventListener('change', e => { if (e.target.id === 'vol') Snd.fx('make'); });
const flip = b => { const k = b.dataset.k; S.opt[k] = !S.opt[k]; b.setAttribute('aria-checked', S.opt[k]); Snd.on = S.opt.fx; Snd.music = S.opt.music; Snd.play(); save(); };
function pause() { const n = G.n; sheet(`<h2>Pausa</h2>${opts()}<div class="col"><button class="big" data-a="x">Continua</button><button class="big alt" data-a="h">Libretto</button><button class="big alt" data-a="r">Ricomincia</button><button class="big alt" data-a="m">Abbandona</button></div>`, { o: flip, x: hide, h: () => almanac(pause), r: () => { run++; intro(n); }, m: () => { run++; showMap(); } }, hide); }
$('#bPause').onclick = () => { if (G && $('#veil').hidden) pause(); };
$('#bSet').onclick = settings;
function settings() {
  sheet(`<h2>Impostazioni</h2>${opts()}<h3>Salvataggio</h3><p>I progressi restano solo su questo dispositivo. Per spostarli, copia questo codice e incollalo sull’altro.</p><textarea id="code" aria-label="Codice di salvataggio" spellcheck="false"></textarea>
    <div class="col"><button class="big alt" data-a="i">Carica il codice incollato</button><button class="big alt" data-a="z">Ricomincia da zero</button><button class="big" data-a="x">Chiudi</button></div>`, { o: flip, x: hide,
    i: b => { try { const o = JSON.parse(atob($('#code').value.trim())); if (o.v !== 1 || !(o.max >= 1) || !o.lv) throw 0; for (const k in o.lv) o.lv[k] = { s: Math.min(3, Math.max(1, o.lv[k].s | 0)), p: o.lv[k].p | 0 }; o.max = Math.min(9999, o.max | 0); S = merge(o); for (const k in S.inv) S.inv[k] = S.inv[k] | 0; save(); showMap(); } catch (e) { b.textContent = 'Codice non valido'; } },
    z: b => { if (b.dataset.ok) { S = fresh(); save(); showMap(); } else { b.dataset.ok = 1; b.textContent = 'Sicuro? Tocca ancora'; } } }, hide);
  $('#code').value = btoa(JSON.stringify(S)); $('#code').onfocus = e => e.target.select();
}
$('#bHelp').onclick = () => almanac(hide);
function almanac(back) {
  const A = [['0/h', 'Sciabola', '4 in fila. Spazza una riga o una colonna.'], ['3/n', 'Cannone', '5 a L o a T. Spara due volte.'], ['5/b', 'Fatina', '4 in quadrato. Vola dove serve.'], ['0/p', 'Lecca-lecca arcobaleno', '5 in fila. Raccoglie tutto un colore.']];
  const B = [['0/h', 'Sciabola + sciabola', 'Croce.'], ['3/n', 'Sciabola + cannone', 'Tre righe e tre colonne.'], ['1/n', 'Cannone + cannone', 'Doppia bordata enorme.'], ['5/b', 'Fatina + fatina', 'Tre fatine. Con un altro speciale, la fatina lo porta con sé.'], ['0/p', 'Arcobaleno + speciale', 'Tutto un colore diventa quello speciale.'], ['0/p', 'Arcobaleno + arcobaleno', 'Svuota la scena.']];
  const C = [['soil2', 'Neve', 'Si scioglie raccogliendoci sopra. Se ha il bordo azzurro, due volte.'], ['crate2', 'Regalo', 'Un colpo per ogni strato: le stelle ti dicono quanti.'], ['egg', 'Schiaccianoci', 'Accompagnalo fino al cuscino.'], ['net', 'Nastro rosso', 'Un tris lo scioglie.'], ['weed', 'Topo', 'Si moltiplica se non lo tocchi.'], ['hole', 'Tana', 'Porta in un’altra colonna.']];
  const r = l => l.map(([i, t, d]) => `<div class="alm"><img alt="" src="${icon(i)}"><span><b>${t}</b><br>${d}</span></div>`).join('');
  sheet(`<h2>Libretto</h2><h3>Speciali</h3>${r(A)}<h3>Coppie</h3>${r(B)}<h3>In scena</h3>${r(C)}<h3>Crediti</h3><p>Dolci: candy pack 1 di lumimae, CC0. Personaggi e scene: Fluent Emoji di Microsoft, licenza MIT. Font: Grandstander, SIL OFL.</p><div class="col"><button class="big" data-a="x">Ho capito</button></div>`, { x: back }, back);
}
$('#bWheel').onclick = () => {
  if (S.day === today()) return sheet('<h2>Già girata</h2><p>La ruota torna domani.</p><div class="col"><button class="big" data-a="x">Va bene</button></div>', { x: hide }, hide);
  const Z = PRIZE.concat('all'), n = Z.length, cv2 = `<canvas id="wheel" width="500" height="500"></canvas>`; let spun = false;
  sheet(`<h2>La ruota di Drosselmeyer</h2><div class="pin"></div>${cv2}<p id="won">Un giro gratis al giorno.</p><div class="col"><button class="big" data-a="s">Gira</button></div>`, { s: b => {
    if (spun) return showMap(); spun = true; b.disabled = true; const k = Math.random() * n | 0; for (const q of Z[k] === 'all' ? PRIZE : [Z[k]]) S.inv[q] += Z[k] === 'all' ? 1 : 2; S.day = today(); save(); Snd.fx('zap');
    $('#wheel').style.transform = `rotate(${360 * 5 - (k + .5) * 360 / n}deg)`; setTimeout(() => { if (!$('#won')) return; Snd.fx('win'); $('#won').innerHTML = Z[k] === 'all' ? '<b>Uno di tutto!</b>' : `<b>${pname(Z[k])} ×2</b>`; b.disabled = false; b.textContent = 'Prendi'; }, 3300);
  } }, () => { if (!spun) hide(); });
  const g = $('#wheel').getContext('2d'); g.translate(250, 250); Z.forEach((k, i) => {
    const a = TAU / n; g.save(); g.rotate(i * a - Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 240, 0, a); g.closePath(); pen(g, ['#f3b61f', '#fff8e4', '#a9d0b4', '#e8906f'][i % 4], 7); g.rotate(a / 2 + Math.PI / 2); g.translate(0, -165);
    const I = new Image(); const m = g.getTransform(); I.onload = () => { g.save(); g.setTransform(m); g.drawImage(I, -42, -42, 84, 84); g.restore(); };
    I.src = icon(k === 'all' ? 'score' : (TOOLS[k] || PRE[k]).i); g.restore(); });
};
// Tasto Indietro di Android: true = gestito qui
window.onBack = () => { if ($('#open')) return false; if (!$('#veil').hidden) { if (onClose) onClose(); return true; } if (G) { pause(); return true; } return false; };
caricaSprite().then(() => { $('#bWheel').innerHTML = `<img alt="" width="34" src="${icon('0/p')}">`; showMap(); marchio(sipario); requestAnimationFrame(frame); if (document.fonts) document.fonts.ready.then(() => { if (!G && $('#veil').hidden) showMap(); }); });
