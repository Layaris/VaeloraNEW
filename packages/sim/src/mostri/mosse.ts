// Le mosse dei mostri: quella base con impatto ritardato e quelle forti, sempre annunciate a terra con 'pericolo'.
import type { Entita, Mondo } from '../nucleo.ts';
import type { Mente } from './index.ts';
import type { Indole } from './indole.ts';
import { angolo, dist } from './comune.ts';

const MORSO = { durata: 0.9, impatto: 0.42 }, TIRO = { durata: 1.1, impatto: 0.6, volo: 22 }, ULULATO = 1.4;
const PREAVVISO_CARICA = 0.8, VELOCITA_CARICA = 14, PREAVVISO_ZAMPATA = 1.1, RAGGIO_ZAMPATA = 2, PREAVVISO_BALZO = 1.2, RAGGIO_BALZO = 2.6, RAGGIO_ROGO = 2.2;
const COEFF = { carica: 1.6, zampata: 1.8, balzo: 1.8, rogo: 1.5 }, VELENO = 0.25;

export function creaMosse(m: Mondo, indole: (e: Entita) => Indole) {
  const s = m.s;
  const inPiedi = (e: Entita) => !e.morto && m.entita.get(e.id) === e;
  /** può ancora portare a termine il colpo: vivo e non stordito a metà */
  const libero = (e: Entita) => inPiedi(e) && e.azione !== 'stordito' && e.azione !== 'a_terra';
  function mossa(e: Entita, nome: string, durata: number, impatti: number[], b?: Entita, punto?: { x: number; z: number }) {
    e.azione = 'attacca'; e.azioneFinoA = m.ora + durata;
    m.manda({ t: 'mossa', chi: e.id, mossa: nome, dir: e.dir, durata, impatti, ...(b && { bersaglio: b.id }), ...(punto && { punto }) }, { vicino: e });
  }
  const colpisci = (e: Entita, b: Entita, coeff: number, nome: string, spinta?: number) => s.combattimento.infliggi?.(e, b, { coeff, tipo: 'normale', mossa: nome, ...(spinta && { spinta }) }) ?? 0;

  function base(e: Entita, b: Entita, limite: number) {
    const i = indole(e), nome = m.caso.prova(0.5) ? 'attacca1' : 'attacca2', t = i.distanza ? TIRO : MORSO, arrivo = t.impatto + (i.distanza ? dist(e, b) / TIRO.volo : 0);
    mossa(e, nome, t.durata, [arrivo], b);
    m.dopo(arrivo, () => {
      if (!libero(e) || !inPiedi(b) || dist(e, b) > limite) return;
      if (!i.distanza && Math.abs(angolo(Math.atan2(b.x - e.x, b.z - e.z) - e.dir)) > 1.2) return;   // si è spostato di lato in tempo
      const fatto = colpisci(e, b, 1, nome);
      if (i.veleno && fatto > 0 && !b.morto) s.combattimento.effetto?.(b, { id: 'veleno', durata: i.veleno, valore: Math.max(1, Math.round(e.attacco * VELENO)), da: e });
    });
  }
  function carica(e: Entita, ia: Mente, b: Entita, ancora: number) {
    const d = dist(e, b), lunghezza = Math.min(16, d + 4); e.dir = Math.atan2(b.x - e.x, b.z - e.z); const dir = e.dir;
    mossa(e, 'attacca2', PREAVVISO_CARICA + lunghezza / VELOCITA_CARICA, [PREAVVISO_CARICA], b);
    s.combattimento.pericolo?.(e, { tipo: 'linea', lunghezza, larghezza: e.raggio * 2 + 0.8 }, e.x, e.z, dir, PREAVVISO_CARICA, () => {
      if (libero(e)) ia.corsa = { dir, resta: lunghezza, vel: VELOCITA_CARICA, presi: new Set(), ancora };
    });
  }
  /** un passo della corsa di una carica o di un balzo */
  function corri(e: Entita, ia: Mente, dt: number, sposta: (e: Entita, dx: number, dz: number) => boolean) {
    const c = ia.corsa!, passo = Math.min(c.resta, c.vel * dt);
    e.dir = c.dir; e.azione = 'corre'; c.resta -= passo;
    const bloccato = !sposta(e, Math.sin(c.dir) * passo, Math.cos(c.dir) * passo);
    if (!c.innocua) for (const g of m.vicine(e.x, e.z, e.raggio + 0.9, 'giocatore')) if (!c.presi.has(g.id)) { c.presi.add(g.id); colpisci(e, g, COEFF.carica, 'attacca2', 2.5); }
    if (c.resta > 0.01 && !bloccato) return;
    ia.corsa = null; e.azione = 'fermo'; e.azioneFinoA = m.ora + 0.5;
    const b = m.giocatori.get(ia.bersaglio ?? -1);
    if (c.ancora > 0 && b && !b.morto) carica(e, ia, b, c.ancora - 1);
    else ia.prossimoAttacco = m.ora + 1.5;
  }
  function zampata(e: Entita, b: Entita) {
    const a = e.raggio + 1, x = e.x + Math.sin(e.dir) * a, z = e.z + Math.cos(e.dir) * a;
    mossa(e, 'attacca2', PREAVVISO_ZAMPATA + 0.4, [PREAVVISO_ZAMPATA], b);
    s.combattimento.pericolo?.(e, { tipo: 'cerchio', raggio: RAGGIO_ZAMPATA }, x, z, e.dir, PREAVVISO_ZAMPATA, { coeff: COEFF.zampata, tipo: 'normale', mossa: 'attacca2', spinta: 1.5 });
  }
  function balzo(e: Entita, ia: Mente, b: Entita) {
    const x = b.x, z = b.z, d = Math.hypot(x - e.x, z - e.z), dir = Math.atan2(x - e.x, z - e.z), volo = 0.35;
    mossa(e, 'attacca2', PREAVVISO_BALZO + 0.3, [PREAVVISO_BALZO], b, { x, z });
    m.dopo(PREAVVISO_BALZO - volo, () => { if (libero(e)) ia.corsa = { dir, resta: d, vel: d / volo, presi: new Set(), innocua: true, ancora: 0 }; });
    s.combattimento.pericolo?.(e, { tipo: 'cerchio', raggio: RAGGIO_BALZO }, x, z, dir, PREAVVISO_BALZO, { coeff: COEFF.balzo, tipo: 'normale', mossa: 'attacca2', spinta: 2 });
  }
  return {
    base, carica, corri,
    /** ritorna false se la distanza non è giusta: riproverà */
    speciale(e: Entita, ia: Mente, b: Entita, d: number): boolean {
      const i = indole(e);
      switch (i.speciale) {
        case 'carica': case 'doppiaCarica': if (d < 3.5 || d > 13) return false; carica(e, ia, b, i.speciale === 'carica' ? 0 : 1); break;
        case 'zampata': if (d > e.raggio + b.raggio + 2.4) return false; zampata(e, b); break;
        case 'balzo': if (d < 3 || d > 14) return false; balzo(e, ia, b); break;
        case 'bersaglioATerra': if (d > 15) return false;
          mossa(e, 'attacca2', 1.4, [1.2], b, { x: b.x, z: b.z });
          s.combattimento.pericolo?.(e, { tipo: 'cerchio', raggio: RAGGIO_ROGO }, b.x, b.z, 0, 1.2, { coeff: COEFF.rogo, tipo: 'normale', mossa: 'attacca2' }); break;
        default: return false;
      }
      ia.prossimoAttacco = e.azioneFinoA + i.cadenza;
      return true;
    },
    ulula(e: Entita, f: () => void) { mossa(e, 'ululato', ULULATO, [ULULATO * 0.5]); m.dopo(ULULATO * 0.5, () => { if (inPiedi(e)) f(); }); },
    /** il ruggito del Vecchio Squarcio: chi è vicino resta rallentato dalla paura */
    spaventa(e: Entita) { for (const g of m.vicine(e.x, e.z, 8, 'giocatore')) s.combattimento.effetto?.(g, { id: 'rallentamento', durata: 2.5, valore: 0.4, da: e }); },
  };
}
