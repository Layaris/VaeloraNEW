// Che cosa cade: probabilità di dati/oggetti.json (mostri) e dati/pietre-mistiche.json (Pietre). Nessun numero scritto qui.
import type { Classe, Oggetto, Rarita } from '@vaelora/protocol';
import { ANELLO, CATALOGO, LACRIMA, DATI, incisioniDi, MOSTRI, PEZZI, PIETRE, pozioneDi, RARITA, RICERCHE, SIGILLO_CRIPTA, slug, voceCatalogo, type Caso } from '@vaelora/shared';
import type { Entita, SistemaOggetti } from '../nucleo.ts';

const C = DATI.oggetti.cadute, R = DATI.pietre.ricompense, I = DATI.incisioni;
/** "Élite x10 (massimo 100%)": vale anche per capi e boss. I numeri della nota (x10, 10 e 15 livelli) si leggono da lì. */
const [, X_ELITE, PIENA, META] = /Élite x(\d+).*piena fino a (\d+), metà fino a (\d+)/.exec(C._nota)!.map(Number);
const FORTI = new Set(['elite', 'capo', 'boss_dungeon']);
/** bottino personale: ognuno tira e raccoglie solo il suo (docs/01.6) */
const PERSONALI = new Set(['capo', 'boss_dungeon']);
/** le zone i cui mostri lasciano il Sigillo della Cripta */ const DA_SIGILLO = new Set(C.sigilloCriptaZone);
const DAL = { libro: 15, pergamena: 15, frammento: 25 };           // livelli scritti nei nomi dei campi: libroAbilitaDal15...
/** "dopo 10 uccisioni senza raro la probabilità sale del 10% a uccisione" */
const [, SFORTUNA_DOPO, SFORTUNA_PASSO] = /dopo (\d+) uccisioni.*sale del (\d+)%/.exec(C.protezioneSfortuna)!.map(Number);

/** piena fino a 10 livelli di differenza, metà fino a 15, zero oltre (in alto e in basso) */
export const fattoreLivello = (diff: number) => { const d = Math.abs(diff); return d <= PIENA ? 1 : d <= META ? 0.5 : 0; };

const serieDi = (livello: number) => DATI.oggetti.serie.filter((s) => s.livello <= livello).at(-1) ?? DATI.oggetti.serie[0];
export const materialeDi = (livello: number) => slug(serieDi(livello).materialePotenziamento);
const libri = [...CATALOGO.values()].filter((v) => v.abilita).map((v) => v.id);
/** docs/05.3: dalle Pietre un libro di una classe a caso tra tutte e quattro, mai scelto per chi la rompe: si scambia (Daniele, 24/12/2026) */
const perClasse = DATI.classi.classi.map((c) => libri.filter((id) => voceCatalogo(id).classi.includes(c.id as Classe)));
export const libroACaso = (caso: Caso): string => caso.scegli(caso.scegli(perClasse));
/** i Frammenti d'Eco di un grado: I dai mostri, dalle Pietre quello del loro scaglione */
const frammenti = [1, 2, 3, 4, 5].map((g) => [...CATALOGO.values()].filter((v) => v.categoria === 'frammento' && v.id.endsWith('_' + g)).map((v) => v.id));
/** docs/05.3: più è alta la Pietra, migliore è il bottino */
export const scaglioneDi = (livello: number) => R.scaglioni.filter((s) => s.dal <= livello).at(-1) ?? R.scaglioni[0]!;

/** mostro -> l'oggetto che il Saggio cerca addosso a lui (docs/10.5) */
const RICERCA_DI = new Map(RICERCHE.flatMap((r) => r.mostri.map((k) => [k, r.id] as const)));

// --- Incisioni alla caduta
function quanteIncisioni(r: Rarita, caso: Caso): number {
  const t = RARITA.get(r)!.incisioniAllaCaduta;                     // "35% ne ha 1", "1-2", "2-3", "4, una delle quali unica"
  let m = /^(\d+)% ne ha (\d+)/.exec(t); if (m) return caso.prova(+m[1] / 100) ? +m[2] : 0;
  m = /^(\d+)-(\d+)/.exec(t); if (m) return caso.intero(+m[1], +m[2]);
  return parseInt(t, 10) || 0;
}
/** parte del massimo che può uscire (incisioni.json, _nota) */
const quota = (r: Rarita): [number, number] => (r === 'raro' || r === 'leggendario' ? [0.45, 1] : [0, 0.6]);
const valoreDi = (tipo: string, tetto: number, livello: number, parte: number) => { const passo = tipo.endsWith('%') ? 10 : 1; return Math.max(1, Math.round(tetto * (0.25 + 0.75 * livello / 99) * parte * passo)) / passo; };
/** un'Incisione scelta, a valore medio (docs/06.5, protezione del Rinnovo) */
export const incisioneMedia = (tipo: string, tetto: number, rarita: Rarita, livello: number) => { const [min, max] = quota(rarita); return { tipo, valore: valoreDi(tipo, tetto, livello, (min + max) / 2) }; };
/** Mai due uguali sullo stesso pezzo. Famiglia ed elemento si scelgono qui: "forte contro una famiglia %:bestie". */
export function tiraIncisioni(id: string, rarita: Rarita, livello: number, caso: Caso, quante = quanteIncisioni(rarita, caso), evita: readonly string[] = []): { tipo: string; valore: number }[] {
  const v = voceCatalogo(id); if (!v.posto) return [];
  const [min, max] = quota(rarita);
  const tutte = Object.entries(incisioniDi(v.posto)).filter(([t]) => !evita.some((x) => x.split(':')[0] === t)), fuori: { tipo: string; valore: number }[] = [];
  for (let n = quante; n > 0 && tutte.length; n--) {
    const [tipo, tetto] = tutte.splice(caso.intero(0, tutte.length - 1), 1)[0];
    const valore = valoreDi(tipo, tetto, livello, caso.tra(min, max));
    const di = tipo.includes('famiglia') ? ':' + caso.scegli(I.famiglie) : tipo.includes('elemento') ? ':' + caso.scegli(I.elementi) : '';
    fuori.push({ tipo: tipo + di, valore });
  }
  return fuori;
}

/** dado = raro: in gruppo si tira (docs/01.6) */
export interface Caduta { oggetto: Oggetto; di: Entita; dado: boolean }
type Crea = SistemaOggetti['crea'];
/** a chi tocca: chi aspetta da più tempo tra gli aventi diritto (a pari merito, id più basso) */
const turno = (di: Entita[]) => di.reduce((a, b) => ((b.g!.oggetti.turno ?? 0) < (a.g!.oggetti.turno ?? 0) || ((b.g!.oggetti.turno ?? 0) === (a.g!.oggetti.turno ?? 0) && b.id < a.id) ? b : a));

export function cadute(caduto: Entita, di: Entita[], caso: Caso, crea: Crea, trovati: (e: Entita) => number, /** Pietra d'Oro o esplosa: resta solo il libro, che non manca mai */ soloLibro = false): Caduta[] {
  const vivi = di.filter((e) => e.g); if (!vivi.length) return [];
  const fuori: Caduta[] = [];
  let giro = Math.max(...vivi.map((e) => e.g!.oggetti.turno ?? 0));
  const L = caduto.livello, S = serieDi(L).livello;
  const pezzo = (rarita: Rarita) => { const id = caso.scegli(PEZZI.get(S)!).id; return crea(id, { rarita, incisioni: tiraIncisioni(id, rarita, S, caso) }); };
  /** p: probabilità piena; il livello che conta è quello di chi ha il turno. I rari vanno a sorte tra tutti (dado). */
  const prova = (chi: Entita[], p: number, cosa: () => Oggetto, dado = false) => {
    const e = dado ? caso.scegli(chi) : turno(chi);
    if (!caso.prova(Math.min(1, p * trovati(e)) * fattoreLivello(L - e.livello))) return false;
    fuori.push({ oggetto: cosa(), di: e, dado }); if (!dado) e.g!.oggetti.turno = ++giro;
    return true;
  };
  if (caduto.tipo === 'pietra') {
    if (caso.prova(R.libroAbilita)) { const e = turno(vivi); fuori.push({ oggetto: crea(libroACaso(caso)), di: e, dado: false }); e.g!.oggetti.turno = ++giro; }   // anche a metà bottino: ogni Pietra lascia il suo libro
    if (soloLibro) return fuori;
    const Q = scaglioneDi(L), n = [caso.intero(Q.schegge[0]!, Q.schegge[1]!), caso.intero(R.equipaggiamento[0], R.equipaggiamento[1])];
    prova(vivi, 1, () => crea('scheggia_mistica', { quanti: n[0] }));
    const fine = C.equipaggiamentoFine / (C.equipaggiamentoComune + C.equipaggiamentoFine);
    for (let i = 0; i < n[1]; i++) prova(vivi, 1, () => pezzo(caso.prova(fine) ? 'fine' : 'comune'));
    prova(vivi, Q.raro, () => pezzo('raro'), true);
    if (Q.frammento) prova(vivi, R.frammentoEcoDalLivello25, () => crea(caso.scegli(frammenti[Q.frammento - 1]!)));
    prova(vivi, Q.cuoreDiPietra, () => crea('cuore_di_pietra', { livello: L }), true);
    prova(vivi, R.lacrimaDellEco, () => crea(LACRIMA));
    prova(vivi, R.trattatoComando, () => crea(slug(DATI.gruppo.comando.libri)), true);
    if (Q.pietraDelRicordo) prova(vivi, Q.pietraDelRicordo, () => crea('pietra_del_ricordo'), true);
    return fuori;
  }
  const tipo = MOSTRI.get(caduto.m?.dato ?? caduto.modello)?.tipo ?? 'normale', x = FORTI.has(tipo) ? X_ELITE : 1;
  for (const chi of PERSONALI.has(tipo) ? vivi.map((e) => [e]) : [vivi]) {
    prova(chi, C.materialeZona * x, () => crea(materialeDi(L)));
    prova(chi, C.pozione * x, () => crea(pozioneDi(caso.prova(0.5) ? 'vita' : 'mana', L)));
    prova(chi, C.equipaggiamentoComune * x, () => pezzo('comune'));
    prova(chi, C.equipaggiamentoFine * x, () => pezzo('fine'));
    const mio = chi[0].g!.oggetti, boss = PERSONALI.has(tipo), sfortuna = boss ? Math.max(0, (mio.sfortuna ?? 0) - SFORTUNA_DOPO + 1) * SFORTUNA_PASSO / 100 : 0;
    const raro = prova(chi, C.equipaggiamentoRaro * x + sfortuna, () => pezzo('raro'), true);
    if (boss && fattoreLivello(L - chi[0].livello) > 0) mio.sfortuna = raro ? 0 : (mio.sfortuna ?? 0) + 1;
    if (L >= DAL.libro) prova(chi, C.libroAbilitaDal15 * x, () => crea(caso.scegli(libri)));
    if (L >= DAL.pergamena) prova(chi, C.pergamenaIncisioneDal15 * x, () => crea('pergamena_dell_incisione'));
    if (tipo === 'elite') prova(chi, C.anelloElite, () => crea(ANELLO));
    const cerca = RICERCA_DI.get(caduto.m?.dato ?? caduto.modello); if (cerca) prova(chi, C.oggettoRicerca * x, () => crea(cerca));
    if (DA_SIGILLO.has(MOSTRI.get(caduto.m?.dato ?? caduto.modello)?.zona ?? '')) prova(chi, C.sigilloCripta * x, () => crea(SIGILLO_CRIPTA));
    if (L >= DAL.frammento) prova(chi, C.frammentoEcoDal25 * x, () => crea(caso.scegli(frammenti[0]!)));
  }
  return fuori;
}
/** true = personale: riservato finché non sparisce */
export const personale = (caduto: Entita) => PERSONALI.has(MOSTRI.get(caduto.m?.dato ?? '')?.tipo ?? '');
