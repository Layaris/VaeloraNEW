// Le Ricerche del Saggio (docs/10.5). Il Saggio ha due pagine: i libri e le ricerche; questa mette le linguette sopra la finestra dei libri e disegna la seconda.
import type { Comando } from '@vaelora/protocol';
import { DATI, RICERCHE, ricercaDi, voceCatalogo } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, el, t, tr } from '../dom.ts';
import { iconaDi } from '../oggetti-ui.ts';
import { lacrime } from '../protezioni.ts';
import type { Corpo, Costruttore, Finestre } from './telaio.ts';

const FOGLIO = `
.dal-saggio>.linguette{margin-bottom:8u;padding:0}.dal-saggio .saggio{height:auto}.tocco:not(.verticale) .dal-saggio{display:grid;grid-template-columns:104u minmax(0,1fr);gap:0 16u;height:100%}.tocco:not(.verticale) .dal-saggio .saggio{height:100%;min-height:0}.tocco .dal-saggio>.linguette{width:100%}.tocco:not(.verticale) .dal-saggio>.linguette{flex-direction:column;gap:6u;margin:0;position:sticky;top:0;align-self:start}.tocco:not(.verticale) .dal-saggio>.linguette button{flex:none;border:1.5u solid #57482f;border-radius:5u}.tocco:not(.verticale) .dal-saggio>.linguette .si{border-color:#b08f55}
.ricerche{display:grid;gap:9u}.ricerche .spiega{margin:0}.ricerche .cerca{display:grid;grid-template-columns:84u minmax(0,1fr);gap:4u 13u;align-items:center;padding:11u;border:1.5u solid #8a6a34;background:linear-gradient(#241a11e6,#130d08e6)}
.cerca .che{width:84u;height:84u;display:grid;place-items:center;border:1.5u solid #6d5b3e;background:#0a0806;box-shadow:inset 0 0 14u #000}.cerca .che canvas{width:70u;height:70u}.cerca b{font:600 19u/1.15 Cinzel,serif;color:#f2d79a}.cerca small{display:block;font-size:16u;line-height:1.25;color:#d8ccb0}.cerca small.dono{color:#a8e08a;font-weight:700}
.ricerche .avanza{height:15u;position:relative;background:#0a0705;border:1u solid #57482f}.ricerche .avanza i{display:block;height:100%;background:linear-gradient(#f0c060,#b07a24)}.ricerche .avanza span{position:absolute;inset:0;display:grid;place-items:center;font:700 13.5u/1 'Alegreya Sans',sans-serif;color:#fff;text-shadow:0 1u 2u #000,0 0 3u #000}
.ricerche .conti{display:flex;justify-content:space-between;gap:12u;font-size:16u;color:#e8dcc0}.ricerche .bt{width:100%}
.ricerche .altre{display:grid;grid-template-columns:repeat(5,1fr);gap:7u}.ricerche .altra{display:grid;justify-items:center;gap:2u;padding:5u 2u 4u;border:1.5u solid #4a3d28;background:#0e0a07;text-align:center;font-size:14u;line-height:1.1;color:#cdbf9f}.altra canvas{width:40u;height:40u}.altra.poi canvas{filter:grayscale(1) brightness(.55)}.altra.si{border-color:#6f9a4e;color:#b8e89a}.altra.ora{border-color:#ffc85a;color:#ffe2a0}
.tocco:not(.verticale) .ricerche{grid-template-columns:minmax(0,6fr) minmax(0,5fr);align-content:start;gap:7u 18u}.tocco:not(.verticale) .ricerche .altre{grid-column:2;grid-row:1/9;align-content:start;grid-template-columns:repeat(4,1fr);gap:5u}.tocco:not(.verticale) .altra canvas{width:32u;height:32u}.tocco:not(.verticale) .altra{font-size:13u}.tocco:not(.verticale) .ricerche>.spiega:first-child:not(:nth-last-child(2)){display:none}.tocco:not(.verticale) .cerca{padding:8u;grid-template-columns:64u minmax(0,1fr)}.tocco:not(.verticale) .cerca .che{width:64u;height:64u}.tocco:not(.verticale) .cerca .che canvas{width:54u;height:54u}.tocco:not(.verticale) .ricerche>:not(.altre){grid-column:1}`;
const stile = () => { if (document.getElementById('stile-ricerche')) return; const s = document.createElement('style'); s.id = 'stile-ricerche'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };
const C = DATI.ricerche.consegne;
const inBorsa = (cx: Contesto, id: string) => cx.arch.stato!.borsa.reduce((n, o) => n + (o?.id === id && !o.bloccato ? o.quanti : 0), 0);
/** si può consegnare qualcosa adesso: la linguetta lo segnala */
const pronta = (cx: Contesto) => { const s = cx.arch.stato, r = s?.ricerche, q = r && ricercaDi(r); return !!q && s!.livello >= q.livello && r.restano > 0 && inBorsa(cx, q.id) > 0; };

function ricerche(cx: Contesto): Corpo {
  const nodo = el('div', 'ricerche');
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const r = s.ricerche, fatte = r?.fatte ?? 0, q = ricercaDi(r), pezzi: Node[] = [el('p', 'spiega', t(q ? 'ricerca.spiega' : 'ricerca.tutte'))];
    if (q) {
      const ho = inBorsa(cx, q.id), i = el('i'), dati = r?.consegnati ?? 0, presto = s.livello < q.livello, nome = tr(q.oggetto); i.style.width = `${(dati / q.quanti) * 100}%`;
      const b = bottone(presto ? t('ricerca.poi', { n: q.livello }) : t('ricerca.dai', { nome }), () => cx.operazione((op) => ({ t: 'ricerca', op }) as Comando, (e) => { if (e.ok && !(e.dati as { finita: boolean }).finita) cx.avviso(t('ricerca.data', { nome }), 'buono'); }), 'forte'); b.disabled = !pronta(cx);
      pezzi.push(el('div', 'cerca', el('div', 'che', iconaDi(q.id, 0, 96)), el('div', '', el('b', '', tr(q.nome)), el('small', '', nome), el('small', '', t('ricerca.dove', { da: tr(q.da) })), el('small', 'dono', t('ricerca.premio', { bonus: tr(q.bonus) })))),
        el('div', 'avanza', i, el('span', '', t('ricerca.quanti_fatti', { n: dati, su: q.quanti }))), ...(presto ? [] : [el('div', 'conti', el('span', '', t('ricerca.in_borsa', { n: ho })), el('span', '', t('ricerca.restano', { n: r?.restano ?? C.alGiorno })))]), b, ...(presto ? [] : [el('p', 'spiega', t('ricerca.restano_spiega', { n: C.alGiorno, max: C.massimo }))]));
    }
    pezzi.push(el('div', 'altre', ...RICERCHE.map((x, n) => { const k = el('div', 'altra' + (n < fatte ? ' si' : n === fatte ? ' ora' : ' poi'), iconaDi(x.id, 0, 64), el('span', '', n < fatte ? tr(x.bonus) : t('nome.livello', { n: x.livello }))); k.title = `${tr(x.nome)}: ${tr(voceCatalogo(x.id).nome)}, ${tr(x.bonus)}`; return k; })));
    nodo.replaceChildren(...pezzi);
  }
  disegna(); return { larga: 500, nodo, aggiorna(c) { if (c.has('borsa') || c.has('ricerche') || c.has('livello')) disegna(); } };
}

/** La finestra del Saggio: linguette sopra, sotto la pagina scelta. `libri` è quella dello scambio dei libri. Con il dato 'ricerche' si apre sulla seconda. */
export const conRicerche = (libri: Costruttore): Costruttore => (cx: Contesto, f: Finestre, dati?: string) => {
  stile(); const nodo = el('div', 'dal-saggio'); let quale = dati === 'ricerche' || dati === 'lacrime' ? dati : 'libri', dentro: Corpo = null!;
  function disegna() {
    const voce = (k: string, chiave: string) => { const b = el('button', (k === quale ? 'si' : '') + (k === 'ricerche' && pronta(cx) ? ' ha' : ''), t(chiave)); b.addEventListener('click', () => { if (k === quale) return; quale = k; apri(); }); return b; };
    nodo.replaceChildren(el('div', 'linguette', voce('libri', 'ricerca.finestra_libri'), voce('ricerche', 'ricerca.titolo'), voce('lacrime', 'lacrima.finestra')), dentro.nodo);
  }
  const apri = () => { f.nascondiScheda(); dentro = quale === 'libri' ? libri(cx, f) : quale === 'lacrime' ? lacrime(cx) : ricerche(cx); disegna(); };
  apri(); return { titolo: t('png.saggio'), larga: 500, nodo, aggiorna(c) { dentro.aggiorna?.(c); if (c.has('borsa') || c.has('ricerche')) disegna(); } };
};
