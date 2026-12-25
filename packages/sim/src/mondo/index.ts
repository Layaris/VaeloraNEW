// IL MONDO VIVO: i branchi della mappa nascono e ricompaiono; ogni tanto al posto di un mostro nasce una sorpresa (docs/30.3).
import { DATI, MOSTRI, TIPI_MOSTRO } from '@vaelora/shared';
import type { Entita, Mondo, SistemaMondo, Sorpresa } from '../nucleo.ts';
import { indoleDi } from '../mostri/indole.ts';
import { puntoLibero } from '../mostri/comune.ts';

/** ogni giocatore in più vicino accelera la ricomparsa, fino al massimo dei dati */
const AIUTO_FOLLA = 0.15, RAGGIO_FOLLA = 60, CONTROLLO = 10;
/** docs/30.3: per 90 secondi il branco si rigenera di continuo */
const SCIAME = { dura: 90, ricompare: 1.5, giocatori: 75 };
interface Posto { dato: string; branco: number; /** quale voce di mappa.branchi */ zona: number; /** secondi di ricomparsa, se non quelli del tipo */ attesa?: number; x: number; z: number; raggio: number; e: Entita | null; quando: number }

export function creaMondoVivo(m: Mondo): SistemaMondo {
  const posti: Posto[] = [];
  let branco = 0;
  const sciami = new Map<number, number>(); let prossimoSciame = DATI.regole.farming.sorprese.sciameOgniMinuti * 60;
  m.mappa.branchi.forEach((voce, zona) => { const b = voce.unico ? { ...voce, quanti: 1 } : voce;   // chi ha un nome proprio è uno solo

    const d = MOSTRI.get(b.mostro); if (!d) return;
    const squadra = indoleDi(d).squadra || b.quanti;
    for (let fatti = 0; fatti < b.quanti; ) {
      const n = Math.min(squadra, b.quanti - fatti), solo = n === b.quanti, c = solo ? b : puntoLibero(m, b.x, b.z, b.raggio);
      branco++;
      for (let k = 0; k < n; k++) posti.push({ dato: b.mostro, branco, zona, x: c.x, z: c.z, raggio: solo ? b.raggio : Math.min(b.raggio, 3 + n), e: null, quando: 0 });
      fatti += n;
    }
  });
  // i Covi (docs/30.6): squadre fitte attorno a un'élite, tutto torna dopo gli stessi minuti
  for (const c of m.mappa.covi ?? []) {
    const attesa = DATI.regole.farming.covi.ricomparsaMinuti * 60;
    for (let k = 0; k < c.quanti; k++) {
      const squadra = Math.floor(k / 5), a = squadra * 2.4, r = c.raggio * Math.sqrt((squadra + 0.5) / Math.ceil(c.quanti / 5)); if (k % 5 === 0) branco++;
      posti.push({ dato: c.mostri[squadra % c.mostri.length]!, branco, zona: -1, attesa, x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r, raggio: 4, e: null, quando: 0 });
    }
    if (c.elite) posti.push({ dato: c.elite, branco: ++branco, zona: -1, attesa, x: c.x, z: c.z, raggio: 1, e: null, quando: 0 });
  }
  // zone in fermento (docs/30.7): due branchi per mappa, ogni due ore dell'orologio vero cambiano posto. Spente finché i dati non dicono a che cosa va il 15%.
  const F = DATI.regole.farming.zoneInFermento, turno = () => Math.floor(m.adesso() / (F.ogniOre * 3600)), nate = new WeakMap<Entita, number>(); let zoneCalde: number[] = [], turnoCaldo = -1;
  const avvisa = (g?: Entita) => { for (const z of zoneCalde) m.manda({ t: 'annuncio', chiave: 'fermento', valori: { mostro: MOSTRI.get(m.mappa.branchi[z]!.mostro)!.nome, n: Math.round(F.bonus * 100) } }, g ? { solo: g.id } : 'tutti'); };
  function scaldano() {
    turnoCaldo = turno(); const tutte = m.mappa.branchi.map((_, i) => i).filter((i) => MOSTRI.has(m.mappa.branchi[i]!.mostro)), nuove = tutte.filter((i) => !zoneCalde.includes(i)), da = nuove.length >= F.perMappa ? nuove : tutte; zoneCalde = [];
    while (zoneCalde.length < F.perMappa && da.length) zoneCalde.push(da.splice(m.caso.intero(0, da.length - 1), 1)[0]!);
    avvisa();
  }
  m.quando('entrato', ({ chi }) => avvisa(chi));
  function nasci(p: Posto) {
    const q = puntoLibero(m, p.x, p.z, p.raggio);
    const S = DATI.regole.farming.sorprese, tipo = MOSTRI.get(p.dato)!.tipo; let r = tipo === 'elite' || tipo === 'capo' ? 1 : m.caso.numero(), sorpresa: Sorpresa | undefined;
    for (const k of ['dorato', 'antico', 'portatore', 'smarrito'] as const) { if (r < S[k]) { sorpresa = k; break; } r -= S[k]; }
    p.e = m.s.mostri.crea(p.dato, q.x, q.z, { branco: p.branco, ...(sorpresa && { sorpresa }) }); p.quando = 0; nate.set(p.e, p.zona); if (p.zona < 0 && tipo === 'elite') p.e.m!.ia.covo = true;
  }
  for (const p of posti) nasci(p);
  return {
    fermento: (e, cosa) => ((F.a as string[]).includes(cosa) && zoneCalde.includes(nate.get(e) ?? -1) ? 1 + F.bonus : 1),
    passo() {
      if (m.passo % CONTROLLO) return; if (F.a.length && turno() !== turnoCaldo) scaldano();
      if (m.ora >= prossimoSciame) {   // tocca a una zona dove c'è qualcuno; se non c'è nessuno si riprova tra un minuto
        const zone = m.mappa.branchi.map((_, i) => i).filter((i) => MOSTRI.has(m.mappa.branchi[i]!.mostro) && m.vicine(m.mappa.branchi[i]!.x, m.mappa.branchi[i]!.z, SCIAME.giocatori, 'giocatore').length);
        prossimoSciame = m.ora + (zone.length ? DATI.regole.farming.sorprese.sciameOgniMinuti * 60 : 60);
        if (zone.length) { const z = m.caso.scegli(zone), b = m.mappa.branchi[z]!; sciami.set(z, m.ora + SCIAME.dura); m.manda({ t: 'annuncio', chiave: 'sciame.inizio', valori: { mostro: MOSTRI.get(b.mostro)!.nome, secondi: SCIAME.dura } }, { vicino: { x: b.x, z: b.z, raggio: SCIAME.giocatori } }); }
      }
      for (const [z, fine] of sciami) if (m.ora >= fine) { const b = m.mappa.branchi[z]!; sciami.delete(z); m.manda({ t: 'annuncio', chiave: 'sciame.fine' }, { vicino: { x: b.x, z: b.z, raggio: SCIAME.giocatori } }); }
      for (const p of posti) {
        if (p.e && !p.e.morto && m.entita.get(p.e.id) === p.e) continue;
        if (p.e) {
          if (m.entita.get(p.e.id) === p.e) continue;   // la salma è ancora a terra (o si rialzerà)
          const folla = m.vicine(p.x, p.z, RAGGIO_FOLLA, 'giocatore').length;
          p.quando = m.ora + (p.attesa ?? TIPI_MOSTRO[MOSTRI.get(p.dato)!.tipo]!.ricomparsa) / Math.min(DATI.regole.farming.ricomparsaConFollaMassimo, 1 + AIUTO_FOLLA * Math.max(0, folla - 1));
          p.e = null;
        }
        if (sciami.has(p.zona)) p.quando = Math.min(p.quando, m.ora + SCIAME.ricompare);
        if (m.ora >= p.quando) nasci(p);
      }
    },
  };
}
