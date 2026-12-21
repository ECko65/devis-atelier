// Moteur de calcul (formules du prototype v1, cahier des charges §4). Fonctions pures, sans DOM.
import { EL, PRE } from './donnees.js';

export const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };

// Heures proposées pour un élément et une opération
export function heuresProposees(elId, op, niv) {
  const cat = (EL[elId] || { c: 'L' }).c;
  const k = op === 'rep' ? (niv || 'moyen') : op;
  const [t1, t2, p] = PRE[cat][k];
  return { t1, t2, p };
}

// Dosage peinture indicatif d'une ligne (g) : { a: apprêt, b: base, v: vernis, pr: primaire plastique }
export function dosageLigne(l, taux) {
  const el = EL[l.el]; if (!el) return { a: 0, b: 0, v: 0, pr: 0 };
  const [a0, b0, v0] = (taux.dos && taux.dos[el.d]) || [0, 0, 0];
  const couv = l.peuCouv ? 1.4 : 1;
  let a = num(a0), b = num(b0) * couv, v = num(v0);
  if (l.op === 'pei') a = 0;
  if (l.op === 'ech') a *= 2;
  if (l.raccord) { b += num(b0) * couv * 0.5; v += num(v0); }
  const pr = el.d === 'pc' && l.op === 'ech' ? 50 : 0;
  return { a: Math.round(a), b: Math.round(b), v: Math.round(v), pr };
}

export function montantLigne(l, taux) {
  const p = num(l.p);
  return num(l.t1) * num(taux.t1) + num(l.t2) * num(taux.t2) + p * num(taux.pt) + p * num(taux.ing);
}

// Prix moyen de la pièce d'un élément pour une catégorie de véhicule (0 = inconnu)
export function prixPiece(elId, taux, cat) {
  const el = EL[elId]; if (!el || !taux.prix) return 0;
  return num(taux.prix[el.p]?.[cat]);
}

// Réparer ou changer ? Compare la ligne en réparation au coût d'un échange (heures proposées + pièce).
export function comparerEchange(l, taux, cat) {
  if (l.op !== 'rep') return null;
  const piece = prixPiece(l.el, taux, cat); if (!piece) return null;
  const rep = montantLigne(l, taux);
  const ech = montantLigne(heuresProposees(l.el, 'ech'), taux) + piece;
  const seuil = num(taux.seuil) || 80;
  return { rep, ech, piece, conseil: rep >= ech * seuil / 100 };
}

export function prixBosse(b, taux) {
  const d = taux.dsp, q = Math.max(1, Math.round(num(b.q) || 1));
  const u = num(d[b.t]) * (1 + (b.e === 'libre' ? 0 : num(d[b.e])) / 100) * (1 + (b.alu ? num(d.alu) : 0) / 100);
  return { q, u, tot: u * q };
}

export function calcul(dev) {
  const taux = dev.taux;
  const h = { t1: 0, t2: 0, p: 0 };
  const dos = { a: 0, b: 0, v: 0, pr: 0 };
  const lignes = dev.lines.map(l => {
    h.t1 += num(l.t1); h.t2 += num(l.t2); h.p += num(l.p);
    const g = dosageLigne(l, taux); dos.a += g.a; dos.b += g.b; dos.v += g.v; dos.pr += g.pr;
    return { ...l, mt: montantLigne(l, taux), dos: g };
  });
  const mo = { t1: h.t1 * num(taux.t1), t2: h.t2 * num(taux.t2), p: h.p * num(taux.pt), ing: h.p * num(taux.ing) };
  const moT = mo.t1 + mo.t2 + mo.p + mo.ing;
  const pie = dev.pieces.reduce((s, p) => s + num(p.prix), 0);
  const forfs = taux.forf.filter(f => dev.fon[f.id]);
  const fo = forfs.reduce((s, f) => s + num(f.p), 0);
  let nb = 0;
  const bl = dev.bos.map(b => { const r = prixBosse(b, taux); nb += r.q; return { ...b, ...r }; });
  const dspBrut = bl.reduce((s, b) => s + b.tot, 0);
  const degP = nb >= 5 ? num(taux.dsp.d5) : nb >= 2 ? num(taux.dsp.d2) : 0;
  const deg = dspBrut * degP / 100;
  const drT = num(dev.dr) * num(taux.t1);
  const dsp = dspBrut - deg + drT;
  const sous = moT + pie + fo + dsp;
  const rem = sous * num(dev.rem) / 100;
  const ht = sous - rem;
  const tva = ht * num(taux.tva) / 100;
  return { h, mo, moT, lignes, pie, forfs, fo, bl, nb, dspBrut, degP, deg, drT, dsp, sous, rem, ht, tva, ttc: ht + tva, dos };
}

export const eur = n => (Math.round(n * 100) / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
export const heures = n => (Math.round(n * 100) / 100).toLocaleString('fr-FR') + ' h';
