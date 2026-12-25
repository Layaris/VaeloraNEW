// Salvataggio dei personaggi sul dispositivo (IndexedDB). Funziona nella pagina e dentro al Worker.
import { converti } from '@vaelora/shared';
import type { Salvataggio } from '../nucleo.ts';

const BASE = 'vaelora', CASSETTO = 'personaggi';
function apri(): Promise<IDBDatabase> {
  return new Promise((si, no) => {
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(CASSETTO);
    r.onsuccess = () => si(r.result); r.onerror = () => no(r.error);
  });
}
async function fai<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await apri();
  try {
    return await new Promise<T>((si, no) => {
      const tx = db.transaction(CASSETTO, modo), r = f(tx.objectStore(CASSETTO));
      tx.oncomplete = () => si(r.result); tx.onerror = tx.onabort = () => no(tx.error);
    });
  } finally { db.close(); }
}
export const deposito = {
  leggi: (chiave: string) => fai<Salvataggio | undefined>('readonly', (s) => s.get(chiave)).then(converti),
  scrivi: (chiave: string, v: Salvataggio) => fai('readwrite', (s) => s.put(v, chiave)),
  cancella: (chiave: string) => fai('readwrite', (s) => s.delete(chiave)),
  tutti: () => fai<Salvataggio[]>('readonly', (s) => s.getAll()).then((l) => l.map(converti)),
};
