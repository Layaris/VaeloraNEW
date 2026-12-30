// Monta i sistemi e tiene insieme il mondo. Non contiene regole di gioco.
import { PASSO, type Comando, type Evento, type IdEntita, type MappaSim, type SegnoCompagnia, type StatoBancarella } from '@vaelora/protocol';
import { creaCaso, DATI } from '@vaelora/shared';
import { APPUNTI, POSTO, VISTA, type Destinatari, type Entita, type FattiInterni, type Mondo, type Salvataggio, type Sistemi } from './nucleo.ts';
import { creaGriglia } from './griglia.ts';
import { creaCombattimento } from './combattimento/index.ts';
import { creaGiocatore } from './giocatore/index.ts';
import { creaAllenamento } from './allenamento/index.ts';
import { creaCanti } from './giocatore/canto.ts';
import { creaRialza } from './giocatore/rialza.ts';
import { creaSegnalibri } from './giocatore/segnalibri.ts';
import { creaVillaggio } from './villaggio/index.ts';
import { creaLibro } from './creature/index.ts';
import { creaCompagnia, segnoSalvato } from './sociale/compagnia.ts';
import { creaGesti } from './sociale/gesti.ts';
import { creaMondoVivo } from './mondo/index.ts';
import { creaMostri } from './mostri/index.ts';
import { creaPietre } from './pietre/index.ts';
import { creaCavalcatura } from './cavalcatura/index.ts';
import { creaFamigli } from './famigli/index.ts';
import { creaRicerche } from './ricerche/index.ts';
import { creaSociale } from './sociale/index.ts';
import { creaBancarelle } from './bancarella/index.ts';
import { creaMestieri } from './mestieri/index.ts';
import { creaCripta } from './cripta/index.ts';
import { creaGuerra } from './guerra/index.ts';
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
  /** Chi ospita la simulazione ha perso questi secondi senza fare i passi: l'orologio vero li recupera, il gioco (`ora`) no. Senza, `adesso()` resterebbe indietro per sempre */ salta(secondi: number): void;
  /** eventi per quel giocatore dall'ultima volta, in ordine; li svuota */
  ritira(id: IdEntita): Evento[];
  salva(id: IdEntita): Salvataggio | null;
  /** il client si è ricollegato: benvenuto e schede da capo, il personaggio è rimasto dov'era */
  rientra(id: IdEntita): boolean;
  /** Chi ospita la simulazione non sta dietro al tempo: fotografie tante volte più rade (1 = normali). Il gioco non cambia. */
  affanno(volte: number): void;
  /** i nomi che questo giocatore ha bloccato (li conosce il server): niente sussurri né richieste da loro */
  ignora(id: IdEntita, nomi: string[]): void;
  /** la Compagnia di questo giocatore, che la conosce il server; null = nessuna */
  compagnia(id: IdEntita, segno: SegnoCompagnia | null): void;
  /** una bancarella aperta che il server ricorda: si rimette al suo posto, o si aggiorna quella del padrone che gioca qui ma l'ha in un altro canale */
  bancarella(nome: string, stato: StatoBancarella): void;
}

/** Tutti i campi di un'entità, anche quelli vuoti, sempre nello stesso ordine: giocatori, mostri, Pietre e bottino hanno così la stessa forma in memoria e chi li legge migliaia di volte al passo non deve cercare dove sta ogni campo.
    Per lo stesso motivo un campo facoltativo si svuota con `= undefined`, mai con `delete`. */
const FORMA: { [K in keyof Required<Entita>]: Entita[K] | undefined } = {
  id: 0, tipo: undefined, modello: '', nome: '', livello: 0, x: 0, z: 0, dir: 0, raggio: 0.45, vita: 1, vitaMax: 1, attacco: 0, difesa: 0, critico: 0, velocita: 0, azione: 'fermo', azioneFinoA: 0, effetti: undefined, ultimoScontro: -999, morto: false,
  regno: undefined, corpo: undefined, fattezze: undefined, rarita: undefined, ostile: undefined, fama: undefined, libera: undefined, coperto: undefined, sella: undefined, seduto: undefined, famiglio: undefined, aspetto: undefined, visibileA: undefined, alleato: undefined, titolo: undefined, compagnia: undefined, g: undefined, m: undefined, p: undefined, b: undefined, sfida: undefined, difende: undefined, squadra: undefined, finto: undefined, prova: undefined,
  [VISTA]: undefined, [POSTO]: undefined, [APPUNTI]: undefined,
};

/** inizio: secondi dell'orologio vero alla partenza (Date.now() / 1000), dato da chi la crea: qui dentro non si legge mai l'orologio */
/** canale: il numero di questo canale, se ce n'è più d'uno: una bancarella aperta altrove non si tocca da qui */
export function creaSimulazione(opz: { mappa: MappaSim; seme: number; inizio?: number; canale?: number; /** i regni aperti (dati/regole.json): con uno solo non c'è nessuno da combattere e chi nasce parte in Pace. Assente = tutti */ regni?: readonly string[] }): Simulazione {
  const griglia = creaGriglia(), elenco: Entita[] = [];
  const ascolti: { [K in keyof FattiInterni]?: ((d: any) => void)[] } = {};
  let ultimoId = 0, ordine = 0, inizio = opz.inizio ?? 0;
  /** quello che deve succedere più avanti, diviso per il passo in cui tocca */
  const attese = new Map<number, { a: number; n: number; f: () => void }[]>();

  const mondo: Mondo = {
    ora: 0, passo: 0, seme: opz.seme, mappa: opz.mappa, caso: creaCaso(opz.seme),
    entita: new Map(), elenco, giocatori: new Map(), s: {} as Sistemi,
    adesso: () => inizio + mondo.ora,
    nuovoId: () => ++ultimoId,
    aggiungi(p) {
      const e = { ...FORMA } as Entita; e.effetti = []; Object.assign(e, p); e.id = p.id ?? mondo.nuovoId();
      mondo.entita.set(e.id, e); elenco.push(e); if (e.tipo === 'giocatore') mondo.giocatori.set(e.id, e);
      griglia.metti(e); return e;
    },
    togli(id, motivo) {
      const e = mondo.entita.get(id); if (!e) return;
      vista.tolta(e, motivo);
      griglia.togli(e); elenco.splice(elenco.indexOf(e), 1);
      mondo.entita.delete(id); mondo.giocatori.delete(id);
    },
    vicine: griglia.vicine, toccati: griglia.toccati, spostato: griglia.spostato,
    manda: (ev: Evento, a: Destinatari) => vista.manda(ev, a),
    sporca(e, ...campi) { const s = e.g?.sporco; if (s) for (let i = 0; i < campi.length; i++) s.add(campi[i]!); },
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
  s.giocatore = creaGiocatore(mondo); s.mostri = creaMostri(mondo); s.pietre = creaPietre(mondo); s.mondo = creaMondoVivo(mondo); s.missioni = creaMissioni(mondo); s.mestieri = creaMestieri(mondo); s.cavalcatura = creaCavalcatura(mondo); s.ricerche = creaRicerche(mondo); s.sociale = creaSociale(mondo); s.bancarelle = creaBancarelle(mondo, opz.canale); s.famigli = creaFamigli(mondo); s.cripta = creaCripta(mondo, opz.canale); s.guerra = creaGuerra(mondo, opz.canale); s.allenamento = creaAllenamento(mondo);
  // Le persone del villaggio: ferme, il nome è una chiave dei testi (png.fabbro...).
  for (const p of opz.mappa.png) mondo.aggiungi({ tipo: 'png', modello: p.id, nome: 'png.' + p.id, livello: 0, x: p.x, z: p.z, dir: p.dir });
  const fila = [s.allenamento, s.cripta, s.guerra, s.giocatore, s.combattimento, s.mostri, s.pietre, s.gruppo, s.oggetti, s.mondo, s.missioni, s.mestieri, s.cavalcatura, s.ricerche, s.sociale, s.bancarelle, s.famigli, s.canti, creaRialza(mondo), creaGesti(mondo), creaCompagnia(mondo), creaSegnalibri(mondo), creaVillaggio(mondo), creaLibro(mondo)];

  /** la chiave per rientrare nel gruppo dopo una caduta di linea viaggia nel salvataggio */
  const salva = (e: Entita) => { const r = s.allenamento!.comePrima(e, () => s.giocatore.salva(e)), k = e.g!.gruppo.rientro; if (k) { r.extra.rientro = k; const q = s.gruppo.ricordo(e); if (q) { const { da, ...compagni } = q; r.extra.compagni = compagni; r.extra.compagniDa = da; } } if (e.compagnia) r.extra.compagnia = e.compagnia; return r; };

  return {
    mondo,
    entra(c, salvato) {
      if (salvato) salvato = s.guerra!.arriva(s.cripta!.arriva(salvato));
      const e = s.giocatore.crea(c, salvato); if (typeof salvato?.extra.rientro === 'string') { e.g!.gruppo.rientro = salvato.extra.rientro; s.gruppo.ricorda(e, salvato.extra.compagni, salvato.extra.compagniDa); }
      e.compagnia = segnoSalvato(salvato?.extra.compagnia);   // si vede e protegge subito; il server poi dice se è ancora così
      if (!salvato && opz.regni?.length === 1) e.g!.stato.modo = 'pace';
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
        if (c.canale === 'compagnia') return vista.manda({ t: 'esito', op: 'chat', ok: false, motivo: e.compagnia ? 'riprova' : 'compagnia.nessuna' }, { solo: id });   // la consegna il server, a tutti i canali
        const ids = (l: Iterable<Entita>) => ({ a: [...l].map((g) => g.id) });
        const a: Destinatari = c.canale === 'gruppo' ? ids(s.gruppo.membri(e))
          : c.canale === 'regno' ? ids([...mondo.giocatori.values()].filter((g) => g.regno === e.regno && g.squadra === e.squadra))
          : c.canale === 'commercio' ? 'tutti' : { vicino: { x: e.x, z: e.z } };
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
      griglia.rifaiTutte(elenco);
      vista.passo();
    },
    salta(secondi) { inizio += Math.max(0, secondi); },
    ritira: (id) => vista.ritira(id), affanno: (volte) => vista.affanno(volte),
    rientra(id) { const e = mondo.giocatori.get(id); if (e) { e.g!.n = 0; vista.entra(e); const gruppo = s.gruppo.stato(e); if (gruppo) vista.manda({ t: 'gruppo', gruppo }, { solo: id }); s.oggetti.rientra?.(e); s.combattimento.rientra(e); s.mestieri?.rientra(e); s.sociale?.rientra(e); s.bancarelle?.rientra(e); s.famigli?.rientra(e); s.cripta?.rientra(e); s.guerra?.rientra(e); s.allenamento?.rientra(e); } return !!e; },   // il client che torna riparte a contare da 1
    compagnia(id, segno) { const e = mondo.giocatori.get(id); if (e && JSON.stringify(e.compagnia ?? null) !== JSON.stringify(segno)) e.compagnia = segno ?? undefined; },
    ignora: (id, nomi) => s.sociale!.ignora(id, nomi), bancarella: (nome, stato) => s.bancarelle!.metti(nome, stato),
    salva(id) { const e = mondo.giocatori.get(id); return e ? salva(e) : null; },
  };
}
