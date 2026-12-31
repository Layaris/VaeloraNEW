// La Storia nella finestra Missioni (docs/10.2, 17): i passaggi dell'atto accanto agli incarichi (incarichi.ts) e alle Cacce del Capitano, che cosa fare adesso e un tocco per andarci. Con la storia spenta (dati/missioni-storia.json) restano solo le cacce.
// Qui stanno anche le parole e la strada di ogni passo: le usano il riquadro a destra (hud.ts) e il dialogo (dialogo.ts).
import type { MappaSim, StatoGiocatore, StatoMissione } from '@vaelora/protocol';
import { apparizioniDi, dovCacciare, incarichiNuovi, libroAcceso, missioneScritta, MOSTRI, mostriDi, oraItaliana, PIETRE, pietraPiuForte, preventivo, puntiDi, servizioAcceso, STORIA, storiaAccesa, storiaDi, testiMissione, voci, type MissioneStoria, type PassoStoria, type Voce, voceCatalogo } from '@vaelora/shared';
import { PIETRA_TROPPO_FORTE, type Archivio } from '../archivio.ts';
import { carta } from '../carta.ts';
import type { Contesto } from '../contesto.ts';
import { bottone, copia, el, haTesto, num, t, tr } from '../dom.ts';
import { simbolo } from '../icone-oggetti.ts';
import { incarichi } from './incarichi.ts';
import { branco, daPrendere, portami, prossima, VERDE } from './missioni.ts';
import type { Corpo, Costruttore, Finestre } from './telaio.ts';
import { misure } from '../misure.ts';

const FOGLIO = `
.dal-capitano>.linguette{margin-bottom:9u}.storia .trama{margin:2u 0 4u!important;font-size:16u;line-height:1.3;color:#d8caa8}.storia .capo b{white-space:nowrap}
.storia .tappa{display:flex;align-items:center;gap:11u;min-height:36u;padding:0 6u;border-bottom:1u solid #3a2f20;font-size:16.5u}.storia .tappa>i{flex:none;width:26u;text-align:center;font:600 16u Cinzel,serif;color:#a8966e}.storia .tappa>.ic{flex:none;width:20u;height:20u;margin:0 3u}.storia .tappa span{flex:1;min-width:0}.storia .tappa small{font-size:14.5u;color:#b3a585;white-space:nowrap;text-transform:lowercase}
.storia .tappa.fatta span{color:#a9c98f}.storia .tappa.poi span{color:#b8a988}.storia .caccia h4 small{white-space:nowrap}.storia .passo-m .chi span{line-height:1.2}.storia .passo-m.dopo{opacity:.55}.storia .passo-m .conto{width:auto;min-width:44u}.tocco .storia .passo-m .vai{width:max(38u,44px);height:max(38u,44px)}
.storia .manca{margin:6u 0 0!important;font-size:14.5u;color:#cdbf9f}.storia .caccia .grande{margin-top:10u}.storia .fine-atto{display:flex;align-items:center;gap:8u;margin:9u 6u 0!important;font-size:15.5u;color:#ffd98a}.storia .fine-atto .ic{width:20u;height:20u;flex:none}
.tocco:not(.verticale) .storia{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);gap:0 18u;align-content:start}.storia .atto-finito{margin-top:14u}.storia .atto-finito .capo .ic{width:20u;height:20u}.tocco:not(.verticale) .storia>:is(.capo,.trama,.atto-finito){grid-column:1/3}.tocco:not(.verticale) .storia .caccia{grid-column:1;grid-row:3/span 8;display:flex;flex-direction:column;margin:2u 0 0;padding:5u 10u 8u}.tocco:not(.verticale) .storia .caccia .grande{margin:auto 0 0}.tocco:not(.verticale) .storia :is(.tappa,.fine-atto){grid-column:2}.tocco:not(.verticale) .storia .tappa{min-height:32u}.tocco:not(.verticale) .storia .fine-atto{margin:5u 6u 0!important}.tocco:not(.verticale) .storia:not(:has(.caccia)) :is(.tappa,.fine-atto){grid-column:auto}
.tocco:not(.verticale) .dal-capitano>.linguette{margin-bottom:2u}`;
const stile = () => { if (document.getElementById('stile-storia')) return; const s = document.createElement('style'); s.id = 'stile-storia'; s.textContent = misure(FOGLIO); document.head.append(s); };

export const titoloStoria = (q: Pick<MissioneStoria, 'id'>) => t(testiMissione(q.id) + '.titolo');
/** la mappa in cui si è, com'è nei dati */ export const qui = (a: Pick<Archivio, 'mappa'>): MappaSim | null => carta(a.mappa || 'valle_lumeria').mappa;
/** il giorno italiano di adesso: serve a quello che si fa una volta al giorno */ export const oggi = () => oraItaliana(Date.now() / 1000).giorno;
export const inCorso = (s: StatoGiocatore, q: MissioneStoria) => s.missioni?.find((m) => m.id === q.id);
/** le parole di un passo: che cosa fare */
export const parolePasso = (p: PassoStoria) => (p.fai === 'parla' ? t('storia.parla.' + p.cosa) : p.fai === 'raccogli' || p.fai === 'segui' || p.fai === 'posa' ? t('storia.raccogli.' + p.cosa) : p.fai === 'attendi' ? t('storia.attendi.' + p.cosa) : p.fai === 'scorta' && p.cosa !== 'carro' ? t('storia.scorta.' + p.cosa) : t('storia.passo.' + (p.insieme ? 'pietra_insieme' : p.primaOndata ? 'pietra_prima' : p.fai), { n: p.insieme ?? (p.primaOndata && PIETRE.get(p.primaOndata.pietra)?.livello) ?? (p.fai === 'caccia' ? p.cosa : p.quanti), nome: p.fai === 'uccidi' ? tr(MOSTRI.get(p.cosa)?.nome ?? p.cosa) : p.fai === 'trofeo' ? t('storia.trofeo.' + p.cosa) : '' }));
/** da chi si prende: sotto il passo, quando ci sono più mostri che vanno bene */
export const daChi = (p: PassoStoria) => { const m = mostriDi(p); return p.fai !== 'trofeo' && m.length < 2 ? '' : m.map((k) => tr(MOSTRI.get(k)?.nome ?? k)).join(', '); };
/** il passo da fare adesso, tra quelli ancora aperti */
export const passoAdesso = (q: MissioneStoria, m: StatoMissione) => q.passi.findIndex((p, i) => (m.passi[i]?.fatti ?? 0) < p.quanti);
/** la caccia presa e non finita che questo passo chiede: nel riquadro si conta lei, con il titolo della storia */
const cacciaDi = (s: StatoGiocatore, p?: PassoStoria) => (p?.fai === 'caccia' ? s.missioni?.find((c) => c.id === 'caccia_' + p.cosa) : undefined);
/** ha nella borsa qualcosa che può mettersi adesso */
const indossabile = (s: StatoGiocatore) => s.borsa.some((o) => { const v = o && voceCatalogo(o.id); return !!v?.posto && v.livello <= s.livello && v.classi.includes(s.classe); });
/** che cosa manca per il prossimo grado che la storia chiede, sul pezzo più avanti che si ha (addosso o nella borsa): "Per il +1: 220 Aurei e 1 Zanna di Lupo". Niente = si può andare dal Fabbro */
export function mancaPerIlGrado(s: StatoGiocatore, p?: PassoStoria): string {
  if (p?.fai !== 'grado') return ''; const o = [...Object.values(s.indossato), ...s.borsa].filter((k) => !!k && !!voceCatalogo(k.id).serie && (p.cosa === '*' || voceCatalogo(k.id).posto === p.cosa)).sort((a, b) => b!.piu - a!.piu)[0]; if (!o) return ''; const q = preventivo(o); if (!q.si) return '';
  const cose = q.materiali.map((m) => [m.quanti - s.borsa.reduce((n, k) => n + (k && k.id === m.id && k.livello >= (m.livelloMinimo ?? 0) ? k.quanti : 0), 0), tr(voceCatalogo(m.id).nome)] as const).filter(([n]) => n > 0).map(([n, nome]) => `${n} × ${nome}`);
  if (q.aurei > s.aurei) cose.unshift(`${num(q.aurei - s.aurei)} ${t('aurei_nome')}`); return cose.length ? t('storia.manca_grado', { n: q.a, cose: cose.join(' + ') }) : '';
}
/** l'arma è già al grado che la storia chiede (un premio la dà a +3), ma il colpo di martello va dato lo stesso: chi legge "a +3" non capirebbe perché non basta */
const giaAlGrado = (s: StatoGiocatore, p?: PassoStoria, fatti = 0) => p?.fai === 'grado' && !fatti && [...Object.values(s.indossato), ...s.borsa].some((k) => !!k && k.piu >= p.quanti && !!voceCatalogo(k.id).serie && (p.cosa === '*' || voceCatalogo(k.id).posto === p.cosa));
/** la caccia che si può fare intanto, quando nessuna è in corso: da prendere nel menu, oppure quanto manca al suo livello. La storia da sola lascerebbe senza niente da fare tra un passaggio e l'altro */
export function guidaCaccia(a: Pick<Archivio, 'mappa' | 'stato'>): { id: string; livello: number; testo: string; conto?: string; prendi: boolean } | undefined {
  const s = a.stato; if (!s || !storiaAccesa() || (s.missioni ?? []).some((m) => m.tipo === 'caccia')) return undefined; const c = prossima(s), q = storiaDi(s, qui(a)), m = q && inCorso(s, q); if (!c || (q && !m?.pronta && q.livello <= s.livello && (m ? q.passi[passoAdesso(q, m)]?.fai === 'caccia' : q.passi.some((p) => p.fai === 'caccia' && p.cosa === String(c.livello))))) return undefined; /* la storia sta già dicendo la stessa cosa */
  const prendi = daPrendere(s); return { id: 'guida_' + c.livello + (prendi ? '' : '_livello'), livello: c.livello, prendi, testo: t(prendi ? 'missioni.guida_prendi' : 'missioni.guida_livello', { n: c.livello }), ...(!prendi && c.livello === s.livello + 1 && { conto: Math.floor((s.esp / s.espPerSalire) * 100) + '%' }) };
}
/** porta dove si può cacciare intanto: la caccia in corso, quella da prendere, o i mostri del proprio livello */
export function vaiACaccia(cx: Contesto) {
  const s = cx.arch.stato; if (!s) return; const c = s.missioni?.find((m) => m.tipo === 'caccia'), manca = c && !c.pronta && c.passi.find((k) => k.fatti < k.quanti); if (manca) return portami(cx, manca.cosa); if (c || daPrendere(s)) return cx.apri('missioni', 'capitano'); const M = qui(cx.arch), k = M && dovCacciare(M, s.livello); if (k) portami(cx, k); else cx.apri('mappa');
}
/** una riga sola: che cosa fare adesso per la storia, e a che punto si è ("Volpe Rossa", "3/7") */
export function vocePasso(s: StatoGiocatore, q: MissioneStoria): { testo: string; conto?: string } {
  const m = inCorso(s, q); if (!m) return { testo: t('storia.parla.' + q.da) }; if (m.pronta) return { testo: t('storia.torna.' + q.a) }; const i = passoAdesso(q, m), p = q.passi[i]!, c = cacciaDi(s, p), manca = c?.passi.find((k) => k.fatti < k.quanti);
  if (c) return manca ? { testo: tr(MOSTRI.get(manca.cosa)?.nome ?? manca.cosa), conto: `${manca.fatti}/${manca.quanti}` } : { testo: t('storia.torna.capitano') };
  const no = mancaPerIlGrado(s, p), fatti = m.passi[i]?.fatti ?? 0, altro = giaAlGrado(s, p, fatti); return { testo: no || (p.fai === 'indossa' && !indossabile(s) ? t('storia.compra_pezzo') : altro ? t('storia.un_grado_ancora') : parolePasso(p)), ...(p.quanti > 1 && (no || !altro) && { conto: `${fatti}/${p.quanti}` }) };
}
/** questa persona ha qualcosa da dire a chi gioca, adesso */
export const voceAdesso = (a: Pick<Archivio, 'mappa' | 'stato'>, chi: string): Voce | undefined => { const m = qui(a), s = a.stato; return s && m && storiaAccesa() ? voci(s, m, oggi()).find((v) => v.chi === chi && (v.che !== 'da' || v.q.livello <= s.livello)) : undefined; };
export const parlaPer = (a: Pick<Archivio, 'mappa' | 'stato'>, chi: string) => !!voceAdesso(a, chi);
/** un incarico che chiede più persone di quelle che ci sono adesso */
export const servonoCompagni = (a: Partial<Pick<Archivio, 'gruppo'>>, k: StatoMissione & { storia?: MissioneStoria }) => !k.pronta && !!k.storia && (k.storia.passi[passoAdesso(k.storia, k)]?.insieme ?? 1) > (a.gruppo?.membri.length ?? 1);
/** da questi metri in giù si è arrivati */ const SUL_POSTO = 8;
/** quello che il riquadro a destra segue: prima la storia (anche il passaggio ancora da prendere, se il livello basta), poi gli incarichi presi, poi le cacce. Il telefono ne mostra una sola. La caccia che la storia sta chiedendo non si ripete: è già nella sua riga */
export function daSeguire(a: Pick<Archivio, 'mappa' | 'stato'> & Partial<Pick<Archivio, 'gruppo'>>): (StatoMissione & { storia?: MissioneStoria })[] {
  const s = a.stato; if (!s) return []; const q = storiaDi(s, qui(a)), presi = (s.missioni ?? []).filter((m) => m.tipo === 'incarico').map((m) => ({ ...m, storia: missioneScritta(m.id) })), dopo = presi.filter((k) => servonoCompagni(a, k)), /* da soli non si possono fare: vanno in fondo, sul telefono si vede una riga sola */ altre = [...presi.filter((k) => !dopo.includes(k)), ...(s.missioni ?? []).filter((m) => m.tipo !== 'storia' && m.tipo !== 'incarico'), ...dopo], m = q && inCorso(s, q); if (!q || (!m && q.livello > s.livello)) return altre;
  const p = m && !m.pronta ? q.passi[passoAdesso(q, m)] : undefined, sua = cacciaDi(s, p), lei = { ...(m ?? { id: q.id, tipo: 'storia' as const, livello: q.livello, passi: [], pronta: false }), storia: q }, resto = altre.filter((k) => k !== sua);
  /* alla storia mancano ancora monete o materiali: davanti va quello che si può fare intanto */ return mancaPerIlGrado(s, p) ? [...resto, lei] : [lei, ...resto];
}
const lontana = (cx: Contesto, chi: string) => { const d = cx.dove(chi); return !!d && !d.vicina; };
/** va dalla persona; se è già vicina, o se questa mappa non ce l'ha ancora, il dialogo si apre subito */
export function raggiungi(cx: Contesto, chi: string) { if (lontana(cx, chi)) cx.vaiDa(chi); else cx.apri('dialogo', chi); }
/** quello che si legge trovando qualcosa (tracce, biglietti, indizi): una riga per ogni cosa nuova. `prima` ricorda a che punto si era */
export function trovato(s: StatoGiocatore, prima: Map<string, number>): string[] {
  const v: string[] = [], ora = new Map<string, number>(); for (const m of s.missioni ?? []) { const q = missioneScritta(m.id); if (!q) continue; const n = q.passi.reduce((k, p, i) => k + (p.fai === 'segui' || p.fai === 'raccogli' || p.fai === 'posa' ? m.passi[i]?.fatti ?? 0 : p.fai === 'attendi' ? +((m.passi[i]?.fatti ?? 0) >= p.quanti) : 0), 0), era = prima.get(m.id); ora.set(m.id, n); if (era !== undefined && n === era + 1 && haTesto(`${testiMissione(m.id)}.trova.${n}`)) v.push(t(`${testiMissione(m.id)}.trova.${n}`)); }
  prima.clear(); for (const [k, n] of ora) prima.set(k, n); return v;
}
/** dove si fanno i passi di adesso, per le carte (docs/29, dal 140): una meta per ogni punto ancora da fare. r: metri del cerchio in cui restare. Sono spente insieme agli incarichi nuovi */
export function obiettivi(a: Pick<Archivio, 'mappa' | 'stato'>): { x: number; z: number; r: number; nome: string }[] {
  const s = a.stato, M = s && incarichiNuovi() && qui(a); if (!s || !M) return []; return (s.missioni ?? []).flatMap((m) => { const q = missioneScritta(m.id); if (!q || m.pronta) return []; const v: ReturnType<typeof obiettivi> = [];
    for (let i = 0; i < q.passi.length; i++) { const p = q.passi[i]!, f = m.passi[i]; if ((f?.fatti ?? 0) >= p.quanti) continue; const punti = p.luogo ? puntiDi(M, p) : [], nome = parolePasso(p); for (const [n, k] of punti.entries()) if (p.fai === 'segui' ? n === (f?.fatti ?? 0) : p.fai === 'scorta' ? !n || n === punti.length - 1 : !f?.presi?.includes(n)) v.push({ x: k.x, z: k.z, r: p.fai === 'attendi' ? (k as { raggio?: number }).raggio ?? 0 : 0, nome }); if (q.fila) break; } return v; });
}
/** la finestra di mestiere di ogni persona della storia */
export const FINESTRA_DI: Record<string, [string, string?]> = { capitano: ['missioni', 'capitano'], fabbro: ['fabbro'], maestro_vie: ['abilita', 'maestro_vie'], saggio: ['saggio', 'saggio'], stalliere: ['stalliere', 'stalliere'], mercante_generale: ['negozio', 'mercante_generale'], mercante_stoffe: ['negozio', 'mercante_stoffe'], maestro_armi: ['negozio', 'maestro_armi'], custode: ['magazzino'], pescatore: ['mestieri', 'pescatore'], minatore: ['mestieri', 'minatore'], gioielliere: ['mestieri', 'gioielliere'], allevatrice: ['famigli', 'allevatrice'], get araldo() { return (servizioAcceso('titoli') ? ['araldo'] : ['compagnia']) as [string]; },
  /* spenti: nessuna finestra, la persona saluta (docs/41) */ get carrettiere() { return (servizioAcceso('carro') ? ['carro'] : undefined) as [string]; }, get veggente() { return (servizioAcceso('stelle') ? ['stelle'] : undefined) as [string]; }, get messo() { return (servizioAcceso('posta') ? ['posta'] : undefined) as [string]; } };
const daLui = (cx: Contesto, chi: string) => { if (lontana(cx, chi)) cx.vaiDa(chi); else cx.apri(...FINESTRA_DI[chi]!); };
/** il posto più vicino dove cadono le Pietre: prima quelli dove non ne cade una troppo forte per lui (docs/29, riga 54). adatto = è uno di quelli */
export function dovePietra(M: MappaSim | null | undefined, livello: number, via: (a: { x: number; z: number }) => number) {
  const v = (M?.pietre ?? []).map((q) => ({ x: q.x, z: q.z, adatto: pietraPiuForte(M!, q.x, q.z) < livello + PIETRA_TROPPO_FORTE })); return v.sort((a, b) => +b.adatto - +a.adatto || via(a) - via(b))[0];
}
/** porta dove si fa il passo di adesso, o apre la finestra giusta */
export function vaiAlPasso(cx: Contesto, q: MissioneStoria, quale?: number) {
  const s = cx.arch.stato; if (!s) return; const m = inCorso(s, q); if (!m) return raggiungi(cx, q.da); if (m.pronta) return raggiungi(cx, q.a); const p = q.passi[quale ?? passoAdesso(q, m)]; if (!p) return;
  const cammina = (f: () => void) => { if (cx.tocco) cx.chiudi(); f(); }, io = cx.arch.enti.get(cx.arch.io), via = (a: { x: number; z: number }) => Math.hypot(a.x - (io?.x ?? 0), a.z - (io?.z ?? 0)), verso = (k: { x: number; z: number }, testo: string) => cammina(() => { cx.azione({ a: 'vai', x: k.x, z: k.z }); cx.avviso(testo, 'strada'); });
  switch (p.fai) {
    case 'parla': return raggiungi(cx, p.cosa); case 'indossa': return indossabile(s) ? cx.apri('borsa') : daLui(cx, 'mercante_generale'); /* chi comincia ha già tutto addosso e la borsa vuota: il pezzo si compra */ case 'grado': return mancaPerIlGrado(s, p) ? cammina(() => vaiACaccia(cx)) : daLui(cx, 'fabbro'); case 'via': return daLui(cx, 'maestro_vie'); case 'prestito': return daLui(cx, 'stalliere');
    case 'cura': return raggiungi(cx, p.cosa); case 'incidi': return cx.apri('borsa'); case 'stadio': case 'nome': return daLui(cx, 'stalliere');
    case 'trofeo': { const c = mostriDi(p), b = c.map((k) => [k, branco(cx, k)] as const).filter((x) => x[1]).sort((x, y) => via(x[1]!) - via(y[1]!))[0]; return cammina(() => portami(cx, b?.[0] ?? c[0]!)); }
    case 'raccogli': case 'segui': case 'scorta': case 'ombra': case 'posa': case 'attendi': { const M = qui(cx.arch), fatti = m.passi[quale ?? passoAdesso(q, m)], punti = M ? puntiDi(M, p) : [], k = p.fai === 'segui' ? punti[fatti?.fatti ?? 0] : p.fai === 'scorta' ? punti[0] : [...punti.filter((_, i) => !fatti?.presi?.includes(i))].sort((x, y) => via(x) - via(y))[0]; return k && verso(k, parolePasso(p)); }
    case 'pesca': { const k = [...(qui(cx.arch)?.acque ?? [])].sort((x, y) => via(x) - via(y))[0]; return k ? verso(k, parolePasso(p)) : raggiungi(cx, 'pescatore'); }
    case 'sella': return cammina(() => cx.invia({ t: 'sella' })); case 'uccidi': return cammina(() => portami(cx, p.cosa));
    case 'caccia': { const c = s.missioni?.find((k) => k.id === 'caccia_' + p.cosa), manca = c && !c.pronta && c.passi.find((k) => k.fatti < k.quanti); return manca ? cammina(() => portami(cx, manca.cosa)) : cx.apri('missioni', 'capitano'); }
    case 'pietra': { // la Pietra che si vede o che è stata annunciata; se non ce n'è, il posto più vicino dove cadono, e lo si dice: chi arriva deve sapere che c'è da aspettare
      const k = cx.arch.pietraPiuVicina(), M = carta(cx.arch.mappa || 'valle_lumeria').mappa, posto = dovePietra(M, s.livello, via); if (k && !(k.forte && posto?.adatto)) return verso(k, t('storia.una_pietra')); if (!posto) return cx.apri('mappa');
      return via(posto) < SUL_POSTO ? cammina(() => cx.avviso(t('storia.aspetta_pietra'), 'normale')) : verso(posto, t('storia.dove_cadono'));
    }
  }
}

/** il riquadro di una missione con le persone: titolo, passi con la loro strada, e il pulsante per andare da chi serve. In fondo: quello che ci sta sotto (il premio, negli incarichi) */
export function cartaMissione(cx: Contesto, k: MissioneStoria, inFondo?: Node | false): HTMLElement {
  const s = cx.arch.stato!, m = inCorso(s, k), presto = !m && k.livello > s.livello, chi = m?.pronta ? k.a : k.da;
  const passi = k.passi.map((p, j) => { const v = m?.passi[j], n = v?.fatti ?? 0, basta = n >= p.quanti, chiusa = !!k.fila && k.passi.slice(0, j).some((x, i) => (m?.passi[i]?.fatti ?? 0) < x.quanti), vai = el('button', 'tondo vai', copia(simbolo('freccia'))); vai.title = t('missioni.portami'); vai.addEventListener('click', () => vaiAlPasso(cx, k, j));
    const sotto = p.fai === 'cura' && v?.giorno === oggi() && !basta ? t('incarichi.oggi_fatto') : (m && !basta && (mancaPerIlGrado(s, p) || (giaAlGrado(s, p, n) && t('storia.un_grado_ancora')))) || daChi(p); return el('div', 'passo-m' + (basta ? ' fatto' : chiusa ? ' dopo' : ''), el('div', 'chi', el('span', '', parolePasso(p)), !!sotto && el('small', '', sotto)), p.quanti > 1 && el('div', 'conto', el('b', '', `${n} / ${p.quanti}`)), basta ? copia(simbolo('fatto', 48, VERDE)) : m && !chiusa && vai); });
  const via = (!m || m.pronta) && bottone(presto ? t('storia.dal_livello', { n: k.livello }) : t((m ? 'storia.torna.' : 'storia.parla.') + chi), () => raggiungi(cx, chi), 'forte grande'); if (via) via.disabled = presto;
  const nota = !!via && !presto && !cx.dove(chi) && el('p', 'manca', t('storia.lontana'));
  return el('div', 'caccia' + (m?.pronta ? ' pronta' : ''), el('h4', '', titoloStoria(k), el('small', '', t(m ? (m.pronta ? 'missioni.pronta' : 'missioni.in_corso') : presto ? 'missioni.presto' : 'missioni.nuova'))), el('div', 'passi', ...passi), inFondo, nota, via);
}

const storia: Costruttore = (cx) => {
  stile(); const nodo = el('div', 'missioni storia');
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const q = storiaDi(s, qui(cx.arch)), poi = STORIA[s.storia ?? 0], atto = q?.atto ?? poi?.atto ?? STORIA.at(-1)!.atto, di = STORIA.filter((k) => k.atto === atto), fatte = di.filter((k) => k.numero <= (s.storia ?? 0)).length;
    const righe = di.map((k, i) => {
      if (k !== q) { const fatta = k.numero <= (s.storia ?? 0); return el('div', 'tappa ' + (fatta ? 'fatta' : 'poi'), fatta ? copia(simbolo('fatto', 40, VERDE)) : el('i', '', String(i + 1)), el('span', '', titoloStoria(k)), !fatta && el('small', '', t('storia.dal_livello', { n: k.livello }))); }
      return cartaMissione(cx, k);
    });
    /** gli atti finiti restano sotto, da rileggere */ const finiti = [...new Set(STORIA.map((k) => k.atto))].filter((n) => n < atto).reverse().map((n) => el('div', 'atto-finito', el('div', 'capo', el('span', '', `${t('storia.atto', { n })} · ${t(`storia.atto${n}.titolo`)}`), copia(simbolo('fatto', 40, VERDE))), ...STORIA.filter((k) => k.atto === n).map((k) => el('div', 'tappa fatta', copia(simbolo('fatto', 40, VERDE)), el('span', '', titoloStoria(k))))));
    nodo.replaceChildren(el('div', 'capo', el('span', '', `${t('storia.atto', { n: atto })} · ${t(`storia.atto${atto}.titolo`)}`), el('b', '', t('missioni.fatte', { n: fatte, su: di.length }))), el('p', 'trama', t(q ? `storia.atto${atto}.trama` : poi && storiaAccesa(poi) ? 'storia.aspetta' : 'storia.finita')), ...righe, ...(q ? [el('p', 'fine-atto', copia(simbolo('corona', 40)), t(atto === 1 ? 'storia.premio_atto' : 'storia.premio_atto' + atto))] : []), ...finiti);
  }
  disegna(); return { larga: 470, nodo, aggiorna(c) { if (c.has('missioni') || c.has('storia') || c.has('livello') || c.has('mappa')) disegna(); } };
};
/** La finestra Missioni con le linguette: si apre sulla storia finché ce n'è, dal Capitano (dato 'capitano') sulle cacce. Con la storia spenta è la finestra delle cacce e basta. */
export const conStoria = (cacce: Costruttore): Costruttore => (cx: Contesto, f: Finestre, dati?: string) => {
  if (!storiaAccesa()) return cacce(cx, f, dati);
  stile(); const s = cx.arch.stato, nodo = el('div', 'dal-capitano'), FOGLI: Record<string, Costruttore> = { storia, incarichi, cacce }; let quale = dati && FOGLI[dati] ? dati : dati === 'capitano' || !s || !storiaDi(s, qui(cx.arch)) ? 'cacce' : 'storia', dentro: Corpo = null!;
  const voce = (k: string, chiave: string) => { const b = el('button', k === quale ? 'si' : '', t(chiave)); b.addEventListener('click', () => { if (k !== quale) { dentro.chiusa?.(); quale = k; apri(); } }); return b; };
  const libro = () => { const b = el('button', '', t('creature.linguetta')); b.addEventListener('click', () => cx.apri('creature')); return b; };
  const apri = () => { f.nascondiScheda(); dentro = FOGLI[quale]!(cx, f); nodo.replaceChildren(el('div', 'linguette', voce('storia', 'storia.linguetta'), voce('incarichi', 'incarichi.linguetta'), voce('cacce', 'storia.cacce'), ...(libroAcceso() ? [libro()] : [])), dentro.nodo); };
  apri(); return { larga: 470, nodo, aggiorna(c) { dentro.aggiorna?.(c); }, ogni() { dentro.ogni?.(); }, chiusa() { dentro.chiusa?.(); } };
};
