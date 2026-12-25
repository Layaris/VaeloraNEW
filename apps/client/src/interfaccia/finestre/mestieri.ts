// Mestieri (docs/14.3-14.6): le prove di mano (pesca, vena, erba) sopra il mondo, e una finestra sola per esche, attrezzi, Gioielliere e falò.
// Il pesce e la lenza si disegnano con le stesse formule del server (packages/shared/src/mestieri.ts): quello che si vede è quello che conta. I disegni stanno in mano-disegni.ts.
import type { Comando, Evento, StatoMestieri, StatoPesca, StatoScavo } from '@vaelora/protocol';
import { costoGioiello, dovePesce, listino, MESTIERI, muoviLenza, nellaZona, voceCatalogo, type DatoPesce } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, classe, copia, el, num, scrivi, t, tr } from '../dom.ts';
import { iconaOggetto } from '../icone-oggetti.ts';
import { effettoOggetto, iconaDi } from '../oggetti-ui.ts';
import { bagliore, C, type Colpo, cornice, erba, ferite, galleggiante, L, lotta, ombra, onde, polo, prepara, R, sfondo, tempo, ZONA } from './mano-disegni.ts';
import type { Costruttore } from './telaio.ts';

const FOGLIO = `
/* mentre si pesca, si scava o si coglie restano la propria vita, il cerchio e Smetti: tutto il resto torna alla fine, o al primo colpo preso */
.in-mano>.hud>*:not(.io),.in-mano>*:not(.hud,.mano,.finestre,.scheda-volante,.chiuso){visibility:hidden!important;pointer-events:none!important}.in-mano>.hud>*:not(.io) *,.in-mano>*:not(.hud,.mano,.finestre,.scheda-volante,.chiuso) *{visibility:hidden!important;pointer-events:none!important}
/* in alto a sinistra, sotto ritratto ed effetti: al centro stanno la persona e il galleggiante, e si devono vedere (docs/37) */.mano{position:absolute;z-index:16;left:calc(16u + var(--sl));top:calc(122u + var(--st));display:none;justify-items:center;gap:7u;pointer-events:none;text-align:center}
.mano.si{display:grid}.mano canvas{width:316u;height:316u;touch-action:none;pointer-events:auto;cursor:pointer;filter:drop-shadow(0 5u 16u #000c)}
.mano p{margin:0;padding:3u 14u;font:600 18u Cinzel,serif;color:#fff0c8;background:#120d0ad0;text-shadow:0 1u 3u #000}.mano p.allarme{color:#ffb347;font-size:26u}
.mano .bt{pointer-events:auto;width:auto;min-width:120u}
/* al computer si gioca a un metro dallo schermo: scritte un terzo più grandi */:not(.tocco)>.mano p{font-size:24u;padding:4u 18u}:not(.tocco)>.mano p.allarme{font-size:34u}:not(.tocco)>.mano .bt{font-size:20.5u!important;min-width:160u;min-height:42u}:not(.tocco)>.mano .presa{width:270u;height:19u}:not(.tocco)>.mano .battute i{width:19u;height:19u}
.mano .presa{position:relative;width:210u;height:15u;border:1.5u solid #6d5b3e;outline:1.5u solid #000;background:#0c0906e0;overflow:hidden}.mano .presa i{position:absolute;inset:0;width:0;background:linear-gradient(#ffe08a,#d08a24 55%,#8a5210)}.mano .presa.sua i{background:linear-gradient(#d4ffa0,#5cb43a 55%,#2c6a1c)}
.mano .battute{display:flex;gap:7u;padding:4u 10u;background:#120d0ad0}.mano .battute i{width:15u;height:15u;transform:rotate(45deg);border:1.5u solid #7a663f;background:#17110c}.mano .battute i.bene{background:linear-gradient(135deg,#fff0b0,#ffab30 60%,#a85a10);border-color:#ffe2a0;box-shadow:0 0 8u #ffae3cb0}.mano .battute i.male{background:#4a4038;border-color:#5c5244}.mano .battute i.ora{border-color:#ffe2a0}.mano :is(.presa,.battute):not(.si){display:none}
.pescato{position:absolute;z-index:16;left:50%;top:30%;transform:translateX(-50%);display:none;grid-template-columns:auto auto;align-items:center;gap:1u 15u;padding:11u 22u;white-space:nowrap;background:#120d0aee;background-clip:padding-box;pointer-events:none}.pescato.si{display:grid;animation:pescato .28s ease-out}@keyframes pescato{from{transform:translate(-50%,14u) scale(.86);opacity:0}}
.pescato .ico{grid-row:1/5;width:88u;height:88u}.pescato canvas{width:100%;height:100%;display:block}.pescato b{font:600 20u Cinzel,serif;color:#f2d79a}.pescato span{font-size:16.5u;color:#fff}.pescato em{font-style:normal;font-weight:700;font-size:16u;color:#9fe08a}.pescato em.raro{color:#ffcf5a}.pescato :is(span,em):empty{display:none}
.mestiere{display:grid;gap:9u}.mestiere .voce-m{display:flex;align-items:center;gap:11u;padding:7u 9u;border-bottom:1u solid #3a2f20}.mestiere .voce-m>canvas{width:52u;height:52u;flex:none}.mestiere .voce-m .chi{flex:1;min-width:0;display:grid;gap:1u}.mestiere .voce-m b{font-size:17u}.mestiere .voce-m small{color:#cdbf9f;font-size:14.5u}.mestiere .voce-m .bt{width:auto;flex:none;min-width:96u}
/* spento ma leggibile, con il motivo sotto la scritta */.mestiere .bt:disabled{filter:saturate(.35) brightness(.84);color:#fff2d2!important}.mestiere .bt .perche{display:block;margin-top:2u;font-size:14.5u;font-weight:600;color:#ffd08a;white-space:normal}.mestiere>.bt:has(.perche){padding:6u 12u!important}
.mestiere .prezzo-m{display:inline-flex;align-items:center;gap:4u}.mestiere .prezzo-m canvas{width:20u;height:20u}
.mestiere .grande{align-items:center;padding:4u 6u 10u}.mestiere .grande>canvas{width:92u;height:92u}.mestiere .grande b{font:600 19u Cinzel,serif;color:#ffe2a0}
.gradi{display:flex;gap:7u;margin:4u 0 3u 3u}.gradi i{width:11u;height:11u;transform:rotate(45deg);border:1.5u solid #7a663f;background:#17110c}.gradi i.si{background:linear-gradient(135deg,#fff0b0,#ffab30 60%,#a85a10);border-color:#ffe2a0}
.pratica{position:relative;height:19u;border:1.5u solid #57482f;outline:1.5u solid #000;background:#0c0906;font-size:13.5u;font-weight:700;color:#fff;text-align:center;line-height:16u;text-shadow:0 1u 2u #000,0 0 3u #000}.pratica i{position:absolute;inset:0;background:linear-gradient(#e0a848,#8a5210)}.pratica b{position:relative;font-size:13.5u!important}
.prede{display:flex;flex-wrap:wrap;gap:4u;margin-top:3u}.prede span{position:relative;width:36u;height:36u;background:#0f0a07;border:1.5u solid #57482f}.prede canvas{width:100%;height:100%;display:block}.prede .no canvas{filter:saturate(.15) brightness(.95);opacity:.75}.prede .no::after{content:attr(data-g);position:absolute;right:2u;bottom:0;font-size:12.5u;font-weight:700;color:#ffb0a0;text-shadow:0 1u 2u #000,0 0 3u #000}
.album{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6u}.album div{display:grid;justify-items:center;gap:1u;padding:5u 3u;background:#0f0a07;border:1.5u solid #57482f;text-align:center;min-width:0}.album canvas{width:54u;height:54u}.album b{font-size:14.5u;line-height:1.1}.album small{color:#ffcf5a;font-size:14.5u;font-weight:700}/* la sagoma si riconosce, i colori sono la sorpresa */.album .mai canvas{filter:brightness(0) invert(.5)}.album .mai b{color:#d8c9a6;font-weight:600}.album .mai small{color:#f0e4c6;font-weight:600}
.mestiere .ingr{display:flex;flex-wrap:wrap;gap:6u}.mestiere .ingr :is(button,span){position:relative;width:max(58u,44px);height:max(58u,44px);padding:3u;background:#0f0a07;border:1.5u solid #57482f}.mestiere .ingr button{cursor:pointer}.mestiere .ingr :is(button,span) canvas{width:100%;height:100%;display:block}.mestiere .ingr :is(button,span) b{position:absolute;right:3u;bottom:1u;font-size:14u;color:#fff;text-shadow:0 1u 2u #000,0 0 3u #000}.mestiere .ingr .spento{opacity:.35}.mestiere .ingr .poco b{color:#ff9a86}.mestiere .ingr .basta b{color:#a8f08a}
.mestiere .ingr.piccoli{gap:4u;margin-top:3u}.mestiere .ingr.piccoli span{width:36u;height:36u;padding:1u}
.mestiere .pentola{min-height:76u;align-items:center;justify-content:center;padding:8u;border:1.5u solid #6e5a38;outline:1.5u solid #000;background:radial-gradient(ellipse at 50% 120%,#7a2c0a90,#0a0705 70%)}
.tocco .mano{left:calc(6u + var(--sl));top:calc(76u + var(--st))}/* di lato lo schermo è basso: la barra e Smetti stanno sulla stessa riga */.tocco:not(.verticale) .mano.si{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:3u 6u;width:232u}.tocco:not(.verticale) .mano canvas{width:212u;height:212u;margin:0 10u}.tocco:not(.verticale) .mano p{font-size:16u}.tocco:not(.verticale) .mano .presa{width:112u}.tocco:not(.verticale) .mano .bt{min-width:96u}/* dritto: il cerchio a sinistra, scritta e Smetti di fianco, così sotto resta libero */.verticale .mano.si{grid-template-columns:auto auto;column-gap:8u;align-content:start}.verticale .mano canvas{width:206u;height:206u;grid-row:1/6}.verticale .mano>:not(canvas){grid-column:2;align-self:center}.verticale .mano p{font-size:16u;padding:4u 6u;max-width:158u}.verticale .mano .presa{width:140u}.verticale .album canvas{width:62u;height:62u}
.tocco:not(.verticale) .album{grid-template-columns:repeat(6,minmax(0,1fr))}`;
const stile = () => { if (document.getElementById('stile-mestieri')) return; const s = document.createElement('style'); s.id = 'stile-mestieri'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };
const VUOTO: StatoMestieri = { canna: 0, piccone: 0, pescati: 0, scavati: 0, record: {}, ricette: [] };
/** secondi in cui resta scritto che cosa si è preso */ const RESTA = 3.4;
const nomeDi = (id: string) => tr(voceCatalogo(id).nome);
const riga = (icona: HTMLElement, nome: string, sotto: string | HTMLElement, ...altro: (HTMLElement | false)[]) => el('div', 'voce-m', icona, el('div', 'chi', el('b', '', nome), typeof sotto === 'string' ? el('small', '', sotto) : sotto), ...altro);
const moneta = () => copia(iconaOggetto('aurei', 1, 0, 32));

/** `dati`: 'pesca' (scelta dell'esca), 'cucina', 'pescatore', 'minatore', 'gioielliere' */
export const mestieri: Costruttore = (cx, f, dati = 'pesca') => {
  stile(); if (dati === 'pesca') prepara('cornice', 'acqua', 'galleggiante'); const nodo = el('div', 'mestiere'); let pentola: string[] = [];
  const ho = (id: string) => cx.arch.stato!.borsa.reduce((s, o) => s + (o?.id === id && !o.bloccato ? o.quanti : 0), 0), lavoro = (c: Omit<Extract<Comando, { t: 'lavoro' }>, 't' | 'op'>, bene: (d: never) => void) => cx.operazione((op) => ({ t: 'lavoro', op, ...c }) as Comando, (e) => { if (e.ok) bene(e.dati as never); });
  const lancia = (esca?: string) => { cx.chiudi('mestieri'); cx.invia({ t: 'mestiere', fai: 'lancia', ...(esca && { cosa: esca }) }); };
  /** un pulsante spento dice subito perché */
  const spento = (b: HTMLButtonElement, perche: string | null | false) => { b.disabled = !!perche; if (perche) b.append(el('small', 'perche', perche)); return b; }, soldi = (prezzo: number) => { const d = prezzo - cx.arch.stato!.aurei; return d > 0 && t('mestiere.manca_aurei', { n: num(d) }); };
  /** la canna o il piccone: com'è adesso, quanta pratica serve, che cosa porta il prossimo grado */
  function attrezzo(quale: 'canna' | 'piccone') {
    const s = cx.arch.stato!, io = s.mestieri ?? VUOTO, g = io[quale], canna = quale === 'canna', dal = canna ? MESTIERI.pesca!.dalLivello : MESTIERI.miniera!.dalLivello, gradi: { prezzo: number; pescati?: number; scavati?: number }[] = canna ? MESTIERI.pesca!.canna : MESTIERI.miniera!.piccone, poi = gradi[g], serve = poi ? poi.pescati ?? poi.scavati ?? 0 : 0, fatti = canna ? io.pescati : io.scavati;
    const cose = canna ? MESTIERI.pesca!.pesci.map((p) => ({ nome: p.nome, g: p.canna })) : MESTIERI.miniera!.minerali.map((p) => ({ nome: p.nome, g: p.piccone })), nomi = (v: typeof cose) => v.map((p) => tr(p.nome)).join(', '), nuove = cose.filter((p) => p.g === Math.max(1, g) + 1);
    const b = poi && bottone(t(g ? 'mestiere.migliora' : 'mestiere.compra', { n: num(poi.prezzo) }), () => lavoro({ fai: 'attrezzo', cosa: quale }, (d: { grado: number }) => cx.avviso(t('mestiere.fatto_attrezzo', { n: d.grado }), 'buono')), 'forte'); if (b) spento(b, s.livello < dal ? t('mestiere.dal_livello', { n: dal }) : fatti < serve ? t(canna ? 'mestiere.mancano_pesci' : 'mestiere.mancano_vene', { n: num(serve - fatti) }) : soldi(poi!.prezzo));
    const stelle = el('div', 'gradi', ...gradi.map((_, i) => el('i', i < g ? 'si' : ''))), barra = el('i'); barra.style.width = `${Math.min(100, (fatti / Math.max(1, serve)) * 100)}%`; const icona = copia(iconaOggetto(quale, 1, 0, 120)), su = riga(icona, g ? t(`mestiere.${quale}_n`, { n: g }) : t('mestiere.niente_' + quale), el('div', '', stelle, el('small', '', t('mestiere.arriva_a', { nomi: nomi(cose.filter((p) => p.g <= Math.max(1, g))) })))); su.classList.add('grande');
    return [su, g && nuove.length ? el('p', 'spiega', t(canna ? 'mestiere.con_la_prossima' : 'mestiere.con_il_prossimo', { nomi: nomi(nuove) })) : '', !poi ? el('p', 'spiega', t('mestiere.grado_massimo')) : fatti < serve ? el('p', 'spiega', t(canna ? 'mestiere.serve_pesca' : 'mestiere.serve_scavo', { n: num(serve), ho: num(fatti) })) : '', poi && serve ? el('div', 'pratica', barra, el('b', '', `${num(Math.min(fatti, serve))} / ${num(serve)}`)) : '', b || ''];
  }
  /** i pesci che un'esca chiama: spenti quelli troppo forti per la canna */
  const prede = (v: DatoPesce[], canna: number) => el('div', 'prede', ...v.map((p) => { const q = el('span', p.canna > Math.max(1, canna) ? 'no' : '', copia(iconaDi(p.id))); q.dataset.g = String(p.canna); q.title = tr(p.nome) + (p.canna > canna ? ` · ${t('mestiere.serve_canna', { n: p.canna })}` : ''); return q; }));
  function esche(fai: (id: string) => HTMLElement) { const g = cx.arch.stato!.mestieri?.canna ?? 0; return MESTIERI.pesca!.esche.map((x) => riga(copia(iconaDi(x.id)), tr(x.nome), prede(MESTIERI.pesca!.pesci.filter((p) => p.esca === x.id), g), fai(x.id))); }
  /** quante cose servono e quante se ne hanno */
  const servono = (v: [string, number][], piccoli = false) => el('div', piccoli ? 'ingr piccoli' : 'ingr', ...v.map(([id, n]) => { const q = el('span', ho(id) >= n ? 'basta' : 'poco', copia(iconaDi(id)), el('b', '', piccoli && n === 1 ? '' : `${num(Math.min(ho(id), 999))}/${n}`)); q.title = nomeDi(id); return q; }));
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const io = s.mestieri ?? VUOTO, capoDi = (testo: string) => el('div', 'capo', el('span', '', testo)), capo = (k: string) => capoDi(t('mestiere.' + k));
    if (dati === 'pesca') {
      const tutti = MESTIERI.pesca!.pesci, presi = tutti.filter((p) => io.record[p.id]);
      nodo.replaceChildren(capo('scegli_esca'), ...esche((id) => { const n = ho(id), b = bottone(`${t('mestiere.lancia')} (${num(n)})`, () => lancia(id), n ? 'forte' : ''); b.disabled = !n; return b; }), bottone(t('mestiere.senza'), () => lancia(), MESTIERI.pesca!.esche.some((x) => ho(x.id)) ? '' : 'forte'), capoDi(t('mestiere.album', { n: presi.length, su: tutti.length })),
        el('div', 'album', ...tutti.map((p) => el('div', io.record[p.id] ? '' : 'mai', copia(iconaDi(p.id)), el('b', '', tr(p.nome)), el('small', '', io.record[p.id] ? t('mestiere.misura', { cm: io.record[p.id]! }) : p.canna > io.canna ? t('mestiere.serve_canna', { n: p.canna }) : t('mestiere.mai_preso'))))));
    } else if (dati === 'pescatore') {
      const prezzi = new Map(listino('pescatore').map((v) => [v.voce, v.prezzo]));
      nodo.replaceChildren(...attrezzo('canna'), capo('esche'), ...esche((id) => { const p = prezzi.get(id)! * 10, b = bottone(t('mestiere.dieci'), () => cx.operazione((op) => ({ t: 'compra', op, negozio: 'pescatore', voce: id, quanti: 10 }) as Comando)); b.append(el('span', 'prezzo-m', ` · ${num(p)}`, moneta())); b.disabled = s.aurei < p; return b; }));
    } else if (dati === 'minatore') nodo.replaceChildren(...attrezzo('piccone'));
    else if (dati === 'gioielliere') {
      const V = MESTIERI.miniera!, { grezziPerUno: g, costoSulValore } = V.raffina;
      nodo.replaceChildren(capo('da_lavorare'), el('p', 'spiega', t('mestiere.raffina_spiega', { g })), ...V.minerali.map((x) => { const n = Math.min(200, Math.floor(ho(x.id) / g)), costo = Math.round(x.prezzo * g * costoSulValore) * Math.max(1, n), b = bottone(t('mestiere.raffina') + (n > 1 ? ` x${n}` : ''), () => lavoro({ fai: 'raffina', cosa: x.id, n }, (d: { cosa: string; quanti: number }) => cx.avviso(t('mestiere.preso', { nome: nomeDi(d.cosa), n: d.quanti }), 'buono')), n ? 'forte' : ''); b.disabled = !n || s.aurei < costo; return riga(copia(iconaDi(n ? x.id + '_lavorato' : x.id)), `${tr(x.nome)} (${num(ho(x.id))})`, n ? t('mestiere.raffina_uno', { nome: nomeDi(x.id + '_lavorato'), n: num(costo) }) : t('mestiere.servono_grezzi', { g, ho: num(ho(x.id)) }), b); }),
        capo('su_ordine'), ...V.gioielli.flatMap((q) => { const v = voceCatalogo(q.id), costo = costoGioiello(q, s.livello), serve = Object.entries(q.materiali), mancano = serve.filter(([id, n]) => ho(id) < n).map(([id]) => nomeDi(id)), b = bottone(t('mestiere.fabbrica', { n: num(costo) }), () => lavoro({ fai: 'gioiello', cosa: q.id }, (d: { cosa: string }) => cx.avviso(t('mestiere.fatto_gioiello', { nome: nomeDi(d.cosa) }), 'buono')), 'forte'); spento(b, s.livello < V.dalLivello ? t('mestiere.dal_livello', { n: V.dalLivello }) : mancano.length ? t('mestiere.mancano', { nomi: mancano.join(', ') }) : soldi(costo)); const su = riga(copia(iconaDi(q.id, 0, 120)), tr(v.nome), effettoOggetto(v)); su.classList.add('grande');
          return [su, servono(serve), b, b.disabled ? '' : el('p', 'spiega', t('mestiere.bastano'))]; }));
    } else {
      const buoni = [...MESTIERI.pesca?.pesci ?? [], ...MESTIERI.erbe?.erbe ?? []].map((x) => x.id).filter((id) => ho(id)), usati = (id: string) => pentola.filter((k) => k === id).length; pentola = pentola.filter((id, i) => pentola.slice(0, i).filter((k) => k === id).length < ho(id));
      const uno = (id: string, n: number, fai: () => void) => { const b = el('button', n ? '' : 'spento', copia(iconaDi(id)), n > 1 && el('b', '', String(n))); b.title = nomeDi(id); b.addEventListener('click', fai); return b; }, note = MESTIERI.cucina!.ricette.filter((r) => io.ricette.includes(r.id));
      const b = bottone(t('mestiere.cucina_fai'), () => lavoro({ fai: 'cucina', lista: pentola }, (d: { piatto: string; nuova: boolean }) => { pentola = []; cx.avviso(t(d.nuova ? 'mestiere.nuova' : 'mestiere.cotto', { nome: nomeDi(d.piatto) }), 'buono'); disegna(); }), 'forte'); b.disabled = !pentola.length;
      nodo.replaceChildren(el('p', 'spiega', t('mestiere.cucina_spiega')), el('div', 'ingr pentola', ...pentola.map((id, i) => uno(id, 1, () => { pentola.splice(i, 1); disegna(); }))), b, capo('ingredienti'), buoni.length ? el('div', 'ingr', ...buoni.map((id) => uno(id, ho(id) - usati(id), () => { if (usati(id) < ho(id) && pentola.length < 8) { pentola.push(id); disegna(); } }))) : el('p', 'spiega', t('mestiere.niente_ingredienti')),
        capoDi(t('mestiere.ricette_n', { n: note.length, su: MESTIERI.cucina!.ricette.length })), ...(note.length ? note.map((r) => { const x = bottone(t('mestiere.cucina_fai'), () => { pentola = [...r.ingredienti]; disegna(); }); x.disabled = r.ingredienti.some((k) => !ho(k)); return riga(copia(iconaDi(r.id)), tr(r.nome), el('div', '', el('small', '', tr(r.effetto)), servono(r.ingredienti.map((k) => [k, 1]), true)), x); }) : [el('p', 'spiega', t('mestiere.nessuna_ricetta'))]));
    }
  }
  disegna(); void f; return { titolo: t('mestiere.' + dati), larga: 460, nodo, aggiorna(c) { if (c.has('borsa') || c.has('aurei') || c.has('mestieri') || c.has('livello')) disegna(); } };
};

/** Le prove di mano: un cerchio in alto a sinistra, lontano dalla persona e dal galleggiante. */
export function creaMani(cx: Contesto) {
  stile(); const tela = el('canvas'), scritta = el('p'), riempi = el('i'), presa = el('div', 'presa', riempi), colpetti = el('div', 'battute'), n = el('div', 'mano', tela, scritta, presa, colpetti, bottone(t('mestiere.smetti'), () => cx.invia({ t: 'mestiere', fai: 'smetti' }))), carta = el('div', 'pescato targa'), x = tela.getContext('2d')!; tela.width = tela.height = L; cx.radice.append(n, carta);
  let pesca: StatoPesca | null = null, scavo: StatoScavo | null = null, pronto = 0, daPronto = 0, lenza = 0, verso: number | null = null, mandato: number | null = null, mandatoA = 0, ultima = 0, colpito = -1, cartaFino = 0, dentro = 0, colpi: Colpo[] = [], che = '', pianta: HTMLCanvasElement | null = null;
  const via = () => { pesca = scavo = null; pronto = 0; verso = null; for (const k of [n, presa, colpetti]) classe(k, 'si', false); classe(cx.radice, 'in-mano', false); };
  const dove = (e: PointerEvent) => { const r = tela.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1] as const; };
  function punta(e: PointerEvent) { const [a, b] = dove(e); if (Math.hypot(a, b) > 0.12) verso = Math.atan2(a, -b); }
  function pallini() { if (!scavo) return; colpetti.replaceChildren(...Array.from({ length: scavo.su }, (_, i) => el('i', colpi[i] ? (colpi[i]!.bene ? 'bene' : 'male') : i === scavo!.n ? 'ora' : ''))); }
  tela.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (scavo) { if (colpito === scavo.n) return; colpito = scavo.n; const [a, b] = dove(e), px = Math.max(-2, Math.min(2, a / ZONA)), py = Math.max(-2, Math.min(2, b / ZONA)), bene = Math.hypot(px - scavo.x, py - scavo.y) <= MESTIERI.miniera!.larghezzaBagliore; colpi[scavo.n] = { x: px, y: py, bene, quando: cx.arch.ora }; if (bene && cx.tocco && cx.imp.vibra) navigator.vibrate?.(25); pallini(); cx.invia({ t: 'mestiere', fai: 'colpo', n: scavo.n, x: px, y: py }); return; }
    tela.setPointerCapture(e.pointerId); if (pesca?.fase === 'abbocca' || pesca?.fase === 'attesa') cx.invia({ t: 'mestiere', fai: 'tira', verso: 0 }); else punta(e);
  });
  // con il mouse basta muoverlo; con il dito si tiene premuto
  tela.addEventListener('pointermove', (e) => { if (pesca?.fase === 'lotta' && (e.pointerType === 'mouse' || e.buttons)) punta(e); });
  for (const k of ['pointerup', 'pointercancel'] as const) tela.addEventListener(k, (e) => { if (e.pointerType !== 'mouse') verso = null; });

  function disegnaPesca(p: StatoPesca, M: NonNullable<typeof MESTIERI.pesca>, ora: number, dt: number) {
    sfondo(x, 'acqua', ['#0b2c3c', '#1d5f74', '#3f9aa8'], Math.sin(ora * 0.3) * 0.03); let colore = '#bfeef4', resta = 0;
    if (p.fase === 'attesa') { onde(x, ora, [C, C + 14], 0.8); galleggiante(x, C, C + Math.sin(ora * 2.2) * 5, 0, Math.sin(ora * 1.4) * 0.14); scrivi(scritta, t('mestiere.aspetta')); }
    else if (p.fase === 'abbocca') { onde(x, ora * 3, [C, C + 14], 1.6); galleggiante(x, C + Math.sin(ora * 31) * 4, C + 16 + Math.sin(ora * 40) * 7, 1, Math.sin(ora * 26) * 0.3); resta = (p.a - ora) / (p.a - p.da); colore = '#ffb347'; scrivi(scritta, t('mestiere.tira')); }
    else {
      const q = Math.max(0, ora - p.da), a = dovePesce(p.guizzi!, q), giro = (dovePesce(p.guizzi!, q + 0.05) - a) / 0.05; if (verso !== null) lenza = muoviLenza(lenza, verso, M.lenzaGradiAlSecondo, dt); const buono = nellaZona(lenza, a, M.zonaGradi); if (buono) dentro += dt; const sua = dentro / ((p.a - p.da) * M.parteGiusta);
      onde(x, ora, polo(a, R * 0.66), 0.6); lotta(x, a, (M.zonaGradi * Math.PI) / 360, lenza, buono, ora, () => ombra(x, a, giro, ora, buono)); resta = (p.a - ora) / (p.a - p.da); colore = buono ? '#9fe08a' : '#ff8a5a';
      riempi.style.width = `${Math.min(100, sua * 100)}%`; classe(presa, 'sua', sua >= 1); scrivi(scritta, t(sua >= 1 ? 'mestiere.quasi' : cx.tocco ? 'mestiere.segui' : 'mestiere.segui_mouse'));
      if (verso !== null && (mandato === null || Math.abs(verso - mandato) > 0.05) && ora - mandatoA > 0.09) { mandato = verso; mandatoA = ora; cx.invia({ t: 'mestiere', fai: 'tira', verso }); } else if (verso === null && mandato !== null) { mandato = null; cx.invia({ t: 'mestiere', fai: 'tira', verso: null }); }
    }
    classe(scritta, 'allarme', p.fase === 'abbocca'); classe(presa, 'si', p.fase === 'lotta'); tempo(x, resta, colore); cornice(x);
  }
  function disegna(ora: number, dt: number) {
    if (pesca && MESTIERI.pesca) disegnaPesca(pesca, MESTIERI.pesca, ora, dt);
    else if (scavo && MESTIERI.miniera) {
      const resta = Math.max(0, (scavo.a - ora) / (scavo.a - scavo.da)); sfondo(x, che || 'rame', ['#8a7a68', '#4d4238', '#1c1713']); ferite(x, colpi.filter(Boolean), ora, che === 'ferro_nero' ? '#8ab8ff' : che === 'argento' ? '#e8f6ff' : '#ff9a3c'); if (colpito !== scavo.n) bagliore(x, scavo.x, scavo.y, MESTIERI.miniera.larghezzaBagliore, resta, ora);
      tempo(x, resta, resta < 0.35 ? '#ff7a46' : '#ffcf6a'); cornice(x); classe(scritta, 'allarme', false); scrivi(scritta, `${t('mestiere.colpo_n', { n: scavo.n + 1, su: scavo.su })} · ${t('mestiere.precisi', { n: scavo.precisi })}`);
    } else if (pronto) { const q = Math.min(1, (ora - daPronto) / Math.max(0.1, pronto - daPronto)); sfondo(x, '', ['#6d8a48', '#3c5426', '#141d0c']); erba(x, pianta ??= iconaDi(che || 'salvia_del_borgo', 0, 190), q, ora); tempo(x, q, '#9fe08a'); cornice(x); classe(scritta, 'allarme', false); scrivi(scritta, t('mestiere.raccogli')); }
  }
  return {
    evento(e: Evento) {
      if (e.t === 'benvenuto') return via(); if (e.t !== 'mestiere' || e.chi !== cx.arch.io) return;
      if (e.apri) return cx.apri('mestieri', e.apri); const ora = cx.arch.ora, modello = e.dove !== undefined ? cx.arch.enti.get(e.dove)?.e.modello : undefined;
      if (e.pesca) { if (e.pesca.fase === 'lotta') { lenza = e.pesca.lenza ?? 0; verso = mandato = null; dentro = 0; } else if (e.pesca.fase === 'abbocca' && cx.tocco && cx.imp.vibra) navigator.vibrate?.(60); via(); prepara('cornice', 'acqua', 'galleggiante'); pesca = e.pesca; }
      else if (e.scavo) { const primo = !scavo; via(); scavo = e.scavo; if (primo) { colpi = []; colpito = -1; che = modello?.replace(/^vena_/, '') ?? ''; prepara('cornice', che || 'rame'); } for (let k = 0; k < scavo.n; k++) colpi[k] ??= { x: 9, y: 9, bene: false, quando: -99 }; classe(colpetti, 'si', true); pallini(); }
      else if (e.pronto) { via(); prepara('cornice'); che = modello?.replace(/^erba_/, '') ?? ''; pianta = null; pronto = e.pronto; daPronto = ora; }
      if (e.pesca || e.scavo || e.pronto) { classe(n, 'si', true); classe(cx.radice, 'in-mano', true); classe(carta, 'si', false); disegna(ora, 0); return; }
      if (!e.fine) return; via(); colpito = -1; const { motivo, preso } = e.fine; if (motivo) cx.avviso(t(haMotivo(motivo)), 'cattivo');
      if (preso) { const raro = preso.tesoro && t('mestiere.tesoro', { nome: nomeDi(preso.tesoro) }); carta.replaceChildren(el('div', 'ico', copia(iconaDi(preso.cosa, 0, 120))), el('b', '', preso.quanti > 1 ? t('mestiere.preso', { nome: nomeDi(preso.cosa), n: preso.quanti }) : nomeDi(preso.cosa)), el('span', '', preso.cm ? t('mestiere.misura', { cm: preso.cm }) : ''), el('em', '', preso.record ? t('mestiere.record') : preso.doppio ? t('mestiere.doppio') : ''), el('em', 'raro', raro || '')); classe(carta, 'si', true); cartaFino = ora + RESTA; }
    },
    ogni() { const ora = cx.arch.ora, dt = Math.min(0.1, Math.max(0, ora - ultima)); ultima = ora; if (pesca || scavo || pronto) disegna(ora, dt); if (cartaFino && ora > cartaFino) { cartaFino = 0; classe(carta, 'si', false); } },
  };
}
const haMotivo = (m: string) => (m.includes('.') ? m : 'motivo.' + m);
