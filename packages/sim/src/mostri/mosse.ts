// Le mosse dei mostri: quella base con impatto ritardato e quelle forti, sempre annunciate a terra con 'pericolo'.
import type { Entita, Mondo } from '../nucleo.ts';
import { NUMERI_CRIPTA } from '@vaelora/shared';
import type { Mente } from './index.ts';
import type { Indole } from './indole.ts';
import { angolo, dist } from './comune.ts';
import { SCOPERTO as SBILANCIATO } from '../combattimento/index.ts';

const MORSO = { durata: 0.9, impatto: 0.42 }, TIRO = { durata: 1.1, impatto: 0.6, volo: 22 }, ULULATO = 1.4;
const PREAVVISO_CARICA = 0.8, VELOCITA_CARICA = 14, PREAVVISO_ZAMPATA = 1.1, RAGGIO_ZAMPATA = 2, PREAVVISO_BALZO = 1.2, RAGGIO_BALZO = 2.6, RAGGIO_ROGO = 2.2;
const COEFF = { carica: 1.6, zampata: 1.8, balzo: 1.8, rogo: 1.5, schizzo: 0.9, affondo: 1.6, rintocco: 1.5, rete: 0.3, spalle: 1.7, frecce: 1.2 }, VELENO = 0.25;
const SCHIZZO = { avviso: 1, raggio: 2.2, lontano: 9, sec: 2.5, lento: 0.35 }, AFFONDO = { avviso: 0.8, lunga: 5, larga: 1.4 }, RINTOCCO = 1.4, RETE = { avviso: 0.9, raggio: 1.7, lontano: 10, sec: 1.2 }, FUMO = { raggio: 4, sec: 2, oltre: 4 }, SCOPERTO = 2, FRECCIA = 0.3, FRECCE = { avviso: 1, lunga: 15, larga: 1, apre: 0.24 }, SPALLE = { avviso: 0.9, raggio: 1.8, oltre: 1.6 };

export function creaMosse(m: Mondo, indole: (e: Entita) => Indole) {
  const s = m.s;
  const inPiedi = (e: Entita) => !e.morto && m.entita.get(e.id) === e;
  /** può ancora portare a termine il colpo: vivo e non stordito a metà */
  const libero = (e: Entita) => inPiedi(e) && s.combattimento.puoAgire(e);
  function mossa(e: Entita, nome: string, durata: number, impatti: number[], b?: Entita, punto?: { x: number; z: number }) {
    if (indole(e).ombra) s.combattimento.togliEffetto(e, 'velo');   // chi colpisce si mostra
    e.azione = 'attacca'; e.azioneFinoA = m.ora + durata;
    m.manda({ t: 'mossa', chi: e.id, mossa: nome, dir: e.dir, durata, impatti, ...(b && { bersaglio: b.id }), ...(punto && { punto }) }, { vicino: e });
  }
  const colpisci = (e: Entita, b: Entita, coeff: number, nome: string, spinta?: number) => s.combattimento.infliggi(e, b, { coeff, tipo: 'normale', mossa: nome, ...(spinta && { spinta }) });

  /** chi porta il fuoco lascia una bruciatura */
  const scotta = (e: Entita, b: Entita) => { const sec = indole(e).brucia; if (sec && !b.morto) s.combattimento.effetto(b, { id: 'bruciatura', durata: sec, valore: Math.max(1, Math.round(e.attacco * VELENO)), da: e }); };
  const avvelena = (e: Entita, b: Entita, sec: number) => { if (!b.morto) s.combattimento.effetto(b, { id: 'veleno', durata: sec, valore: Math.max(1, Math.round(e.attacco * VELENO)), da: e }); };
  function base(e: Entita, b: Entita, limite: number) {
    const i = indole(e), nome = m.caso.prova(0.5) ? 'attacca1' : i.colpo?.altro ?? 'attacca2', t = i.distanza ? TIRO : i.colpo ?? MORSO, arrivo = t.impatto + (i.distanza ? dist(e, b) / TIRO.volo : 0);
    mossa(e, nome, t.durata, [arrivo], b);
    m.dopo(arrivo, () => {
      if (!libero(e) || !inPiedi(b) || dist(e, b) > limite) return;
      if (!i.distanza && Math.abs(angolo(Math.atan2(b.x - e.x, b.z - e.z) - e.dir)) > 1.2) return;   // si è spostato di lato in tempo
      const fatto = colpisci(e, b, 1, nome);
      if (fatto > 0) { if (i.veleno) avvelena(e, b, i.veleno); if (i.rallenta && !b.morto) s.combattimento.effetto(b, { id: 'rallentamento', durata: i.rallenta, valore: FRECCIA, da: e }); if (i.bruciaMana && b.g) { b.g.stato.mana = Math.max(0, b.g.stato.mana - Math.round(b.g.stato.manaMax * i.bruciaMana)); m.sporca(b, 'mana'); } scotta(e, b); }
    });
  }
  function carica(e: Entita, ia: Mente, b: Entita, ancora: number) {
    const d = dist(e, b), lunghezza = Math.min(16, d + 4); e.dir = Math.atan2(b.x - e.x, b.z - e.z); const dir = e.dir;
    mossa(e, 'attacca2', PREAVVISO_CARICA + lunghezza / VELOCITA_CARICA, [PREAVVISO_CARICA], b);
    s.combattimento.pericolo(e, { tipo: 'linea', lunghezza, larghezza: e.raggio * 2 + 0.8 }, e.x, e.z, dir, PREAVVISO_CARICA, () => {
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
    s.combattimento.pericolo(e, { tipo: 'cerchio', raggio: RAGGIO_ZAMPATA }, x, z, e.dir, PREAVVISO_ZAMPATA, { coeff: COEFF.zampata, tipo: 'normale', mossa: 'attacca2', spinta: 1.5 });
  }
  function balzo(e: Entita, ia: Mente, b: Entita) {
    const x = b.x, z = b.z, d = Math.hypot(x - e.x, z - e.z), dir = Math.atan2(x - e.x, z - e.z), volo = 0.35;
    mossa(e, 'attacca2', PREAVVISO_BALZO + 0.3, [PREAVVISO_BALZO], b, { x, z });
    m.dopo(PREAVVISO_BALZO - volo, () => { if (libero(e)) ia.corsa = { dir, resta: d, vel: d / volo, presi: new Set(), innocua: true, ancora: 0 }; });
    s.combattimento.pericolo(e, { tipo: 'cerchio', raggio: RAGGIO_BALZO }, x, z, dir, PREAVVISO_BALZO, { coeff: COEFF.balzo, tipo: 'normale', mossa: 'attacca2', spinta: 2 });
  }
  /** passa oltre la preda e colpisce il punto dov'era: chi si sposta la vede sbucare alle spalle senza danno */
  function alleSpalle(e: Entita, ia: Mente, b: Entita) {
    const x = b.x, z = b.z, dir = Math.atan2(x - e.x, z - e.z), d = Math.hypot(x - e.x, z - e.z) + b.raggio + e.raggio + SPALLE.oltre, volo = 0.3;
    mossa(e, 'attacca2', SPALLE.avviso + 0.3, [SPALLE.avviso], b, { x, z });
    m.dopo(SPALLE.avviso - volo, () => { if (libero(e)) ia.corsa = { dir, resta: d, vel: d / volo, presi: new Set(), innocua: true, ancora: 0 }; });
    s.combattimento.pericolo(e, { tipo: 'cerchio', raggio: SPALLE.raggio }, x, z, dir, SPALLE.avviso, { coeff: COEFF.spalle, tipo: 'normale', mossa: 'attacca2' });
  }
  return {
    base, carica, corri,
    /** ritorna false se la distanza non è giusta: riproverà */
    speciale(e: Entita, ia: Mente, b: Entita, d: number): boolean {
      const i = indole(e);
      switch (i.speciale) {
        case 'carica': case 'doppiaCarica': case 'triplaCarica': if (d < 3.5 || d > 13) return false; carica(e, ia, b, i.speciale === 'carica' ? 0 : i.speciale === 'doppiaCarica' ? 1 : 2); break;
        case 'zampata': if (d > e.raggio + b.raggio + 2.4) return false; zampata(e, b); break;
        case 'triplaZampata': { if (d > e.raggio + b.raggio + 2.4) return false; zampata(e, b); let n = 1;
          const ancora = () => { if (!libero(e)) return; if (n++ < 3) { if (inPiedi(b)) e.dir = Math.atan2(b.x - e.x, b.z - e.z); zampata(e, b); m.dopo(PREAVVISO_ZAMPATA + 0.25, ancora); ia.prossimoAttacco = e.azioneFinoA + i.cadenza; return; }
            e.azione = 'fermo'; e.azioneFinoA = m.ora + SCOPERTO; ia.prossimoAttacco = e.azioneFinoA; s.combattimento.effetto(e, { id: 'scoperto', durata: SCOPERTO, stat: { dannoSubito: SBILANCIATO.danno }, da: e }); };
          m.dopo(PREAVVISO_ZAMPATA + 0.25, ancora); break; }
        case 'doppiaZampata': if (d > e.raggio + b.raggio + 2.4) return false; zampata(e, b);
          m.dopo(PREAVVISO_ZAMPATA + 0.25, () => { if (!libero(e) || !inPiedi(b) || dist(e, b) > e.raggio + b.raggio + 5) return; e.dir = Math.atan2(b.x - e.x, b.z - e.z); zampata(e, b); ia.prossimoAttacco = e.azioneFinoA + i.cadenza; }); break;
        case 'alleSpalle': if (d < 2 || d > 12) return false; alleSpalle(e, ia, b); break;
        case 'schizzo': if (d > SCHIZZO.lontano) return false; mossa(e, i.colpo?.altro ?? 'attacca2', SCHIZZO.avviso + 0.3, [SCHIZZO.avviso], b, { x: b.x, z: b.z });
          s.combattimento.pericolo(e, { tipo: 'cerchio', raggio: SCHIZZO.raggio }, b.x, b.z, 0, SCHIZZO.avviso, (presi) => { for (const g of presi) if (colpisci(e, g, COEFF.schizzo, 'attacca2') > 0 && !g.morto) s.combattimento.effetto(g, { id: 'rallentamento', durata: SCHIZZO.sec, valore: SCHIZZO.lento, da: e }); }); break;
        case 'affondo': if (d > AFFONDO.lunga) return false; e.dir = Math.atan2(b.x - e.x, b.z - e.z); mossa(e, 'attacca2', AFFONDO.avviso + 0.4, [AFFONDO.avviso], b);
          s.combattimento.pericolo(e, { tipo: 'linea', lunghezza: AFFONDO.lunga, larghezza: AFFONDO.larga }, e.x, e.z, e.dir, AFFONDO.avviso, (presi) => { for (const g of presi) if (colpisci(e, g, COEFF.affondo, 'attacca2', 1.5) > 0) scotta(e, g); }); break;
        case 'rintocco': { const r = i.rintocco!; if (d > r.raggio) return false; mossa(e, 'attacca2', RINTOCCO + 0.4, [RINTOCCO], b);
          s.combattimento.pericolo(e, { tipo: 'cerchio', raggio: r.raggio }, e.x, e.z, e.dir, RINTOCCO, (presi) => { for (const g of presi) if (colpisci(e, g, COEFF.rintocco, 'attacca2') > 0 && r.stordisce && !g.morto) s.combattimento.effetto(g, { id: 'stordimento', durata: r.stordisce, da: e }); }); break; }
        case 'treFrecce': { if (d > FRECCE.lunga) return false; e.dir = Math.atan2(b.x - e.x, b.z - e.z); mossa(e, 'attacca2', FRECCE.avviso + 0.4, [FRECCE.avviso], b); const presi1 = new Set<number>();
          for (const lato of [-1, 0, 1]) s.combattimento.pericolo(e, { tipo: 'linea', lunghezza: FRECCE.lunga, larghezza: FRECCE.larga }, e.x, e.z, e.dir + lato * FRECCE.apre, FRECCE.avviso, (presi) => { for (const g of presi) if (!presi1.has(g.id)) { presi1.add(g.id); colpisci(e, g, COEFF.frecce, 'attacca2'); } }); break; }
        case 'colpoATerra': { const c = NUMERI_CRIPTA.re.colpo; if (d > c.raggio) return false; mossa(e, 'attacca2', c.preavviso + 0.4, [c.preavviso], b);
          s.combattimento.pericolo(e, { tipo: 'cerchio', raggio: c.raggio }, e.x, e.z, e.dir, c.preavviso, { coeff: c.attacco, tipo: 'normale', mossa: 'attacca2', spinta: 2.5 }); break; }
        case 'rete': if (d < 2 || d > RETE.lontano) return false; mossa(e, 'attacca2', RETE.avviso + 0.4, [RETE.avviso], b, { x: b.x, z: b.z });
          s.combattimento.pericolo(e, { tipo: 'cerchio', raggio: RETE.raggio }, b.x, b.z, 0, RETE.avviso, (presi) => { for (const g of presi) if (colpisci(e, g, COEFF.rete, 'attacca2') > 0 && !g.morto) s.combattimento.effetto(g, { id: 'blocco', durata: RETE.sec, da: e }); }); break;
        case 'balzo': if (d < 3 || d > 14) return false; balzo(e, ia, b); break;
        case 'bersaglioATerra': if (d > 15) return false;
          mossa(e, 'attacca2', 1.4, [1.2], b, { x: b.x, z: b.z });
          s.combattimento.pericolo(e, { tipo: 'cerchio', raggio: RAGGIO_ROGO }, b.x, b.z, 0, 1.2, (presi) => { for (const g of presi) if (colpisci(e, g, COEFF.rogo, 'attacca2') > 0) scotta(e, g); }); break;
        default: return false;
      }
      ia.prossimoAttacco = e.azioneFinoA + i.cadenza;
      return true;
    },
    ulula(e: Entita, f: () => void, nome = 'ululato') { mossa(e, nome, ULULATO, [ULULATO * 0.5]); m.dopo(ULULATO * 0.5, () => { if (inPiedi(e)) f(); }); },
    /** il ruggito del Vecchio Squarcio: chi è vicino resta rallentato dalla paura */
    spaventa(e: Entita, raggio = 8) { for (const g of m.vicine(e.x, e.z, raggio, 'giocatore')) s.combattimento.effetto(g, { id: 'rallentamento', durata: 2.5, valore: 0.4, da: e }); },
    /** Varro: fumo ai piedi, chi è vicino rallenta, e lui è già dall'altra parte */
    fumo(e: Entita, ia: Mente, b: Entita) { for (const g of m.vicine(e.x, e.z, FUMO.raggio, 'giocatore')) s.combattimento.effetto(g, { id: 'rallentamento', durata: FUMO.sec, valore: SCHIZZO.lento, da: e }); const d = dist(e, b) + b.raggio + e.raggio + FUMO.oltre; ia.corsa = { dir: Math.atan2(b.x - e.x, b.z - e.z), resta: d, vel: d / 0.4, presi: new Set(), innocua: true, ancora: 0 }; },
    /** le api dell'Orso del Miele */
    api(e: Entita) { for (const g of m.vicine(e.x, e.z, 5, 'giocatore')) avvelena(e, g, 4); },
    /** più forte e più svelto finché lo scontro dura */
    infuria(e: Entita) { s.combattimento.effetto(e, { id: 'coraggio', durata: 600, stat: { attacco: 0.2, corsa: 0.2 }, da: e }); },
  };
}
