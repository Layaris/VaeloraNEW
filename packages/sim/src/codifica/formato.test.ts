// Il formato dei messaggi binari. Sta in un file da solo: i nomi prendono un numero nell'ordine in cui si dicono, e le altre prove lo cambierebbero.
import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import type { Comando } from '@vaelora/protocol';
import { VERSIONE_CODIFICA, creaCodificatore, scriviComando } from './index.ts';

const pericoli = ([{ tipo: 'cerchio', raggio: 3 }, { tipo: 'anello', interno: 2, raggio: 6 }, { tipo: 'cono', raggio: 5, angolo: 1.5 }, { tipo: 'linea', lunghezza: 12, larghezza: 2 }] as const).map((forma, id) => ({ t: 'pericolo' as const, id, chi: 7, forma, x: 1, z: 2, dir: Math.PI / 2, durata: 1.2 }));
it('il formato: se questa impronta cambia, alzare VERSIONE_CODIFICA in codifica/rete.ts e scrivere qui la nuova', () => {
  const e = creaCodificatore()([
    { t: 'foto', ora: 12.35, n: 42, righe: [{ id: 7, x: 10.5, z: -10, dir: 1, azione: 'corre', vita: 0.5 }] }, { t: 'foto', ora: 12.45, n: 43, righe: [{ id: 7, x: 11, z: -10, dir: 1, azione: 'morto', vita: 0 }] },
    { t: 'colpo', da: 1, a: 7, danno: 300, critico: true, tipo: 'abilita', vita: 38, mossa: 'taglio', spinta: -1 }, { t: 'mossa', chi: 7, mossa: 'taglio', dir: 1, durata: 0.6, impatti: [0.2], punto: { x: 1, z: 2 }, bersaglio: 1, resta: 3, grado: 'A' },
    ...pericoli, { t: 'sparisce', id: 7, motivo: 'raccolto' }, { t: 'correggi', n: 5, x: 1.5, z: -3 }, { t: 'eco', ms: 99, ora: 3.05 }, { t: 'effetto', su: 7, id: 'veleno', durata: 2, attivo: true, grado: 'S' }, { t: 'esperienza', quanta: 1, base: 1, bonusGruppo: 0, affiatamento: 0, catena: 0 }]);
  const c = ([{ t: 'muovi', n: 9, dx: 1, dz: 0, x: 5, z: 6 }, { t: 'muovi', n: 9, dx: 0, dz: 1, x: 5, z: 6, salto: true }, { t: 'attacca', n: 5, dir: 1, bersaglio: 3 }, { t: 'abilita', n: 6, id: 'x', dir: 1, bersaglio: 2, punto: { x: 1.5, z: -2 }, carico: true }, { t: 'schiva', n: 9, dir: 1 }, { t: 'eco', ms: 99 }, { t: 'ordina' }] as Comando[]).map(scriviComando);
  const h = createHash('sha1'); for (const b of [e, ...c]) h.update(b); expect([VERSIONE_CODIFICA, h.digest('hex')]).toEqual([4, 'cb8a562b21392ba6dec5ffc7fb9fa4fab6f112a4']);
});
