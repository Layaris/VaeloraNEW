// Che cosa rischia chi viene battuto da un giocatore e che cosa lo protegge (docs/11.6): il Taschino nella borsa, il riquadro del Personaggio, la Lacrima dal Saggio.
import type { Comando, Oggetto, StatoGiocatore } from '@vaelora/protocol';
import { DATI, gradoFama, LACRIMA, listino, PROTEZIONI, TASCHINO, voceCatalogo } from '@vaelora/shared';
import type { Contesto } from './contesto.ts';
import { bottone, classe, copia, el, num, perc, t, tr } from './dom.ts';
import type { Corpo, Finestre } from './finestre/telaio.ts';
import { titoloFama } from './modo.ts';
import { iconaOggetto } from './icone-oggetti.ts';
import { effettoOggetto, iconaDi, nomeOggetto } from './oggetti-ui.ts';

const PVP = DATI.regole.pvp, C = PVP.oggettoPerso;
const FOGLIO = `
.taschino{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3u;margin-top:7u;align-items:center}.vi .taschino .capo-t{grid-column:1/3;display:flex;align-items:center;gap:1u;height:100%;min-width:0;padding:0;border:0;background:none;color:#e8c98a;letter-spacing:-.03em;font:600 11.5u Cinzel,serif;text-align:left}.vi .taschino .capo-t canvas{width:18u;height:18u;padding:0;flex:none}
.taschino .tasca{position:relative;height:33u;border:1.5u solid #8a6a3c;border-radius:3u;outline:1.5u solid #000;background:radial-gradient(#33241a,#150e09);box-shadow:inset 0 0 7u #000a}.tasca .pezzo{position:absolute;inset:0;margin:1u}.tasca .pezzo .quanti{font-size:12.5u}.tasca .pezzo .ic{object-fit:contain}
.trascina .tasca{border-color:#ffc85a}.taschino .tasca.sopra{border-color:#fff0b8;background:radial-gradient(#6a4a20,#2a1a0c)}.taschino .aperta-t{grid-column:1/9;margin:0!important;font-size:14u;line-height:1.2;color:#ff9a8a;text-align:center}.taschino.scoperto .tasca{border-color:#a8402e;background:radial-gradient(#3a1612,#160806)}.taschino.scoperto .capo-t{color:#ff9a8a}
.vi.pc .borsa:has(>.fianco .taschino) .griglia{max-height:min(612u,calc(100vh - 454u))}.vi.pc .borsa:has(.taschino.scoperto) .griglia{max-height:min(612u,calc(100vh - 474u))}
.tocco .taschino{width:min(100%,340u);margin:0 0 7u;grid-template-columns:44px repeat(6,minmax(44px,1fr));gap:2px}.vi.tocco .taschino .capo-t{grid-column:auto;flex-direction:column;justify-content:center;gap:0;font-size:9.4u;letter-spacing:-.045em;min-width:44px}.vi.tocco .taschino .capo-t canvas{width:28u;height:28u}.tocco .taschino .tasca{height:max(44px,46u)}
/* sul telefono dritto resta in vista sotto alla griglia: trascinando non si passa sulle linguette, che girerebbero pagina */.verticale .borsa .taschino{position:sticky;bottom:0;z-index:3;margin:0;padding:5u 0 36u;background:#17120e;box-shadow:0 -8u 10u #17120e}/* di lato: due file da tre, entra anche accanto al magazzino */.tocco:not(.verticale) .taschino{width:100%;grid-template-columns:repeat(4,minmax(0,1fr))}.tocco:not(.verticale) .taschino{gap:4u;margin-top:7u}.vi.tocco:not(.verticale) .taschino .capo-t{grid-row:1/3;font-size:12.5u}.vi.tocco:not(.verticale) .taschino .capo-t canvas{width:46u;height:46u}.tocco:not(.verticale) .taschino .aperta-t{grid-column:1/5}
.prot{display:grid;gap:6u}.prot .r{display:grid;grid-template-columns:max(46u,44px) minmax(0,1fr);gap:9u;align-items:center;font-size:15u;line-height:1.2;color:#b8ab90}.prot .r>.posto,.prot .r>.figura-p{width:max(46u,44px);height:max(46u,44px)}.prot .r b{display:block;color:#d9ccb0;font-size:15.5u}.prot .r.si b{color:#bfe8a0}.prot .r.no b{color:#ff9a8a}.prot .posto small{display:none}.prot .posto.vuoto .ic{padding:6u}.figura-p canvas{width:100%;height:100%}.prot .r.grigio{color:#948b7c}.prot .r.grigio b{color:#a89f90}.prot .r.grigio canvas{filter:grayscale(.9) brightness(.85)}
.vi .fama .rischio{justify-self:start;display:flex;align-items:center;gap:5u;padding:0;border:0;background:none;font:inherit;font-size:15u;color:#e8d9b4;text-align:left}.fama .rischio b{color:#ffd08a}.fama .rischio.alto b{color:#ff8a78}.fama .rischio::after{content:'';width:7u;height:7u;border:solid #c8a868;border-width:0 1.5u 1.5u 0;transform:translateY(-2u) rotate(45deg)}.vi.tocco .fama .rischio{min-height:44px}
/* tutto quello che si rischia in un riquadro solo, largo quanto la finestra: la percentuale e subito sotto che cosa protegge, sotto il pericolo da cui difende davvero */
.personaggio:has(>.rischi){flex-wrap:wrap}.verticale .personaggio:has(>.rischi){flex-wrap:nowrap}.rischi{flex:1 0 100%;min-width:0;border:1.5u solid #6a5433;outline:1.5u solid #000;background:linear-gradient(#1f1811,#130e0a);padding:9u 12u 11u}.verticale .rischi{width:100%;flex:none}.rischi .quota{display:flex;gap:14u;align-items:center;padding-bottom:8u;margin-bottom:8u;border-bottom:1.5u solid #4a3a24}.rischi .quota>b{flex:none;font:700 44u/1 Cinzel,serif;color:#ffd98a;text-shadow:0 2u 5u #000}.rischi.alto .quota>b{color:#ff6a58}.rischi .quota span{display:block;font-weight:700;font-size:16.5u;color:#f0e2c0}.rischi .quota small{display:block;font-size:14.5u;line-height:1.22;color:#c8bb9d}.rischi.alto .quota small:first-of-type{color:#ff9a8a}
.rischi .prot{grid-template-columns:repeat(3,minmax(0,1fr));gap:12u;align-items:start}.verticale .rischi .prot{grid-template-columns:minmax(0,1fr);gap:8u}.rischi .prot>div{display:grid;gap:6u}.rischi .prot h5{margin:0;font:600 15u Cinzel,serif;color:#e8c98a}.vi.tocco .rischi .prot .r span,.vi.tocco .rischi .quota small{font-size:16u;color:#d2c6aa}.vi.tocco .rischi.alto .quota small:first-of-type{color:#ff9a8a}.vi.tocco .rischi .prot .r.grigio span{color:#b9b0a0}.vi.tocco .rischi .prot .r.grigio b{color:#c6bdac}/* di lato riempie la finestra: sopra non resta una riga tagliata a metà */.tocco:not(.verticale) .rischi{margin-top:26u;padding:6u 12u 7u}.tocco:not(.verticale) .rischi .quota{padding-bottom:6u;margin-bottom:6u}.rischi .torna{margin:0;font-size:14.5u;line-height:1.22;color:#bfe8a0}.tocco:not(.verticale) .rischi .quota>b{font-size:36u}
.lacrime{display:grid;justify-items:center;gap:8u;text-align:center;font-size:16.5u}.lacrime .grande-i{width:84u;height:84u}.lacrime .grande-i canvas{width:100%;height:100%}.lacrime h4{font-size:19u;color:#ffe2a0}.lacrime p{margin:0!important}.lacrime .paga{display:flex;gap:7u;align-items:center;font-weight:700;color:#ffd977;font-size:18u}.lacrime .paga canvas{width:26u;height:26u}.lacrime .paga.poco{color:#ff9a8a}.tocco .lacrime .bt{min-height:44px}
/* la finestra della caduta sta al centro: gli avvisi non la toccano, il titolo resta */.vi.tocco .f-morte>header h3{opacity:1!important}.vi.tocco .f-morte>header{background-image:var(--t-fregio)!important}
.morte .perso{display:flex;gap:10u;align-items:center;text-align:left;padding:8u;border:1.5u solid #8a4030;background:#2a100a88}.morte .perso canvas{width:46u;height:46u;flex:none}.morte .perso.salvo{border-color:#8a7a3c;background:#241f0c88}.morte .perso small{display:block;margin-top:3u;font-size:15u;color:#d8ccb0}.morte .perso:empty{display:none}`;
export const stileProtezioni = () => { if (document.getElementById('stile-protezioni')) return; const s = document.createElement('style'); s.id = 'stile-protezioni'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };

export const cattivo = (s: StatoGiocatore) => gradoFama(s.fama ?? 0) < 0;
/** la probabilità di adesso: cambia con il titolo (stessa regola del server, `fama.ts`) */
export const rischio = (s: StatoGiocatore) => { const g = gradoFama(s.fama ?? 0); return s.livello < PVP.livelloMinimo ? 0 : g < 0 ? C.cattivi[-g - 1]! : C.tutti; };
/** una riga sotto al titolo: quanto si rischia adesso; un tocco porta al riquadro */
export function rigaRischio(s: StatoGiocatore): HTMLElement {
  const p = rischio(s), b = el('button', 'rischio' + (cattivo(s) ? ' alto' : ''), p ? t('rischio.riga') : t('rischio.nessuno', { n: PVP.livelloMinimo }), p ? el('b', '', perc(p)) : null);
  b.addEventListener('click', () => b.closest('.personaggio')?.querySelector('.rischi')?.scrollIntoView({ block: 'center', behavior: 'smooth' })); return b;
}
const spiega = (s: StatoGiocatore) => el('div', 'scheda', el('h4', '', t('taschino.titolo')), el('p', '', t('taschino.spiega', { n: TASCHINO })), el('p', cattivo(s) ? 'no' : '', t(cattivo(s) ? 'taschino.aperto' : 'taschino.cattivi')));

/** le sei caselle nella borsa; `attacca` è lo stesso trascinamento degli altri oggetti */
export function creaTasca(cx: Contesto, f: Finestre, attacca: (n: HTMLElement, i: number, o: Oggetto) => void, pezzo: (o: Oggetto) => HTMLElement) {
  stileProtezioni(); const capo = el('button', 'capo-t', copia(iconaOggetto('taschino', 1, 0, 64)), el('span', '', t('taschino.titolo'))), n = el('div', 'taschino', capo);
  f.suggerisci(capo, () => spiega(cx.arch.stato!)); capo.addEventListener('click', () => f.mostraScheda(spiega(cx.arch.stato!), capo.getBoundingClientRect(), true)); capo.setAttribute('aria-label', t('taschino.titolo'));
  return { n, disegna() {
    const s = cx.arch.stato; if (!s) return; const no = cattivo(s); classe(n, 'scoperto', no);
    n.replaceChildren(...(no ? [el('p', 'aperta-t', t('taschino.aperto'))] : []), capo, ...Array.from({ length: TASCHINO }, (_, i) => { const o = s.taschino?.[i], c = el('div', 'tasca'); c.dataset.tasca = String(i); if (o) { const q = pezzo(o); c.append(q); attacca(q, i, o); } return c; }));
  } };
}
export const chiedeTasca = (azione: 'metti' | 'togli' | 'sposta', da: number, a?: number) => (op: string): Comando => ({ t: 'taschino', op, azione, da, ...(a !== undefined && a >= 0 && { a }) });

/** il riquadro del Personaggio: quanto si rischia, che cosa può cadere, e ogni protezione sotto il pericolo da cui difende davvero */
export function riquadroRischi(cx: Contesto, s: StatoGiocatore, casella: (p: 'anello' | 'mantello', forma: string) => HTMLElement): HTMLElement {
  stileProtezioni(); const riga = (cls: string, figura: HTMLElement, titolo: string, testo: string) => el('div', 'r ' + cls, figura, el('div', '', el('b', '', titolo), el('span', '', testo))), gruppo = (nome: string, ...pezzi: (Node | null)[]) => el('div', 'g-' + nome, el('h5', '', t('rischio.' + nome)), ...pezzi);
  const { anello, mantello } = s.indossato, dentro = (s.taschino ?? []).filter(Boolean).length, no = cattivo(s), p = rischio(s), fama = s.fama ?? 0, icona = (q: HTMLElement) => el('div', 'figura-p', q), ne = s.borsa.reduce((n, o) => n + (o?.id === LACRIMA ? o.quanti : 0), 0);
  return el('div', 'rischi' + (no ? ' alto' : ''),
    el('div', 'quota', el('b', '', perc(p)), el('div', '', el('span', '', p ? t('rischio.quota') : t('rischio.nessuno', { n: PVP.livelloMinimo })), p ? el('small', '', no ? t('rischio.sempre') : t('rischio.sopra', { n: C.livelliSopra })) : null, el('small', 'cade', t('rischio.cade', { n: C.pezzi })))),
    el('div', 'prot',
      gruppo('giocatore', riga(no ? 'no' : dentro ? 'si' : '', icona(copia(iconaOggetto('taschino', 1, 0, 64))), t('prot.taschino', { n: dentro, max: TASCHINO }), t(no ? 'taschino.aperto' : 'prot.taschino_testo')), riga(anello ? 'si' : '', casella('anello', 'anello'), t(anello ? 'prot.anello' : 'prot.anello_no'), t(anello ? 'prot.anello_testo' : 'prot.anello_no_testo'))),
      gruppo('mostro', riga(s.lacrima ? 'si' : '', icona(copia(iconaDi(LACRIMA, 0, 64))), s.lacrima ? tr(voceCatalogo(LACRIMA).nome) : t('prot.lacrima_no'), s.lacrima ? t('prot.lacrima') : ne ? t('prot.lacrima_borsa', { n: ne }) : t('prot.lacrima_dove'))),
      gruppo('titolo', riga('grigio', casella('mantello', 'mantello'), t(mantello ? 'prot.mantello' : 'prot.mantello_no'), t(mantello ? (no ? 'prot.mantello_rosso' : 'prot.mantello_testo') : 'prot.mantello_no_testo') + ' ' + t('prot.mantello_non')), fama < 0 ? el('p', 'torna', t(no ? 'rischio.torna' : 'rischio.torna_zero', { nome: titoloFama(s.regno, 0), n: PROTEZIONI.sale.fama })) : null)));
}

/** Dal Saggio: la Lacrima dell'Eco per Aurei, al prezzo del proprio livello */
export function lacrime(cx: Contesto): Corpo {
  stileProtezioni(); const nodo = el('div', 'lacrime'), v = voceCatalogo(LACRIMA);
  function disegna() {
    const s = cx.arch.stato!, prezzo = listino('saggio', s.livello).find((x) => x.voce === LACRIMA)!.prezzo, ne = s.borsa.reduce((n, o) => n + (o?.id === LACRIMA ? o.quanti : 0), 0), b = bottone(t('negozio.compra'), () => cx.operazione((op) => ({ t: 'compra', op, negozio: 'saggio', voce: LACRIMA, quanti: 1 }), (e) => { if (e.ok) cx.avviso(t('negozio.comprato', { nome: tr(v.nome) }), 'buono'); }), 'forte grande'); b.disabled = s.aurei < prezzo;
    nodo.replaceChildren(el('div', 'grande-i', copia(iconaDi(LACRIMA, 0, 160))), el('h4', '', tr(v.nome)), el('p', '', effettoOggetto(v)), el('p', 'spiega', t('lacrima.quante', { n: ne })), el('div', 'paga' + (s.aurei < prezzo ? ' poco' : ''), copia(iconaOggetto('aurei', 1, 0, 40)), num(prezzo)), b);
  }
  disegna(); return { larga: 500, nodo, aggiorna(c) { if (c.has('borsa') || c.has('aurei') || c.has('livello')) disegna(); } };
}

/** la riga della finestra della caduta: che cosa è rimasto a terra, o che cosa l'ha salvato */
export function rigaPersa(p: { chiave: string; valori: Record<string, string | number> } | null): HTMLElement[] {
  if (!p) return []; stileProtezioni(); const { chi = '', id, quanti = 1 } = p.valori, anello = p.chiave === 'anello_spezzato';
  return [copia(anello ? iconaOggetto('anello', 1, 0, 64) : iconaDi(String(id), 0, 64)), el('div', '', el('span', '', t(p.chiave, { chi: String(chi), cosa: id ? nomeOggetto({ id: String(id), piu: +(p.valori.piu ?? 0) }) + (+quanti > 1 ? ` (${quanti})` : '') : '' })), anello ? null : el('small', '', t('morte.a_terra')))];
}
