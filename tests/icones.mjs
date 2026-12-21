// Génère les icônes PNG de l'appli depuis charte/icone.svg et charte/icone-maskable.svg
import { chromium } from 'playwright';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const b = await chromium.launch(), p = await b.newPage();
const svg = f => fs.readFileSync(new URL('../charte/' + f, import.meta.url), 'utf8');
for (const [f, taille, sortie] of [['icone.svg', 180, 'icone-180'], ['icone.svg', 192, 'icone-192'], ['icone.svg', 512, 'icone-512'], ['icone-maskable.svg', 512, 'icone-maskable-512']]) {
  await p.setViewportSize({ width: taille, height: taille });
  await p.setContent(`<style>*{margin:0}svg{width:${taille}px;height:${taille}px;display:block}</style>${svg(f)}`);
  await p.screenshot({ path: fileURLToPath(new URL(`../app/icons/${sortie}.png`, import.meta.url)) });
}
await b.close();
