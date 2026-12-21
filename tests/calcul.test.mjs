// Test du moteur de calcul (sans navigateur). Lancer : node tests/calcul.test.mjs
import assert from 'node:assert/strict';
import { calcul, dosageLigne, heuresProposees } from '../app/js/calcul.js';
import { DEFAUTS } from '../app/js/donnees.js';
const taux = JSON.parse(JSON.stringify(DEFAUTS));
const vide = () => ({ lines: [], pieces: [], fon: {}, bos: [], dr: 0, rem: 0, taux });
const r2 = n => Math.round(n * 100) / 100;

// 1. Porte AVD réparation moyen + 2 bosses moyennes
let d = vide(); d.lines.push({ el: 'porteavd', op: 'rep', niv: 'moyen', ...heuresProposees('porteavd', 'rep', 'moyen') });
d.bos.push({ t: 'm', e: 'libre', alu: false, q: 2 });
let c = calcul(d);
assert.equal(r2(c.moT), 540); assert.equal(r2(c.dsp), 108); assert.equal(r2(c.ht), 648); assert.equal(r2(c.ttc), 777.6);

// 2. Pare-chocs AV échange + pièce 250 + 2 forfaits + remise 10 %
d = vide(); d.lines.push({ el: 'pcav', op: 'ech', ...heuresProposees('pcav', 'ech') });
d.pieces.push({ lib: 'PC', prix: '250' }); d.fon = { anti: true, agr: true }; d.rem = '10';
c = calcul(d);
assert.equal(r2(c.ht), 556.2); assert.equal(r2(c.ttc), 667.44);
assert.deepEqual(dosageLigne(d.lines[0], taux), { a: 160, b: 180, v: 220, pr: 50 });

// 3. DSP : majorations, alu, dégressif 5 bosses, dépose/repose ; saisie avec virgule
d = vide(); d.bos.push({ t: 'l', e: 'ligne', alu: true, q: 3 }, { t: 's', e: 'bord', alu: false, q: '2' }); d.dr = '1,5';
c = calcul(d);
// grande : 90 × 1,5 × 1,25 = 168,75 ×3 = 506,25 ; petite : 40 × 1,3 = 52 ×2 = 104 ; brut 610,25 ; −20 % = 488,2 ; + 1,5 h × 60 = 90
assert.equal(c.nb, 5); assert.equal(r2(c.dspBrut), 610.25); assert.equal(r2(c.dsp), 578.2);

// 4. Dosage : teinte peu couvrante + raccord, peinture seule
assert.deepEqual(dosageLigne({ el: 'porteavd', op: 'rep', peuCouv: true, raccord: true }, taux), { a: 80, b: 378, v: 440, pr: 0 });
assert.deepEqual(dosageLigne({ el: 'capot', op: 'pei' }, taux), { a: 0, b: 280, v: 330, pr: 0 });
console.log('Calcul : tous les tests passent.');
