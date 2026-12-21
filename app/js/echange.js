// Export / import en texte : PREFIXE + "z" (JSON compressé deflate) ou "j" (JSON brut) + base64url, une seule ligne.
export const P_DEVIS = 'VZDEVIS1:', P_SAUV = 'VZSAUV1:', P_REGL = 'VZREGL1:';
const TYPES = { [P_DEVIS]: 'devis', [P_SAUV]: 'sauvegarde', [P_REGL]: 'reglages' };

const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = t => { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };

async function flux(u8, Classe) {
  const s = new Blob([u8]).stream().pipeThrough(new Classe('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

export async function encoder(prefixe, obj) {
  const brut = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream === 'function') {
    try { return prefixe + 'z' + b64(await flux(brut, CompressionStream)); } catch (e) { /* repli */ }
  }
  return prefixe + 'j' + b64(brut);
}

// Retrouve le bloc dans un texte collé (tolère espaces, retours à la ligne ajoutés par les messageries)
export async function decoder(texte) {
  const t = String(texte || '').replace(/\s+/g, '');
  for (const p of [P_DEVIS, P_SAUV, P_REGL]) {
    const i = t.indexOf(p); if (i < 0) continue;
    const m = /^[A-Za-z0-9_-]+/.exec(t.slice(i + p.length)); if (!m) continue;
    const mode = m[0][0], corps = m[0].slice(1);
    let u8 = unb64(corps);
    if (mode === 'z') {
      if (typeof DecompressionStream !== 'function') throw new Error('Ce téléphone est trop ancien pour lire ce bloc.');
      u8 = await flux(u8, DecompressionStream);
    }
    return { type: TYPES[p], donnees: JSON.parse(new TextDecoder().decode(u8)) };
  }
  throw new Error('Rien de reconnu dans ce texte. Il doit commencer par VZDEVIS1:, VZREGL1: ou VZSAUV1:.');
}
