/* Oggetti di scena, 20 quadri e 300 ambientazioni tratti dallo Schiaccianoci
   (racconto di Hoffmann, 1816; balletto di Čajkovskij, 1892). Le immagini sono in sprites.js. */
const IMG = {};
const caricaSprite = () => Promise.all(Object.keys(SPRITES).map(k => new Promise(ok => { const i = IMG[k] = new Image(); i.onload = i.onerror = ok; i.src = SPRITES[k]; }))).then(() => { for (const k in ALIAS) IMG[k] = IMG[ALIAS[k]]; });
function drawProp(g, name) { g.imageSmoothingQuality = 'high'; g.drawImage(IMG[name], -50, -50, 100, 100); }

const STORIA = [
  'Norimberga, vigilia di Natale. Nella casa del signor Stahlbaum si aspettano gli ospiti, e Marie ha il naso incollato alla finestra.',
  'Si aprono le porte del salotto: l’abete arriva quasi al soffitto. Sotto i rami, un pacco non porta nessun nome.',
  'Fritz schiera i suoi soldatini e gli altri bambini marciano dietro al tamburo. Marie li guarda e ride.',
  'Entra il padrino Drosselmeyer, inventore di orologi e automi. Dal mantello tira fuori un ometto di legno: uno schiaccianoci. Marie se ne innamora, Fritz gli rompe la mascella.',
  'I grandi ballano il valzer del nonno. Marie fascia lo Schiaccianoci e lo mette a dormire nel lettino delle bambole.',
  'Mezzanotte. Marie torna a cercarlo, l’orologio batte dodici colpi e l’albero cresce, cresce. O è lei che diventa piccola?',
  'Dal pavimento escono i topi, guidati dal loro Re. Lo Schiaccianoci si alza e sguaina la sciabola. Quando sta per cedere, Marie lancia la sua scarpetta!',
  'Il Re dei Topi è sconfitto e lo Schiaccianoci diventa un principe. Prende Marie per mano e la porta nella foresta di abeti.',
  'Comincia a nevicare, e i fiocchi ballano. Bisogna attraversare il loro valzer senza perdersi.',
  'Una barca di conchiglia, tirata da delfini d’oro, li aspetta sul lago di rose. All’altra riva comincia il Regno dei Dolci.',
  'Ecco Confiturenburg e il suo castello. La Fata Confetto ascolta il racconto della battaglia e ordina una grande festa per Marie.',
  'Primo omaggio della festa: la cioccolata, che arriva dalla Spagna battendo i tacchi.',
  'Le luci si abbassano. Il caffè danza lento, come il vapore che sale dalla tazza.',
  'Il tè entra in punta di piedi, tra flauti e lanterne di carta.',
  'I bastoncini di zucchero saltano il trepak, sempre più in fretta, finché manca il fiato.',
  'Le pastorelle di marzapane suonano gli zufoli per il loro gregge.',
  'Mamma Zenzero solleva la gonna enorme e ne saltano fuori tutti i suoi piccoli pulcinella.',
  'L’arpa dà il segnale: i fiori aprono il loro valzer e tutto il giardino gira.',
  'Ora danza la Fata Confetto. La celesta suona come gocce di cristallo.',
  'Un ultimo valzer per tutto il regno. Poi Marie si risveglia sotto l’albero, con lo Schiaccianoci tra le braccia. Era davvero un sogno?',
];
const CHI = ['marie', 'marie', 'marie', 'dross', 'dross', 'king', 'king', 'marie', 'marie', 'marie', 'fata', 'marie', 'marie', 'marie', 'marie', 'marie', 'marie', 'marie', 'fata', 'marie'];
/* La compagnia: Schiaccianoci a sinistra, l'altro personaggio a destra. hit 0-1 = il momento del crac. */
function drawNut(g, x, fl, z, open) { g.imageSmoothingQuality = 'high'; g.drawImage(IMG[open > .25 ? 'nut2' : 'nut'], x - z / 2, fl - z * .955, z, z); }
function drawCast(g, sc, w, fl, S, hit, king) {
  const z = Math.max(40, Math.min(S * .95, w * .34, 170)), who = king ? 'king' : CHI[sc.a], x = Math.max(z * .42, w * .15), h = Math.sin(hit * Math.PI);
  for (const q of [x, w - x]) { g.fillStyle = 'rgba(44,32,48,.3)'; g.beginPath(); g.ellipse(q, fl - 2, z * .3, z * .05, 0, 0, 7); g.fill(); }
  drawNut(g, x, fl - h * z * .06, z, h);
  g.save(); g.translate(w - x + (who === 'king' ? h * 5 : 0), fl - z * (who === 'fata' ? .49 : .46) - (who === 'king' ? 0 : h * z * .07)); g.rotate(who === 'king' ? h * .14 : 0); g.scale(z / 100, z / 100); drawProp(g, who, 2.6); g.restore();
}
/* Quadri: [titolo, fondale, cielo alto, cielo basso, pavimento, particelle, musica, scene]
   Ogni riga delle scene: oggetto|titolo atto 1|titolo atto 2|titolo atto 3 */
const ACTS = [
['La casa degli Stahlbaum', 'snow', '#33508f', '#a9c6e8', '#f4f8ff', 'neve', 'valzer', `house|La casa in fondo al viale|Finestre accese|Il tetto innevato
lamp|Il lampionaio|Fiocchi sotto il lampione|L’angolo della piazza
sleigh|La slitta degli invitati|Solchi nella neve|Arrivano i cugini
bell|Le campane di Norimberga|Il campanello di casa|Rintocchi della vigilia
wreath|La ghirlanda sulla porta|Bacche rosse|Si entra`],
['L’albero di Natale', 'room', '#7d2f3c', '#b85a4e', '#8a5a37', 'luci', 'valzer', `tree|L’abete in salotto|Si accendono le luci|I rami più bassi
gift|I pacchi di Marie|I pacchi di Fritz|Il regalo senza nome
candle|Cento candeline|La cera che cola|Una fiammella resta accesa
star|La stella in cima|La scala per la stella|Riflessi d’oro
ball|La pallina di vetro|Il salotto capovolto|La pallina incrinata`],
['La marcia dei soldatini', 'room', '#2f5a86', '#86a9c4', '#8a5a37', 'luci', 'marcia', `soldier|Attenti!|Il soldatino di piombo|La parata sul tappeto
drum|Il tamburo di Fritz|Rullata|Passo di marcia
trumpet|Lo squillo di tromba|La fanfara dei bambini|Trombetta stonata
horse|Il cavallo a dondolo|Galop dei bambini|La cavalleria di legno
flag|La bandiera del reggimento|Il fortino di cuscini|Rompete le righe`],
['Drosselmeyer e gli automi', 'room', '#3b2f5c', '#76609c', '#5e4030', 'scintille', 'mistero', `hat|Entra il padrino|Il cilindro nero|Il mantello di Drosselmeyer
gear|Ingranaggi|La chiave a molla|Il castello meccanico
ballerina|Colombina a carica|La bambola che danza|La molla si ferma
clock|Il mastro orologiaio|Il gufo sull’orologio|Ticchettii
nut|Un ometto di legno|Crac! La prima noce|Fritz rompe lo Schiaccianoci`],
['Il valzer del nonno', 'room', '#6a4a2c', '#c39257', '#7a4a2e', 'luci', 'nonno', `chair|La poltrona del nonno|Il sonnellino|Il plaid a quadri
fire|Il camino acceso|Castagne sulla brace|Ultimi tizzoni
violin|Il violino di casa|Il ballo dei grandi|Una corda che salta
glass|Il punch degli adulti|Il brindisi|Bicchieri vuoti
frame|Il ritratto dell’antenato|La nonna da giovane|Buonanotte agli ospiti`],
['Mezzanotte', 'night', '#141a3d', '#3a3f7a', '#3d2c33', 'stelle', 'notte', `clock|Dodici rintocchi|Il gufo sbatte le ali|Il pendolo d’ottone
moon|Luna alla finestra|Raggi sul pavimento|Il salotto addormentato
candle|Marie scende le scale|Una candela nel buio|Ombre sul muro
bed|Il lettino dello Schiaccianoci|La fasciatura|Il sogno comincia
tree|L’albero cresce|Rami fino al soffitto|Marie diventa piccola`],
['La battaglia dei topi', 'night', '#2b1730', '#7c3340', '#4a3030', 'scintille', 'battaglia', `mouse|Occhi nel buio|L’esercito dei topi|La carica grigia
cannon|I cannoni di confetti|Fuoco!|La batteria sullo sgabello
saber|La sciabola sguainata|Il duello|Il colpo decisivo
crown|Le sette corone|Il Re dei Topi|La corona perduta
slipper|La scarpetta di Marie|Il lancio|La ritirata dei topi`],
['La foresta di abeti', 'snow', '#1c3a5e', '#7fb0c9', '#eef6ff', 'neve', 'notte', `pine|Il primo abete|Il sentiero bianco|La radura
mount|Le montagne azzurre|Il passo innevato|Oltre la cresta
deer|Orme nella neve|Il cervo curioso|Occhi gentili
moon|Il principe si rivela|Notte limpida|La via delle stelle
sleigh|La slitta incantata|Giù per il pendio|Verso il regno`],
['Il valzer dei fiocchi di neve', 'snow', '#4a5fae', '#cfe0fa', '#ffffff', 'neve', 'valzer', `flake|Il primo fiocco|Sei punte|La tormenta
ballerina|Il corpo di ballo|Tutù di brina|Volteggi bianchi
icicle|Il palazzo di ghiaccio|Stalattiti|Il ghiaccio canta
pine|Rami di zucchero a velo|Il coro nel bosco|Il vento tra gli aghi
lamp|Una luce nella bufera|Il lampione ghiacciato|La neve si placa`],
['Il lago di rose', 'sea', '#e88aa6', '#ffd9c7', '#f3a0b8', 'petali', 'barcarola', `boat|La barca di conchiglia|A vela sul lago|L’approdo
dolphin|I delfini d’oro|Spruzzi rosati|In groppa al delfino
rose|Acqua di rose|Petali sull’onda|Il roseto galleggiante
bridge|Il ponte di torrone|Sotto l’arcata|L’altra riva
star|Stelle nell’acqua|La costellazione dolce|Alba sul lago`],
['Confiturenburg', 'hall', '#c2577f', '#ffd3b8', '#f7dca0', 'zucchero', 'confetto', `castle|Il castello di marzapane|Le torri rosa|Settantadue torrette
gate|La porta di mandorle|Le guardie d’argento|Il cancello si apre
cane|Il viale dei bastoncini|Colonne a righe|Il bosco di Natale
fountain|La fontana di limonata|Zampilli|La piazza del mercato
plum|Il benvenuto della Fata|Il racconto del principe|La tavola imbandita`],
['Cioccolata: danza spagnola', 'hall', '#8a2f22', '#e79a4a', '#5b3524', 'coriandoli', 'spagna', `cup|Cioccolata in tazza|Schiuma densa|L’ultimo sorso
fan|Il ventaglio rosso|Dietro il ventaglio|Colpo di polso
guitar|La chitarra|La serenata|Sei corde
casta|Le nacchere|Tacco e punta|Olé!
choco|La tavoletta|Quadretti fondenti|La carta stagnola`],
['Caffè: danza araba', 'dune', '#2c2560', '#d9795a', '#e2a35d', 'stelle', 'arabia', `pot|La caffettiera d’ottone|Il profumo del caffè|Il terzo caffè
lantern|La lanterna viola|Luci nella tenda|Mille lanterne
carpet|Il tappeto|Nodi di seta|Il tappeto prende il volo
dune|Le dune al tramonto|La carovana|Il vento caldo
bean|I chicchi tostati|Il macinino|Fondi di caffè`],
['Tè: danza cinese', 'garden', '#2f8a7c', '#d8efc9', '#8cc47b', 'petali', 'te', `teapot|La teiera di porcellana|Acqua che bolle|Il coperchio saltella
vase|Il vaso bianco e blu|Pennellate di cobalto|La collezione della Fata
lantern|Lanterne di carta|La sera in giardino|Il laghetto illuminato
bamboo|Il boschetto di bambù|Il flauto tra le canne|Fruscii
cup|La tazza sottile|Foglioline verdi|Punta di piedi`],
['Trepak: danza russa', 'snow', '#8c2338', '#f3b57a', '#fff4e6', 'coriandoli', 'trepak', `cane|I bastoncini danzanti|Il salto dei bastoncini|Il cerchio si stringe
boots|Gli stivali rossi|Sulle ginocchia|Tacchi che battono
bala|La balalaika|Tre corde veloci|Sempre più svelti
samovar|Il samovar|Marmellata nel tè|Pausa col fiatone
dome|Le cupole a cipolla|La piazza in festa|Prestissimo!`],
['Gli zufoli di marzapane', 'garden', '#6fb3dd', '#fdf0c8', '#a8cf7a', 'petali', 'zufoli', `flute|Tre zufoli|Il duetto|Il trillo
sheep|Le pecorelle di marzapane|Il gregge bianco|La pecora golosa
pear|Frutta di marzapane|La pera dipinta|Il cesto del pasticcere
house|La casetta della pastorella|Il recinto di biscotto|Il pranzo sull’erba
bell|Il campanaccio|Eco dalla collina|Il ritorno all’ovile`],
['Mamma Zenzero', 'hall', '#e2772f', '#ffe08f', '#c9824a', 'coriandoli', 'galop', `skirt|La gonna gigante|Chi si nasconde?|Tutti fuori!
mask|I pulcinella|La capriola|Il lazzo
ginger|Omini di pan di zenzero|La teglia calda|Bottoni di glassa
heart|Il cuore speziato|La scritta di zucchero|Un morso al bordo
ball|I giocolieri|Palline in aria|Tutti sotto la gonna`],
['Il valzer dei fiori', 'garden', '#8a5cc0', '#ffc9dc', '#6fae6a', 'petali', 'valzer', `rose|La rosa apre il ballo|La cadenza|Il giardino a mezzogiorno
harp|L’arpa sola|Corde d’oro|L’arpeggio
tulip|I tulipani in fila|Rugiada|Le aiuole girano
butter|Farfalle di zucchero|Il volo a due|Ali di ostia
daisy|M’ama, non m’ama|Il prato bianco|Ultimo giro di valzer`],
['La Fata Confetto', 'hall', '#5b3a94', '#f2b3dc', '#d9a6e6', 'zucchero', 'confetto', `plum|La prugna candita|Il confetto viola|La dispensa della Fata
celesta|La celesta|Tasti di cristallo|Note come gocce
wand|La bacchetta|Polvere di zucchero|L’incantesimo
pointe|Scarpette da punta|Il passo a due|La variazione
ballerina|La Fata e il cavaliere|La presa|La tarantella`],
['Apoteosi', 'hall', '#a81f38', '#ffcf6b', '#7d2433', 'coriandoli', 'confetto', `curtain|Il gran finale|Tutti in scena|Si chiude il sipario
hive|L’alveare d’oro|Le api guardiane|Il miele del regno
crown|La corona di Marie|Re e regina|Il trono di zucchero
sleigh|Il volo del ritorno|Sopra i tetti|Addio, Confiturenburg
nut|Lo Schiaccianoci sotto l’albero|Era un sogno?|Il nipote di Drosselmeyer`],
].map(([title, set, top, low, floor, air, music, s]) => ({ title, set, top, low, floor, air, music, rows: s.split('\n').map(r => r.split('|')) }));

function sceneOf(n) {
  const a = ((n - 1) / 15 | 0), act = ACTS[a % ACTS.length], k = (n - 1) % 15, e = k % 5, v = (k / 5) | 0, reps = (a / ACTS.length) | 0;
  return { n, act, a: a % ACTS.length, e, v, lead: act.rows[e][0], title: act.rows[e][v + 1] + (reps ? ` (replica ${reps + 1})` : ''), side: [act.rows[(e + 1 + v) % 5][0], act.rows[(e + 2 + v) % 5][0]] };
}
/* Fondale: w×h, linea del palco a "fl"; stesso codice per il gioco e per le miniature. */
function paintScene(g, sc, w, h, fl, top) {
  const A = sc.act, r = Engine.rng(sc.n * 31 + 5), sky = g.createLinearGradient(0, 0, 0, fl); sky.addColorStop(0, A.top); sky.addColorStop(1, A.low); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const hills = (c, base, amp, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); const o = r() * 6; for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, base - amp * (.5 + .5 * Math.sin(x / w * k + o))); g.lineTo(w, h); g.fill(); };
  const S = fl - top, wh = a => `rgba(255,255,255,${a})`;
  if (A.set === 'room' || A.set === 'night') { const s = w / (9 + sc.e); g.fillStyle = wh(.07); for (let x = 0; x < w; x += s * 2) g.fillRect(x, 0, s, fl); if (A.set === 'night') { g.fillStyle = 'rgba(190,210,255,.16)'; g.beginPath(); g.moveTo(w * .7, top); g.lineTo(w * .95, top); g.lineTo(w * .6, fl); g.lineTo(w * .1, fl); g.fill(); } g.fillStyle = wh(.16); g.fillRect(0, fl - S * .2, w, 4); }
  if (A.set === 'hall') { const c = 3 + sc.v, s = w / c; for (let k = 0; k <= c; k++) { g.fillStyle = wh(.2); g.fillRect(k * s - 9, top, 18, S); g.strokeStyle = wh(.2); g.lineWidth = 9; g.beginPath(); g.arc((k + .5) * s, top + S * .5, s / 2, Math.PI, 0); g.stroke(); } }
  if (A.set === 'snow' || A.set === 'garden' || A.set === 'dune') { hills(wh(.22), fl - S * .15, S * .4, 5 + sc.e); hills(A.floor + '99', fl, S * .25, 7 + sc.v * 2); }
  if (A.set === 'sea') for (let k = 0; k < 4; k++) hills(k % 2 ? '#ffc6d2aa' : '#e97f9faa', fl - S * (.3 - k * .09), 9, 34 + k * 5 + sc.e);
  if (/stelle|neve/.test(A.air)) { g.fillStyle = wh(.8); for (let k = 0; k < 40; k++) g.fillRect(r() * w, r() * fl * .8, 2, 2); }
  g.fillStyle = A.floor; g.fillRect(0, fl - 3, w, h - fl + 3); g.fillStyle = 'rgba(44,32,48,.2)'; for (let y = fl + 14, d = 14; y < h; y += d, d *= 1.35) g.fillRect(0, y, w, 2);
  if (sc.v === 1) { g.fillStyle = 'rgba(20,20,80,.24)'; g.fillRect(0, 0, w, h); } // secondo atto: scende la sera
  const sp = g.createRadialGradient(w / 2, fl - S * .4, 4, w / 2, fl - S * .4, Math.max(40, S)); sp.addColorStop(0, sc.v === 2 ? 'rgba(255,214,120,.75)' : 'rgba(255,248,220,.45)'); sp.addColorStop(1, 'rgba(255,248,220,0)'); g.fillStyle = sp; g.fillRect(0, 0, w, h);
  const put = (n, x, z, f) => { g.save(); g.fillStyle = 'rgba(44,32,48,.3)'; g.beginPath(); g.ellipse(x, fl - 2, z * .36, z * .06, 0, 0, 7); g.fill(); g.translate(x, fl - z * .49); g.scale(z / 100 * (f ? -1 : 1), z / 100); drawProp(g, n, 4); g.restore(); };
  const L = Math.max(34, Math.min(S * .86, w * .32, 150)), z = L * .46, off = w * (.165 + .012 * sc.v);
  for (const k of [0, 1]) { g.globalAlpha = .9; g.save(); g.translate(0, -S * .07); put(sc.side[k], w / 2 + (k ? off : -off), z, !!k); g.restore(); g.globalAlpha = 1; } put(sc.lead, w / 2, L, false);
}
if (typeof module !== 'undefined') module.exports = { STORIA, CHI, ACTS, sceneOf };
