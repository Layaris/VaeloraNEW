// Cerca al mercato (docs/13.2): una cosa tra tutte le bancarelle di tutti i canali, e si compra da qui con il 2% in più. Solo in rete: l'archivio è sul server.
// I nomi si cercano qui, nella lingua di chi gioca; al server vanno gli id del catalogo.
import type { Comando, PaginaMercato, PostoEquip, RigaMercato } from '@vaelora/protocol';
import { CATALOGO, DATI, incisioniDi, voceCatalogo, type Categoria } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, copia, decimali, el, num, t, tr } from '../dom.ts';
import { iconaOggetto, simbolo } from '../icone-oggetti.ts';
import { coloreRarita, iconaDi, nomeIncisione, schedaOggetto } from '../oggetti-ui.ts';
import { conQuanti } from './bancarella.ts';
import type { Corpo, Costruttore, Finestre } from './telaio.ts';
import { leggibili, misure } from '../misure.ts';

type Ricerca = Omit<Extract<Comando, { t: 'mercato' }>, 't' | 'op' | 'azione'>;
const M = DATI.commercio.mercato, TIPI: Categoria[] = ['arma', 'mano2', 'armatura', 'gioiello', 'libro', 'frammento', 'materiale', 'pergamena', 'consumabile', 'aiuto', 'uovo'];
/** quanti nomi si mandano al server e quante Incisioni insieme: i limiti del protocollo */ const NOMI = 50, INCISIONI = 5;
const LISTA_INCISIONI = [...new Set(['arma', 'mano2', 'elmo', 'armatura', 'stivali', 'bracciali', 'collana', 'orecchini', 'cintura'].flatMap((p) => Object.keys(incisioniDi(p as PostoEquip) ?? {})))];
const FOGLIO = `
.pc .mc{--leggi:19}.vi.pc .mc .bt:not(.freccia-m){font-size:19u}.mc{display:grid;gap:8u}.mc .cerca{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,220u) auto;gap:7u}.vi .mc :is(input,select){height:38u;min-width:0;width:100%;box-sizing:border-box;padding:0 9u;font:700 17u 'Alegreya Sans',sans-serif;color:#ffe2a0;background:#17110c;border:1.5u solid #6e5a38;border-radius:0;pointer-events:auto;user-select:text;-webkit-user-select:text}
.mc .filtri-m{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7u 9u;padding:8u;background:#0c0907a0;border:1.5u solid #57482f}.mc .filtri-m[hidden]{display:none}.mc .filtri-m label{display:grid;gap:3u;font-size:16u;color:#cdbf9f;min-width:0}.mc .filtri-m .due-m{display:grid;grid-template-columns:1fr 1fr;gap:5u}.mc .filtri-m .larga-m{grid-column:1/-1;display:grid;gap:5u}.mc .filtri-m .larga-m{grid-template-columns:repeat(3,minmax(0,1fr))}.mc .larga-m>select{grid-column:1/-1;order:-1}.mc .inc-m{display:grid;grid-template-columns:minmax(0,1fr) 98u auto;gap:5u;align-items:center;padding:4u 4u 4u 8u;border:1.5u solid #57482f;background:#17110c80;font-size:16u;line-height:1.1;color:#e8dcc0}.mc .valore-m{position:relative}.mc .valore-m.cento input{padding-right:20u!important}.mc .valore-m.cento::after{content:'%';position:absolute;right:7u;top:50%;transform:translateY(-50%);font-weight:700;color:#cdbf9f;pointer-events:none}.vi .mc .inc-m .bt{min-width:26u;min-height:28u;padding:0!important;display:inline-grid;place-items:center}.mc .inc-m .bt .ic{width:14u;height:14u}.vi .mc .bt.fl.aperto{color:#ffe2a0!important;outline:2u solid #ffcf5a;outline-offset:-2u}
.mc .lista-m{display:grid;align-content:start;min-height:90u;overflow-y:auto;scrollbar-width:thin;scrollbar-color:#8a7450 #0000;touch-action:pan-y;border:1.5u solid #57482f;background:#0c0907a0}
.mc .riga-m{display:grid;grid-template-columns:46u minmax(0,1fr) auto 128u;align-items:center;gap:0 12u;padding:6u 9u;border-bottom:1u solid #3a2f20}.mc .mini-m{grid-row:1/3;width:46u;height:52u;box-sizing:border-box;background:radial-gradient(circle at 50% 42%,#3a2c1a,#0c0907 78%);border:1.5u solid #6d5b3e;padding:1u;cursor:pointer}.mc .mini-m canvas{width:100%;height:100%;object-fit:contain;filter:brightness(1.2) contrast(1.04)}.mc .nome-m{align-self:end;font-weight:700;font-size:18u;line-height:1.16;cursor:pointer}.mc .chi-m{cursor:pointer}.mc .nome-m .trovate-m{font-weight:700;font-size:16u;color:#ffd24a}
.mc .pezzi-m{font-size:16u;line-height:1.2;color:#d8cbab}.mc .pezzi-m{display:flex;flex-wrap:wrap;margin-left:-.7em;clip-path:inset(0 0 0 .7em)}.mc .pezzi-m span{position:relative;padding-left:.7em;white-space:nowrap}.mc .pezzi-m span::before{content:'·';position:absolute;left:.22em}/* a capo il puntino resta fuori dal bordo: mai appeso in fondo a una riga */.mc .medio-m{justify-content:flex-end}.mc .medio-m span:first-child::before{content:none}.mc .chi-m{grid-area:2/2;align-self:start}.mc .medio-m{grid-area:2/3;align-self:start;text-align:right}
.mc .costo-m{grid-area:1/3;align-self:end;display:flex;align-items:center;justify-content:flex-end;gap:5u;font-weight:700;font-size:19u;line-height:1.16;color:#ffdf8a;font-variant-numeric:lining-nums;white-space:nowrap}.mc .costo-m .ic{width:21u;height:21u}.mc .caro{color:var(--giu)}.mc .fai-m{grid-area:1/4/3/5;display:grid}.mc .perche-m{font-size:16u;line-height:1.12;text-align:center;color:#e6d8b4;padding:4u 6px;border:1.5u dashed #6e5a38}.mc .perche-m.caro{color:#ffab97;border-color:#7d3f34}
.mc .fondo-m{display:flex;gap:10u;align-items:center;justify-content:space-between;font-size:16.5u;color:#e8dcc0}.mc .fondo-m b{color:#ffdf8a}.mc .fondo-m div{display:flex;gap:8u;align-items:center;white-space:nowrap}.vi .mc .freccia-m{min-width:42u;min-height:36u;padding:0 0 3u!important;font-size:27u!important}.mc p.spiega{margin:0;padding:10u;font-size:16.5u}
.guasto-m{display:flex;align-items:center;gap:14u;padding:6u 4u}.guasto-m .spiega{margin:0}.tocco .guasto-m .bt{min-height:44px}
.pc .f-mercato .corpo{display:flex;flex-direction:column;overflow:hidden}.pc .mc{display:flex;flex-direction:column;flex:0 1 auto;min-height:0}.pc .mc>*{flex:none}.pc .mc>.lista-m{flex:0 1 auto;max-height:432u}.mc>.lista-m.scorre.altro{border-bottom-color:#0000}
.tocco .f-mercato .corpo{display:flex;flex-direction:column;overflow:hidden}.tocco .mc{display:flex;flex-direction:column;flex:1;min-height:0;width:100%}.tocco .mc>*{flex:none}.tocco .mc>.lista-m{flex:0 1 auto;min-height:0}.tocco .mc>.filtri-m{max-height:250u;overflow-y:auto;scrollbar-width:none;touch-action:pan-y}
.tocco .mc :is(input,select){height:max(44px,40u)!important;font-size:max(16px,16.5u)!important}.tocco .mc .bt,.tocco .mc .mini-m,.vi.tocco .mc :is(.freccia-m,.inc-m .bt){min-height:44px;min-width:44px}.tocco .mc .inc-m{padding:0 0 0 6u;border-width:1u}
.mc .mostra-m{display:none}.mc .hai-m .ic{display:inline-block;margin-right:4u;width:21u;height:21u;vertical-align:-4u}.tocco:not(.verticale) .f-mercato:not(:has(.pz)){padding-bottom:calc(20u + var(--sb))}.tocco:not(.verticale) .mc{gap:5u}.tocco:not(.verticale) .mc.filtra>.mostra-m{display:grid!important}/* di lato i filtri hanno la finestra tutta per loro: Cerca li chiude e mostra i risultati */.tocco:not(.verticale) .mc.filtra>:not(.cerca):not(.filtri-m):not(.mostra-m){display:none!important}.tocco:not(.verticale) .mc.filtra>.filtri-m{flex:1 1 0;min-height:0;max-height:none;align-content:start;padding:9u 10u;gap:8u 10u}.tocco:not(.verticale) .mc .riga-m{padding:2u 8u}.tocco:not(.verticale) .mc .mini-m{height:44px;min-height:44px}
.verticale .mc .filtri-m{grid-template-columns:1fr 1fr}.verticale .mc .filtri-m .larga-m{grid-template-columns:minmax(0,1fr)}.verticale .mc .cerca{grid-template-columns:minmax(0,1fr) auto}.verticale .mc .fondo-m{flex-wrap:wrap}.verticale .mc .fondo-m .dice-m{order:-1;width:100%}
.verticale .mc .riga-m{grid-template-columns:44px minmax(0,1fr) 128u;padding:7u 8u}.verticale .mc .nome-m,.verticale .mc .chi-m{grid-column:2/4}.verticale .mc .costo-m{grid-area:3/1/4/3;justify-content:flex-start;margin-top:3u}.verticale .mc .medio-m{grid-area:4/1/5/3;justify-content:flex-start}.verticale .mc .fai-m{grid-area:3/3/5/4;margin-top:3u}`;
export const stile = () => { if (document.getElementById('stile-mercato')) return; const s = document.createElement('style'); s.id = 'stile-mercato'; s.textContent = misure(leggibili(FOGLIO)); document.head.append(s); };
/** solo in rete, e solo nelle città di dati/commercio.json */ export const ceMercato = (cx: Contesto) => !!cx.rete && DATI.commercio.bancarella.dove.some((d) => d.mappa === cx.arch.mappa);
const liscio = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** tutte le parole scritte devono esserci; prima i nomi che cominciano così */
export function trova(testo: string): string[] { const p = liscio(testo).split(/\s+/); return [...CATALOGO.values()].map((v) => ({ id: v.id, n: liscio(tr(v.nome)) })).filter((v) => p.every((x) => v.n.includes(x))).sort((a, b) => Number(b.n.startsWith(p[0]!)) - Number(a.n.startsWith(p[0]!)) || a.n.length - b.n.length).slice(0, NOMI).map((v) => v.id); }
/** il nome di un'Incisione da scegliere: Attacco, Meno danni da giocatori */ const nomeFiltro = (tipo: string) => { const n = nomeIncisione(tipo).slice(2), s = /-%?$/.test(tipo) ? t('mercato.meno', { nome: n }) : n; return s[0]!.toUpperCase() + s.slice(1); };
const mappaDi = (id: string) => tr(DATI.mappe.mappe.find((m) => m.id === id)?.nome ?? id), intero = (s: string) => { const n = Number(s.replace(/\D/g, '')); return s.trim() && Number.isFinite(n) ? n : undefined; };
/** quello che si paga davvero: è il solo prezzo che si vede in questa finestra */ const conCommissione = (prezzo: number) => prezzo + Math.ceil(prezzo * M.commissione);
/** il prezzo del cartello più alto che, con il 2%, costa al massimo n */ const daPagato = (n: number) => { let p = Math.ceil(n / (1 + M.commissione)) + 1; while (p > 0 && conCommissione(p) > n) p--; return p; };

/** quello che si cercava resta finché si gioca */
export interface Memoria { testo: string; tipo: string; ordine: string; aperti: boolean; incisioni: { tipo: string; valore: string }[]; numeri: Record<'livelloMin' | 'livelloMax' | 'piuMin' | 'prezzoMin' | 'prezzoMax', string> }
export const memoria = (ordine: string): Memoria => ({ testo: '', tipo: '', ordine, aperti: false, incisioni: [], numeri: { livelloMin: '', livelloMax: '', piuMin: '', prezzoMin: '', prezzoMax: '' } });
/** La riga in alto e i filtri: gli stessi per le bancarelle, le aste e gli ordini (finestre/piazza.ts). `pile` = solo cose tutte uguali: niente grado né Incisioni */
export function creaRicerca(cx: Contesto, f: Finestre, m: Memoria, o: { nodo: HTMLElement; ordini: [string, string][]; tipi?: Categoria[]; pile?: boolean; /** il prezzo scritto comprende il 2% */ consegna?: boolean; cerca(p: number): void }) {
  if (cx.tocco) m.aperti = false; /* chi riapre il mercato col dito vede le cose in vendita, non i filtri */
  const filtri = el('div', 'filtri-m scorre' + (o.pile ? ' corti-m' : '')), scritto = el('input'), cerca = o.cerca, { numeri } = m;
  const campo = (n: HTMLInputElement, v: string, cambia: (v: string) => void, cifre = true) => { n.type = 'text'; n.value = v; if (cifre) { n.inputMode = 'numeric'; n.maxLength = 13; } n.addEventListener('input', () => cambia(n.value)); n.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { n.blur(); vai(); } else if (e.key === 'Escape') n.blur(); }); return n; };
  const numero = (k: keyof typeof numeri, segno: string) => { const n = campo(el('input'), numeri[k], (v) => { numeri[k] = v; }); n.placeholder = segno; if (cx.tocco) n.addEventListener('change', () => cerca(0)); return n; };
  const scelta = (voci: [string, string][], v: string, cambia: (v: string) => void) => { const s = el('select'); for (const [k, nome] of voci) { const o = el('option', '', nome); o.value = k; s.append(o); } s.value = v; s.addEventListener('change', () => cambia(s.value)); s.addEventListener('keydown', (e) => e.stopPropagation()); return s; };
  /** il dito vuole vedere i risultati: dopo Cerca i filtri si chiudono e il pulsante dice quanti sono */ const vai = () => { if (cx.tocco && m.aperti) { m.aperti = false; disegna(); } cerca(0); }, /** di lato i filtri coprono l'elenco: in fondo si legge quante offerte restano, e si torna a guardarle */ mostra = bottone(t('mercato.mostra'), () => { m.aperti = false; disegna(); }, 'forte'), quantiFiltri = () => Number(!!m.tipo) + m.incisioni.length + ['livello', 'piu', 'prezzo'].filter((k) => Object.entries(numeri).some(([n, v]) => n.startsWith(k) && v.trim())).length;
  campo(scritto, m.testo, (v) => { m.testo = v; }, false); scritto.maxLength = 40; scritto.placeholder = t('mercato.che_cosa'); scritto.enterKeyHint = 'search';
  const apriFiltri = bottone(t('mercato.filtri'), () => { m.aperti = !m.aperti; disegna(); }, 'fl');
  function disegna() {
    filtri.hidden = !m.aperti; o.nodo.classList.toggle('filtra', m.aperti); const quanti = quantiFiltri(); apriFiltri.textContent = t('mercato.filtri') + (!m.aperti && quanti ? ` (${quanti})` : ''); apriFiltri.classList.toggle('aperto', m.aperti); apriFiltri.ariaExpanded = String(m.aperti); if (!m.aperti) return entro();
    const titolo = (k: string) => el('span', '', t(k));
    const liberi = o.pile ? [] : LISTA_INCISIONI.filter((k) => !m.incisioni.some((i) => i.tipo === k)).map((k): [string, string] => [k, nomeFiltro(k)]).sort((a, b) => a[1].localeCompare(b[1]));
    filtri.replaceChildren(...[el('label', '', titolo('mercato.tipo.titolo'), scelta([['', t('mercato.tipo.tutti')], ...(o.tipi ?? TIPI).map((k): [string, string] => [k, t('mercato.tipo.' + k)])], m.tipo, (v) => { m.tipo = v; cerca(0); })), el('label', '', titolo('mercato.livello'), el('div', 'due-m', numero('livelloMin', t('mercato.da')), numero('livelloMax', t('mercato.a')))), !o.pile && el('label', '', titolo('mercato.grado'), numero('piuMin', '+0')), el('label', 'prezzo-m', titolo(o.pile ? 'aste.prezzo_uno' : 'mercato.prezzo'), el('div', 'due-m', numero('prezzoMin', t('mercato.da')), numero('prezzoMax', t('mercato.a')))),
      !o.pile && el('div', 'larga-m', ...m.incisioni.map((i) => { const via = bottone('', () => { m.incisioni = m.incisioni.filter((x) => x !== i); disegna(); }, 'piccolo'); via.append(copia(simbolo('chiudi', 32))); via.ariaLabel = via.title = t('mercato.togli_filtro'); const n = campo(el('input'), i.valore, (v) => { i.valore = v; }); n.inputMode = 'decimal'; n.placeholder = t('mercato.almeno'); return el('div', 'inc-m', el('span', '', nomeFiltro(i.tipo)), el('div', 'valore-m' + (/%/.test(i.tipo) ? ' cento' : ''), n), via); }), m.incisioni.length < INCISIONI && scelta([['', t('mercato.aggiungi_incisione')], ...liberi], '', (v) => { if (v) { m.incisioni.push({ tipo: v, valore: '' }); disegna(); filtri.scrollTop = filtri.scrollHeight; } }))].filter((n) => n !== false)); entro();
  }
  /** su PC la finestra che si allunga resta sopra la barra in basso, anche se è stata spostata */
  function entro() { const w = o.nodo.closest<HTMLElement>('.finestra'); if (!w || cx.tocco) return; const basso = cx.radice.clientHeight - 80 * cx.u; if (w.offsetTop + w.offsetHeight > basso) w.style.top = Math.max(16, basso - w.offsetHeight) + 'px'; }
  const ordini = scelta(o.ordini, m.ordine, (v) => { m.ordine = v; cerca(0); }); ordini.ariaLabel = t('mercato.ordine.titolo');
  return {
    cima: el('div', 'cerca', scritto, bottone(t('mercato.cerca'), vai, 'forte'), ordini, apriFiltri), filtri, piede: el('div', 'mostra-m', mostra), disegna, entro, /** arrivata una pagina */ quante(n: number, altre: boolean) { mostra.textContent = n ? t(altre ? 'mercato.mostra_piu' : n === 1 ? 'mercato.mostra_una' : 'mercato.mostra_n', { n: num(n) }) : t('mercato.mostra_niente'); mostra.disabled = !n; },
    /** quello che si è scelto, come lo vuole il server */
    domanda(pagina: number) {
      const c: Omit<Ricerca, 'ordine'> = { pagina }, da = (n: number) => (o.consegna ? daPagato(n) : n); if (m.testo.trim()) c.id = trova(m.testo); if (m.tipo) c.tipo = m.tipo;
      for (const k of ['livelloMin', 'livelloMax', 'piuMin'] as const) { const n = intero(numeri[k]); if (n !== undefined && !(o.pile && k === 'piuMin')) c[k] = Math.min(999, n); } for (const k of ['prezzoMin', 'prezzoMax'] as const) { const n = intero(numeri[k]); if (n) c[k] = Math.min(2 ** 40, k === 'prezzoMax' ? da(n) : da(n - 1) + 1); }
      if (m.incisioni.length) c.incisioni = m.incisioni.map((i) => ({ tipo: i.tipo, valore: Math.min(1e6, Number(i.valore.replace(',', '.').replace(/[^\d.]/g, '')) || 0) })); return c;
    },
  };
}

/** al posto dell'elenco finché non c'è: si cerca, oppure la richiesta non è riuscita e si può rifare. Prima restava scritto «Cerco…» per sempre */
export const attesa = (testo: string, guasto: boolean, riprova: () => void) => (guasto ? el('div', 'guasto-m', el('p', 'spiega', t('motivo.riprova')), bottone(t('accesso.riprova'), riprova, 'forte')) : el('p', 'spiega', t(testo)));
const mia = memoria('prezzo');
export const mercato: Costruttore = (cx, f): Corpo => {
  stile(); const nodo = el('div', 'mc'), lista = el('div', 'lista-m scorre'), fondo = el('div', 'fondo-m'); let r: PaginaMercato | null = null, pagina = 0, giro = 0, guasto = false, comprando = false, /** le Incisioni dell'ultima ricerca: nelle righe si legge quanto valgono */ cercate: string[] = [];
  const ric = creaRicerca(cx, f, mia, { nodo, consegna: true, ordini: ['prezzo', 'prezzo_giu', 'livello'].map((k) => [k, t('mercato.ordine.' + k)]), cerca: (p) => cerca(p) }), { entro } = ric;
  function cerca(p: number) {
    pagina = p; guasto = false; if (!r) disegna(); const mio = ++giro, c: Ricerca = { ordine: mia.ordine as Ricerca['ordine'], ...ric.domanda(p) };
    const tipi = mia.incisioni.map((i) => i.tipo);
    lista.classList.add('attende'); cx.operazione((op) => ({ t: 'mercato', op, azione: 'cerca', ...c }), (e) => { if (mio !== giro) return; lista.classList.remove('attende'); guasto = !e.ok; if (e.ok) { cercate = tipi; r = e.dati as PaginaMercato; lista.scrollTop = 0; ric.quante(r.righe.length, r.altre); } disegna(); });
  }
  function compra(k: RigaMercato, nome: string) {
    const n = conCommissione(k.prezzo); f.chiedi(t('mercato.compri', { nome, n: num(n), p: decimali(M.commissione * 100) }), t('negozio.compra'), () => {
      if (comprando) return; comprando = true; disegna(); cx.operazione((op) => ({ t: 'mercato', op, azione: 'compra', di: k.di, uid: k.oggetto.uid, prezzo: k.prezzo }), (e) => { comprando = false; if (e.ok) cx.avviso((e.dati as { attende?: boolean } | undefined)?.attende ? t('mercato.fai_posto') : t('negozio.comprato', { nome }), 'buono'); if (cx.aperta('mercato')) cerca(pagina); });
    });
  }
  function riga(k: RigaMercato) {
    const o = k.oggetto, v = voceCatalogo(o.id), nome = conQuanti(o), paga = conCommissione(k.prezzo), caro = paga > cx.arch.stato!.aurei, mio = k.di === cx.arch.stato!.nome, mini = el('div', 'mini-m', iconaDi(o.id, o.piu, 80)), scheda = () => schedaOggetto(o, cx.arch.stato, { prezzo: t('negozio.costa', { n: num(paga) }) });
    const trovate = (o.incisioni ?? []).filter((i) => cercate.includes(i.tipo)), titolo = el('div', 'nome-m', nome); titolo.style.color = coloreRarita(o); mini.style.borderColor = coloreRarita(o);
    // si va a capo solo tra un pezzo e l'altro: un nome non si spezza
    const pezzi = (cls: string, ...l: (string | false)[]) => el('div', 'pezzi-m ' + cls, ...l.filter((x) => x !== false).flatMap((x, i) => [i ? ' ' : '', el('span', '', x)])), uno = (n: number) => decimali(n.toFixed(Number.isInteger(n) || n >= 100 ? 0 : 1)), b = bottone(t('negozio.compra'), () => compra(k, nome), 'forte'); b.disabled = comprando;
    if (trovate.length) titolo.append(pezzi('trovate-m', ...trovate.map((i) => nomeIncisione(i.tipo, i.valore))));
    const chi = pezzi('chi-m', t('nome.livello', { n: v.livello }), t('mercato.vende', { nome: k.di }), k.mappa !== cx.arch.mappa && mappaDi(k.mappa), t('canali.numero', { n: k.canale })); for (const n of [mini, titolo, chi]) { f.suggerisci(n, scheda); if (cx.tocco) n.addEventListener('click', () => { const s = scheda(); /* la scheda copre la riga: si compra anche da qui */ if (!caro && !mio) { const c = bottone(t('negozio.compra'), () => { f.nascondiScheda(); compra(k, nome); }, 'forte'); c.disabled = comprando; s.append(el('div', 'fai', c)); } f.mostraScheda(s, mini.getBoundingClientRect(), true); }); }
    return el('div', 'riga-m', mini, titolo, chi, el('div', 'costo-m' + (caro && !mio ? ' caro' : ''), copia(iconaOggetto('aurei', 1, 0, 40)), num(paga)),
      pezzi('medio-m', o.quanti > 1 && t('bancarella.uno_costa', { n: uno(paga / o.quanti) }), k.medio === undefined ? t('mercato.medio_no') : t('mercato.medio', { n: k.medio >= 1000 ? num(k.medio) : uno(k.medio) })), el('div', 'fai-m', mio ? el('div', 'perche-m', t('mercato.tua')) : caro ? el('div', 'perche-m caro', t('mercato.pochi_aurei')) : b));
  }
  function disegna() {
    if (!cx.arch.stato) return; f.nascondiScheda(true); const alto = lista.scrollTop; lista.replaceChildren(...(r?.righe.length ? r.righe.map(riga) : [r ? el('p', 'spiega', t('mercato.niente')) : attesa('mercato.cerco', guasto, () => cerca(pagina))])); lista.scrollTop = alto;
    const prima = bottone('‹', () => cerca(pagina - 1), 'freccia-m'), dopo = bottone('›', () => cerca(pagina + 1), 'freccia-m'); prima.disabled = !pagina; dopo.disabled = !r?.altre; prima.ariaLabel = t('mercato.prima'); dopo.ariaLabel = t('mercato.dopo');
    fondo.replaceChildren(el('span', 'hai-m', t('mercato.hai') + ' ', copia(iconaOggetto('aurei', 1, 0, 40)), el('b', '', t('compagnia.b.aurei', { n: num(cx.arch.stato.aurei) }))), el('span', 'dice-m', t('mercato.commissione', { p: decimali(M.commissione * 100) })), el('div', '', prima, el('span', '', t('mercato.pagina', { n: pagina + 1 })), dopo)); entro();
  }
  nodo.append(ric.cima, ric.filtri, ric.piede, lista, fondo); ric.disegna(); disegna(); cerca(0);
  return { titolo: t('mercato.titolo'), larga: 760, nodo, gira() { ric.disegna(); }, aggiorna(c) { if (c.has('aurei')) disegna(); }, chiusa() { giro++; } };
};
