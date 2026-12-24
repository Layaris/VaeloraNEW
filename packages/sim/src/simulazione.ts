// Monta i sistemi e tiene insieme il mondo. Non contiene regole di gioco.
import { PASSO, type Comando, type Evento, type IdEntita, type MappaSim, type StatoBancarella, type TipoEntita } from '@vaelora/protocol';
import { creaCaso, DATI } from '@vaelora/shared';
import type { Destinatari, Entita, FattiInterni, Mondo, Salvataggio, Sistemi } from './nucleo.ts';
import { creaCombattimento } from './combattimento/index.ts';
import { creaGiocatore } from './giocatore/index.ts';
import { creaCanti } from './giocatore/canto.ts';
import { creaRialza } from './giocatore/rialza.ts';
import { creaSegnalibri } from './giocatore/segnalibri.ts';
import { creaGesti } from './sociale/gesti.ts';
import { creaMondoVivo } from './mondo/index.ts';
import { creaMostri } from './mostri/index.ts';
import { creaPietre } from './pietre/index.ts';
import { creaCavalcatura } from './cavalcatura/index.ts';
import { creaRicerche } from './ricerche/index.ts';
import { creaSociale } from './sociale/index.ts';
import { creaBancarelle } from './bancarella/index.ts';
import { creaMestieri } from './mestieri/index.ts';
import { creaMissioni } from './missioni/index.ts';
import { creaGruppo } from './gruppo/index.ts';
import { creaOggetti } from './oggetti/index.ts';
import { creaVista } from './vista/index.ts';

export interface Simulazione {
  readonly mondo: Mondo;
  entra(c: Extract<Comando, { t: 'entra' }>, salvato?: Salvataggio): IdEntita;
  comando(id: IdEntita, c: Comando): void;
  esci(id: IdEntita): Salvataggio | null;
  /** avanza di PASSO secondi */
  passo(): void;
  /** eventi per quel giocatore dall'ultima volta, in ordine; li svuota */
  ritira(id: IdEntita): Evento[];
  salva(id: IdEntita): Salvataggio | null;
  /** il client si è ricollegato: benvenuto e schede da capo, il personaggio è rimasto dov'era */
  rientra(id: IdEntita): boolean;
  /** Chi ospita la simulazione non sta dietro al tempo: fotografie tante volte più rade (1 = normali). Il gioco non cambia. */
  affanno(volte: number): void;
  /** i nomi che questo giocatore ha bloccato (li conosce il server): niente sussurri né richieste da loro */
  ignora(id: IdEntita, nomi: string[]): void;
  /** una bancarella aperta che il server ricorda: si rimette al suo posto, o si aggiorna quella del padrone che gioca qui ma l'ha in un altro canale */
  bancarella(nome: string, stato: StatoBancarella): void;
}

const CELLA = 16;
const perId = (a: Entita, b: Entita) => a.id - b.id;
const RIPOSO = { dir: 0, raggio: 0.45, vita: 1, vitaMax: 1, attacco: 0, difesa: 0, critico: 0, velocita: 0, azione: 'fermo' as const, azioneFinoA: 0, ultimoScontro: -999, morto: false };

/** inizio: secondi dell'orologio vero alla partenza (Date.now() / 1000), dato da chi la crea: qui dentro non si legge mai l'orologio */
/** canale: il numero di questo canale, se ce n'è più d'uno: una bancarella aperta altrove non si tocca da qui */
export function creaSimulazione(opz: { mappa: MappaSim; seme: number; inizio?: number; canale?: number }): Simulazione {
  /** chi sta in ogni cella; il posto di ciascuno è in postoDi, così togliere uno non costa una ricerca */
  const griglia = new Map<number, Entita[]>();
  const postoDi = new Map<IdEntita, { k: number; i: number }>();
  const chiave = (x: number, z: number) => (Math.floor(x / CELLA) + 4096) * 8192 + Math.floor(z / CELLA) + 4096;
  const ascolti: { [K in keyof FattiInterni]?: ((d: any) => void)[] } = {};
  let ultimoId = 0, ordine = 0;
  /** quello che deve succedere più avanti, diviso per il passo in cui tocca */
  const attese = new Map<number, { a: number; n: number; f: () => void }[]>();

  function dallaCella(p: { k: number; i: number }) { const l = griglia.get(p.k)!, u = l.pop()!; if (p.i < l.length) { l[p.i] = u; postoDi.get(u.id)!.i = p.i; } }
  function inGriglia(e: Entita) {
    const k = chiave(e.x, e.z), p = postoDi.get(e.id); if (p?.k === k) return;
    if (p) dallaCella(p);
    let c = griglia.get(k); if (!c) griglia.set(k, (c = []));
    c.push(e); if (p) { p.k = k; p.i = c.length - 1; } else postoDi.set(e.id, { k, i: c.length - 1 });
  }

  const mondo: Mondo = {
    ora: 0, passo: 0, seme: opz.seme, mappa: opz.mappa, caso: creaCaso(opz.seme),
    entita: new Map(), giocatori: new Map(), s: {} as Sistemi,
    adesso: () => (opz.inizio ?? 0) + mondo.ora,
    nuovoId: () => ++ultimoId,
    aggiungi(p) {
      const e = { ...RIPOSO, effetti: [], ...p, id: p.id ?? mondo.nuovoId() } as Entita;
      mondo.entita.set(e.id, e); if (e.tipo === 'giocatore') mondo.giocatori.set(e.id, e);
      inGriglia(e); return e;
    },
    togli(id, motivo) {
      const e = mondo.entita.get(id); if (!e) return;
      vista.tolta(e, motivo);
      dallaCella(postoDi.get(id)!); postoDi.delete(id);
      mondo.entita.delete(id); mondo.giocatori.delete(id);
    },
    vicine(x, z, raggio, tipo?: TipoEntita, anche = false, tieni?: (e: Entita, d2: number) => boolean) {
      const r: Entita[] = [], r2 = raggio * raggio, x1 = Math.floor((x + raggio) / CELLA), z0 = Math.floor((z - raggio) / CELLA), z1 = Math.floor((z + raggio) / CELLA);
      for (let cx = Math.floor((x - raggio) / CELLA); cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const l = griglia.get((cx + 4096) * 8192 + cz + 4096); if (!l) continue;
        for (let i = 0; i < l.length; i++) {
          const e = l[i]!; if ((tipo && e.tipo !== tipo) || (!anche && e.morto)) continue;
          const dx = e.x - x, dz = e.z - z, d2 = dx * dx + dz * dz; if (d2 <= r2 && (!tieni || tieni(e, d2))) r.push(e);
        }
      }
      return r.length > 1 ? r.sort(perId) : r;
    },
    manda: (ev: Evento, a: Destinatari) => vista.manda(ev, a),
    sporca(e, ...campi) { for (const c of campi) e.g?.sporco.add(c); },
    quando(fatto, f) { ((ascolti[fatto] ??= []) as ((d: any) => void)[]).push(f); },
    annuncia(fatto, d) { for (const f of ascolti[fatto] ?? []) f(d); },
    dopo(secondi, f) {
      const a = mondo.ora + secondi; let k = Math.max(mondo.passo + 1, Math.ceil(a / PASSO)); while (k * PASSO < a) k++; while (k - 1 > mondo.passo && (k - 1) * PASSO >= a) k--;   // il primo passo in cui è già ora
      const l = attese.get(k), t = { a, n: ordine++, f }; if (l) l.push(t); else attese.set(k, [t]);
    },
  };
  const vista = creaVista(mondo, DATI.regole.gioco.raggioVisibilita);
  const s = mondo.s;
  s.canti = creaCanti(mondo); s.combattimento = creaCombattimento(mondo); s.oggetti = creaOggetti(mondo); s.gruppo = creaGruppo(mondo);
  s.giocatore = creaGiocatore(mondo); s.mostri = creaMostri(mondo); s.pietre = creaPietre(mondo); s.mondo = creaMondoVivo(mondo); s.missioni = creaMissioni(mondo); s.mestieri = creaMestieri(mondo); s.cavalcatura = creaCavalcatura(mondo); s.ricerche = creaRicerche(mondo); s.sociale = creaSociale(mondo); s.bancarelle = creaBancarelle(mondo, opz.canale);
  // Le persone del villaggio: ferme, il nome è una chiave dei testi (png.fabbro...).
  for (const p of opz.mappa.png) mondo.aggiungi({ tipo: 'png', modello: p.id, nome: 'png.' + p.id, livello: 0, x: p.x, z: p.z, dir: p.dir });
  const fila = [s.giocatore, s.combattimento, s.mostri, s.pietre, s.gruppo, s.oggetti, s.mondo, s.missioni, s.mestieri, s.cavalcatura, s.ricerche, s.sociale, s.bancarelle, s.canti, creaRialza(mondo), creaGesti(mondo), creaSegnalibri(mondo)];

  /** la chiave per rientrare nel gruppo dopo una caduta di linea viaggia nel salvataggio */
  const salva = (e: Entita) => { const r = s.giocatore.salva(e), k = e.g!.gruppo.rientro; if (k) r.extra.rientro = k; return r; };

  return {
    mondo,
    entra(c, salvato) {
      const e = s.giocatore.crea(c, salvato); if (typeof salvato?.extra.rientro === 'string') e.g!.gruppo.rientro = salvato.extra.rientro;
      vista.entra(e); mondo.annuncia('entrato', { chi: e });
      return e.id;
    },
    comando(id, c) {
      const e = mondo.giocatori.get(id); if (!e) return;
      if (c.t === 'eco') return vista.manda({ t: 'eco', ms: c.ms, ora: mondo.ora }, { solo: id });
      e.g!.ultimaAzione = mondo.ora;
      if (c.t === 'chat') {
        if (typeof c.testo !== 'string' || !c.testo.trim()) return;
        if (s.sociale!.chat(e, c)) return;
        const ids = (l: Iterable<Entita>) => ({ a: [...l].map((g) => g.id) });
        const a: Destinatari = c.canale === 'gruppo' ? ids(s.gruppo.membri(e))
          : c.canale === 'regno' ? ids([...mondo.giocatori.values()].filter((g) => g.regno === e.regno))
          : c.canale === 'commercio' ? 'tutti' : c.canale === 'compagnia' ? { solo: id } : { vicino: { x: e.x, z: e.z } };   // le compagnie non esistono ancora
        return vista.manda({ t: 'chat', canale: c.canale, da: e.nome, testo: c.testo.slice(0, 200), ora: mondo.ora, ...s.sociale!.mostra(e, c.mostra) }, a);
      }
      for (const x of fila) if (x.comando?.(e, c)) return;
    },
    esci(id) {
      const e = mondo.giocatori.get(id); if (!e) return null;
      mondo.annuncia('esce', { chi: e }); const salvato = salva(e);
      mondo.annuncia('uscito', { chi: e }); mondo.togli(id, 'uscito'); vista.esce(id);
      return salvato;
    },
    passo() {
      mondo.passo++; mondo.ora = mondo.passo * PASSO;
      const pronte = attese.get(mondo.passo); if (pronte) { attese.delete(mondo.passo); pronte.sort((a, b) => a.a - b.a || a.n - b.n); for (const t of pronte) t.f(); }
      for (const x of fila) x.passo?.(PASSO);
      for (const e of mondo.entita.values()) inGriglia(e);
      vista.passo();
    },
    ritira: (id) => vista.ritira(id), affanno: (volte) => vista.affanno(volte),
    rientra(id) { const e = mondo.giocatori.get(id); if (e) { e.g!.n = 0; vista.entra(e); const gruppo = s.gruppo.stato(e); if (gruppo) vista.manda({ t: 'gruppo', gruppo }, { solo: id }); s.oggetti.rientra?.(e); s.combattimento.rientra(e); s.mestieri?.rientra(e); s.sociale?.rientra(e); s.bancarelle?.rientra(e); } return !!e; },   // il client che torna riparte a contare da 1
    ignora: (id, nomi) => s.sociale!.ignora(id, nomi), bancarella: (nome, stato) => s.bancarelle!.metti(nome, stato),
    salva(id) { const e = mondo.giocatori.get(id); return e ? salva(e) : null; },
  };
}
