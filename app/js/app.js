// App Devis – interface. Rendu par chaînes HTML + délégation d'événements.
import { DEFAUTS, DOS_LIB, ELEMENTS, EL, OPS, OPS_COURT, NIV, TAILLES, TAILLES_DIM, EMPL, STATUTS, CATS, CATS_COURT, PIECES_LIB } from './donnees.js';
import { calcul, num, eur, heures, heuresProposees, dosageLigne, montantLigne, prixPiece, comparerEchange } from './calcul.js';
import * as db from './stockage.js';
import { encoder, decoder, P_DEVIS, P_SAUV, P_REGL } from './echange.js';
import { silhouetteSVG } from './silhouette.js';

const VERSION = self.APP_VERSION || '?';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const nb = n => (Math.round(num(n) * 100) / 100).toLocaleString('fr-FR');

const LOGO = `<svg viewBox="300 300 1400 1400" fill="#fff" aria-hidden="true"><rect x="335" y="335" width="1330" height="1330" fill="none" stroke="#fff" stroke-width="70"/><polyline fill="none" stroke="#fff" stroke-width="36" points="920.79 1028.27 961.38 1028.27 973.74 1012.7 991.29 1019.5 1034.48 967.44 1077.67 1019.5 1095.22 1012.7 1107.58 1028.27 1148.16 1028.27"/><polygon points="1302.21 1155.37 1547.94 1155.37 1547.94 1305.82 988.59 1305.82 1122.9 1108.22 1334.19 1108.22 1302.21 1155.37"/><polygon points="711.04 949.77 525.01 949.77 404.51 673.78 601.69 673.78 711.04 949.77"/><polygon points="588.62 1104.32 895.11 1104.32 803.54 1310.07 678.43 1310.07 588.62 1104.32"/><polygon points="1565.45 673.78 1565.45 769.13 1442.92 949.77 1231.82 949.77 1317.42 823.81 1023.88 823.81 967.8 949.77 780.61 949.77 893.08 673.78 1565.45 673.78"/><polygon points="639.54 1046.07 565.65 1046.07 551.36 1010.47 639.54 1010.47"/><rect x="690.69" y="1010.47" width="75.89" height="35.6"/><rect x="817.73" y="1010.47" width="73.89" height="35.6"/><rect x="1177.33" y="1010.47" width="73.89" height="35.6"/><polygon points="1302.37 1046.07 1363.26 1046.07 1393.54 1010.47 1302.37 1010.47"/></svg>`;

const ICO_MENU = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M4 6.5h16M4 12h16M4 17.5h16"/></svg>';
const ICO_RETOUR = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H5M11 5.5 4.5 12l6.5 6.5"/></svg>';
// ---------- État ----------
let cfg = null;          // taux et tarifs de l'appareil
let appareil = null;     // { init, compteurs: {annee: n} }
let liste = [];          // tous les devis
let dev = null;          // devis ouvert
const E = { ecran: 'accueil', onglet: 'car', ouvertes: new Set(), recherche: '', filtre: '' };

function nouveauDevisVide() {
  const an = new Date().getFullYear();
  const n = (appareil.compteurs[an] || 0) + 1;
  appareil.compteurs[an] = n;
  db.ecrireReglage('appareil', appareil);
  return {
    id: uid(), num: `${an}-${String(n).padStart(3, '0')}-${appareil.init}`, cree: Date.now(), modif: Date.now(),
    statut: 'brouillon', cli: '', tel: '', veh: '', imm: '', rem: 0, cat: appareil.cat || 'comp',
    lines: [], pieces: [], fon: {}, bos: [], dr: 0, ok: { pe: true, pli: true, acc: true }, taux: clone(cfg),
  };
}
function normaliser(d) {
  const b = { statut: 'brouillon', cli: '', tel: '', veh: '', imm: '', rem: 0, lines: [], pieces: [], fon: {}, bos: [], dr: 0, ok: { pe: true, pli: true, acc: true } };
  d = Object.assign(b, d);
  if (!CATS[d.cat]) d.cat = 'comp';
  d.taux = fusionTaux(d.taux || cfg);
  d.lines.forEach(l => { if (!l.uid) l.uid = uid(); });
  d.bos.forEach(x => { if (!x.uid) x.uid = uid(); });
  return d;
}
function fusionTaux(t) {
  const r = Object.assign(clone(DEFAUTS), clone(t || {}));
  r.dsp = Object.assign({}, DEFAUTS.dsp, (t && t.dsp) || {});
  r.dos = Object.assign(clone(DEFAUTS.dos), (t && t.dos) || {});
  if (!Array.isArray(r.forf)) r.forf = clone(DEFAUTS.forf);
  // Prix des pièces : une valeur vide ou 0 reprend la valeur de référence de l'appli
  r.prix = {};
  for (const k in DEFAUTS.prix) {
    r.prix[k] = {};
    for (const c in CATS) { const v = num(t?.prix?.[k]?.[c]); r.prix[k][c] = v > 0 ? v : DEFAUTS.prix[k][c]; }
  }
  if (!(num(r.seuil) > 0)) r.seuil = DEFAUTS.seuil;
  return r;
}

// ---------- Sauvegarde automatique ----------
let minuteur = null;
function sauver() {
  if (!dev) return;
  dev.modif = Date.now();
  clearTimeout(minuteur);
  minuteur = setTimeout(ecrireMaintenant, 250);
}
function ecrireMaintenant() {
  clearTimeout(minuteur); minuteur = null;
  if (!dev) return Promise.resolve();
  const i = liste.findIndex(x => x.id === dev.id);
  if (i >= 0) liste[i] = dev; else liste.push(dev);
  return db.ecrireDevis(dev).catch(() => toast("Enregistrement impossible sur ce téléphone."));
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && minuteur) ecrireMaintenant(); });
window.addEventListener('pagehide', () => { if (minuteur) ecrireMaintenant(); });

// ---------- Messages ----------
let toastT = null;
function toast(msg, action) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast' + (action ? ' action' : ''); t.setAttribute('role', 'status');
  t.innerHTML = esc(msg) + (action ? ` <button class="btn second" style="min-height:40px;color:inherit;border-color:currentColor" data-act="toast-action">${esc(action.label)}</button>` : '');
  if (action) t._action = action.fn;
  document.body.appendChild(t);
  clearTimeout(toastT); toastT = setTimeout(() => { t.classList.add('part'); setTimeout(() => t.remove(), 350); }, action ? 6000 : 2200);
}

// ---------- Feuilles (fenêtres du bas) ----------
let feuilleFermer = null;
function feuille(html, auFermer) {
  fermerFeuille(); document.querySelector('.toast')?.remove();
  const v = document.createElement('div'); v.className = 'voile'; v.id = 'voile';
  v.innerHTML = `<div class="feuille" role="dialog" aria-modal="true">${html}</div>`;
  v.addEventListener('click', e => { if (e.target === v) fermerFeuille(); });
  document.body.appendChild(v);
  feuilleFermer = auFermer || null;
  return v.firstElementChild;
}
function fermerFeuille() {
  const v = $('#voile'); if (!v) return;
  v.id = ''; v.classList.add('sortie'); setTimeout(() => v.remove(), calme() ? 0 : 320);
  const f = feuilleFermer; feuilleFermer = null; f && f();
}
function confirmer(titre, texte, libOk, fn, danger = true) {
  feuille(`<h3>${esc(titre)}</h3><p>${esc(texte)}</p><div class="actions">
    <button class="btn ${danger ? 'danger' : ''} plein" data-act="conf-ok">${esc(libOk)}</button>
    <button class="btn second plein" data-act="fermer">Annuler</button></div>`);
  confirmerFn = fn;
}
let confirmerFn = null;

// ---------- Copier / partager ----------
async function copier(texte) {
  try { await navigator.clipboard.writeText(texte); return true; } catch (e) { /* repli */ }
  try {
    const t = document.createElement('textarea'); t.value = texte; t.setAttribute('readonly', '');
    t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(t);
    t.select(); t.setSelectionRange(0, texte.length); const ok = document.execCommand('copy'); t.remove(); return ok;
  } catch (e) { return false; }
}
async function partager(titre, texte) {
  if (navigator.share) { try { await navigator.share({ title: titre, text: texte }); return 'ok'; } catch (e) { if (e.name === 'AbortError') return 'annule'; } }
  return (await copier(texte)) ? 'copie' : 'echec';
}

// ---------- Rendu général ----------
function render() {
  const y = window.scrollY;
  const a = $('#app');
  if (E.ecran === 'bienvenue') a.innerHTML = vBienvenue();
  else if (E.ecran === 'accueil') a.innerHTML = vAccueil();
  else a.innerHTML = vDevis();
  if (E.ecran === 'devis') window.scrollTo(0, y);
  E.animCarte = E.animZone = E.animNouvelle = null;
  animerTotal();
}

// ---------- Animations ----------
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Changement d'écran ou d'onglet : fondu enchaîné (View Transitions quand le navigateur sait le faire)
function transition(fn) {
  if (document.startViewTransition && !calme()) document.startViewTransition(fn); else fn();
}
// Le total glisse vers sa nouvelle valeur au lieu de sauter
let totalAffiche = null, totalAnim = 0;
function animerTotal() {
  const el = $('#b-ttc'); if (!el || !dev) { totalAffiche = null; return; }
  const cible = calcul(dev).ttc;
  if (totalAffiche === null || calme() || Math.abs(cible - totalAffiche) < 0.005) { totalAffiche = cible; el.textContent = eur(cible); el.classList.remove('anime'); return; }
  const depart = totalAffiche, t0 = performance.now(), duree = 550, id = ++totalAnim;
  el.classList.add('anime');
  const pas = t => {
    if (id !== totalAnim) return;
    const k = Math.min(1, (t - t0) / duree), e = 1 - Math.pow(1 - k, 3);
    const v = depart + (cible - depart) * e; el.textContent = eur(k < 1 ? v : cible);
    if (k < 1) requestAnimationFrame(pas); else { totalAffiche = cible; el.classList.remove('anime'); }
  };
  requestAnimationFrame(pas);
}

function entete(petit, titre, gauche = '', droite = '') {
  return `<header class="entete grain${petit === 'Garage Villagomez' ? ' marque' : ''}">${LOGO.replace('<svg', '<svg class="filigrane"')}
    ${gauche}<div class="txt"><small>${esc(petit)}</small><b>${esc(titre)}</b></div>${droite}</header>`;
}

// ---------- Premier lancement ----------
function vBienvenue() {
  return entete('Garage Villagomez', 'CarDevis', `<span class="logo">${LOGO}</span>`) + `<main class="bienvenue">
  <h2 class="titre">Premier lancement</h2>
  <p>Tape tes initiales (2 ou 3 lettres). Elles finissent chaque numéro de devis, pour ne pas mélanger les devis de chaque téléphone.</p>
  <label class="champ"><span>Mes initiales</span><input id="init" maxlength="3" autocapitalize="characters" autocomplete="off" placeholder="ex. CV" style="text-transform:uppercase;font-size:26px;font-weight:600"></label>
  <div class="actions"><button class="btn plein" data-act="commencer">Commencer</button></div>
  <p class="note">Tes devis restent sur ce téléphone. Rien n'est envoyé sur internet.</p></main>`;
}

// ---------- Accueil ----------
function vAccueil() {
  const q = E.recherche.trim().toLowerCase();
  const tri = [...liste].sort((a, b) => (b.modif || 0) - (a.modif || 0))
    .filter(d => !E.filtre || (d.statut || 'brouillon') === E.filtre)
    .filter(d => !q || [d.cli, d.imm, d.veh, d.num].join(' ').toLowerCase().replace(/[\s-]/g, '').includes(q.replace(/[\s-]/g, '')));
  const items = tri.map(d => {
    const c = calcul(normaliser(clone(d)));
    return `<div class="item"><button class="ouvrir" data-act="ouvrir" data-id="${d.id}">
      <span class="l1"><span class="num">${esc(d.num)}</span><span class="ttc">${eur(c.ttc)}</span></span>
      <span class="cli">${esc(d.cli) || '<i style="color:var(--texte-2);font-style:normal">Sans nom</i>'}</span>
      <span class="veh">${esc([d.veh, d.imm].filter(Boolean).join(' · ')) || resumeDevis(d)}</span>
      <span class="statut ${d.statut}">${STATUTS[d.statut] || 'Brouillon'}</span></button>
      <button class="plus" data-act="item-menu" data-id="${d.id}" aria-label="Actions sur ce devis">⋯</button></div>`;
  }).join('');
  return entete('Garage Villagomez', 'Mes devis', `<span class="logo">${LOGO}</span>`,
    `<button class="ico" data-act="menu" aria-label="Menu">${ICO_MENU}</button>`) + `<main>
    ${liste.length ? tableauBord() : accueilVide()}
    ${liste.length ? `<label class="recherche"><span aria-hidden="true">⌕</span><input id="recherche" type="search" placeholder="Chercher client ou immat" value="${esc(E.recherche)}" autocomplete="off"></label>` : ''}
    ${items || (liste.length ? `<p class="vide">Aucun devis ${E.filtre ? 'dans « ' + STATUTS[E.filtre] + ' »' : 'ne correspond'}.</p>` : '')}
  </main>
  <div class="barre grain"><div class="tot"><small>${liste.length} devis</small><span class="ht">sur ce téléphone</span></div>
    <button class="btn-beige" data-act="nouveau">Nouveau devis <i>+</i></button></div>`;
}
// Haut de l'accueil : compteurs par statut (touchables pour filtrer) et chiffres du mois
function tableauBord() {
  const n = k => liste.filter(d => (d.statut || 'brouillon') === k).length;
  const now = new Date(), mois = d => { const x = new Date(d.cree || d.modif || 0); return x.getMonth() === now.getMonth() && x.getFullYear() === now.getFullYear(); };
  const duMois = liste.filter(mois);
  const accepte = duMois.filter(d => d.statut === 'accepte').reduce((s, d) => s + calcul(normaliser(clone(d))).ttc, 0);
  const nomMois = now.toLocaleDateString('fr-FR', { month: 'long' });
  return `<div class="bord">${Object.entries(STATUTS).map(([k, l]) => `<button class="tuile ${k}${n(k) ? '' : ' zero'}" data-act="filtre" data-v="${k}" aria-pressed="${E.filtre === k}"><b>${n(k)}</b><span>${l}${n(k) > 1 ? 's' : ''}</span></button>`).join('')}</div>
    <p class="mois">En ${nomMois} : <b>${duMois.length} devis</b>${accepte ? ` · <b>${eur(accepte)}</b> acceptés` : ''}${E.filtre ? ` · <button class="lien" data-act="filtre" data-v="">voir tout</button>` : ''}</p>`;
}
function accueilVide() {
  return `<div class="premier">
    <h2>Ton premier devis</h2>
    <ol><li><b>Nouveau devis</b>, en bas</li><li>Touche les <b>éléments abîmés</b> sur la voiture</li><li>Règle l'opération et le dégât</li><li><b>Envoyer au client</b>, dans l'onglet Devis</li></ol>
    <p>Pense à mettre tes taux une fois : onglet Devis › Réglages. Ou reçois ceux d'un autre téléphone : Menu ☰ › Importer.</p></div>`;
}
function resumeDevis(d) {
  const p = [];
  if (d.lines?.length) p.push(d.lines.map(l => EL[l.el]?.l).filter(Boolean).join(', '));
  if (d.bos?.length) p.push('DSP');
  return esc(p.join(' + ')) || 'Vide';
}

// ---------- Écran devis ----------
function vDevis() {
  const c = calcul(dev);
  const vues = { car: vCarrosserie, dsp: vDSP, dev: vOngletDevis };
  return entete(dev.num, dev.cli || 'Nouveau devis', `<button class="ico" data-act="retour" aria-label="Retour à la liste">${ICO_RETOUR}</button>`) +
    `<nav class="onglets"><div class="seg" role="tablist">
      ${[['car', 'Carrosserie'], ['dsp', 'DSP'], ['dev', 'Devis']].map(([k, l]) => `<button role="tab" aria-selected="${E.onglet === k}" data-act="onglet" data-v="${k}">${l}</button>`).join('')}
    </div></nav><main id="vue">${vues[E.onglet](c)}</main>
    <div class="barre grain"><div class="tot"><small>Total TTC</small><strong id="b-ttc">${eur(c.ttc)}</strong><span class="ht" id="b-ht">HT ${eur(c.ht)}</span></div>
    ${E.onglet === 'dev' ? '<button class="btn-beige" data-act="partager-recap">Envoyer <i>↗</i></button>' : '<button class="btn-beige" data-act="voir-devis">Devis <i>→</i></button>'}</div>`;
}

const pil = (act, v, on, txt, extra = '') => `<button class="pil" aria-pressed="${!!on}" data-act="${act}" data-v="${v}" ${extra}>${txt}</button>`;
const stepper = (act, k, val, ref, unite = 'h') => `<span class="stepper">
  <button data-act="${act}" data-k="${k}" data-d="-1" ${ref} aria-label="Moins">−</button>
  <button class="val" data-act="saisir" data-k="${k}" data-cible="${act}" ${ref} aria-label="Saisir la valeur">${nb(val)}${unite ? ' ' + unite : ''}</button>
  <button data-act="${act}" data-k="${k}" data-d="1" ${ref} aria-label="Plus">+</button></span>`;

function vCarrosserie(c) {
  const choisis = new Set(dev.lines.map(l => l.el));
  let h = `<button class="inter carte-cat" data-act="choisir-cat"><span class="t">Véhicule : <b>${CATS[dev.cat]}</b><small>Sert au prix moyen des pièces</small></span><span aria-hidden="true" style="font-size:22px">›</span></button>
  <div class="silhouette"><p class="aide">Touche les éléments abîmés.</p>${silhouetteSVG(choisis, E.animZone)}</div>`;
  h += `<h2 class="titre">Éléments (${dev.lines.length})</h2>`;
  if (!dev.lines.length) h += `<p class="note">Aucun élément. Touche une zone de la voiture, ou choisis dans la liste ci-dessous.</p>`;
  h += c.lignes.map(l => carteLigne(l)).join('');
  h += `<details class="repli liste-el" id="liste-el"${E.listeOuverte ? ' open' : ''}><summary>Choisir dans une liste</summary><div class="dedans"><div class="pilules">${ELEMENTS.map(e => pil('zone', e.id, choisis.has(e.id), esc(e.court))).join('')}</div></div></details>`;
  h += `<h2 class="titre">Pièces</h2>` + dev.pieces.map((p, i) => `<div class="carte"><div class="ligne-piece">
    <label class="champ"><span>Pièce</span><input data-champ="pieces.${i}.lib" value="${esc(p.lib)}" placeholder="ex. Agrafe de pare-chocs"></label>
    <label class="champ"><span>Prix HT €</span><input data-champ="pieces.${i}.prix" inputmode="decimal" value="${esc(p.prix)}" placeholder="0"></label>
    <button class="suppr" data-act="suppr-piece" data-i="${i}" aria-label="Supprimer la pièce">×</button></div></div>`).join('') +
    `<button class="ajout" data-act="ajout-piece">+ Ajouter une pièce</button>`;
  h += `<h2 class="titre">Forfaits</h2><div class="carte">` + dev.taux.forf.map(f => `<button class="inter" role="switch" aria-checked="${!!dev.fon[f.id]}" data-act="forfait" data-v="${f.id}">
    <span class="t">${esc(f.l)} <b>${eur(num(f.p))}</b></span><span class="bascule"></span></button>`).join('') + `</div>`;
  return h;
}

function carteLigne(l) {
  const el = EL[l.el] || { l: l.el };
  const ouverte = E.ouvertes.has(l.uid);
  const ref = `data-u="${l.uid}"`;
  const cmp = comparerEchange(l, dev.taux, dev.cat);
  const resume = `${OPS_COURT[l.op]}${l.op === 'rep' ? ' · ' + NIV[l.niv].toLowerCase() : ''} · ${heures(num(l.t1) + num(l.t2) + num(l.p))}${cmp?.conseil ? ' · ⚠ échange conseillé' : ''}`;
  let h = `<div class="carte${E.animNouvelle === l.uid ? ' nouvelle' : ''}" id="c-${l.uid}"><div class="carte-tete">
    <button class="nom" data-act="carte" ${ref} aria-expanded="${ouverte}">${esc(el.l)}<span>${esc(resume)} ${ouverte ? '▴' : '▾'}</span></button>
    <span class="prix" data-mt="${l.uid}">${eur(l.mt)}</span>
    <button class="suppr" data-act="suppr-ligne" ${ref} aria-label="Retirer ${esc(el.l)}">×</button></div>`;
  if (!ouverte) return h + '</div>';
  h += `<div class="corps${E.animCarte === l.uid ? ' anim' : ''}">`;
  const OPS_PIL = { rep: 'Réparation<small>+ peinture</small>', ech: 'Échange<small>+ peinture</small>', pei: 'Peinture<small>seule</small>' };
  h += `<span class="lib">Opération</span><div class="pilules egal">${Object.entries(OPS_PIL).map(([k, t]) => pil('op', k, l.op === k, t, ref)).join('')}</div>`;
  if (l.op === 'rep') h += `<span class="lib">Dégât</span><div class="pilules egal">${Object.entries(NIV).map(([k, t]) => pil('niv', k, l.niv === k, t, ref)).join('')}</div>`;
  if (cmp) h += cmp.conseil
    ? `<div class="alerte conseil" role="status"><b>⚠ Échange conseillé</b> : réparer prendra plus de temps pour un prix proche.<br>Réparer : <b>${eur(cmp.rep)}</b> · Changer : <b>${eur(cmp.ech)}</b> (pièce ${eur(cmp.piece)} comprise, prix moyen ${CATS[dev.cat].toLowerCase()}).<button class="btn" data-act="passer-ech" ${ref}>Passer en échange</button></div>`
    : `<p class="note comparer">Pour comparer : changer coûterait ${eur(cmp.ech)} (pièce ${eur(cmp.piece)} comprise, prix moyen ${CATS[dev.cat].toLowerCase()}).</p>`;
  h += `<span class="lib">Heures <small>· touche le chiffre pour le taper</small></span>
    <div class="pas"><span class="nomh">T1<small>dépose / repose</small></span>${stepper('pas', 't1', l.t1, ref)}</div>
    <div class="pas"><span class="nomh">T2<small>tôlerie</small></span>${stepper('pas', 't2', l.t2, ref)}</div>
    <div class="pas"><span class="nomh">Peinture<small>+ ingrédients</small></span>${stepper('pas', 'p', l.p, ref)}</div>`;
  const g = l.dos;
  h += `<div class="dosage">Peinture indicative : apprêt <b>${g.a} g</b> · base <b>${g.b} g</b> · vernis <b>${g.v} g</b>${g.pr ? ` · primaire plastique <b>${g.pr} g</b>` : ''}</div>
    <div class="pilules" style="margin-top:10px">
      <button class="pil opt" aria-pressed="${!!l.peuCouv}" data-act="opt" data-v="peuCouv" ${ref}>Teinte peu couvrante</button>
      <button class="pil opt" aria-pressed="${!!l.raccord}" data-act="opt" data-v="raccord" ${ref}>Raccord élément voisin</button></div></div></div>`;
  return h;
}

const EMPL_PIL = { libre: 'Zone<small>dégagée</small>', bord: 'Bord<small>ou renfort</small>', ligne: 'Ligne<small>de caractère</small>' };
function vDSP(c) {
  const o = dev.ok, mauvais = !o.pe || !o.pli || !o.acc;
  const sw = (k, t, s) => `<button class="inter" role="switch" aria-checked="${!!o[k]}" data-act="ok" data-v="${k}"><span class="t">${t}${s ? `<small>${s}</small>` : ''}</span><span class="bascule"></span></button>`;
  let h = `<h2 class="titre">Faisabilité</h2><div class="carte">${sw('pe', 'Peinture intacte', 'ni fissurée, ni écaillée')}${sw('pli', 'Pas de pli marqué')}${sw('acc', 'Accès possible', "par l'arrière ou traction à la colle")}</div>`;
  if (mauvais) h += `<div class="alerte" role="alert"><b>Débosselage déconseillé :</b> chiffre une réparation classique.<button class="btn" data-act="onglet" data-v="car">Aller à Carrosserie</button></div>`;
  h += `<h2 class="titre">Bosses (${c.nb})</h2>`;
  h += c.bl.map((b, i) => {
    const ref = `data-i="${i}"`;
    return `<div class="carte"><div class="carte-tete"><span class="nom">Bosse${b.q > 1 ? 's' : ''} ${TAILLES[b.t].toLowerCase()}${b.q > 1 ? 's' : ''}<span>${b.el ? esc(EL[b.el]?.l) : 'Élément non précisé'}</span></span>
      <span class="prix" data-bp="${i}">${eur(b.tot)}</span><button class="suppr" data-act="suppr-bosse" ${ref} aria-label="Supprimer cette ligne de bosses">×</button></div>
      <span class="lib">Taille</span><div class="pilules egal deux">${Object.entries(TAILLES).map(([k, t]) => pil('b-t', k, b.t === k, `${t}<small>${TAILLES_DIM[k]}</small>`, ref)).join('')}</div>
      <span class="lib">Emplacement</span><div class="pilules egal">${Object.entries(EMPL_PIL).map(([k, t]) => pil('b-e', k, b.e === k, t, ref)).join('')}</div>
      <div class="pas" style="margin-top:10px"><span class="nomh">Nombre</span>${stepper('b-q', 'q', b.q, ref, '')}</div>
      <button class="inter" role="switch" aria-checked="${!!b.alu}" data-act="b-alu" ${ref}><span class="t">Panneau aluminium<small>+${nb(dev.taux.dsp.alu)} %</small></span><span class="bascule"></span></button>
      <button class="inter" data-act="b-el" ${ref}><span class="t">Élément concerné<small>${b.el ? esc(EL[b.el]?.l) : 'Facultatif – toucher pour choisir'}</small></span><span aria-hidden="true" style="font-size:22px">›</span></button></div>`;
  }).join('');
  h += `<button class="ajout" data-act="ajout-bosse">+ Ajouter des bosses</button>`;
  if (c.degP) h += `<p class="note">Dégressif appliqué : −${nb(c.degP)} % (${c.nb} bosses) soit −${eur(c.deg)}.</p>`;
  h += `<h2 class="titre">Démontage</h2><div class="carte"><div class="pas"><span class="nomh">Dépose / repose garnitures<small>au taux T1 (${eur(num(dev.taux.t1))}/h)</small></span>${stepper('dr', 'dr', dev.dr, '')}</div></div>`;
  return h;
}

function vOngletDevis(c) {
  const t = dev.taux;
  const diff = JSON.stringify(t) !== JSON.stringify(cfg);
  const ch = (k, lab, v, mode = 'decimal') => `<label class="champ"><span>${lab}</span><input data-taux="${k}" inputmode="${mode}" value="${esc(v)}"></label>`;
  let h = `<h2 class="titre">Client</h2><div class="carte pile">
    <label class="champ"><span>Nom</span><input data-champ="cli" value="${esc(dev.cli)}" autocomplete="off" autocapitalize="words"></label>
    <label class="champ"><span>Téléphone</span><input data-champ="tel" type="tel" inputmode="tel" value="${esc(dev.tel)}" autocomplete="off"></label>
    <div class="grille2"><label class="champ"><span>Véhicule</span><input data-champ="veh" value="${esc(dev.veh)}" autocomplete="off"></label>
    <label class="champ"><span>Immat</span><input data-champ="imm" value="${esc(dev.imm)}" autocapitalize="characters" autocomplete="off"></label></div>
    <label class="champ"><span>Remise commerciale %</span><input data-champ="rem" inputmode="decimal" value="${esc(dev.rem || '')}" placeholder="0"></label></div>
    <div class="actions"><button class="btn plein" data-act="partager-recap">Envoyer au client</button>
    <button class="btn second plein" data-act="copier-recap">Copier le récap</button></div>
    <h2 class="titre">Récapitulatif</h2><div class="recap" id="recap">${recapHTML(c)}</div>
    <p class="note">À ressaisir dans GTA Pro pour le devis officiel.</p>
    <h2 class="titre">Statut</h2><div class="pilules egal deux">${Object.entries(STATUTS).map(([k, l]) => pil('statut', k, dev.statut === k, l)).join('')}</div>
    <h2 class="titre">Autres actions</h2><div class="actions"><button class="btn second plein" data-act="exporter">Envoyer à un autre téléphone</button></div>`;
  h += `<h2 class="titre">Réglages</h2><details class="repli" id="taux"${E.tauxOuvert ? ' open' : ''}><summary>Taux et tarifs <small>${eur(num(t.t1))}/h…</small></summary><div class="dedans">
    ${diff ? `<div class="alerte" style="border-color:var(--bordure)">Ce devis garde ses propres taux (importé ou fait avant un changement). Modifier un taux ici applique tous les taux de ce téléphone.<button class="btn second" data-act="appliquer-taux">Appliquer les taux du téléphone</button></div>` : ''}
    <span class="lib">Taux horaires (€/h)</span><div class="grille2">${ch('t1', 'T1 dépose', t.t1)}${ch('t2', 'T2 tôlerie', t.t2)}${ch('pt', 'Peinture', t.pt)}${ch('ing', 'Ingrédients (€/h peint.)', t.ing)}${ch('tva', 'TVA %', t.tva)}</div>
    <span class="lib">Forfaits</span><div class="pile">${t.forf.map((f, i) => `<div class="ligne-piece"><label class="champ"><span>Libellé</span><input data-taux="forf.${i}.l" value="${esc(f.l)}"></label><label class="champ"><span>Prix HT €</span><input data-taux="forf.${i}.p" inputmode="decimal" value="${esc(f.p)}"></label></div>`).join('')}</div>
    <span class="lib">DSP : prix par bosse (€)</span><div class="grille2">${ch('dsp.s', 'Petite', t.dsp.s)}${ch('dsp.m', 'Moyenne', t.dsp.m)}${ch('dsp.l', 'Grande', t.dsp.l)}${ch('dsp.xl', 'Très grande', t.dsp.xl)}</div>
    <span class="lib">DSP : majorations et dégressif (%)</span><div class="grille2">${ch('dsp.bord', 'Bord / renfort +', t.dsp.bord)}${ch('dsp.ligne', 'Ligne caract. +', t.dsp.ligne)}${ch('dsp.alu', 'Aluminium +', t.dsp.alu)}${ch('dsp.d2', 'Dès 2 bosses −', t.dsp.d2)}${ch('dsp.d5', 'Dès 5 bosses −', t.dsp.d5)}</div>
    <span class="lib">Dosages peinture (g)</span><table class="tab-dos"><tr><th>Élément</th><th>Apprêt</th><th>Base</th><th>Vernis</th></tr>
    ${Object.keys(DOS_LIB).map(k => `<tr><td>${DOS_LIB[k]}</td>${[0, 1, 2].map(j => `<td><input data-taux="dos.${k}.${j}" inputmode="numeric" value="${esc(t.dos[k][j])}" aria-label="${DOS_LIB[k]} ${['apprêt', 'base', 'vernis'][j]}"></td>`).join('')}</tr>`).join('')}</table>
    <span class="lib">Prix moyens des pièces (€ HT, pièce nue)</span><table class="tab-dos tab-prix"><tr><th>Pièce</th>${Object.values(CATS_COURT).map(c => `<th>${c}</th>`).join('')}</tr>
    ${Object.keys(PIECES_LIB).map(k => `<tr><td>${PIECES_LIB[k]}</td>${Object.keys(CATS).map(c => `<td><input data-taux="prix.${k}.${c}" inputmode="numeric" value="${num(t.prix[k][c]) || ''}" placeholder="–" aria-label="${PIECES_LIB[k]} ${CATS[c]}"></td>`).join('')}</tr>`).join('')}</table>
    <div style="margin-top:10px">${ch('seuil', 'Conseil d\'échange dès (% du prix de l\'échange)', t.seuil)}</div>
    <div class="actions"><button class="btn second plein" data-act="partager-reglages">Partager ces réglages</button>
    <button class="btn second plein" data-act="taux-defaut">Valeurs par défaut</button></div>
    <p class="note">Ces taux sont enregistrés sur ce téléphone et servent aux nouveaux devis.</p></div></details>`;
  return h;
}


// ---------- Récapitulatif ----------
const rl = (a, b, cl = '') => `<div class="rl ${cl}"><span>${a}</span><span>${b}</span></div>`;
function recapHTML(c) {
  const t = dev.taux; let h = '';
  if (dev.cli || dev.veh || dev.imm) h += `<h3>Client</h3><div>${esc([dev.cli, dev.veh, dev.imm].filter(Boolean).join(' · '))}</div>`;
  if (c.lignes.length) {
    h += `<h3>Carrosserie</h3>` + c.lignes.map(l => rl(esc(EL[l.el]?.l) + ' – ' + OPS_COURT[l.op].toLowerCase() + (l.op === 'rep' ? ' ' + NIV[l.niv].toLowerCase() : ''), eur(l.mt))).join('');
    if (c.h.t1) h += rl(`T1 ${heures(c.h.t1)} × ${eur(num(t.t1))}`, eur(c.mo.t1), 'sous');
    if (c.h.t2) h += rl(`T2 ${heures(c.h.t2)} × ${eur(num(t.t2))}`, eur(c.mo.t2), 'sous');
    if (c.h.p) h += rl(`Peinture ${heures(c.h.p)} × ${eur(num(t.pt))}`, eur(c.mo.p), 'sous') + rl(`Ingrédients ${heures(c.h.p)} × ${eur(num(t.ing))}`, eur(c.mo.ing), 'sous');
  }
  if (dev.pieces.length) h += `<h3>Pièces</h3>` + dev.pieces.map(p => rl(esc(p.lib || 'Pièce'), eur(num(p.prix)))).join('');
  if (c.forfs.length) h += `<h3>Forfaits</h3>` + c.forfs.map(f => rl(esc(f.l), eur(num(f.p)))).join('');
  if (c.bl.length || c.drT) {
    h += `<h3>Débosselage sans peinture</h3>` + c.bl.map(b => rl(`${b.q} × ${TAILLES[b.t].toLowerCase()}, ${EMPL[b.e].toLowerCase()}${b.alu ? ', alu' : ''}${b.el ? ' (' + esc(EL[b.el]?.l) + ')' : ''}`, eur(b.tot))).join('');
    if (c.deg) h += rl(`Dégressif −${nb(c.degP)} %`, '−' + eur(c.deg));
    if (c.drT) h += rl(`Dépose/repose garnitures ${heures(num(dev.dr))}`, eur(c.drT));
  }
  if (c.dos.a + c.dos.b + c.dos.v) h += `<h3>Peinture à préparer (indicatif)</h3>` + rl('Apprêt', c.dos.a + ' g', 'sous') + rl('Base', c.dos.b + ' g', 'sous') + rl('Vernis', c.dos.v + ' g', 'sous') + (c.dos.pr ? rl('Primaire plastique', c.dos.pr + ' g', 'sous') : '');
  if (!h) h = '<p class="note" style="margin:0">Rien à chiffrer pour l\'instant.</p>';
  if (c.rem) h += rl(`Remise ${nb(dev.rem)} %`, '−' + eur(c.rem), 'tot');
  h += rl('Total HT', eur(c.ht), c.rem ? '' : 'tot') + rl(`TVA ${nb(t.tva)} %`, eur(c.tva)) + rl('Total TTC', eur(c.ttc), 'ttc');
  return h;
}
function recapTexte() {
  const c = calcul(dev), t = dev.taux, L = [];
  L.push(`DEVIS ESTIMATIF ${dev.num} – ${new Date().toLocaleDateString('fr-FR')}`);
  if (dev.cli) L.push('Client : ' + dev.cli); if (dev.tel) L.push('Tél : ' + dev.tel);
  if (dev.veh) L.push('Véhicule : ' + dev.veh); if (dev.imm) L.push('Immat : ' + dev.imm);
  if (c.lignes.length) {
    L.push('', 'CARROSSERIE');
    c.lignes.forEach(l => L.push(`- ${EL[l.el]?.l} : ${OPS[l.op]}${l.op === 'rep' ? ' (dégât ' + NIV[l.niv].toLowerCase() + ')' : ''} – T1 ${nb(l.t1)} h, T2 ${nb(l.t2)} h, peinture ${nb(l.p)} h : ${eur(l.mt)}`));
    if (c.h.t1) L.push(`T1 ${heures(c.h.t1)} × ${eur(num(t.t1))} = ${eur(c.mo.t1)}`);
    if (c.h.t2) L.push(`T2 ${heures(c.h.t2)} × ${eur(num(t.t2))} = ${eur(c.mo.t2)}`);
    if (c.h.p) { L.push(`Peinture ${heures(c.h.p)} × ${eur(num(t.pt))} = ${eur(c.mo.p)}`); L.push(`Ingrédients ${heures(c.h.p)} × ${eur(num(t.ing))} = ${eur(c.mo.ing)}`); }
  }
  if (dev.pieces.length) { L.push('', 'PIÈCES'); dev.pieces.forEach(p => L.push(`- ${p.lib || 'Pièce'} : ${eur(num(p.prix))}`)); }
  if (c.forfs.length) { L.push('', 'FORFAITS'); c.forfs.forEach(f => L.push(`- ${f.l} : ${eur(num(f.p))}`)); }
  if (c.bl.length || c.drT) {
    L.push('', 'DÉBOSSELAGE SANS PEINTURE');
    c.bl.forEach(b => L.push(`- ${b.q} × ${TAILLES[b.t].toLowerCase()} (${TAILLES_DIM[b.t]}), ${EMPL[b.e].toLowerCase()}${b.alu ? ', alu' : ''}${b.el ? ', ' + EL[b.el]?.l : ''} : ${eur(b.tot)}`));
    if (c.deg) L.push(`Dégressif −${nb(c.degP)} % : −${eur(c.deg)}`);
    if (c.drT) L.push(`Dépose/repose garnitures ${heures(num(dev.dr))} : ${eur(c.drT)}`);
  }
  if (c.dos.a + c.dos.b + c.dos.v) L.push('', `PEINTURE À PRÉPARER (indicatif) : apprêt ${c.dos.a} g, base ${c.dos.b} g, vernis ${c.dos.v} g${c.dos.pr ? `, primaire ${c.dos.pr} g` : ''}`);
  L.push('');
  if (c.rem) L.push(`Remise ${nb(dev.rem)} % : −${eur(c.rem)}`);
  L.push(`TOTAL HT : ${eur(c.ht)}`, `TVA ${nb(t.tva)} % : ${eur(c.tva)}`, `TOTAL TTC : ${eur(c.ttc)}`);
  return L.join('\n');
}

// Mise à jour légère (sans reconstruire l'écran, pour ne pas perdre le champ en cours de saisie)
function majTotaux() {
  if (E.ecran !== 'devis') return;
  const c = calcul(dev);
  animerTotal();
  $('#b-ht') && ($('#b-ht').textContent = 'HT ' + eur(c.ht));
  c.lignes.forEach(l => { const s = document.querySelector(`[data-mt="${l.uid}"]`); if (s) s.textContent = eur(l.mt); });
  c.bl.forEach((b, i) => { const s = document.querySelector(`[data-bp="${i}"]`); if (s) s.textContent = eur(b.tot); });
  const r = $('#recap'); if (r) r.innerHTML = recapHTML(c);
  const tt = document.querySelector('.entete b'); if (tt) tt.textContent = dev.cli || 'Nouveau devis';
  const sum = document.querySelector('#taux summary small'); if (sum) sum.textContent = eur(num(dev.taux.t1)) + '/h…';
}

// ---------- Actions ----------
const ligneParUid = u => dev.lines.find(l => l.uid === u);
function ajouterLigne(elId) {
  const l = { uid: uid(), el: elId, op: 'rep', niv: 'moyen', peuCouv: false, raccord: false };
  Object.assign(l, heuresProposees(elId, l.op, l.niv));
  dev.lines.push(l); E.ouvertes = new Set([l.uid]);
  return l;
}
// Changer d'opération : en échange, la pièce (prix moyen) s'ajoute ; en quittant l'échange, elle part.
function changerOp(l, op) {
  l.op = op; if (!l.niv) l.niv = 'moyen';
  Object.assign(l, heuresProposees(l.el, l.op, l.niv));
  if (op === 'ech') {
    const prix = prixPiece(l.el, dev.taux, dev.cat);
    if (prix && !dev.pieces.some(p => p.lie === l.uid)) dev.pieces.push({ lib: EL[l.el].l, prix: String(prix), lie: l.uid });
  } else dev.pieces = dev.pieces.filter(p => p.lie !== l.uid);
}
// Changer de catégorie : les pièces ajoutées automatiquement suivent le prix moyen, sauf si on l'a corrigé.
function changerCat(cat) {
  const avant = dev.cat; dev.cat = cat;
  appareil.cat = cat; db.ecrireReglage('appareil', appareil);
  dev.pieces.forEach(p => {
    const l = p.lie && dev.lines.find(x => x.uid === p.lie); if (!l) return;
    if (num(p.prix) === prixPiece(l.el, dev.taux, avant)) { const n = prixPiece(l.el, dev.taux, cat); if (n) p.prix = String(n); }
  });
}
function basculerZone(elId) {
  const l = dev.lines.find(x => x.el === elId);
  if (l) { E.ouvertes = new Set([l.uid]); E.animCarte = l.uid; render(); defiler(`c-${l.uid}`); return; }
  // Nouvel élément : on reste sur la voiture pour pouvoir en toucher d'autres ; les détails se règlent ensuite
  const n = ajouterLigne(elId); E.animZone = elId; E.animNouvelle = n.uid; sauver(); render();
  return n;
}
function defiler(id) { requestAnimationFrame(() => { const el = document.getElementById(id); if (el) { const r = el.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 110) window.scrollTo({ top: scrollY + r.top - 70, behavior: 'smooth' }); } }); }

async function ouvrirDevis(id) {
  const d = liste.find(x => x.id === id); if (!d) return;
  dev = normaliser(clone(d)); E.ecran = 'devis'; E.onglet = 'car'; E.tauxOuvert = false;
  E.ouvertes = new Set(dev.lines.length === 1 ? [dev.lines[0].uid] : []);
  totalAffiche = null; transition(() => { render(); window.scrollTo(0, 0); });
}
async function nouveauDevis() {
  dev = nouveauDevisVide(); liste.push(dev); await ecrireMaintenant();
  E.ecran = 'devis'; E.onglet = 'car'; E.ouvertes = new Set(); E.tauxOuvert = false; totalAffiche = null;
  transition(() => { render(); window.scrollTo(0, 0); });
}
async function retourAccueil() { await ecrireMaintenant(); dev = null; E.ecran = 'accueil'; transition(() => { render(); window.scrollTo(0, 0); }); }

function saisirValeur(titre, valeur, fn) {
  const f = feuille(`<h3>${esc(titre)}</h3><input class="grosse" id="saisie" inputmode="decimal" value="${esc(nb(valeur))}">
    <div class="actions"><button class="btn plein" data-act="saisie-ok">Valider</button><button class="btn second plein" data-act="fermer">Annuler</button></div>`);
  saisieFn = fn;
  const i = f.querySelector('#saisie'); setTimeout(() => { i.focus(); i.select(); }, 50);
}
let saisieFn = null;

const CATS_EX = { cit: 'C3, Clio, 208…', comp: '308, Mégane, Golf…', fam: '3008, Scénic, Tiguan…', util: 'Kangoo, Partner, Trafic…' };
function choisirCat() {
  feuille(`<h3>Type de véhicule</h3><div class="pilules egal deux">${Object.entries(CATS).map(([k, t]) => pil('cat', k, dev.cat === k, `${t}<small>${CATS_EX[k]}</small>`)).join('')}</div>
  <div class="actions"><button class="btn second plein" data-act="fermer">Fermer</button></div>`);
}
function choisirElementBosse(i) {
  const b = dev.bos[i];
  feuille(`<h3>Élément concerné</h3><div class="pilules">${pil('b-el-choix', '', !b.el, 'Aucun', `data-i="${i}"`)}${ELEMENTS.map(e => pil('b-el-choix', e.id, b.el === e.id, esc(e.court), `data-i="${i}"`)).join('')}</div>
  <div class="actions"><button class="btn second plein" data-act="fermer">Fermer</button></div>`);
}

function menuPrincipal() {
  feuille(`<h3>Menu</h3><div class="menu-liste">
    <button data-act="importer">Importer un devis ou des réglages</button>
    <button data-act="partager-reglages">Partager mes réglages</button>
    <button data-act="sauvegarde">Sauvegarde complète</button>
    <button data-act="initiales">Mes initiales (${esc(appareil.init)})</button>
    <button data-act="apropos">À propos</button></div>
    <div class="actions"><button class="btn second plein" data-act="fermer">Fermer</button></div>`);
}
function menuItem(id) {
  const d = liste.find(x => x.id === id); if (!d) return;
  feuille(`<h3>${esc(d.num)}</h3><p>${esc(d.cli || 'Sans nom')}</p><div class="menu-liste">
    <button data-act="ouvrir" data-id="${id}">Ouvrir</button>
    <button data-act="dupliquer" data-id="${id}">Dupliquer</button>
    <button data-act="exporter-id" data-id="${id}">Exporter</button>
    <button data-act="supprimer" data-id="${id}" style="color:var(--alerte-txt)">Supprimer</button></div>
    <div class="actions"><button class="btn second plein" data-act="fermer">Fermer</button></div>`);
}

// ----- Export / import -----
async function exporterDevis(d) {
  const brut = clone(d); brut.bos.forEach(b => delete b.uid); // les uid de lignes restent : ils relient les pièces auto
  feuilleEnvoi(`Exporter ${d.num}`, await encoder(P_DEVIS, brut));
}
async function partagerReglages() {
  feuilleEnvoi('Partager mes réglages', await encoder(P_REGL, { v: 1, date: new Date().toISOString(), taux: cfg }),
    'Taux, forfaits, DSP, dosages et prix des pièces. Sur l\'autre téléphone, ils remplaceront les siens.');
}
async function feuilleEnvoi(titre, texte, intro = '') {
  const copie = await copier(texte);
  feuille(`<h3>${esc(titre)}</h3>${intro ? `<p>${esc(intro)}</p>` : ''}
    <p>Touche « Envoyer » et choisis WhatsApp ou SMS. Sur l'autre téléphone : Menu ☰ › Importer, puis colle le message.</p>
    <div class="actions"><button class="btn plein" data-act="envoyer-export">Envoyer</button>
    <button class="btn second plein" data-act="copier-export">${copie ? 'Déjà copié – copier à nouveau' : 'Copier'}</button>
    <button class="btn second plein" data-act="fermer">Fermer</button></div>
    <details class="voir-code"><summary>Voir le texte envoyé</summary><textarea readonly id="txt-export">${esc(texte)}</textarea></details>`);
  exportTexte = texte;
}
let exportTexte = '';

function feuilleImport(titre = 'Importer', aide = 'Colle ici le texte reçu (un devis commence par VZDEVIS1:, des réglages par VZREGL1:).') {
  feuille(`<h3>${titre}</h3><p>${aide}</p><textarea id="txt-import" placeholder="VZDEVIS1:…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>
    <div class="actions">${navigator.clipboard?.readText ? '<button class="btn second plein" data-act="coller">Coller</button>' : ''}
    <button class="btn plein" data-act="lire-import">Lire</button>
    <button class="btn second plein" data-act="fermer">Annuler</button></div><p class="note" id="msg-import"></p>`);
}
let importEnCours = null;
async function lireImport(texte) {
  const msg = $('#msg-import');
  try {
    const r = await decoder(texte);
    if (r.type === 'sauvegarde') return apercuSauvegarde(r.donnees);
    if (r.type === 'reglages') return apercuReglages(r.donnees);
    const d = normaliser(r.donnees); if (!d.id || !d.num) throw new Error('Devis incomplet.');
    importEnCours = d;
    const c = calcul(d), existe = liste.find(x => x.num === d.num || x.id === d.id);
    feuille(`<h3>Devis reçu</h3><div class="recap"><div class="rl"><span>N°</span><span>${esc(d.num)}</span></div>
      <div class="rl"><span>Client</span><span>${esc(d.cli || 'Sans nom')}</span></div>
      ${d.veh || d.imm ? `<div class="rl"><span>Véhicule</span><span>${esc([d.veh, d.imm].filter(Boolean).join(' · '))}</span></div>` : ''}
      <div class="rl ttc"><span>Total TTC</span><span>${eur(c.ttc)}</span></div></div>
      ${existe ? `<p><b>Ce devis existe déjà sur ce téléphone.</b></p><div class="actions"><button class="btn plein" data-act="import-remplacer">Remplacer l'existant</button><button class="btn second plein" data-act="import-garder">Garder les deux</button>` : `<div class="actions"><button class="btn plein" data-act="import-ajouter">Ajouter</button>`}
      <button class="btn second plein" data-act="fermer">Annuler</button></div>`);
  } catch (e) { if (msg) msg.textContent = e.message || 'Texte illisible.'; else toast(e.message || 'Texte illisible.'); }
}
async function validerImport(mode) {
  const d = importEnCours; if (!d) return; importEnCours = null;
  if (mode === 'remplacer') { const ex = liste.find(x => x.num === d.num || x.id === d.id); if (ex) { await db.supprimerDevis(ex.id); liste = liste.filter(x => x !== ex); } d.id = ex ? ex.id : d.id; }
  else if (mode === 'garder' || liste.some(x => x.id === d.id)) { d.id = uid(); if (liste.some(x => x.num === d.num)) d.num = d.num + '-B'; }
  d.modif = Date.now(); d.importe = true;
  await db.ecrireDevis(d); liste.push(d); fermerFeuille();
  toast('Devis ajouté.'); dev = null; await ouvrirDevis(d.id);
}

let reglagesEnCours = null;
function apercuReglages(r) {
  if (!r || !r.taux) { toast('Réglages illisibles.'); return; }
  const t = fusionTaux(r.taux); reglagesEnCours = t;
  const nbPrix = Object.values(t.prix).reduce((s, o) => s + Object.values(o).filter(v => num(v) > 0).length, 0);
  feuille(`<h3>Réglages reçus</h3><p>Envoyés le ${esc(new Date(r.date).toLocaleString('fr-FR'))}.</p>
    <div class="recap">${rl('T1 dépose', eur(num(t.t1)) + '/h')}${rl('T2 tôlerie', eur(num(t.t2)) + '/h')}${rl('Peinture', eur(num(t.pt)) + '/h')}${rl('Ingrédients', eur(num(t.ing)) + '/h')}${rl('Prix de pièces', `${nbPrix} sur ${Object.keys(PIECES_LIB).length * Object.keys(CATS).length}`)}</div>
    <p><b>Ils remplaceront tous les taux, tarifs et prix de ce téléphone.</b> Les devis déjà faits gardent leurs propres taux.</p>
    <div class="actions"><button class="btn plein" data-act="reglages-ok">Remplacer mes réglages</button><button class="btn second plein" data-act="fermer">Annuler</button></div>`);
}
async function appliquerReglages() {
  const t = reglagesEnCours; if (!t) return; reglagesEnCours = null;
  cfg = t; await db.ecrireReglage('taux', cfg);
  fermerFeuille(); render(); toast('Réglages remplacés.');
}

async function feuilleSauvegarde() {
  const contenu = { v: 1, date: new Date().toISOString(), devis: liste, taux: cfg };
  const texte = await encoder(P_SAUV, contenu);
  sauvegardeTexte = texte; sauvegardeObj = contenu;
  feuille(`<h3>Sauvegarde complète</h3><p>${liste.length} devis et tes taux. Garde ce fichier ou ce texte en lieu sûr (e-mail à toi-même, Drive…).</p>
    <div class="actions"><button class="btn plein" data-act="sauv-fichier">Enregistrer le fichier</button>
    <button class="btn second plein" data-act="sauv-copier">Copier le texte</button></div>
    <h3 style="margin-top:22px">Restaurer</h3><p>Depuis un fichier .json ou un texte VZSAUV1:.</p>
    <div class="actions"><label class="btn second plein">Choisir un fichier<input type="file" accept=".json,application/json,text/plain" id="fichier-sauv" class="cache"></label>
    <button class="btn second plein" data-act="sauv-coller">Coller un texte</button>
    <button class="btn second plein" data-act="fermer">Fermer</button></div>`);
}
let sauvegardeTexte = '', sauvegardeObj = null, restaurationEnCours = null;
function apercuSauvegarde(s) {
  if (!s || !Array.isArray(s.devis)) { toast('Sauvegarde illisible.'); return; }
  restaurationEnCours = s;
  feuille(`<h3>Restaurer</h3><p>Sauvegarde du ${esc(new Date(s.date).toLocaleString('fr-FR'))} : <b>${s.devis.length} devis</b>${s.taux ? ' et les taux' : ''}.</p>
    <p>Les devis de la sauvegarde remplacent ceux qui ont le même n°. Les autres devis de ce téléphone sont gardés.</p>
    <div class="actions"><button class="btn plein" data-act="restaurer">Restaurer</button><button class="btn second plein" data-act="fermer">Annuler</button></div>`);
}
async function restaurer() {
  const s = restaurationEnCours; if (!s) return; restaurationEnCours = null;
  for (const brut of s.devis) {
    const d = normaliser(brut);
    const ex = liste.find(x => x.id === d.id || x.num === d.num);
    if (ex && ex.id !== d.id) { await db.supprimerDevis(ex.id); }
    liste = liste.filter(x => x.id !== d.id && x.num !== d.num);
    await db.ecrireDevis(d); liste.push(d);
  }
  if (s.taux) { cfg = fusionTaux(s.taux); await db.ecrireReglage('taux', cfg); }
  fermerFeuille(); E.ecran = 'accueil'; dev = null; render(); toast(`${s.devis.length} devis restaurés.`);
}

function ecrireTaux(chemin, v) {
  const p = chemin.split('.');
  const t = clone(cfg);
  if (p[0] === 'forf') t.forf[+p[1]][p[2]] = p[2] === 'p' ? num(v) : v;
  else if (p[0] === 'dsp') t.dsp[p[1]] = num(v);
  else if (p[0] === 'dos') t.dos[p[1]][+p[2]] = num(v);
  else if (p[0] === 'prix') t.prix[p[1]][p[2]] = num(v);
  else t[p[0]] = num(v);
  // Le devis ouvert prend tous les taux du téléphone (cohérent avec ce qui est affiché)
  const dejaAligne = JSON.stringify(dev.taux) === JSON.stringify(cfg);
  cfg = t; dev.taux = clone(cfg);
  db.ecrireReglage('taux', cfg); sauver();
  return dejaAligne;
}

document.addEventListener('input', e => {
  const t = e.target, ds = t.dataset;
  if (t.id === 'recherche') { E.recherche = t.value; const pos = t.selectionStart; render(); const r = $('#recherche'); r.focus(); try { r.setSelectionRange(pos, pos); } catch (x) { /* */ } return; }
  if (!dev) return;
  if (ds.champ) {
    const p = ds.champ.split('.');
    if (p.length === 1) dev[p[0]] = t.value; else dev[p[0]][+p[1]][p[2]] = t.value;
    sauver(); majTotaux(); return;
  }
  if (ds.taux) {
    const aligne = ecrireTaux(ds.taux, t.value);
    if (!aligne) { E.tauxOuvert = true; render(); const n = document.querySelector(`[data-taux="${ds.taux}"]`); n?.focus(); }
    else majTotaux();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'saisie') { e.preventDefault(); document.querySelector('[data-act="saisie-ok"]')?.click(); }
  if (e.key === 'Enter' && e.target.id === 'init') { e.preventDefault(); document.querySelector('[data-act="commencer"]')?.click(); }
});
document.addEventListener('toggle', e => { if (e.target.id === 'taux') E.tauxOuvert = e.target.open; if (e.target.id === 'liste-el') E.listeOuverte = e.target.open; }, true);
document.addEventListener('change', async e => {
  if (e.target.id === 'fichier-sauv' && e.target.files[0]) {
    const txt = await e.target.files[0].text();
    try { const j = JSON.parse(txt); apercuSauvegarde(j); } catch (x) { try { const r = await decoder(txt); apercuSauvegarde(r.donnees); } catch (y) { toast('Fichier illisible.'); } }
  }
});

document.addEventListener('click', async e => {
  const z = e.target.closest('[data-zone]');
  if (z && dev) { basculerZone(z.dataset.zone); return; }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, v = b.dataset.v, u = b.dataset.u, i = b.dataset.i !== undefined ? +b.dataset.i : null;
  const l = u ? ligneParUid(u) : null;
  switch (a) {
    case 'commencer': {
      const ini = ($('#init').value || '').toUpperCase().replace(/[^A-Z]/g, '');
      if (ini.length < 2) { toast('Mets au moins 2 lettres.'); return; }
      appareil = { init: ini, compteurs: appareil?.compteurs || {} }; await db.ecrireReglage('appareil', appareil);
      E.ecran = 'accueil'; render(); return;
    }
    case 'nouveau': return nouveauDevis();
    case 'filtre': E.filtre = E.filtre === v ? '' : v; render(); return;
    case 'ouvrir': fermerFeuille(); return ouvrirDevis(b.dataset.id);
    case 'item-menu': return menuItem(b.dataset.id);
    case 'menu': return menuPrincipal();
    case 'fermer': return fermerFeuille();
    case 'retour': return retourAccueil();
    case 'onglet': document.querySelector('.toast')?.remove(); E.onglet = v; transition(() => { render(); window.scrollTo(0, 0); }); return;
    case 'voir-devis': if (E.onglet === 'dev') { $('#recap')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; } E.onglet = 'dev'; render(); window.scrollTo(0, 0); return;
    case 'zone': return basculerZone(v);
    case 'carte': if (E.ouvertes.has(u)) E.ouvertes.delete(u); else { E.ouvertes = new Set([u]); E.animCarte = u; } render(); defiler(`c-${u}`); return;
    case 'op': changerOp(l, v); break;
    case 'passer-ech': changerOp(l, 'ech'); toast(`Échange : ${EL[l.el].l}${dev.pieces.some(p => p.lie === l.uid) ? ', pièce ajoutée' : ''}`); break;
    case 'cat': changerCat(v); fermerFeuille(); break;
    case 'choisir-cat': return choisirCat();
    case 'niv': l.niv = v; Object.assign(l, heuresProposees(l.el, l.op, l.niv)); break;
    case 'opt': l[v] = !l[v]; break;
    case 'pas': l[b.dataset.k] = Math.max(0, Math.round((num(l[b.dataset.k]) + 0.5 * +b.dataset.d) * 100) / 100); break;
    case 'suppr-ligne': {
      const idx = dev.lines.indexOf(l); dev.lines.splice(idx, 1);
      const liees = dev.pieces.filter(p => p.lie === l.uid); dev.pieces = dev.pieces.filter(p => p.lie !== l.uid);
      sauver(); render();
      toast(`Retiré : ${EL[l.el]?.l}`, { label: 'Annuler', fn: () => { dev.lines.splice(idx, 0, l); dev.pieces.push(...liees); E.ouvertes = new Set([l.uid]); sauver(); render(); } });
      return;
    }
    case 'toast-action': { const t = b.closest('.toast'); const fn = t?._action; t?.remove(); fn && fn(); return; }
    case 'saisir': {
      const cible = b.dataset.cible, k = b.dataset.k;
      const noms = { t1: 'T1 dépose / repose (h)', t2: 'T2 tôlerie (h)', p: 'Peinture (h)', q: 'Nombre de bosses', dr: 'Dépose / repose garnitures (h)' };
      const cur = cible === 'pas' ? l[k] : cible === 'b-q' ? dev.bos[i].q : dev.dr;
      saisirValeur(noms[k], cur, val => {
        const n = Math.max(0, num(val));
        if (cible === 'pas') l[k] = n; else if (cible === 'b-q') dev.bos[i].q = Math.max(1, Math.round(n)); else dev.dr = n;
        sauver(); render();
      });
      return;
    }
    case 'saisie-ok': { const fn = saisieFn; const val = $('#saisie').value; saisieFn = null; fermerFeuille(); fn && fn(val); return; }
    case 'conf-ok': { const fn = confirmerFn; confirmerFn = null; fermerFeuille(); fn && fn(); return; }
    case 'ajout-piece': dev.pieces.push({ lib: '', prix: '' }); sauver(); render(); requestAnimationFrame(() => { const x = document.querySelectorAll('[data-champ$=".lib"]'); x[x.length - 1]?.focus(); }); return;
    case 'suppr-piece': dev.pieces.splice(i, 1); break;
    case 'forfait': dev.fon[v] = !dev.fon[v]; break;
    case 'ok': dev.ok[v] = !dev.ok[v]; break;
    case 'ajout-bosse': dev.bos.push({ uid: uid(), t: 'm', e: 'libre', alu: false, q: 1, el: '' }); sauver(); render(); requestAnimationFrame(() => { const c = document.querySelectorAll('#vue .carte'); c[c.length - 2]?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }); return;
    case 'suppr-bosse': dev.bos.splice(i, 1); break;
    case 'b-t': dev.bos[i].t = v; break;
    case 'b-e': dev.bos[i].e = v; break;
    case 'b-q': dev.bos[i].q = Math.max(1, Math.round(num(dev.bos[i].q)) + +b.dataset.d); break;
    case 'b-alu': dev.bos[i].alu = !dev.bos[i].alu; break;
    case 'b-el': return choisirElementBosse(i);
    case 'b-el-choix': dev.bos[i].el = v; fermerFeuille(); break;
    case 'dr': dev.dr = Math.max(0, Math.round((num(dev.dr) + 0.5 * +b.dataset.d) * 100) / 100); break;
    case 'statut': dev.statut = v; break;
    case 'appliquer-taux': dev.taux = clone(cfg); break;
    case 'taux-defaut': return confirmer('Valeurs par défaut', 'Remettre tous les taux, tarifs et dosages aux valeurs de départ sur ce téléphone ?', 'Remettre par défaut', async () => {
      cfg = clone(DEFAUTS); await db.ecrireReglage('taux', cfg); dev.taux = clone(cfg); sauver(); E.tauxOuvert = true; render(); toast('Valeurs par défaut remises.'); });
    case 'copier-recap': toast((await copier(recapTexte())) ? 'Récap copié.' : 'Copie impossible : sélectionne le texte à la main.'); return;
    case 'partager-recap': { const r = await partager('Devis ' + dev.num, recapTexte()); if (r === 'copie') toast('Partage indisponible : récap copié.'); else if (r === 'echec') toast('Partage impossible ici.'); return; }
    case 'exporter': await ecrireMaintenant(); return exporterDevis(dev);
    case 'exporter-id': return exporterDevis(normaliser(clone(liste.find(x => x.id === b.dataset.id))));
    case 'copier-export': toast((await copier(exportTexte)) ? 'Copié.' : 'Copie impossible : sélectionne le texte.'); return;
    case 'envoyer-export': { const r = await partager('Devis', exportTexte); if (r === 'copie') toast('Copié : colle-le dans ton message.'); return; }
    case 'importer': return feuilleImport();
    case 'partager-reglages': return partagerReglages();
    case 'reglages-ok': return appliquerReglages();
    case 'coller': { try { $('#txt-import').value = await navigator.clipboard.readText(); } catch (x) { toast('Appuie longuement dans la zone puis « Coller ».'); } return; }
    case 'lire-import': return lireImport($('#txt-import').value);
    case 'import-ajouter': return validerImport('ajouter');
    case 'import-remplacer': return validerImport('remplacer');
    case 'import-garder': return validerImport('garder');
    case 'sauvegarde': return feuilleSauvegarde();
    case 'sauv-fichier': {
      const blob = new Blob([JSON.stringify(sauvegardeObj, null, 1)], { type: 'application/json' });
      const nom = `devis-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
      const fichier = new File([blob], nom, { type: 'application/json' });
      if (navigator.canShare?.({ files: [fichier] })) { try { await navigator.share({ files: [fichier], title: nom }); return; } catch (x) { if (x.name === 'AbortError') return; } }
      const lien = document.createElement('a'); lien.href = URL.createObjectURL(blob); lien.download = nom; document.body.appendChild(lien); lien.click(); lien.remove();
      toast('Fichier enregistré.'); return;
    }
    case 'sauv-copier': toast((await copier(sauvegardeTexte)) ? 'Sauvegarde copiée.' : 'Copie impossible.'); return;
    case 'sauv-coller': return feuilleImport('Restaurer une sauvegarde', 'Colle ici le texte de sauvegarde (il commence par VZSAUV1:).');
    case 'restaurer': return restaurer();
    case 'dupliquer': {
      const src = liste.find(x => x.id === b.dataset.id); const n = nouveauDevisVide();
      const d = Object.assign(clone(src), { id: n.id, num: n.num, cree: n.cree, modif: Date.now(), statut: 'brouillon', importe: false });
      await db.ecrireDevis(d); liste.push(d); fermerFeuille(); render(); toast(`Copie créée : ${d.num}`); return;
    }
    case 'supprimer': {
      const d = liste.find(x => x.id === b.dataset.id);
      return confirmer('Supprimer ce devis ?', `${d.num} – ${d.cli || 'Sans nom'}. Il sera effacé de ce téléphone.`, 'Supprimer', async () => {
        await db.supprimerDevis(d.id); liste = liste.filter(x => x.id !== d.id); render(); toast('Devis supprimé.'); });
    }
    case 'initiales': {
      feuille(`<h3>Mes initiales</h3><p>Elles finissent les numéros des prochains devis.</p><input class="grosse" id="saisie" maxlength="3" autocapitalize="characters" value="${esc(appareil.init)}" style="text-transform:uppercase">
        <div class="actions"><button class="btn plein" data-act="saisie-ok">Valider</button><button class="btn second plein" data-act="fermer">Annuler</button></div>`);
      saisieFn = async val => { const ini = String(val).toUpperCase().replace(/[^A-Z]/g, ''); if (ini.length >= 2) { appareil.init = ini; await db.ecrireReglage('appareil', appareil); toast('Initiales enregistrées.'); } else toast('Mets au moins 2 lettres.'); };
      return;
    }
    case 'apropos': return feuille(`<h3>À propos</h3><p>CarDevis – version <b>${esc(VERSION)}</b>.</p><p>Les devis sont enregistrés sur ce téléphone uniquement. Pense à faire une sauvegarde complète de temps en temps.</p><p class="note">Garage Villagomez</p><div class="actions"><button class="btn second plein" data-act="fermer">Fermer</button></div>`);
    case 'maj': { const w = majEnAttente; majDemandee = true; if (w) { await ecrireMaintenant(); w.postMessage('maj'); } else location.reload(); return; }
    default: return;
  }
  // Action de modification du devis ouvert : enregistrer et redessiner
  sauver(); majTotaux();
  if (!calme() && (b.matches('.pil, [role=switch]'))) {
    if (b.getAttribute('role') === 'switch') b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true');
    else if (b.classList.contains('opt')) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    else b.parentElement.querySelectorAll(`.pil[data-act="${a}"]`).forEach(x => x.setAttribute('aria-pressed', x === b));
    clearTimeout(rendreT); rendreT = setTimeout(render, 240);
  } else render();
});
let rendreT = null;

// ---------- Mise à jour de l'appli ----------
let majEnAttente = null, majDemandee = false;
function proposerMaj(w) {
  majEnAttente = w;
  if ($('.maj')) return;
  const d = document.createElement('div'); d.className = 'maj';
  d.innerHTML = `<span>Nouvelle version disponible</span><button class="btn" data-act="maj">Mettre à jour</button>`;
  document.body.appendChild(d);
}
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Recharger seulement après une mise à jour demandée (pas lors de la toute première installation)
  let recharge = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (recharge || !majDemandee) return; recharge = true; location.reload(); });
  navigator.serviceWorker.register('sw.js').then(reg => {
    if (reg.waiting && navigator.serviceWorker.controller) proposerMaj(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) proposerMaj(w); });
    });
    const verifier = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') verifier(); });
    setInterval(verifier, 30 * 60 * 1000);
  }).catch(() => {});
}

// ---------- Démarrage ----------
(async function demarrer() {
  try {
    cfg = fusionTaux(await db.lireReglage('taux'));
    appareil = await db.lireReglage('appareil');
    liste = await db.tousDevis();
    db.demanderPersistance();
  } catch (e) {
    $('#app').innerHTML = `<p style="padding:20px">Stockage indisponible (navigation privée ?). L'appli ne peut pas enregistrer de devis.</p>`;
    return;
  }
  E.ecran = appareil?.init ? 'accueil' : 'bienvenue';
  render();
})();

// Pour les tests automatiques uniquement
window.__devis = { calcul, get dev() { return dev; }, get cfg() { return cfg; }, get liste() { return liste; } };
