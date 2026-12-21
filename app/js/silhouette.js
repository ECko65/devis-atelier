// Silhouette de voiture vue de dessus, avant en haut. Gauche du véhicule = gauche de l'image.
// Chaque zone : [id élément, forme SVG, x et y du libellé, libellé, rotation du libellé]
const ZONES = [
  ['pcav', 'M58 46 Q120 14 182 46 L186 66 L54 66 Z', 120, 50, 'PC AV', 0],
  ['capot', 'M72 70 L168 70 L163 160 L77 160 Z', 120, 112, 'Capot', 0],
  ['aileavg', 'M50 62 Q34 70 30 92 L30 160 L73 160 L68 70 Z', 51, 116, 'Aile AVG', -90],
  ['aileavd', 'M190 62 Q206 70 210 92 L210 160 L167 160 L172 70 Z', 189, 116, 'Aile AVD', 90],
  ['porteavg', 'M30 164 L68 164 L68 254 L30 254 Z', 49, 209, 'Porte AVG', -90],
  ['porteavd', 'M172 164 L210 164 L210 254 L172 254 Z', 191, 209, 'Porte AVD', 90],
  ['portearg', 'M30 258 L68 258 L68 344 L30 344 Z', 49, 301, 'Porte ARG', -90],
  ['porteard', 'M172 258 L210 258 L210 344 L172 344 Z', 191, 301, 'Porte ARD', 90],
  ['ailearg', 'M30 348 L68 348 L68 430 L54 430 Q32 420 30 400 Z', 49, 386, 'Aile ARG', -90],
  ['aileard', 'M172 348 L210 348 L210 400 Q208 420 186 430 L172 430 Z', 191, 386, 'Aile ARD', 90],
  ['pavillon', 'M76 206 L164 206 L164 330 L76 330 Z', 120, 268, 'Pavillon', 0],
  ['hayon', 'M74 368 L166 368 L164 428 L76 428 Z', 120, 398, 'Hayon', 0],
  ['pcar', 'M54 434 L186 434 L182 452 Q120 474 58 452 Z', 120, 450, 'PC AR', 0],
  ['bdcg', 'M8 168 L26 168 L26 340 L8 340 Z', 17, 254, 'Bas de caisse', -90],
  ['bdcd', 'M214 168 L232 168 L232 340 L214 340 Z', 223, 254, 'Bas de caisse', 90],
  ['retrog', 'M0 136 L27 136 L27 164 L0 164 Z', 13.5, 150, 'Rétro', 0],
  ['retrod', 'M213 136 L240 136 L240 164 L213 164 Z', 226.5, 150, 'Rétro', 0],
];

export function silhouetteSVG(choisis, nouveau = '') {
  const z = ZONES.map(([id, d, x, y, t, rot]) => {
    const on = choisis.has(id) ? ' on' : '', neuf = id === nouveau ? ' neuf' : '';
    const tr = rot ? ` transform="rotate(${rot} ${x} ${y})"` : '';
    return `<path class="z${on}${neuf}" d="${d}" data-zone="${id}" role="button" aria-label="${t}"/>` +
      `<text class="${(on + neuf).trim()}" x="${x}" y="${y}"${tr}${t === 'Rétro' ? ' style="font-size:7.5px"' : t.length > 9 ? ' style="font-size:10px"' : ''}>${t}</text>`;
  }).join('');
  return `<svg viewBox="0 0 240 478" xmlns="http://www.w3.org/2000/svg" aria-label="Voiture vue de dessus, avant en haut">
  <text class="avant" x="120" y="8">▲ AVANT</text>
  <path class="vitre" d="M77 164 L163 164 L160 202 L80 202 Z"/>
  <path class="vitre" d="M76 334 L164 334 L166 364 L74 364 Z"/>
  ${z}</svg>`;
}
