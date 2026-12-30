// L'audio del gioco. Muto e senza errori finché non si chiama sblocca() dentro il primo tocco.
import type { Evento, IdEntita } from '@vaelora/protocol';
import { DATI, MOSTRI } from '@vaelora/shared';
import type { Audio3D, CreaAudio } from '../contratti.ts';
import { addobbo, addosso, armaDi, cade, COMPOSTI, contatto, DAI_BRANI, gesto, materiaDi, schianto, type Parte } from './colpi.ts';
import { passoSu } from './passi.ts';
import { razziDi, SALITA } from '../effetti/fuochi-tempi.ts';
import { creaUnaVolta } from './unavolta.ts';
import { creaMotore, type Continuo, type Motore, type Punto, type Voce as Suonata } from './motore.ts';
import { leggiIndice, registrati } from './registrati.ts';
import { COME, cuoci, RICETTE } from './ricette.ts';
import type { Suono } from './sintesi.ts';

interface Istanza { t: string; premio?: unknown; tua?: number; fatto?: { cosa: string; squadra?: number } }
/** nomi comodi per chi chiama suona(): quelli del contratto e i più naturali */
const SINONIMI: Record<string, string> = {
  tocco: 'ui_tocco', clic: 'ui_tocco', apri: 'ui_apri', chiudi: 'ui_chiudi', errore: 'ui_errore', interfaccia_apri: 'ui_apri', interfaccia_chiudi: 'ui_chiudi', interfaccia_tocco: 'ui_tocco', interfaccia_errore: 'ui_errore',
  colpo_carne: 'colpo', critico: 'colpo_critico', passo: 'passo_terra', passo_strada: 'passo_terra', passo_prato: 'passo_erba', pietra_caduta: 'pietra_cade', martello: 'fabbro_martello', atterraggio: 'atterra',
};
const LUOGHI: Record<string, { brano: string | null; letti: [string, number][]; rari: [string, number, number][] }> = {
  // rari: suono, volume, metri di distanza massima
  borgo: { brano: 'borgo', letti: [['letto_vento', 0.3], ['letto_villaggio', 2.1]], rari: [['uccello', 2, 25], ['uccello', 2, 30], ['uccello', 1.6, 18], ['gallina', 0.8, 18], ['gallina', 0.8, 24], ['gallo', 0.8, 42], ['stoffa', 1, 10], ['ramo', 0.6, 14]] },
  valle: { brano: 'valle', letti: [['letto_vento', 0.65]], rari: [['uccello', 2, 24], ['uccello', 2, 32], ['uccello', 1.6, 18], ['uccello', 2, 40], ['corvo', 0.8, 50], ['ramo', 0.8, 18], ['lupo_ululato', 0.35, 90]] },
  notte: { brano: 'notte', letti: [['letto_vento', 0.5], ['letto_grilli', 1.6]], rari: [['ramo', 0.8, 18], ['lupo_ululato', 0.45, 90], ['corvo', 0.4, 60]] },
  cripta: { brano: 'cripta', letti: [['letto_vento', 0.3]], rari: [['ossa_verso', 0.16, 26], ['ramo', 0.25, 14]] },
  cedri: { brano: 'cedri', letti: [['letto_vento', 1]], rari: [['corvo', 0.9, 40], ['ramo', 1, 16], ['corvo', 0.6, 60], ['lupo_ululato', 0.3, 90]] },
  tumuli: { brano: 'tumuli', letti: [['letto_vento', 1.2]], rari: [['corvo', 0.8, 45], ['ossa_verso', 0.12, 30], ['ramo', 0.5, 20]] },
  braci: { brano: 'braci', letti: [['letto_vento', 0.7]], rari: [['pietra_crepa', 0.10, 40], ['ramo', 0.4, 16]] },
  lago: { brano: 'lago', letti: [['letto_vento', 0.5]], rari: [['uccello', 2, 24], ['uccello', 2, 36], ['stoffa', 0.4, 12]] },
  torri: { brano: 'torri', letti: [['letto_vento', 0.8]], rari: [['corvo', 0.7, 40], ['stoffa', 0.8, 9]] },
  interno: { brano: null, letti: [['fuoco', 0.8]], rari: [['ramo', 0.4, 6]] },
  silenzio: { brano: null, letti: [], rari: [] },
};
/** pulsanti che fanno già un rumore loro */ const COMBATTE = '.ruota, .casella, .tasto-salta, .levetta';
/** luoghi già scuri di loro: di notte tengono la loro musica */ const CUPI = new Set(['cedri', 'tumuli', 'braci']);
const luogoDi = (id: string) => (LUOGHI[id] ? id : /borgo|villaggio|citta|aurelia/.test(id) ? 'borgo' : /notte/.test(id) ? 'notte' : 'valle');

// ---- voce di ogni famiglia di mostri: verso, attacco, dolore, morte, intonazione
type Versi = { verso: string; attacco: string; dolore: string; morte: string; tono: number; /** quanto alzare guaito e morte rispetto al resto */ su?: number };
const fam = (n: 'lupo' | 'cinghiale' | 'orso' | 'ossa' | 'bestia' | 'uomo' | 'rapace' | 'insetto' | 'spettro' | 'cervo', tono = 1): Versi => ({
  lupo: { verso: 'lupo_ringhio', attacco: 'lupo_morso', dolore: 'lupo_guaito', morte: 'lupo_morte', tono }, cinghiale: { verso: 'cinghiale_verso', attacco: 'cinghiale_verso', dolore: 'cinghiale_dolore', morte: 'cinghiale_morte', tono },
  orso: { verso: 'orso_verso', attacco: 'orso_verso', dolore: 'orso_dolore', morte: 'orso_morte', tono }, ossa: { verso: 'ossa_verso', attacco: 'fendente', dolore: 'ossa_verso', morte: 'ossa_morte', tono },
  bestia: { verso: 'bestia_verso', attacco: 'bestia_verso', dolore: 'bestia_dolore', morte: 'bestia_morte', tono }, uomo: { verso: 'uomo_sforzo', attacco: 'uomo_sforzo', dolore: 'uomo_dolore', morte: 'uomo_morte', tono },
  rapace: { verso: 'rapace_verso', attacco: 'rapace_verso', dolore: 'rapace_verso', morte: 'rapace_morte', tono }, insetto: { verso: 'insetto_verso', attacco: 'insetto_verso', dolore: 'insetto_verso', morte: 'insetto_morte', tono, su: 1.2 },
  spettro: { verso: 'spettro_verso', attacco: 'spettro_verso', dolore: 'spettro_verso', morte: 'spettro_morte', tono }, cervo: { verso: 'cervo_verso', attacco: 'cervo_verso', dolore: 'cervo_verso', morte: 'cervo_verso', tono, su: 0.85 },
}[n]);
/** chi non ha ancora una voce sua */ const ALTRE = fam('bestia');
const FAMIGLIE: Record<string, Versi> = {
  lupo: fam('lupo'), segugio: fam('lupo', 0.9), iena: fam('lupo', 1.15), tigre: fam('orso', 1.4), volpe: { verso: 'volpe_verso', attacco: 'volpe_attacco', dolore: 'lupo_guaito', morte: 'lupo_morte', tono: 1, su: 1.3 }, cinghiale: fam('cinghiale'), toro: fam('cinghiale', 0.65), cervo: fam('cervo'), orso: fam('orso'), yeti: fam('orso', 0.85), ogre: fam('orso', 0.8), gigante: fam('orso', 0.65), golem: fam('orso', 0.6),
  scheletro: fam('ossa'), mantide: fam('insetto', 1.1), scorpione: fam('insetto', 0.85), ragno: fam('insetto', 1.25), scarabeo: fam('insetto', 0.75), fungo: fam('insetto', 0.6), lucertola: fam('insetto', 0.7), serpente: fam('insetto', 0.65), spettro: fam('spettro'), driade: fam('spettro', 1.35), automa: fam('ossa', 0.6), albero: fam('ossa', 0.5), re_scheletro: fam('ossa', 0.7), fantoccio: fam('ossa', 0.85), umano: fam('uomo'), cavaliere: fam('uomo', 0.85), cornuto: fam('uomo', 0.7), demone: fam('uomo', 0.6), drago: fam('orso', 0.55), drago_serpente: fam('orso', 0.6), scimmia: fam('bestia', 0.8), rapace: fam('rapace'), corvo: fam('rapace', 0.8), arpia: fam('rapace', 0.9), grifone: fam('rapace', 0.7),
};
/** quanto è grande chi cade: la taglia abbassa il tono */ const TAGLIA: Record<string, number> = { volpe: 1.2, lupo: 1.05, iena: 1.05, segugio: 1, cinghiale: 0.92, orso: 0.75, toro: 0.72, yeti: 0.7, ogre: 0.7, gigante: 0.6, golem: 0.6, drago: 0.55, re_scheletro: 0.8 };
const stazza = (modello: string) => TAGLIA[MOSTRI.get(modello)?.modelloBase ?? ''] ?? 0.95;
const versi = (modello: string): Versi => FAMIGLIE[MOSTRI.get(modello)?.modelloBase ?? ''] ?? ALTRE;

// ---- abilità: quelle curate hanno la loro ricetta, le altre prendono elemento + tipo dai dati
const ELEMENTO: [RegExp, string][] = [[/spirit|vuoto|globo|cinere/, 'spirito'], [/lame|lama_vol|pugnal/, 'lama'], [/vento|dard|raffica|falco|seta|ali_/, 'vento'], [/fuoco|brace|fenice/, 'fuoco'], [/saetta|tempesta|lancia|fulmin/, 'fulmine'], [/fonte|giada|sacra/, 'luce'], [/ombra|notte|luna|infern|spettr|vorace|sangue/, 'ombra']];
const DI_CLASSE: Record<string, string> = { guerriero: 'lama', ninja: 'lama', eclissario: 'ombra', sciamana: 'luce' };
/** a che punto della registrazione cade il primo colpo: lì si allinea con quello vero */
const CONTATTO: Record<string, number> = { ab_colpo_spaccaguardia: 0.18, ab_ruota_tempesta: 0.14, ab_carica_leone: 0.4, ab_fendente_sole: 0.42, ab_affondo_ruggente: 0.17, ab_pestone_sismico: 0, ab_lama_attacco: 0.14, ab_lama_area: 0.22, ab_vento_attacco: 0.12, ab_vento_area: 0.4, ab_lama_volante: 0.25, ab_lame_gemelle: 0.25, ab_passo_ombra: 0.2, ab_pioggia_lame: 0.3, ab_freccia_perforante: 0.35, ab_raffica: 0.3, ab_cielo_frecce: 0.45, ab_luce_attacco: 0.14, ab_luce_area: 0.12, ab_ombra_attacco: 0.14, ab_ombra_area: 0.12, ab_spirito_attacco: 0.14, ab_spirito_area: 0.12, ab_fuoco_attacco: 0.12, ab_fuoco_area: 0, ab_fulmine_attacco: 0, ab_fulmine_area: 0 };
type Voce = { id: string; tipo: string; forma?: string };
const ABILITA = new Map<string, string>();
for (const c of DATI.classi.classi) for (const a of [{ ...c.arteBase, tipo: 'attacco' }, ...(c.dottrine as unknown as { abilita: Voce[] }[]).flatMap((d) => d.abilita)] as Voce[]) {
  const suo = `ab_${a.id}`; if (RICETTE[suo]) { ABILITA.set(a.id, suo); continue; }
  const el = ELEMENTO.find(([re]) => re.test(a.id))?.[1] ?? DI_CLASSE[c.id] ?? 'lama';
  ABILITA.set(a.id, a.tipo === 'cura' ? 'ab_luce_potenzia' : `ab_${el}_${a.tipo !== 'attacco' ? 'potenzia' : /cerchio|area/.test(a.forma ?? '') ? 'area' : 'attacco'}`);
}
/** quale suono farà un'abilità (serve alla pagina di prova) */
export const suonoAbilita = (id: string): string | undefined => ABILITA.get(id);
export const SUONI: readonly string[] = Object.keys(RICETTE).filter((x) => !x.startsWith('mu_'));

/** ordine di cottura: prima quello che si sente nei primi secondi */
const PRIMA = /^(ui_|passo_|mu_(cetra|liuto|flauto|archi|tamburo|sonagli|bordo)|letto_(vento|vill)|fendente|colp|schivata$|lupo|ab_(colpo|ruota|carica|fend|furia|lama_ard))/;
function listaCottura(massimo: number, serve: (id: string) => boolean): [string, number][] {
  const r: [string, number][] = []; for (const [id, ric] of Object.entries(RICETTE)) if (serve(id)) for (let v = 0; v < Math.min(massimo, ric.varianti); v++) r.push([id, v]);
  return r.sort((a, b) => a[1] - b[1] || +PRIMA.test(b[0]) - +PRIMA.test(a[0]));
}
/** cuoce in un Worker; se il Worker non parte, a fette nel filo principale */
export function cucina(pronto: (id: string, v: number, s: Suono) => void, varianti = 9, serve: (id: string) => boolean = () => true): Promise<void> {
  const lista = listaCottura(varianti, serve), fatti = new Set<string>(), arriva = (id: string, v: number, s: Suono) => { fatti.add(id + v); pronto(id, v, s); };
  const aFette = async () => { for (const [id, v] of lista) { if (fatti.has(id + v)) continue; arriva(id, v, cuoci(id, v)); await new Promise((r) => setTimeout(r)); } };
  return new Promise((fine) => {
    const ripiego = () => void aFette().then(fine);
    try {
      const w = new Worker(new URL('./cuoco.ts', import.meta.url), { type: 'module' });
      w.onmessage = (m) => { if (m.data.fine) { w.terminate(); fine(); } else arriva(m.data.id, m.data.v, m.data.s); };
      w.onerror = () => { w.terminate(); ripiego(); }; w.postMessage({ lista });
    } catch { ripiego(); }
  });
}

/** pausa di soli suoni del luogo tra un ascolto e l'altro del brano (docs/23.2) */
const PAUSA_MUSICA = [60, 110], GIRI = 2, USCITA_COMBATTIMENTO = 4;
type Conosciuta = Punto & { tipo: string; modello: string; vita: number; rarita?: string; /** corpo di chi gioca, per la voce */ corpo?: 'm' | 'f'; /** pugnali, spadone o altro */ arma?: string; armatura?: string; /** metri dall'ultimo passo */ strada?: number };

export interface AudioVaelora extends Audio3D {
  /** suono continuo in un punto (forgia, ruscello): ritorna come fermarlo */
  punto(id: string, dove: Punto, volume?: number): () => void;
  /** i suoni sono tutti pronti */ readonly pronto: Promise<void>;
  misure(): { voci: number; note: number; cotti: number; megabyte: number };
}
export const creaAudio = ((banco?: BaseAudioContext) => {
  let ctx: BaseAudioContext | null = null, mo: Motore | null = null, io: IdEntita | null = null, luogo = 'silenzio', notte = 0, piove = 0;
  /** il luogo com'è adesso: di notte i grilli al posto degli uccelli e del brusio, con la pioggia tacciono tutti e si sente l'acqua */
  const adesso = () => { const l = LUOGHI[luogo]; if (luogo === 'silenzio' || luogo === 'interno' || luogo === 'cripta') return l; const buio = notte > 0.55, bagna = piove > 0.25; let letti = l.letti, rari = l.rari; if (buio) { letti = letti.filter(([x]) => x !== 'letto_villaggio'); if (!bagna) letti = [...letti, ['letto_grilli', luogo === 'borgo' ? 1.2 : 1.6]]; rari = LUOGHI.notte.rari; } if (bagna) { letti = [...letti, ['letto_pioggia', 0.5 + 0.6 * piove]]; rari = rari.filter(([x]) => x === 'ramo' || x === 'stoffa'); } return { brano: buio && !CUPI.has(luogo) ? 'notte' : l.brano, letti, rari }; };
  let vistoRaro = false; let orecchio = { x: 0, y: 0, z: 0, dir: 0 }, tempo = 0, prossimoRaro = 6, silenzio = 0, ultimoScontro = -99, primaVita = 1, primiAurei: number | null = null, battito = 0, livelloPericolo = false, dolore = 0, premio = false, squadra = -1;
  let segnala: () => void; const pronto = new Promise<void>((f) => { segnala = f; });
  const note = new Map<IdEntita, Conosciuta>(), letti = new Map<string, Continuo>(), canti = new Map<IdEntita, Continuo>(), versi_ = new Map<IdEntita, number>();
  const punti = new Map<number, { id: string; dove: Punto; volume: number; c: Continuo | null }>(); let nPunto = 0;
  const volumi: Audio3D['volumi'] = { generale: 0.8, musica: 0.75, effetti: 0.9, ambiente: 0.7 }, messi: Record<string, number> = {};

  /** un ritardo negativo vuol dire che il suono doveva essere già cominciato: si prende a metà, e il colpo cade comunque al suo posto */
  const suona = (id: string, dove?: Punto, vol = 1, ritardo = 0, tono = 1): boolean => { const n = SINONIMI[id] ?? id; if (COMPOSTI[n] && mo?.ha('s_netto')) return !!componi(n, COMPOSTI[n](), dove, vol * 0.8, ritardo, tono); const b = DAI_BRANI[n]?.(), r = RICETTE[n]; if (b?.every(([x]) => mo?.ha(x))) return !!componi(n, b, dove, vol * r.vol, ritardo, tono, { priorita: r.priorita, eco: r.eco, portata: r.portata }); return mo?.suona(mo.ha(n) ? n : COME[n] ?? n, dove, vol, ritardo, tono) ?? false; };
  /** strati mescolati adesso (colpi.ts) */
  const componi = (nome: string, parti: Parte[], dove: Punto | undefined, vol: number, ritardo = 0, tono = 1, o: { priorita?: 1 | 2 | 3 | 4; eco?: number; portata?: number } = {}) => mo?.componi(nome, parti, dove, vol, { ritardo, tono, ...o }) ?? null;
  /** il proprio fendente in corso, le mosse già suonate qui prima che il server rispondesse, i corpi già toccati */
  let mioGesto: Suonata | null = null, raffica = { t: -9, n: 0 }, conTocco = false; const unaVolta = creaUnaVolta();
  /** il corpo batte a terra fra `tra` secondi: insieme alla polvere e a quello che si vede */ const tonfo = (chi: IdEntita, tra: number, dove?: Punto) => { const n = note.get(chi); if (n && n.tipo !== 'pietra') componi('cade', cade(n.tipo === 'mostro' ? stazza(n.modello) : 0.95, /ossa/.test(versi(n.modello).verso)), chi === io ? undefined : dove ?? n, chi === io ? 1 : 0.8, tra, 1, { priorita: 2 }); };
  /** quante bestie parlano insieme: in mezzo a un branco si sentono le più vicine, non un coro */ let coro: number[] = [];
  const parla = () => { coro = coro.filter((t) => tempo - t < 0.45); if (coro.length >= 3) return false; coro.push(tempo); return true; };
  const armaMia = () => note.get(io ?? -1)?.arma, armaturaMia = () => note.get(io ?? -1)?.armatura;
  /** la mossa si vede partire adesso: aria, stoffa, voce e magia con la cima sul contatto. impatti: secondi da adesso */
  function mossa(id: IdEntita, nome: string, durata: number, impatti: readonly number[], dove?: Punto) {
    const chi = note.get(id), p = id === io ? undefined : dove ?? chi, sua = id === io, vol = sua ? 0.75 : 0.4, ab = ABILITA.get(nome); if (sua && impatti.length) mo?.largo(0.45, 0.05, impatti[0]); // il fondo comincia a scendere prima che la lama arrivi
    if (ab) { suona(ab, p, sua ? 1 : 0.6, CONTATTO[ab] === undefined || !impatti.length ? 0 : impatti[0] - CONTATTO[ab]); return; }
    if (nome === 'schivata') { suona('schivata', p, sua ? 1 : 0.6); return; }
    // colpi base: il peso dell'arma, e la voce con sforzi corti e uno lungo a fine serie (docs/38)
    const n = +(/^base(\d)/.exec(nome)?.[1] ?? 0), arma = armaDi(/arco|freccia/.test(nome) ? 'arco' : chi?.arma), ultimo = n >= 4 || (n === 3 && arma !== 'pugnali') || durata > 0.9;
    if (mo?.ha('s_aria')) for (const i of impatti.length ? impatti : [0.12]) { const v = componi('gesto', gesto(arma, ultimo), p, vol, i, 1, { priorita: sua ? 1 : 3 }); if (sua) mioGesto = v; if (/corazza|giaco/.test(chi?.armatura ?? '')) componi('addobbo', [['s_maglia', ultimo ? 0.34 : 0.24]], p, vol, i - 0.1, 1, { priorita: 4 }); }
    else for (const i of impatti.length ? impatti : [0.12]) suona(arma === 'arco' ? 'freccia' : arma === 'spadone' || ultimo ? 'fendente_forte' : arma === 'pugnali' ? 'fendente_leggero' : 'fendente', p, vol, i - 0.12);
    if (n && Math.random() < (ultimo ? 0.9 : 0.5)) voce(id, ultimo ? 'lungo' : 'colpo', (sua ? 0.85 : 0.55) * (ultimo ? 0.75 : 0.6), (impatti[0] ?? 0.2) - (sua ? 0.3 : 0.2)); // lo sforzo finisce prima del contatto
  }
  /** la lama tocca un corpo: contatto, peso e materia. Quando se ne prendono tanti insieme il primo è pieno e gli altri si aggiungono sfalsati e più piani: si sente la mietitura, non un muro */
  function colpisci(da: IdEntita, a: IdEntita, nome: string, tipo: string, critico: boolean, p?: Punto) {
    const chi = note.get(a), mio = da === io, abi = tipo === 'abilita'; let vol = mio ? 1.45 : 0.36, ritardo = 0;
    if (tempo - raffica.t < 0.07) { raffica.n++; if (raffica.n > (mio ? 3 : 1)) return; vol *= [1, 0.62, 0.45, 0.35][raffica.n]; ritardo = raffica.n * 0.021 + Math.random() * 0.008; } else raffica = { t: tempo, n: 0 };
    const fam = MOSTRI.get(chi?.modello ?? '')?.modelloBase, arma = armaDi(note.get(da)?.arma), n = +(/^base(\d)/.exec(nome)?.[1] ?? 0), forza = abi ? 1.25 : n >= 4 || (n === 3 && arma !== 'pugnali') ? 1.3 : 1;
    if (!mo?.ha('s_netto')) { suona(chi?.tipo === 'pietra' ? 'colpo_pietra' : critico ? 'colpo_critico' : fam && /scheletro/.test(fam) ? 'colpo_osso' : 'colpo', p, vol); return; }
    const m = chi?.tipo === 'pietra' ? 'pietra' : materiaDi(fam, !!chi && diFerro(chi.modello)); if (mio) { mo.copri(mioGesto); mioGesto = null; mo.largo(critico ? 0.3 : forza > 1 ? 0.36 : 0.42, critico ? 0.3 : 0.12); }
    componi('colpo', contatto(m, arma, forza, critico, n), p, vol, ritardo, 1, { priorita: mio ? 1 : 3, eco: critico ? 0.22 : 0.1 });
  }
  const dov = (id: IdEntita | undefined, dato?: Punto): Punto | undefined => (id !== undefined && id === io ? undefined : dato ?? (id === undefined ? undefined : note.get(id)));
  const vicinanza = (id: IdEntita) => { const e = note.get(id); return e ? Math.hypot(e.x - orecchio.x, e.z - orecchio.z) : 999; };
  /** la voce di chi gioca: uno sforzo corto, uno lungo a fine serie, dolore, caduta */
  const voce = (id: IdEntita, cosa: 'colpo' | 'lungo' | 'dolore' | 'morte', vol: number, ritardo = 0) => { const n = note.get(id); suona(`voce_${n?.corpo ?? 'm'}_${cosa}`, id === io ? undefined : n, vol, ritardo, n?.modello === 'ninja' ? 1.06 : 1); };
  const diFerro = (m: string) => /cavalier|sentinell|guardi|capitan|corazz|golem/.test(m);
  /** un verso ogni tanto: mai un coro a ogni colpo */
  const verso = (id: IdEntita, cosa: keyof Versi, vol: number, ogni: number, ritardo = 0) => {
    const e = note.get(id); if (!e || e.tipo !== 'mostro' || tempo < (versi_.get(id) ?? -9)) return;
    versi_.set(id, tempo + ogni * (0.7 + Math.random() * 0.6)); const v = versi(e.modello); suona(v[cosa] as string, e, vol, ritardo, v.tono * (cosa === 'dolore' || cosa === 'morte' ? v.su ?? 1 : 1));
  };
  function luogoNuovo() { if (!mo) return; const l = adesso(); for (const [id, c] of letti) if (!l.letti.some(([x]) => x === id)) { c.ferma(3); letti.delete(id); } if (silenzio <= 0) mo.musica.suona(l.brano, 0.6); }

  /** le zampe e gli stivali degli altri: piano, solo da vicino, uno alla volta. Un orso alle spalle si sente arrivare, un lupo quasi no */
  let ultimoPasso = -9; function cammina(n: Conosciuta, metri: number) {
    if (!mo || metri < 0.05 || metri > 2 || (n.tipo !== 'mostro' && n.tipo !== 'giocatore')) return; const mostro = n.tipo === 'mostro'; if (mostro && /spettro|rapace/.test(versi(n.modello).verso)) return; const peso = mostro ? stazza(n.modello) : 0.95, falcata = 1.7 / peso; n.strada = (n.strada ?? Math.random() * falcata) + metri; if (n.strada < falcata) return; n.strada = 0;
    if (tempo - ultimoPasso < 0.07 || Math.hypot(n.x - orecchio.x, n.z - orecchio.z) > 13) return; ultimoPasso = tempo; if (mostro && /ossa/.test(versi(n.modello).verso)) { componi('passo', [['s_schiocco', 0.16, 0, 0.8], ['s_schiocco', 0.1, 0.05, 1.2]], n, 1, 0, 1, { priorita: 4 }); return; }
    if (peso < 0.8) componi('passo', [['s_cade', 0.34 / peso, 0, 1.2 * peso]], n, 1, Math.random() * 0.06, 1, { priorita: 4 }); suona(luogo === 'cripta' || luogo === 'interno' ? 'passo_pietra' : luogo === 'torri' ? 'passo_erba' : passoSu(n.x, n.z), n, mostro ? 0.28 / peso : 0.34, Math.random() * 0.06, mostro ? 0.55 + 0.4 * peso : 1);
  }

  function evento(e: Evento, dove?: Punto): void {
    // la memoria delle posizioni si tiene anche prima dello sblocco, così al primo tocco tutto è al suo posto
    if (e.t === 'benvenuto') { io = e.io; unaVolta.pulisci(); note.clear(); for (const c of canti.values()) c.ferma(0.5); canti.clear(); versi_.clear(); primiAurei = e.stato.aurei; primaVita = e.stato.vita / (e.stato.vitaMax || 1); return; }
    if (e.t === 'foto') { for (const r of e.righe) { const n = note.get(r.id); if (n) { if (r.id !== io) cammina(n, Math.hypot(r.x - n.x, r.z - n.z)); n.x = r.x; n.z = r.z; n.vita = r.vita; } } return; }
    if (e.t === 'appare') { const prima = note.get(e.e.id); note.set(e.e.id, { x: e.e.x, y: orecchio.y, z: e.e.z, tipo: e.e.tipo, modello: e.e.modello, vita: e.e.vita / (e.e.vitaMax || 1), rarita: e.e.rarita, corpo: e.e.corpo, arma: e.e.aspetto?.arma, armatura: e.e.aspetto?.armatura }); if (e.e.id === io && prima) { const o = prima, q = e.e.aspetto; if (o.arma !== q?.arma) suona(q?.arma ? 'arma_presa' : 'arma_riposta'); if (o.armatura !== q?.armatura) suona(q?.armatura ? 'armatura_messa' : 'armatura_tolta', undefined, 1, o.arma !== q?.arma ? 0.25 : 0); } if (e.e.tipo === 'bottino' && mo) suona(`bottino_${e.e.rarita ?? 'comune'}`, dove ?? note.get(e.e.id), 1, Math.random() * 0.25); return; }
    if (e.t === 'sparisce') {
      const n = note.get(e.id); if (n && e.motivo === 'raccolto' && vicinanza(e.id) < 8) { suona(/aurei/.test(n.modello) ? 'aurei' : 'raccolta', dove ?? n); if (vicinanza(e.id) < 3 && (n.rarita === 'leggendario' || (n.rarita === 'raro' && !vistoRaro))) { vistoRaro = true; mo?.musica.frase('raro', 0.1); } }
      note.delete(e.id); versi_.delete(e.id); canti.get(e.id)?.ferma(0.8); canti.delete(e.id); return;
    }
    if (!mo) { if (e.t === 'stato') { primiAurei = e.stato.aurei ?? primiAurei; } return; }
    switch (e.t) {
      case 'mossa': {
        const chi = note.get(e.chi), p = dov(e.chi, dove), mio = e.chi === io ? 1 : 0.6;
        if (chi?.tipo === 'mostro') { const v = versi(chi.modello); if (e.mossa === 'ululato') suona('lupo_ululato', p, 1, 0, v.tono); else { if (parla()) suona(v.attacco, p, tempo - ultimoScontro < 3 && e.bersaglio !== io ? 0.6 : 0.85, (e.impatti[0] ?? 0) - 0.18, v.tono); if (e.mossa !== 'attacca1') verso(e.chi, 'verso', 1, 3); } break; }
        if (e.mossa === 'sale' || e.mossa === 'scende') { if (e.chi !== io) suona(e.mossa === 'sale' ? 'cavallo_nitrito' : 'cavallo_sbuffo', p, mio); break; }
        if (e.chi === io && !unaVolta.mossaDalServer(e.mossa, tempo)) break; // l'ha già suonata chi l'ha fatta partire
        mossa(e.chi, e.mossa, e.durata, e.impatti, p); break;
      }
      case 'colpo': {
        const p = dov(e.a, dove), chi = note.get(e.a), mio = e.da === io || e.a === io; if (mio) ultimoScontro = tempo;
        if (e.tipo === 'cura') { suona('cura', p, mio ? 1 : 0.6); break; } if (e.tipo === 'mancato') { unaVolta.critico(e.da, e.a, e.mossa ?? '', false, tempo); if ((e as { parato?: boolean }).parato) suona('parata', p, mio ? 1 : 0.5); else if (e.a === io) suona('mancato', undefined, 0.6); break; } /* il proprio colpo a vuoto ha già fatto la sua aria */ if (e.tipo === 'dot') { suona('veleno', p, 0.7); break; }
        if (e.a === io) { const forte = e.critico || e.danno > e.vita * 0.15; if (mo.ha('s_corpo')) { componi('colpito', addosso(forte, /corazza|giaco/.test(armaturaMia() ?? '')), undefined, forte ? 1.05 : 0.68); mo.largo(0.65, 0.08); } else suona('colpito', undefined, forte ? 1.15 : 0.95); if (tempo > dolore && Math.random() < (forte ? 0.8 : 0.35)) { dolore = tempo + 1.2; voce(io, 'dolore', 0.7, 0.03); } break; }
        // il contatto l'ha già suonato tocca(), nell'istante in cui il corpo ha reagito; qui resta quello che solo la simulazione sa: se era un critico
        if (!conTocco) colpisci(e.da, e.a, e.mossa ?? '', e.tipo, e.critico, p); else if (unaVolta.critico(e.da, e.a, e.mossa ?? '', e.critico, tempo)) { componi('critico', schianto(), p, mio ? 1 : 0.4, 0, 1, { priorita: mio ? 1 : 3, eco: 0.22 }); if (mio) mo.largo(0.32, 0.3); }
        if (chi?.tipo === 'pietra') { if (e.critico) suona('pietra_crepa', p, (mio ? 1 : 0.5) * 0.7); break; }
        if (chi?.tipo === 'giocatore') voce(e.a, 'dolore', 0.4, 0.04); if (coro.length < 3) verso(e.a, 'dolore', 0.8, 1.6, 0.05); break;
      }
      case 'pericolo': if (vicinanza(e.chi) < 60) suona('pericolo', dove ?? { x: e.x, y: orecchio.y, z: e.z }); break;
      case 'caduto': { const n = note.get(e.chi); if (e.chi === io) { suona('morte'); voce(io, 'morte', 0.9); } else if (n?.tipo === 'mostro') { const v = versi(n.modello); suona(v.morte, dove ?? n, 1, 0, v.tono * (v.su ?? 1)); } else if (n?.tipo === 'giocatore') voce(e.chi, 'morte', 0.8);
        /* il corpo arriva a terra quando si alza la polvere (effetti/abilita.ts, caduta) */ if (n && n.tipo !== 'pietra' && (e.chi === io || !conTocco)) tonfo(e.chi, 0.42, dove ?? n); break; }
      case 'rialzato': suona('rialzato', dov(e.chi, dove)); break;
      case 'livello': if (e.chi !== io || !mo?.musica.frase('livello')) suona('livello', dov(e.chi, dove), e.chi === io ? 1 : 0.6); break;
      case 'esperienza': suona('esperienza', undefined, 1, 0.15); break;
      case 'effetto': { const razzi = razziDi(e.id); if (razzi) { const p = dov(e.su, dove); for (const q of razzi) { suona('fuochi_sale', p, 0.7, q.da, 0.95 + 0.1 * Math.random()); suona('fuochi_botto', p, q.botto === 'salice' ? 1 : 0.85, q.da + SALITA + 0.06, 0.92 + 0.16 * Math.random()); suona('fuochi_crepita', p, q.botto === 'salice' ? 1 : 0.55, q.da + SALITA + (q.botto === 'salice' ? 1.3 : 0.8)); } break; } }
        if (e.attivo && e.id === 'schivata_perfetta' && e.su === io) suona('schivata_perfetta'); else if (e.attivo && /stord|caduta/.test(e.id)) suona('stordito', dov(e.su, dove), e.su === io ? 1 : 0.5); else if (e.id === 'scudo_runico') suona(e.attivo ? 'scudo_runico' : 'scudo_rotto', dov(e.su, dove)); else if (e.attivo && e.id === 'coraggio' && /^(capo|boss)/.test(MOSTRI.get(note.get(e.su)?.modello ?? '')?.tipo ?? '')) suona('furia_capo', dov(e.su, dove)); break;
      case 'pietra': {
        const p = dove ?? { x: e.x, y: orecchio.y, z: e.z };
        if (e.fase === 'annuncio') suona('pietra_annuncio', p); else if (e.fase === 'cade') { const tra = e.tra ?? 3; suona('pietra_cade', { ...p, y: p.y + 20 }, 1, tra - 3, 1); } else if (e.fase === 'impatto') suona('pietra_impatto', p); else if (e.fase === 'ondata') { suona('pietra_ondata', p); suona('pietra_crepa', p); } else { suona('pietra_rotta', p); if (Math.hypot(p.x - orecchio.x, p.z - orecchio.z) < 45) mo?.musica.frase('pietra', 0.7); canti.get(e.id)?.ferma(0.3); canti.delete(e.id); } break;
      }
      case 'stato': {
        const s = e.stato; if (s.aurei !== undefined) { if (primiAurei !== null && s.aurei > primiAurei) suona('aurei', undefined, 0.8); primiAurei = s.aurei; }
        break;
      }
      case 'gruppo': if (e.invito) suona('ui_invito'); break;
      case 'dado': suona('ui_dado'); break;
      case 'dado_esito': suona(e.vince === io ? 'bottino_raro' : 'ui_dado', undefined, e.vince === io ? 0.7 : 0.5); if (e.vince === io) mo?.musica.frase('raro', 0.15); break;
      case 'annuncio': if (!/errore|distanti/.test(e.chiave)) suona('ui_annuncio', undefined, 0.8); else suona('ui_errore'); break;
      case 'esito': esito(e); break;
      default: istanze(e as unknown as Istanza); break;
    }
  }
  /** Cripta e Tre Torri: eventi della parte B, letti senza dipendere dai loro tipi. Il corno apre e chiude la battaglia; una torre suona chiara se è nostra, storta se è degli altri */
  function istanze(e: Istanza) {
    if (e.t === 'cripta') { if (e.premio && !premio) suona('forziere_apre', undefined, 0.9); if (e.premio !== undefined) premio = !!e.premio; return; }
    if (e.t !== 'guerra') return; if (e.tua !== undefined) squadra = e.tua; const f = e.fatto; if (!f) return; const nostra = f.squadra === squadra;
    if (f.cosa === 'comincia' || f.cosa === 'finita') suona('corno_guerra', undefined, f.cosa === 'comincia' ? 1 : 0.8); else if (f.cosa === 'presa' || f.cosa === 'pietra') suona(nostra ? 'torre_presa' : 'torre_persa', undefined, 0.8); else if (f.cosa === 'persa') suona(nostra ? 'torre_persa' : 'torre_presa', undefined, 0.6); else if (f.cosa === 'fiaccola') { suona('fiaccola', undefined, 0.9); suona(nostra ? 'torre_presa' : 'torre_persa', undefined, 0.7, 0.3); } else if (f.cosa === 'arriva_pietra') suona('pietra_annuncio', undefined, 0.8); else if (f.cosa === 'razziatori') suona('canto_corno', undefined, 0.8);
  }
  /** l'interfaccia non chiama i suoni: qui si guarda che cosa si tocca e quali finestre si aprono e si chiudono. I pulsanti del combattimento hanno già il suono di quello che fanno */
  function ascoltaPagina() {
    document.addEventListener('pointerdown', (e) => { const b = e.target instanceof Element ? e.target.closest('button, [role="button"], [role="tab"], summary, label') : null; if (b && !b.closest(COMBATTE) && !(b as HTMLButtonElement).disabled) suona('ui_tocco', undefined, 0.8); }, { capture: true, passive: true });
    let aperte = new Set<string>(); const nomi = (n: Element) => new Set([...n.children].filter((x) => x.classList.contains('finestra')).map((x) => x.className.replace(/^.*?(f-[a-z-]+).*$/, '$1')));
    const cerca = () => { const n = document.querySelector('.finestre'); if (!n) return void setTimeout(cerca, 1500); aperte = nomi(n); new MutationObserver(() => { const ora = nomi(n), nuova = [...ora].find((x) => !aperte.has(x)), via = [...aperte].some((x) => !ora.has(x)); aperte = ora; if (nuova && nuova !== 'f-morte') suona(/dialogo|libro|missioni|mappa|diario/.test(nuova) ? 'ui_pagina' : 'ui_apri', undefined, 0.9); else if (via) suona('ui_chiudi', undefined, 0.8); }).observe(n, { childList: true }); }; cerca();
  }
  function esito(e: Extract<Evento, { t: 'esito' }>) {
    const d = (e.dati ?? {}) as { riuscito?: boolean; gradoPrima?: number; gradoDopo?: number }; // dati del Fabbro
    if (typeof d.riuscito === 'boolean') { const attesa = (d.gradoPrima ?? 0) >= 6 ? 2.0 : 1.35; for (const t of [0, 0.36, 0.72]) suona('fabbro_martello', undefined, 1, t, 1 - t * 0.05); const nove = d.riuscito && d.gradoDopo === 9; suona(!d.riuscito ? 'fabbro_fallito' : nove && !mo?.musica.frase('piu9', attesa + 0.1) ? 'fabbro_piu9' : 'fabbro_riuscito', undefined, 1, attesa); return; }
    if (!e.ok) suona('ui_errore', undefined, e.op === 'abilita' ? 0.45 : 0.8); else if (e.op === 'indossa' || e.op === 'togli') suona('ui_indossa', undefined, 0.6); else if (e.op === 'pozione') suona('pozione'); else if (e.op === 'impara' || e.op === 'via') suona('ui_impara');
  }

  function aggiorna(dt: number, o: typeof orecchio, inCombattimento: boolean): void {
    orecchio = { x: o.x, y: o.y, z: o.z, dir: o.dir }; tempo += dt; if (!mo || !ctx) return;
    const m = mo; m.ascolta(orecchio);
    for (const [nome, nodo] of [['generale', m.generale], ['musica', m.gruppi.musica], ['effetti', m.gruppi.effetti], ['ambiente', m.gruppi.ambiente]] as const) { const v = Math.min(1, Math.max(0, volumi[nome] || 0)) * (nome === 'musica' ? 1 - Math.round(notte * 5) * 0.05 : 1); if (messi[nome] !== v) { messi[nome] = v; nodo.gain.setTargetAtTime(v * v, ctx.currentTime, 0.05); if (nome === 'effetti') m.ecoEffetti.gain.setTargetAtTime(v * v * 1.2, ctx.currentTime, 0.05); } }
    m.mono(!!volumi.mono);
    // luogo: letti continui ed eventi rari
    const l = adesso();
    for (const [id, vol] of l.letti) if (!letti.has(id) && m.ha(id)) { const c = m.continuo(id, undefined, vol, 'ambiente'); if (c) letti.set(id, c); }
    if (l.rari.length && (prossimoRaro -= dt) <= 0) { prossimoRaro = 2.5 + Math.random() * 7; const [id, vol, dist] = l.rari[Math.floor(Math.random() * l.rari.length)], a = Math.random() * Math.PI * 2, d = dist * (0.4 + Math.random() * 0.4); const li = { x: orecchio.x + Math.sin(a) * d, y: orecchio.y + 3, z: orecchio.z + Math.cos(a) * d }; suona(id, li, vol * volumi.ambiente); /* un altro uccello risponde da un'altra parte */ if (id === 'uccello' && Math.random() < 0.5) suona(id, { x: orecchio.x - Math.cos(a) * d * 1.2, y: li.y, z: orecchio.z + Math.sin(a) * d * 1.2 }, vol * volumi.ambiente * 0.8, 0.9 + Math.random() * 0.9, 1.08); }
    for (const p of punti.values()) { const d = Math.hypot(p.dove.x - orecchio.x, p.dove.z - orecchio.z), lim = RICETTE[p.id]?.portata ?? 45; if (!p.c && d < lim && m.ha(p.id)) p.c = m.continuo(p.id, p.dove, p.volume, 'ambiente'); else if (p.c && d > lim * 1.15) { p.c.ferma(1); p.c = null; } else p.c?.muovi(); }
    // canto delle Pietre vicine: sale e trema quando la vita scende
    let pietraVicina = false;
    for (const [id, n] of note) if (n.tipo === 'pietra') { const d = Math.hypot(n.x - orecchio.x, n.z - orecchio.z); if (d < 25 && n.vita < 1) pietraVicina = true; let c = canti.get(id); if (!c && d < 40 && canti.size < 3) { c = m.continuo('pietra_canto', n) ?? undefined; if (c) canti.set(id, c); } else if (c && d > 48) { c.ferma(1); canti.delete(id); continue; } c?.muovi(n); c?.tono(0.94 + (1 - n.vita) * 0.24); }
    // musica a strati
    if (inCombattimento) ultimoScontro = tempo; const lotta = tempo - ultimoScontro < USCITA_COMBATTIMENTO; mo.mischia(tempo - ultimoScontro < 3); livelloPericolo = lotta && (pietraVicina || primaVita < 0.25);
    m.musica.riallinea();
    if (lotta && !m.musica.attiva) { silenzio = 0; m.musica.suona(l.brano ?? 'valle', 0.1); }
    if (silenzio > 0) { if ((silenzio -= dt) <= 0) m.musica.suona(l.brano, 0.5); } else if (!lotta && m.musica.giri >= GIRI) { silenzio = PAUSA_MUSICA[0] + Math.random() * (PAUSA_MUSICA[1] - PAUSA_MUSICA[0]); m.musica.suona(null); }
    m.musica.strato('melodia', lotta ? 0 : 1, lotta ? 2 : 4); m.musica.strato('ritmo', lotta ? 1 : 0, lotta ? 1.2 : 4); m.musica.strato('pericolo', livelloPericolo ? 1 : 0, 2);
    m.musica.scrivi();
    // vita bassa: la musica si chiude e si sente il cuore
    const io_ = io === null ? undefined : note.get(io); if (io_) primaVita = io_.vita; const bassa = primaVita > 0 && primaVita < 0.25;
    if (messi.bassa !== +bassa) { messi.bassa = +bassa; m.filtroMusica.frequency.setTargetAtTime(bassa ? 700 : 15000, ctx.currentTime, 0.5); }
    if (bassa && (battito -= dt) <= 0) { battito = 0.95; suona('battito'); }
  }

  return {
    volumi, pronto,
    async sblocca() {
      if (!ctx) {
        const C = globalThis.AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C && !banco) return;
        ctx = banco ?? new C({ latencyHint: 'interactive' }); const mobile = !banco && globalThis.matchMedia?.('(pointer: coarse)').matches;
        mo = creaMotore(ctx, { vociMassime: mobile ? 32 : 48 }); for (const n of ['generale', 'musica', 'effetti', 'ambiente'] as const) (n === 'generale' ? mo.generale : mo.gruppi[n]).gain.value = 0;
        const m = mo; let primo = true; const varianti = mobile ? 3 : 9, riponi = (id: string, v: number, s: Suono) => { m.riponi(id, v, s); if (primo && id.startsWith('mu_flauto')) { primo = false; luogoNuovo(); } };
        // prima le registrazioni; il calcolo fa la musica e tutto quello che non è registrato o non è arrivato
        const carica = leggiIndice().then(async (indice) => { const veri = new Set(Object.values(indice).flatMap((p) => Object.keys(p.suoni))); const [persi] = await Promise.all([registrati(indice, varianti, riponi), cucina(riponi, varianti, (id) => !veri.has(id) && !(COMPOSTI[id] && veri.has('s_netto')))]); if (persi.length) await cucina(riponi, varianti, (id) => persi.includes(id) || (!!COMPOSTI[id] && persi.includes('s_netto'))); luogoNuovo(); segnala(); });
        if (banco) return carica; // banco di prova fuori tempo reale (pagina prove-b/mixa.html)
        ascoltaPagina();
        document.addEventListener('visibilitychange', () => { if (document.hidden) void (ctx as AudioContext | null)?.suspend().catch(() => {}); else void (ctx as AudioContext | null)?.resume().catch(() => {}); });
      }
      if (!banco && ctx.state !== 'running') await (ctx as AudioContext).resume().catch(() => {});
    },
    evento,
    suona(id, dove, volume = 1, ritardo = 0, tono = 1) { const passo = id.startsWith('passo_'); suona(id, dove, passo ? volume * 1.5 : volume, ritardo, tono); /* la stoffa sta sotto: è il terreno che si deve riconoscere */ if (passo) componi('addobbo', addobbo(armaturaMia(), volume >= 0.6), dove, 0.35, 0.02, 1, { priorita: 4 }); },
    /** il proprio colpo parte adesso, sotto le dita: non si aspetta il giro fino al server. impatti: secondi da adesso */
    mia(nome: string, durata: number, impatti: readonly number[]) { if (io === null) return; unaVolta.gesto(nome, tempo); mossa(io, nome, durata, impatti); },
    /** un corpo reagisce a un colpo (gioco/regista.ts): è l'istante che si vede, quindi è l'istante in cui si sente */
    tocca(a: IdEntita, da: IdEntita, nome: string, tipo: string, critico: boolean, dove?: Punto, vero = da !== io) { conTocco = true; if (tipo === 'dot' || !unaVolta.tocco(da, a, nome, critico, vero, tempo)) return; colpisci(da, a, nome, tipo, critico, dove); },
    /** ora e tempo: 0..1 di notte e di pioggia; `tuono` vero nel momento in cui arriva */
    cielo(n: number, p: number, tuono: boolean) { const era = notte > 0.55, erap = piove > 0.25; notte = n; piove = p; if (era !== n > 0.55 || erap !== p > 0.25) luogoNuovo(); if (tuono) suona('tuono', undefined, 0.55 + 0.4 * Math.random()); },
    schianta(chi, tra, dove) { if (chi !== io && conTocco) tonfo(chi, tra, dove); },
    ambiente(id) { const l = luogoDi(id); if (l === luogo) return; luogo = l; if (silenzio > 0 && l === 'borgo') silenzio = 0; luogoNuovo(); },
    aggiorna,
    punto(id, dove, volume = 1) { const n = ++nPunto; punti.set(n, { id, dove: { ...dove }, volume, c: null }); return () => { punti.get(n)?.c?.ferma(0.6); punti.delete(n); }; },
    misure() { let b = 0, n = 0; for (const l of mo?.dispensa.values() ?? []) for (const x of l) if (x) { n++; b += x.length * 4; } return { voci: mo?.voci.size ?? 0, note: mo?.suonando.size ?? 0, cotti: n, megabyte: Math.round(b / 1e5) / 10 }; },
  } satisfies AudioVaelora;
}) satisfies CreaAudio;
