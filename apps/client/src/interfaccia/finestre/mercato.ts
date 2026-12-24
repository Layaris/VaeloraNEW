// Cerca al mercato (docs/13.2): una cosa tra tutte le bancarelle di tutti i canali, e si compra da qui con il 2% in più. Solo in rete: l'archivio è sul server.
// I nomi si cercano qui, nella lingua di chi gioca; al server vanno gli id del catalogo.
import type { Comando, PaginaMercato, PostoEquip, RigaMercato } from '@vaelora/protocol';
import { CATALOGO, DATI, incisioniDi, voceCatalogo, type Categoria } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, copia, decimali, el, num, t, tr } from '../dom.ts';
import { iconaOggetto, simbolo } from '../icone-oggetti.ts';
import { coloreRarita, iconaDi, nomeIncisione, nomeOggetto, schedaOggetto } from '../oggetti-ui.ts';
import type { Corpo, Costruttore } from './telaio.ts';

type Ricerca = Omit<Extract<Comando, { t: 'mercato' }>, 't' | 'op' | 'azione'>;
const M = DATI.commercio.mercato, TIPI: Categoria[] = ['arma', 'mano2', 'armatura', 'gioiello', 'libro', 'frammento', 'materiale', 'pergamena', 'consumabile', 'aiuto'];
/** quanti nomi si mandano al server e quante Incisioni insieme: i limiti del protocollo */ const NOMI = 50, INCISIONI = 5;
const LISTA_INCISIONI = [...new Set(['arma', 'mano2', 'elmo', 'armatura', 'stivali', 'bracciali', 'collana', 'orecchini', 'cintura'].flatMap((p) => Object.keys(incisioniDi(p as PostoEquip) ?? {})))];
const FOGLIO = `
.mc{display:grid;gap:8u}.mc .cerca{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,190u) auto;gap:7u}.vi .mc :is(input,select){height:38u;min-width:0;width:100%;box-sizing:border-box;padding:0 9u;font:700 16.5u 'Alegreya Sans',sans-serif;color:#ffe2a0;background:#17110c;border:1.5u solid #6e5a38;border-radius:0;pointer-events:auto;user-select:text;-webkit-user-select:text}
.mc .filtri-m{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7u 9u;padding:8u;background:#0c0907a0;border:1.5u solid #57482f}.mc .filtri-m[hidden]{display:none}.mc .filtri-m label{display:grid;gap:3u;font-size:14.5u;color:#cdbf9f;min-width:0}.mc .filtri-m .due-m{display:grid;grid-template-columns:1fr 1fr;gap:5u}.mc .filtri-m .larga-m{grid-column:1/-1;display:grid;gap:5u}.mc .inc-m{display:grid;grid-template-columns:minmax(0,1fr) 90u auto;gap:6u;align-items:center;font-size:16u;color:#e8dcc0}
.mc .lista-m{display:grid;align-content:start;max-height:310u;min-height:90u;overflow-y:auto;scrollbar-width:thin;scrollbar-color:#8a7450 #0000;touch-action:pan-y;border:1.5u solid #57482f;background:#0c0907a0}
.mc .riga-m{display:grid;grid-template-columns:44u minmax(0,1fr) auto auto;align-items:center;gap:2u 10u;padding:5u 8u;border-bottom:1u solid #3a2f20}.mc .mini-m{width:44u;height:52u;box-sizing:border-box;background:#0c0907;border:1.5u solid #6d5b3e;padding:2u;cursor:pointer}.mc .mini-m canvas{width:100%;height:100%;object-fit:contain}.mc .nome-m{font-weight:700;font-size:16.5u;line-height:1.14;overflow-wrap:anywhere}.mc small{display:block;font-weight:500;font-size:14.5u;color:#cdbf9f}
.mc .costo-m{text-align:right;font-weight:700;font-size:16.5u;color:#ffdf8a;font-variant-numeric:lining-nums;white-space:nowrap}.mc .costo-m>span{display:inline-flex;align-items:center;gap:5u}.mc .costo-m .ic{width:20u;height:20u}.mc .caro{color:var(--giu)}.mc .fondo-m{display:flex;gap:10u;align-items:center;justify-content:space-between;font-size:16u;color:#e8dcc0}.mc .fondo-m b{color:#ffdf8a}.mc .fondo-m div{display:flex;gap:6u}.mc p.spiega{margin:0;padding:10u}
.tocco .mc :is(input,select){height:max(44px,40u)!important;font-size:max(16px,16.5u)!important}.tocco .mc .bt,.tocco .mc .mini-m{min-height:44px;min-width:44px}.tocco .mc .lista-m{max-height:none}.verticale .mc .filtri-m{grid-template-columns:1fr 1fr}.verticale .mc .cerca{grid-template-columns:minmax(0,1fr) auto}
.verticale .mc .riga-m{grid-template-columns:44px minmax(0,1fr) auto}.verticale .mc .costo-m{grid-area:2/2;text-align:left}.verticale .mc .mini-m{grid-row:1/3}.verticale .mc .riga-m>.bt{grid-area:1/3/3/4}`;
const stile = () => { if (document.getElementById('stile-mercato')) return; const s = document.createElement('style'); s.id = 'stile-mercato'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };
/** solo in rete, e solo nelle città di dati/commercio.json */ export const ceMercato = (cx: Contesto) => !!cx.rete && DATI.commercio.bancarella.dove.some((d) => d.mappa === cx.arch.mappa);
const liscio = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** tutte le parole scritte devono esserci; prima i nomi che cominciano così */
export function trova(testo: string): string[] { const p = liscio(testo).split(/\s+/); return [...CATALOGO.values()].map((v) => ({ id: v.id, n: liscio(tr(v.nome)) })).filter((v) => p.every((x) => v.n.includes(x))).sort((a, b) => Number(b.n.startsWith(p[0]!)) - Number(a.n.startsWith(p[0]!)) || a.n.length - b.n.length).slice(0, NOMI).map((v) => v.id); }
const mappaDi = (id: string) => tr(DATI.mappe.mappe.find((m) => m.id === id)?.nome ?? id), intero = (s: string) => { const n = Number(s.replace(/\D/g, '')); return s.trim() && Number.isFinite(n) ? n : undefined; };
const conCommissione = (prezzo: number) => prezzo + Math.ceil(prezzo * M.commissione);

/** quello che si cercava resta finché si gioca */
let testo = '', tipo = '', ordine: NonNullable<Ricerca['ordine']> = 'prezzo', aperti = false, incisioni: { tipo: string; valore: string }[] = []; const numeri = { livelloMin: '', livelloMax: '', piuMin: '', prezzoMin: '', prezzoMax: '' };

export const mercato: Costruttore = (cx, f): Corpo => {
  stile(); const nodo = el('div', 'mc'), lista = el('div', 'lista-m'), fondo = el('div', 'fondo-m'), filtri = el('div', 'filtri-m'), scritto = el('input'); let r: PaginaMercato | null = null, pagina = 0, giro = 0, comprando = false;
  const campo = (n: HTMLInputElement, v: string, cambia: (v: string) => void, cifre = true) => { n.type = 'text'; n.value = v; if (cifre) { n.inputMode = 'numeric'; n.maxLength = 13; } n.addEventListener('input', () => cambia(n.value)); n.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { n.blur(); cerca(0); } else if (e.key === 'Escape') n.blur(); }); return n; };
  const numero = (k: keyof typeof numeri, segno: string) => { const n = campo(el('input'), numeri[k], (v) => { numeri[k] = v; }); n.placeholder = segno; return n; };
  const scelta = (voci: [string, string][], v: string, cambia: (v: string) => void) => { const s = el('select'); for (const [k, nome] of voci) { const o = el('option', '', nome); o.value = k; s.append(o); } s.value = v; s.addEventListener('change', () => cambia(s.value)); s.addEventListener('keydown', (e) => e.stopPropagation()); return s; };
  campo(scritto, testo, (v) => { testo = v; }, false); scritto.maxLength = 40; scritto.placeholder = t('mercato.che_cosa'); scritto.enterKeyHint = 'search';
  const apriFiltri = bottone(t('mercato.filtri'), () => { aperti = !aperti; disegnaFiltri(); }, 'fl');

  function disegnaFiltri() {
    filtri.hidden = !aperti; apriFiltri.classList.toggle('si', aperti); if (!aperti) return;
    const liberi = LISTA_INCISIONI.filter((k) => !incisioni.some((i) => i.tipo === k)).map((k): [string, string] => [k, nomeIncisione(k)]).sort((a, b) => a[1].localeCompare(b[1]));
    filtri.replaceChildren(el('label', '', t('mercato.tipo.titolo'), scelta([['', t('mercato.tipo.tutti')], ...TIPI.map((k): [string, string] => [k, t('mercato.tipo.' + k)])], tipo, (v) => { tipo = v; cerca(0); })), el('label', '', t('mercato.livello'), el('div', 'due-m', numero('livelloMin', t('mercato.da')), numero('livelloMax', t('mercato.a')))), el('label', '', t('mercato.grado'), numero('piuMin', '+0')), el('label', '', t('mercato.prezzo'), el('div', 'due-m', numero('prezzoMin', t('mercato.da')), numero('prezzoMax', t('mercato.a')))),
      el('div', 'larga-m', ...incisioni.map((i) => { const via = bottone('', () => { incisioni = incisioni.filter((x) => x !== i); disegnaFiltri(); }, 'piccolo'); via.append(copia(simbolo('chiudi', 32))); via.ariaLabel = via.title = t('mercato.togli_filtro'); const n = campo(el('input'), i.valore, (v) => { i.valore = v; }); n.inputMode = 'decimal'; n.placeholder = t('mercato.almeno'); return el('div', 'inc-m', el('span', '', nomeIncisione(i.tipo)), n, via); }), incisioni.length < INCISIONI && scelta([['', t('mercato.aggiungi_incisione')], ...liberi], '', (v) => { if (v) { incisioni.push({ tipo: v, valore: '' }); disegnaFiltri(); } })));
  }
  function cerca(p: number) {
    pagina = p; const mio = ++giro, c: Ricerca = { ordine, pagina }; if (testo.trim()) c.id = trova(testo); if (tipo) c.tipo = tipo;
    for (const k of ['livelloMin', 'livelloMax', 'piuMin'] as const) { const n = intero(numeri[k]); if (n !== undefined) c[k] = Math.min(999, n); } for (const k of ['prezzoMin', 'prezzoMax'] as const) { const n = intero(numeri[k]); if (n) c[k] = Math.min(2 ** 40, n); }
    if (incisioni.length) c.incisioni = incisioni.map((i) => ({ tipo: i.tipo, valore: Math.min(1e6, Number(i.valore.replace(',', '.').replace(/[^\d.]/g, '')) || 0) }));
    lista.classList.add('attende'); cx.operazione((op) => ({ t: 'mercato', op, azione: 'cerca', ...c }), (e) => { if (mio !== giro) return; lista.classList.remove('attende'); if (e.ok) { r = e.dati as PaginaMercato; lista.scrollTop = 0; } disegna(); });
  }
  function compra(k: RigaMercato, nome: string) {
    const n = conCommissione(k.prezzo); f.chiedi(t('mercato.compri', { nome, n: num(n), p: decimali(M.commissione * 100) }), t('negozio.compra'), () => {
      if (comprando) return; comprando = true; disegna(); cx.operazione((op) => ({ t: 'mercato', op, azione: 'compra', di: k.di, uid: k.oggetto.uid, prezzo: k.prezzo }), (e) => { comprando = false; if (e.ok) cx.avviso((e.dati as { attende?: boolean } | undefined)?.attende ? t('mercato.fai_posto') : t('negozio.comprato', { nome }), 'buono'); if (cx.aperta('mercato')) cerca(pagina); });
    });
  }
  function riga(k: RigaMercato) {
    const o = k.oggetto, v = voceCatalogo(o.id), nome = (o.quanti > 1 ? o.quanti + ' ' : '') + nomeOggetto(o), caro = conCommissione(k.prezzo) > cx.arch.stato!.aurei, mio = k.di === cx.arch.stato!.nome, mini = el('div', 'mini-m', iconaDi(o.id, o.piu, 64)), scheda = () => schedaOggetto(o, cx.arch.stato, { prezzo: t('negozio.costa', { n: num(k.prezzo) }) });
    f.suggerisci(mini, scheda); if (cx.tocco) mini.addEventListener('click', () => f.mostraScheda(scheda(), mini.getBoundingClientRect(), true)); const titolo = el('div', 'nome-m', nome); titolo.style.color = coloreRarita(o);
    titolo.append(el('small', '', t('nome.livello', { n: v.livello }) + ' · ' + t('bancarella.di', { nome: k.di })), el('small', '', (k.mappa === cx.arch.mappa ? '' : mappaDi(k.mappa) + ' · ') + t('canali.numero', { n: k.canale })));
    const uno = (n: number) => decimali(n.toFixed(Number.isInteger(n) || n >= 100 ? 0 : 1)), b = bottone(t('negozio.compra'), () => compra(k, nome), 'forte'); b.disabled = caro || mio || comprando;
    return el('div', 'riga-m', mini, titolo, el('div', 'costo-m' + (caro ? ' caro' : ''), el('span', '', copia(iconaOggetto('aurei', 1, 0, 40)), num(k.prezzo)), o.quanti > 1 ? el('small', '', t('bancarella.uno_costa', { n: uno(k.prezzo / o.quanti) })) : null, el('small', '', k.medio === undefined ? t('mercato.medio_no') : t(o.quanti > 1 ? 'mercato.medio_uno' : 'mercato.medio', { n: k.medio >= 1000 ? num(k.medio) : uno(k.medio) }))), b);
  }
  function disegna() {
    if (!cx.arch.stato) return; f.nascondiScheda(true); const alto = lista.scrollTop; lista.replaceChildren(...(r?.righe.length ? r.righe.map(riga) : [el('p', 'spiega', t(r ? 'mercato.niente' : 'mercato.cerco'))])); lista.scrollTop = alto;
    const prima = bottone('‹', () => cerca(pagina - 1), 'piccolo'), dopo = bottone('›', () => cerca(pagina + 1), 'piccolo'); prima.disabled = !pagina; dopo.disabled = !r?.altre; prima.ariaLabel = t('mercato.prima'); dopo.ariaLabel = t('mercato.dopo');
    fondo.replaceChildren(el('span', '', t('mercato.hai') + ' ', el('b', '', num(cx.arch.stato.aurei))), el('span', '', t('mercato.commissione', { p: decimali(M.commissione * 100) })), el('div', '', prima, dopo));
  }
  const ordini = scelta([['prezzo', t('mercato.ordine.prezzo')], ['prezzo_giu', t('mercato.ordine.prezzo_giu')], ['livello', t('mercato.ordine.livello')]], ordine, (v) => { ordine = v as typeof ordine; cerca(0); }); ordini.ariaLabel = t('mercato.ordine.titolo');
  nodo.append(el('div', 'cerca', scritto, bottone(t('mercato.cerca'), () => cerca(0), 'forte'), ordini, apriFiltri), filtri, lista, fondo); disegnaFiltri(); disegna(); cerca(0);
  return { titolo: t('mercato.titolo'), larga: cx.tocco ? 760 : 600, nodo, aggiorna(c) { if (c.has('aurei')) disegna(); }, chiusa() { giro++; } };
};
