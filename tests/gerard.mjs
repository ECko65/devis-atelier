// Gérard teste l'appli : émulation iPhone (WebKit), clair et sombre, captures d'écran.
// Lancer : node tests/gerard.mjs v1   (captures dans tests/captures/v1/, rapport tests/captures/v1/rapport.json)
import { webkit, chromium, devices } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOUR = process.argv[2] || 'v1';
const DOSSIER = path.join(RACINE, 'tests', 'captures', TOUR);
fs.mkdirSync(DOSSIER, { recursive: true });
const MOTEUR = process.env.MOTEUR === 'webkit' ? webkit : chromium; // WebKit de Playwright plante sur macOS 14 (Bus error)

// --- Petit serveur statique (racine du projet ; l'appli est sous /app/) ---
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const serveur = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RACINE, p);
  if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => serveur.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${serveur.address().port}`;
const APP = process.env.APP_URL || BASE + '/app/';

const rapport = { tour: TOUR, moteur: MOTEUR.name(), date: new Date().toISOString(), scenarios: [], problemes: [] };
const navigateur = await MOTEUR.launch();
const iphone = devices['iPhone 13'];

function noter(scenario, mode, type, texte) { rapport.problemes.push({ scenario, mode, type, texte }); }

async function contexte(mode) {
  const ctx = await navigateur.newContext({ ...iphone, colorScheme: mode, serviceWorkers: 'allow', locale: 'fr-FR' });
  const page = await ctx.newPage();
  page.on('pageerror', e => noter('js', mode, 'bloquant', 'Erreur JavaScript : ' + e.message));
  page.on('console', m => { if (m.type() === 'error') noter('console', mode, 'info', m.text()); });
  return { ctx, page };
}

// Gérard tape au doigt : on compte chaque toucher
function doigt(page) {
  let n = 0;
  const tap = async (loc, quoi) => {
    const l = typeof loc === 'string' ? page.locator(loc) : loc;
    await l.first().scrollIntoViewIfNeeded();
    const b = await l.first().boundingBox();
    if (b && (b.height < 40 || b.width < 40)) rapport.problemes.push({ scenario: 'cibles', mode: '', type: 'ralentit', texte: `Cible petite (${Math.round(b.width)}×${Math.round(b.height)} px) : ${quoi}` });
    await l.first().tap(); n++;
    await page.waitForTimeout(120);
  };
  return { tap, get n() { return n; } };
}

let numCapture = 0;
async function capture(page, mode, nom, pleine = false) {
  numCapture++;
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(DOSSIER, `${mode}-${String(numCapture).padStart(2, '0')}-${nom}.png`), fullPage: pleine });
}

// Vérifs automatiques de lisibilité sur l'écran courant
async function audit(page, scenario, mode, ecran) {
  const r = await page.evaluate(() => {
    const out = { hscroll: document.documentElement.scrollWidth > innerWidth + 1, petits: [], debord: [], petitesCibles: [] };
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const txt = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').trim();
      const rect = el.getBoundingClientRect(); if (!rect.width || !rect.height) continue;
      if (txt && parseFloat(cs.fontSize) < 13 && !el.closest('svg')) out.petits.push(`${txt.slice(0, 30)} (${cs.fontSize})`);
      if (el.matches('.pil, .onglets button, .btn, .btn-beige') && (el.scrollWidth > el.clientWidth + 1)) out.debord.push(el.textContent.trim().slice(0, 30));
      if (el.matches('button, input, [role=button], summary, label.btn') && !el.closest('svg') && el.offsetParent !== null && (rect.height < 43.5 || rect.width < 43.5) && !el.classList.contains('cache') && !el.closest('.champ')) out.petitesCibles.push(`${(el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30)} ${Math.round(rect.width)}×${Math.round(rect.height)}`);
    }
    return out;
  });
  if (r.hscroll) noter(scenario, mode, 'bloquant', `${ecran} : défilement horizontal`);
  if (r.petits.length) noter(scenario, mode, 'mal lisible', `${ecran} : texte < 13 px : ${[...new Set(r.petits)].slice(0, 8).join(' | ')}`);
  if (r.debord.length) noter(scenario, mode, 'mal lisible', `${ecran} : libellé qui déborde : ${r.debord.join(' | ')}`);
  if (r.petitesCibles.length) noter(scenario, mode, 'ralentit', `${ecran} : cibles < 44 px : ${[...new Set(r.petitesCibles)].slice(0, 8).join(' | ')}`);
}

const ttc = async page => { await page.locator('#b-ttc:not(.anime)').waitFor(); return (await page.locator('#b-ttc').textContent()).replace(/\s/g, ' ').trim(); };
const eur = n => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }).replace(/\s/g, ' ');

async function premierLancement(page, init) {
  await page.goto(APP);
  await page.locator('#init').fill(init);
  await page.locator('[data-act=commencer]').tap();
  await page.locator('[data-act=nouveau]').waitFor();
}

// Total du prototype v1 avec les mêmes taux (contrôle du calcul)
async function totalPrototype(ctx, cfgProto, devProto) {
  const p = await ctx.newPage();
  await p.goto(BASE + '/prototype/devis-v1.html');
  await p.evaluate(([c, d]) => { localStorage.setItem('vz-cfg', JSON.stringify(c)); localStorage.setItem('vz-dev', JSON.stringify(d)); }, [cfgProto, devProto]);
  await p.reload();
  const t = (await p.locator('#barttc').textContent()).replace(/\s/g, ' ').replace(' TTC', '').trim();
  await p.close(); return t;
}
const CFG_PROTO = { t1: 60, t2: 60, pt: 60, ing: 60, tva: 20, forf: [{ id: 'anti', l: 'Anticorrosion', p: 10 }, { id: 'agr', l: 'Agrafes, visserie', p: 10 }, { id: 'rec', l: 'Recyclage des déchets', p: 5 }, { id: 'geo', l: 'Contrôle géométrie', p: 90 }], dsp: { s: 40, m: 60, l: 90, xl: 130, bord: 30, ligne: 50, alu: 25, d2: 10, d5: 20 } };

for (const mode of ['light', 'dark']) {
  // ---------- Scénario 1 : devis express ----------
  {
    const S = 'S1 devis express';
    const { ctx, page } = await contexte(mode);
    await premierLancement(page, 'GR');
    await capture(page, mode, 'accueil-vide');
    const d = doigt(page); const t0 = Date.now();
    await d.tap('[data-act=nouveau]', 'Nouveau devis');
    await capture(page, mode, 's1-devis-vide');
    await d.tap('path[data-zone=porteavd]', 'Silhouette porte AVD');
    await capture(page, mode, 's1-porte-avd');
    await audit(page, S, mode, 'Carrosserie');
    await d.tap('[data-act=onglet][data-v=dsp]', 'Onglet DSP');
    await d.tap('[data-act=ajout-bosse]', 'Ajouter des bosses');
    await d.tap('[data-act=b-q][data-d="1"]', 'Nombre +');
    const duree = (Date.now() - t0) / 1000;
    await capture(page, mode, 's1-dsp');
    await audit(page, S, mode, 'DSP');
    const total = await ttc(page);
    const attendu = eur(741.6);
    const proto = await totalPrototype(ctx, CFG_PROTO, { cli: '', veh: '', imm: '', lines: [{ el: 'Porte AVD', op: 'rep', niv: 'moyen', t1: 0.5, t2: 2.5, p: 3 }], pieces: [], fon: {}, bos: [{ t: 'm', e: 'libre', alu: false, q: 2 }], dr: 0, rem: 0, ok: { pe: true, pli: true, acc: true } });
    await d.tap('[data-act=voir-devis]', 'Bouton Devis');
    await capture(page, mode, 's1-onglet-devis', true);
    await audit(page, S, mode, 'Devis');
    rapport.scenarios.push({ S, mode, touchers: d.n, duree_s: duree, total, attendu, prototype: proto, ok: total === attendu && proto === attendu });
    if (total !== attendu) noter(S, mode, 'bloquant', `Total ${total} au lieu de ${attendu}`);
    if (proto !== attendu) noter(S, mode, 'info', `Prototype ${proto} / attendu ${attendu}`);
    // persistance : retour liste puis réouverture
    await page.locator('[data-act=retour]').tap();
    await capture(page, mode, 's1-liste');
    await audit(page, S, mode, 'Accueil');
    await ctx.close();
  }

  // ---------- Scénario 2 : pièces + remise ----------
  {
    const S = 'S2 pièces et remise';
    const { ctx, page } = await contexte(mode);
    await premierLancement(page, 'GR');
    const d = doigt(page);
    await d.tap('[data-act=nouveau]', 'Nouveau devis');
    await d.tap('#liste-el summary', 'Choisir dans une liste');
    await d.tap('.pil[data-act=zone][data-v=pcav]', 'Pilule Pare-chocs AV');
    await d.tap('[data-act=op][data-v=ech]', 'Opération Échange');
    await capture(page, mode, 's2-pc-echange');
    await d.tap('[data-act=ajout-piece]', 'Ajouter une pièce');
    await page.locator('[data-champ="pieces.0.lib"]').fill('Pare-chocs AV neuf');
    await page.locator('[data-champ="pieces.0.prix"]').fill('250');
    await d.tap('[data-act=forfait][data-v=anti]', 'Forfait anticorrosion');
    await d.tap('[data-act=forfait][data-v=agr]', 'Forfait agrafes');
    await capture(page, mode, 's2-pieces-forfaits', true);
    await d.tap('[data-act=onglet][data-v=dev]', 'Onglet Devis');
    await page.locator('[data-champ=cli]').fill('M. Durand (fictif)');
    await page.locator('[data-champ=tel]').fill('06 00 00 00 00');
    await page.locator('[data-champ=veh]').fill('Clio 4');
    await page.locator('[data-champ=imm]').fill('AA-123-BB');
    await page.locator('[data-champ=rem]').fill('10');
    await d.tap('[data-act=statut][data-v=envoye]', 'Statut envoyé');
    await page.waitForTimeout(400);
    await capture(page, mode, 's2-devis-complet', true);
    await audit(page, S, mode, 'Devis');
    // ouvrir les taux
    await d.tap('#taux summary', 'Taux et tarifs');
    await capture(page, mode, 's2-taux', true);
    await audit(page, S, mode, 'Taux et tarifs');
    const total = await ttc(page), attendu = eur(712.80);
    rapport.scenarios.push({ S, mode, touchers: d.n, total, attendu, ok: total === attendu });
    if (total !== attendu) noter(S, mode, 'bloquant', `Total ${total} au lieu de ${attendu}`);
    await ctx.close();
  }

  // ---------- Scénario 3 : export / import ----------
  {
    const S = 'S3 export import';
    const A = await contexte(mode);
    await premierLancement(A.page, 'GR');
    await A.page.locator('[data-act=nouveau]').tap();
    await A.page.locator('path[data-zone=aileard]').tap();
    await A.page.locator('[data-act=niv][data-v=lourd]').tap();
    await A.page.locator('[data-act=onglet][data-v=dsp]').tap();
    await A.page.locator('[data-act=ajout-bosse]').tap();
    await A.page.locator('[data-act=b-t][data-v=l]').tap();
    await A.page.locator('[data-act=b-e][data-v=ligne]').tap();
    await A.page.locator('[data-act=b-alu]').tap();
    await A.page.locator('[data-act=onglet][data-v=dev]').tap();
    await A.page.locator('[data-champ=cli]').fill('Mme Martin (fictif)');
    await A.page.locator('[data-champ=rem]').fill('5');
    const totalA = await ttc(A.page);
    await A.page.locator('[data-act=exporter]').tap();
    await A.page.locator('#txt-export').waitFor({ state: 'attached' });
    await capture(A.page, mode, 's3-export');
    await audit(A.page, S, mode, 'Feuille export');
    const texte = await A.page.locator('#txt-export').inputValue();

    const B = await contexte(mode);
    await premierLancement(B.page, 'MB');
    // B a d'autres taux : le devis importé doit garder les siens
    await B.page.locator('[data-act=nouveau]').tap();
    await B.page.locator('[data-act=onglet][data-v=dev]').tap();
    await B.page.locator('#taux summary').tap();
    await B.page.locator('[data-taux=t1]').fill('80');
    await B.page.locator('[data-act=retour]').tap();
    const dB = doigt(B.page);
    await dB.tap('[data-act=menu]', 'Menu');
    await capture(B.page, mode, 's3-menu');
    await dB.tap('[data-act=importer]', 'Importer un devis');
    await B.page.locator('#txt-import').fill(texte);
    await capture(B.page, mode, 's3-import-colle');
    await dB.tap('[data-act=lire-import]', 'Lire');
    await capture(B.page, mode, 's3-import-apercu');
    await audit(B.page, S, mode, 'Aperçu import');
    await dB.tap('[data-act=import-ajouter]', 'Ajouter');
    const totalB = await ttc(B.page);
    await capture(B.page, mode, 's3-importe');
    // doublon
    await B.page.locator('[data-act=retour]').tap();
    await B.page.locator('[data-act=menu]').tap();
    await B.page.locator('[data-act=importer]').tap();
    await B.page.locator('#txt-import').fill('Salut, voilà le devis :\n' + texte.slice(0, 40) + '\n' + texte.slice(40));
    await B.page.locator('[data-act=lire-import]').tap();
    await capture(B.page, mode, 's3-doublon');
    await B.page.locator('[data-act=import-garder]').tap();
    await B.page.locator('[data-act=retour]').tap();
    await B.page.locator('.item').nth(2).waitFor({ timeout: 4000 }).catch(() => {});
    const nbListe = await B.page.locator('.item').count();
    await capture(B.page, mode, 's3-liste-B');
    rapport.scenarios.push({ S, mode, touchers_import: dB.n, totalA, totalB, ok: totalA === totalB && nbListe === 3, nbListe, longueur_texte: texte.length });
    if (totalA !== totalB) noter(S, mode, 'bloquant', `Import : ${totalB} au lieu de ${totalA}`);
    if (nbListe !== 3) noter(S, mode, 'bloquant', `Liste B : ${nbListe} devis au lieu de 3`);
    await A.ctx.close(); await B.ctx.close();
  }

  // ---------- Scénario 4 : hors ligne ----------
  {
    const S = 'S4 hors ligne';
    const { ctx, page } = await contexte(mode);
    await premierLancement(page, 'GR');
    const swOk = await page.evaluate(async () => { if (!('serviceWorker' in navigator)) return 'absent'; await navigator.serviceWorker.ready; return 'pret'; });
    await page.reload(); await page.waitForTimeout(500);
    await ctx.setOffline(true);
    let ok = true, erreur = '';
    try {
      await page.reload(); await page.locator('[data-act=nouveau]').waitFor({ timeout: 5000 });
      await page.locator('[data-act=nouveau]').tap();
      await page.locator('path[data-zone=capot]').tap();
      await page.locator('[data-act=onglet][data-v=dev]').tap();
      await page.locator('[data-champ=cli]').fill('Hors ligne (fictif)');
      await page.waitForTimeout(500);
      await page.locator('[data-act=retour]').tap();
      await page.reload(); await page.locator('.item').first().waitFor({ timeout: 5000 });
      const txt = await page.locator('.item').first().textContent();
      if (!txt.includes('Hors ligne')) { ok = false; erreur = 'Devis non retrouvé après rechargement hors ligne'; }
      await capture(page, mode, 's4-hors-ligne');
      // Polices chargées hors ligne ?
      const polices = await page.evaluate(async () => { await document.fonts.ready; return ['700 20px Saira', '400 17px Barlow', '11px Michroma'].map(f => document.fonts.check(f)); });
      if (polices.includes(false)) noter(S, mode, 'mal lisible', 'Polices non chargées hors ligne : ' + polices.join(','));
    } catch (e) { ok = false; erreur = e.message.split('\n')[0]; }
    rapport.scenarios.push({ S, mode, serviceWorker: swOk, ok, erreur });
    if (!ok) noter(S, mode, 'bloquant', 'Hors ligne : ' + erreur);
    await ctx.close();
  }

  // ---------- Scénario 5 : réparer ou changer, puis partage des réglages ----------
  {
    const S = 'S5 conseil et réglages';
    const A = await contexte(mode);
    await premierLancement(A.page, 'GR');
    await A.page.locator('[data-act=nouveau]').tap();
    // Gérard met son taux et le prix moyen d'une porte AV de citadine
    await A.page.locator('[data-act=onglet][data-v=dev]').tap();
    await A.page.locator('#taux summary').tap();
    await A.page.locator('[data-taux=t1]').fill('70');
    await A.page.locator('[data-taux="prix.porteav.cit"]').fill('300');
    await A.page.locator('[data-taux="prix.porteav.cit"]').scrollIntoViewIfNeeded();
    await capture(A.page, mode, 's5-prix-pieces');
    await audit(A.page, S, mode, 'Prix des pièces');
    await A.page.locator('[data-act=onglet][data-v=car]').tap();
    const d = doigt(A.page);
    await d.tap('[data-act=choisir-cat]', 'Véhicule');
    await capture(A.page, mode, 's5-categorie');
    await d.tap('[data-act=cat][data-v=cit]', 'Citadine');
    await d.tap('path[data-zone=porteavd]', 'Porte AVD');
    await d.tap('[data-act=niv][data-v=lourd]', 'Lourd');
    const conseil = await A.page.locator('.alerte.conseil').waitFor({ timeout: 3000 }).then(() => true, () => false);
    await A.page.locator('.alerte.conseil, .note.comparer').first().scrollIntoViewIfNeeded().catch(() => {});
    await capture(A.page, mode, 's5-conseil');
    await audit(A.page, S, mode, 'Conseil échange');
    let piece = '';
    if (conseil) {
      await d.tap('[data-act=passer-ech]', 'Passer en échange');
      piece = await A.page.locator('[data-champ="pieces.0.prix"]').inputValue().catch(() => '');
      await capture(A.page, mode, 's5-echange');
    }
    // Partage des réglages vers le téléphone des parents
    await A.page.locator('[data-act=retour]').tap();
    await A.page.locator('[data-act=menu]').tap();
    await A.page.locator('[data-act=partager-reglages]').tap();
    await A.page.locator('#txt-export').waitFor({ state: 'attached' });
    const texte = await A.page.locator('#txt-export').inputValue();
    const B = await contexte(mode);
    await premierLancement(B.page, 'MB');
    const dB = doigt(B.page);
    await dB.tap('[data-act=menu]', 'Menu');
    await dB.tap('[data-act=importer]', 'Importer');
    await B.page.locator('#txt-import').fill(texte);
    await dB.tap('[data-act=lire-import]', 'Lire');
    await capture(B.page, mode, 's5-reglages-recus');
    await audit(B.page, S, mode, 'Réglages reçus');
    await dB.tap('[data-act=reglages-ok]', 'Remplacer mes réglages');
    const cfgB = await B.page.evaluate(() => ({ t1: window.__devis.cfg.t1, porte: window.__devis.cfg.prix.porteav.cit }));
    const ok = conseil && piece === '300' && texte.startsWith('VZREGL1:') && cfgB.t1 === 70 && cfgB.porte === 300;
    rapport.scenarios.push({ S, mode, conseil, piece, touchers_conseil: d.n, touchers_import: dB.n, cfgB, ok });
    if (!ok) noter(S, mode, 'bloquant', `Conseil ${conseil}, pièce « ${piece} », réglages B ${JSON.stringify(cfgB)}`);
    await A.ctx.close(); await B.ctx.close();
  }
}

await navigateur.close(); serveur.close();
fs.writeFileSync(path.join(DOSSIER, 'rapport.json'), JSON.stringify(rapport, null, 2));
console.log(JSON.stringify(rapport.scenarios, null, 1));
console.log('Problèmes :', rapport.problemes.length);
for (const p of rapport.problemes) console.log(`- [${p.type}] ${p.scenario} ${p.mode} : ${p.texte}`);
