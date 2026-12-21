// Stockage local IndexedDB : magasin "devis" (clé id) et magasin "reglages" (clé k).
const NOM = 'vz-devis', VER = 1;
let dbP = null;

function ouvrir() {
  if (dbP) return dbP;
  dbP = new Promise((ok, ko) => {
    const r = indexedDB.open(NOM, VER);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('devis')) db.createObjectStore('devis', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('reglages')) db.createObjectStore('reglages', { keyPath: 'k' });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  return dbP;
}

async function tx(store, mode, fn) {
  const db = await ouvrir();
  return new Promise((ok, ko) => {
    const t = db.transaction(store, mode), s = t.objectStore(store);
    let res; const r = fn(s);
    if (r) r.onsuccess = () => { res = r.result; };
    t.oncomplete = () => ok(res);
    t.onerror = () => ko(t.error);
    t.onabort = () => ko(t.error);
  });
}

export const tousDevis = () => tx('devis', 'readonly', s => s.getAll()).then(l => l || []);
export const lireDevis = id => tx('devis', 'readonly', s => s.get(id));
export const ecrireDevis = d => tx('devis', 'readwrite', s => s.put(JSON.parse(JSON.stringify(d))));
export const supprimerDevis = id => tx('devis', 'readwrite', s => s.delete(id));
export const lireReglage = k => tx('reglages', 'readonly', s => s.get(k)).then(r => r ? r.v : undefined);
export const ecrireReglage = (k, v) => tx('reglages', 'readwrite', s => s.put({ k, v: JSON.parse(JSON.stringify(v)) }));
export const tousReglages = () => tx('reglages', 'readonly', s => s.getAll()).then(l => l || []);
export async function viderDevis() { return tx('devis', 'readwrite', s => s.clear()); }

// Demande au navigateur de ne pas effacer les données (iOS / Android)
export function demanderPersistance() { try { navigator.storage?.persist?.(); } catch (e) { /* rien */ } }
