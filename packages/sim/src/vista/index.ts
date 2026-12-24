// Che cosa vede ogni giocatore: appare, sparisce, fotografie con le sole differenze, stato cambiato.
import { FOTO_AL_SECONDO, PASSO, type Evento, type IdEntita, type RigaFoto, type SchedaEntita, type StatoGiocatore } from '@vaelora/protocol';
import type { Destinatari, Entita, Mondo } from '../nucleo.ts';

export function scheda(e: Entita): SchedaEntita {
  return {
    id: e.id, tipo: e.tipo, modello: e.modello, nome: e.nome, livello: e.livello, x: giro(e.x, 100), z: giro(e.z, 100), dir: giro(e.dir, 100), vita: e.vita, vitaMax: e.vitaMax,
    ...(e.regno && { regno: e.regno }), ...(e.corpo && { corpo: e.corpo }), ...(e.aspetto && { aspetto: { ...e.aspetto } }), ...(e.rarita && { rarita: e.rarita }), ...(e.ostile !== undefined && { ostile: e.ostile }),
  };
}
const OGNI = Math.round(1 / FOTO_AL_SECONDO / PASSO);
const giro = (n: number, u: number) => Math.round(n * u) / u;

export function creaVista(m: Mondo, raggio: number) {
  const code = new Map<IdEntita, Evento[]>();
  /** per giocatore: entità viste e ultima riga mandata */
  const viste = new Map<IdEntita, Map<IdEntita, string>>();
  /** per giocatore: versione della scheda già mandata di ogni entità */
  const versioni = new Map<IdEntita, Map<IdEntita, string>>();
  const versione = (e: Entita) => `${e.nome}|${e.livello}|${e.vitaMax}|${e.ostile}|${e.aspetto ? `${e.aspetto.arma},${e.aspetto.armatura},${e.aspetto.piuArma},${e.aspetto.piuArmatura}` : ''}`;

  const riga = (e: Entita): RigaFoto => ({ id: e.id, x: giro(e.x, 100), z: giro(e.z, 100), dir: giro(e.dir, 100), azione: e.azione, vita: giro(Math.max(0, e.vita) / e.vitaMax, 1000) });
  const firma = (r: RigaFoto) => `${r.x},${r.z},${r.dir},${r.azione},${r.vita}`;

  function manda(ev: Evento, a: Destinatari) {
    if (a === 'tutti') { for (const c of code.values()) c.push(ev); return; }
    if ('solo' in a) { code.get(a.solo)?.push(ev); return; }
    if ('a' in a) { for (const id of a.a) code.get(id)?.push(ev); return; }
    const r = 'tipo' in a.vicino ? raggio : a.vicino.raggio ?? raggio;   // si può passare un'entità: il suo raggio è quello del corpo, non della vista
    for (const [id, c] of code) { const g = m.giocatori.get(id); if (g && Math.hypot(g.x - a.vicino.x, g.z - a.vicino.z) <= r) c.push(ev); }
  }
  function guarda(g: Entita) {
    const mie = viste.get(g.id)!, coda = code.get(g.id)!;
    const ora = m.vicine(g.x, g.z, raggio + 8, undefined, true), presenti = new Set<IdEntita>(), righe: RigaFoto[] = [];
    for (const e of ora) {
      if (e.visibileA && !e.visibileA.includes(g.id)) continue;      // non è per lui: sparisce da sola se il campo cambia
      const gia = mie.has(e.id);
      if (!gia && e.tipo !== 'pietra' && Math.hypot(e.x - g.x, e.z - g.z) > raggio) continue;   // esce a raggio + 8: niente tremolii
      presenti.add(e.id);
      const r = riga(e), f = firma(r);
      // Cambio di livello, nome o aspetto (arma nuova): la scheda si rimanda con lo stesso id.
      const v = versione(e), nuova = !gia || versioni.get(g.id)!.get(e.id) !== v;
      if (nuova) { coda.push({ t: 'appare', e: scheda(e) }); versioni.get(g.id)!.set(e.id, v); }
      // La scheda non dice l'azione: chi appare mentre corre o è a terra ha bisogno subito della sua riga.
      if (nuova ? e.azione !== 'fermo' : mie.get(e.id) !== f) righe.push(r);
      mie.set(e.id, f);
    }
    for (const id of mie.keys()) if (!presenti.has(id)) { mie.delete(id); versioni.get(g.id)!.delete(id); coda.push({ t: 'sparisce', id, motivo: 'lontano' }); }
    if (righe.length) coda.push({ t: 'foto', ora: m.ora, n: g.g!.n, righe });
  }
  function mandaStato(g: Entita) {
    const d = g.g!; if (!d.sporco.size) return;
    const p: Partial<StatoGiocatore> = {};
    for (const k of d.sporco) (p as any)[k] = structuredClone(d.stato[k]);
    d.sporco.clear(); code.get(g.id)!.push({ t: 'stato', stato: p });
  }
  return {
    manda,
    entra(e: Entita) {
      code.set(e.id, []); viste.set(e.id, new Map()); versioni.set(e.id, new Map()); e.g!.sporco.clear();
      code.get(e.id)!.push({ t: 'benvenuto', io: e.id, ora: m.ora, mappa: m.mappa.id, seme: m.seme, stato: structuredClone(e.g!.stato) });
      guarda(e);
    },
    esce(id: IdEntita) { code.delete(id); viste.delete(id); versioni.delete(id); },
    tolta(e: Entita, motivo: 'morto' | 'raccolto' | 'uscito') { for (const [id, mie] of viste) if (mie.delete(e.id)) { versioni.get(id)!.delete(e.id); code.get(id)!.push({ t: 'sparisce', id: e.id, motivo }); } },
    /** stato e fotografia partono insieme, 10 volte al secondo: un pacchetto solo */
    passo() { if (m.passo % OGNI === 0) for (const g of m.giocatori.values()) if (code.has(g.id)) { mandaStato(g); guarda(g); } },
    ritira(id: IdEntita): Evento[] { const c = code.get(id); if (!c?.length) return []; code.set(id, []); return c; },
  };
}
