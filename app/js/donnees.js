// Données de référence. Valeurs NEUTRES (dépôt public) : les vrais taux se saisissent dans l'appli.

export const DEFAUTS = {
  t1: 60, t2: 60, pt: 60, ing: 60, tva: 20,
  forf: [
    { id: 'anti', l: 'Anticorrosion', p: 10 },
    { id: 'agr', l: 'Agrafes, visserie', p: 10 },
    { id: 'rec', l: 'Recyclage des déchets', p: 5 },
    { id: 'geo', l: 'Contrôle géométrie', p: 90 },
  ],
  // Prix moyens des pièces neuves nues (€ HT) par catégorie de véhicule. 0 = inconnu.
  // À remplir avec donnees/prix-pieces.md (préparé par Claude claude.ai).
  prix: {},
  seuil: 80, // conseil d'échange quand la réparation atteint ce % du coût de l'échange
  dsp: { s: 40, m: 60, l: 90, xl: 130, bord: 30, ligne: 50, alu: 25, d2: 10, d5: 20 },
  // Dosages peinture (g de produit prêt à l'emploi) : [apprêt, base, vernis] – donnees/dosages-peinture.md
  dos: {
    aileav: [60, 120, 150], porte: [80, 180, 220], ailear: [80, 180, 220], capot: [100, 280, 330],
    hayon: [80, 200, 250], pavillon: [100, 300, 350], pc: [80, 180, 220], bdc: [40, 80, 100], retro: [20, 40, 50],
  },
};

// Catégories de véhicules (provisoires, à valider dans donnees/prix-pieces.md)
export const CATS = { cit: 'Citadine', comp: 'Compacte', fam: 'Familiale / SUV', util: 'Utilitaire' };
export const CATS_COURT = { cit: 'Citad.', comp: 'Comp.', fam: 'Fam.', util: 'Util.' };

// Pièces à prix de référence (G et D au même prix)
export const PIECES_LIB = {
  pcav: 'Pare-chocs AV', capot: 'Capot', aileav: 'Aile AV', retro: 'Rétro', porteav: 'Porte AV', portear: 'Porte AR',
  bdc: 'Bas de caisse', pavillon: 'Pavillon', ailear: 'Aile AR', hayon: 'Hayon / coffre', pcar: 'Pare-chocs AR',
};
for (const k in PIECES_LIB) DEFAUTS.prix[k] = Object.fromEntries(Object.keys(CATS).map(c => [c, 0]));

export const DOS_LIB = {
  aileav: 'Aile AV', porte: 'Porte', ailear: 'Aile AR', capot: 'Capot', hayon: 'Hayon / coffre',
  pavillon: 'Pavillon', pc: 'Pare-chocs', bdc: 'Bas de caisse', retro: 'Coque de rétro',
};

// Éléments : id, libellé, catégorie d'heures (tableau PRE), clé de dosage, libellé court (pilule)
export const ELEMENTS = [
  { id: 'pcav', l: 'Pare-chocs AV', c: 'P', d: 'pc', p: 'pcav', court: 'Pare-chocs AV' },
  { id: 'capot', l: 'Capot', c: 'L', d: 'capot', p: 'capot', court: 'Capot' },
  { id: 'aileavg', l: 'Aile AVG', c: 'S', d: 'aileav', p: 'aileav', court: 'Aile AVG' },
  { id: 'aileavd', l: 'Aile AVD', c: 'S', d: 'aileav', p: 'aileav', court: 'Aile AVD' },
  { id: 'retrog', l: 'Rétro G', c: 'R', d: 'retro', p: 'retro', court: 'Rétro G' },
  { id: 'retrod', l: 'Rétro D', c: 'R', d: 'retro', p: 'retro', court: 'Rétro D' },
  { id: 'porteavg', l: 'Porte AVG', c: 'L', d: 'porte', p: 'porteav', court: 'Porte AVG' },
  { id: 'porteavd', l: 'Porte AVD', c: 'L', d: 'porte', p: 'porteav', court: 'Porte AVD' },
  { id: 'portearg', l: 'Porte ARG', c: 'L', d: 'porte', p: 'portear', court: 'Porte ARG' },
  { id: 'porteard', l: 'Porte ARD', c: 'L', d: 'porte', p: 'portear', court: 'Porte ARD' },
  { id: 'bdcg', l: 'Bas de caisse G', c: 'M', d: 'bdc', p: 'bdc', court: 'Bas de caisse G' },
  { id: 'bdcd', l: 'Bas de caisse D', c: 'M', d: 'bdc', p: 'bdc', court: 'Bas de caisse D' },
  { id: 'pavillon', l: 'Pavillon', c: 'X', d: 'pavillon', p: 'pavillon', court: 'Pavillon' },
  { id: 'ailearg', l: 'Aile ARG', c: 'L', d: 'ailear', p: 'ailear', court: 'Aile ARG' },
  { id: 'aileard', l: 'Aile ARD', c: 'L', d: 'ailear', p: 'ailear', court: 'Aile ARD' },
  { id: 'hayon', l: 'Hayon / coffre', c: 'L', d: 'hayon', p: 'hayon', court: 'Hayon / coffre' },
  { id: 'pcar', l: 'Pare-chocs AR', c: 'P', d: 'pc', p: 'pcar', court: 'Pare-chocs AR' },
];
export const EL = Object.fromEntries(ELEMENTS.map(e => [e.id, e]));

// Heures proposées [T1 dépose/repose, T2 tôlerie, peinture] – repris tels quels du prototype v1
export const PRE = {
  L: { leger: [0, 1, 2.5], moyen: [0.5, 2.5, 3], lourd: [0.5, 4, 3.5], ech: [1.5, 0, 3], pei: [0, 0.3, 2.5] },
  S: { leger: [0, 0.8, 2], moyen: [0.3, 2, 2.5], lourd: [0.3, 3, 2.8], ech: [1, 0, 2.5], pei: [0, 0.3, 2] },
  M: { leger: [0, 0.8, 1.8], moyen: [0, 1.8, 2.2], lourd: [0.3, 3, 2.5], ech: [2, 0, 2.5], pei: [0, 0.3, 1.8] },
  P: { leger: [0.5, 0.7, 2], moyen: [0.8, 1.5, 2.5], lourd: [0.8, 2.5, 2.8], ech: [0.8, 0, 2.5], pei: [0.5, 0.3, 2.2] },
  X: { leger: [0, 1.5, 3.5], moyen: [0.5, 3, 4], lourd: [1, 5, 4.5], ech: [6, 0, 4.5], pei: [0, 0.5, 3.5] },
  R: { leger: [0, 0.3, 0.8], moyen: [0.2, 0.5, 1], lourd: [0.3, 0.8, 1], ech: [0.3, 0, 1], pei: [0.2, 0.2, 0.8] },
};

export const OPS = { rep: 'Réparation + peinture', ech: 'Échange + peinture', pei: 'Peinture seule' };
export const OPS_COURT = { rep: 'Réparation', ech: 'Échange', pei: 'Peinture seule' };
export const NIV = { leger: 'Léger', moyen: 'Moyen', lourd: 'Lourd' };
export const TAILLES = { s: 'Petite', m: 'Moyenne', l: 'Grande', xl: 'Très grande' };
export const TAILLES_DIM = { s: '< 2 cm', m: '2 à 5 cm', l: '5 à 10 cm', xl: '> 10 cm' };
export const EMPL = { libre: 'Zone dégagée', bord: 'Bord ou renfort', ligne: 'Ligne de caractère' };
export const STATUTS = { brouillon: 'Brouillon', envoye: 'Envoyé', accepte: 'Accepté', refuse: 'Refusé' };
