// node tools/tune.js 300 > app/src/main/assets/tuned.js : ricalcola il bilanciamento
const L = require('../app/src/main/assets/levels.js'), N = +process.argv[2] || 300, o = [];
for (let n = 1; n <= N; n++) o.push(L.calibrate(n, 40));
console.log('// [variante, mosse, soglia 2 stelle, soglia 3 stelle, % vittorie del bot]\n(typeof window!=="undefined"?window:globalThis).TUNED=' + JSON.stringify(o) + ';');
