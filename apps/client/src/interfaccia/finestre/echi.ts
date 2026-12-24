// I Frammenti d'Eco dal Fabbro (docs/06.6). Il Fabbro ha due pagine: potenziare e i frammenti; questa mette le linguette sopra la forgia e disegna la seconda.
import type { Comando, Oggetto } from '@vaelora/protocol';
import { caselleEco, DATI, frammentoDi, frammentoDopo, INCRINATA, PER_FONDERE, prezzoEstrai, prezzoRipara, vietatoEco, voceCatalogo } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, classe, copia, el, num, perc, t, tr } from '../dom.ts';
import { iconaOggetto } from '../icone-oggetti.ts';
import { effettoOggetto, iconaDi, schedaOggetto } from '../oggetti-ui.ts';
import { pezzo } from './borsa.ts';
import type { Corpo, Costruttore, Finestre } from './telaio.ts';

const FOGLIO = `
.dal-fabbro>.linguette{margin-bottom:8u;padding:0}.tocco .dal-fabbro>.linguette{width:100%}@media(max-height:760px){.verticale .dal-fabbro .incudine{height:112u}}
.echi{display:grid;gap:9u}.echi .spiega{margin:0}.echi h4{margin:0;font:600 18u/1.15 Cinzel,serif;color:#f2d79a}
.echi .banco-e{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6u 14u;align-items:center;padding:10u 12u;border:1.5u solid #8a6a34;background:linear-gradient(#241a11e6,#130d08e6)}.echi .banco-e>.pezzo{width:64u;height:86u}
.echi .buchi{display:flex;gap:12u;margin-top:7u}.echi .buco{position:relative;width:52u;height:52u;padding:0;border:2u solid #6d5b3e;border-radius:50%;background:radial-gradient(#0a0806 45%,#241b12);box-shadow:inset 0 0 12u #000;display:grid;place-items:center}
.echi .buco canvas{width:42u;height:42u}.echi .buco.si{border-color:#ffc85a;box-shadow:0 0 12u #ffb43a99,inset 0 0 12u #000}.echi .buco.rotto{border-color:#a8463a;background:linear-gradient(62deg,#0000 47%,#d0705c 48%,#0000 51%),linear-gradient(118deg,#0000 40%,#a8463a 41%,#0000 43%),linear-gradient(8deg,#0000 55%,#8f3a30 56%,#0000 58%),#150a08}
.tocco .echi .buco{width:max(46px,52u);height:max(46px,52u)}
.echi .dice{min-height:22u;font-size:16.5u;line-height:1.25;color:#e8dcc0}.echi .dice.no{color:#ff9d86}.echi .dice.si{color:#a8e08a}
.echi .tuoi{display:grid;grid-template-columns:repeat(auto-fill,minmax(142u,1fr));gap:6u}.echi .tuo{display:grid;grid-template-columns:38u minmax(0,1fr);gap:0 7u;align-items:center;min-height:max(44px,46u);padding:3u 6u;text-align:left;color:#e8dcc0;border:1.5u solid #57482f;background:#120d09}
.vi:not(.tocco) .echi .tuo{min-height:46u}.echi .tuo canvas{width:38u;height:38u;grid-row:1/3}.echi .tuo b{font-weight:600;font-size:15u;line-height:1.1}.echi .tuo small{font-size:14.5u;color:#a8d8ff}.echi .tuo.si{border-color:#ffc85a;background:#33240f}.echi .tuo.spento{opacity:.45;filter:grayscale(.8)}
.echi .fondi{display:grid;grid-template-columns:38u minmax(0,1fr) auto;gap:8u;align-items:center;padding:5u 8u;border:1.5u solid #57482f;background:#120d09}.echi .fondi canvas{width:38u;height:38u}.echi .fondi span{font-size:16u;line-height:1.2;color:#e8dcc0}.echi .fondi small{display:block;font-size:14.5u;color:#bfb08f}
.echi .bt.grande{width:100%}.echi .spesa{display:flex;gap:6u;align-items:center;justify-content:center;font-weight:700;font-size:17u;color:#ffe2a0}.echi .spesa canvas{width:24u;height:24u}.echi .spesa.manca{color:#ff9d86}
.tocco:not(.verticale) .dal-fabbro{display:grid;grid-template-columns:104u minmax(0,1fr);gap:0 14u;align-items:start}.tocco:not(.verticale) .dal-fabbro>.linguette{display:grid;gap:7u;margin:0}.tocco:not(.verticale) .dal-fabbro>.linguette button{border:1.5u solid #57482f;border-radius:4u;height:max(46px,50u);line-height:1.1}
.tocco:not(.verticale) .echi{grid-template-columns:repeat(2,minmax(0,1fr));gap:7u 18u;align-items:start}.tocco:not(.verticale) .echi .parte{align-content:start}.echi .parte{display:grid;gap:9u;min-width:0}`;
const stile = () => { if (document.getElementById('stile-echi')) return; const s = document.createElement('style'); s.id = 'stile-echi'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };
const effetto = (id: string) => effettoOggetto(voceCatalogo(id));

function echi(cx: Contesto, f: Finestre): Corpo {
  const nodo = el('div', 'echi'); let uid: string | null = null, quale = 0, scelto = '', detto: { si: boolean; che: string } | null = null, lavora = false, vista = '';
  const miei = () => { const m = new Map<string, number>(); for (const o of cx.arch.stato?.borsa ?? []) if (o && !o.bloccato && frammentoDi(o.id)) m.set(o.id, (m.get(o.id) ?? 0) + o.quanti); return [...m].sort(([a], [b]) => (a < b ? -1 : 1)); };
  const chiedi = (c: Record<string, unknown>, dopo: (d: { riuscito?: boolean; id?: string }) => void) => { if (lavora) return; lavora = true; disegna(); cx.operazione((op) => ({ t: 'frammento', op, ...c }) as Comando, (e) => { lavora = false; if (e.ok) dopo((e.dati ?? {}) as { riuscito?: boolean }); disegna(); }); };
  const prezzo = (n: number, ho: number) => el('div', 'spesa' + (ho < n ? ' manca' : ''), copia(iconaOggetto('aurei', 1, 0, 32)), t('eco.aurei', { n: num(n) }));
  const tuo = (id: string, n: number, spento: string | null, tocca: () => void) => { const b = el('button', 'tuo' + (spento ? ' spento' : '') + (id === scelto ? ' si' : ''), iconaDi(id, 0, 64), el('b', '', `${tr(voceCatalogo(id).nome)}${n > 1 ? ' x' + n : ''}`), el('small', '', effetto(id))); b.addEventListener('click', () => (spento ? cx.avviso(t('motivo.' + spento), 'cattivo') : tocca())); return b; };
  function fusioni() {
    const righe = miei().filter(([id, n]) => n >= PER_FONDERE && frammentoDopo(id)).map(([id]) => { const d = frammentoDopo(id)!, b = bottone(t('eco.fondi'), () => chiedi({ azione: 'fondi', frammento: id }, () => { scelto = ''; cx.avviso(t('eco.fuso', { nome: tr(voceCatalogo(d).nome) }), 'buono'); }), 'medio'); b.disabled = lavora; return el('div', 'fondi', iconaDi(d, 0, 64), el('span', '', t('eco.tre', { da: tr(voceCatalogo(id).nome), a: tr(voceCatalogo(d).nome) }), el('small', '', effetto(d))), b); });
    return [el('h4', '', t('eco.fondere')), ...(righe.length ? righe : [el('p', 'spiega', t('eco.fondere_spiega'))])];
  }
  const firma = () => { const s = cx.arch.stato; return s ? s.aurei + '|' + s.borsa.map((k) => (k ? `${k.uid},${k.quanti},${k.echi?.join('.') ?? ''},${k.bloccato ? 1 : 0}` : '')).join(';') : ''; };
  function disegna() {
    const s = cx.arch.stato; if (!s) return; vista = firma(); const casella = s.borsa.findIndex((k) => !!k && k.uid === uid), o = s.borsa[casella] as Oggetto | undefined, ho = miei();
    if (!o) {
      const pezzi = s.borsa.filter((k): k is Oggetto => !!k && caselleEco(k).length > 0);
      nodo.replaceChildren(el('div', 'parte', el('p', 'spiega', t(pezzi.length ? 'eco.spiega' : 'eco.niente')), el('div', 'scelte', ...pezzi.slice(0, 12).map((k) => { const n = pezzo(k); f.suggerisci(n, () => schedaOggetto(k, s)); n.addEventListener('click', () => { f.nascondiScheda(); uid = k.uid; const c = caselleEco(k), v = c.indexOf(''); quale = v < 0 ? 0 : v; detto = null; disegna(); }); return n; }))), el('div', 'parte', ...fusioni())); return;
    }
    const caselle = caselleEco(o), dentro = caselle[quale] ?? '', p = pezzo(o); f.suggerisci(p, () => schedaOggetto(o, s));
    const buchi = el('div', 'buchi', ...caselle.map((k, i) => { const fr = frammentoDi(k), b = el('button', 'buco' + (i === quale ? ' si' : '') + (k === INCRINATA ? ' rotto' : ''), fr ? iconaDi(k, 0, 64) : null); b.title = fr ? effetto(k) : t(k ? 'eco.incrinata' : 'eco.vuota'); b.addEventListener('click', () => { quale = i; scelto = ''; detto = null; disegna(); }); return b; }));
    const parte1 = el('div', 'parte', el('div', 'banco-e', p, el('div', '', el('h4', '', tr(voceCatalogo(o.id).nome) + (o.piu ? ' +' + o.piu : '')), buchi)), el('div', 'dice' + (detto ? (detto.si ? ' si' : ' no') : dentro === INCRINATA ? ' no' : ''), detto ? detto.che : dentro === INCRINATA ? t('eco.incrinata') : dentro ? `${tr(voceCatalogo(dentro).nome)}: ${effetto(dentro)}` : t('eco.vuota')));
    const parte2 = el('div', 'parte'), dati = { casella, quale };
    if (dentro === INCRINATA) { const n = prezzoRipara(o), b = bottone(t('eco.ripara'), () => chiedi({ azione: 'ripara', ...dati }, () => { detto = { si: true, che: t('eco.riparata') }; }), 'forte grande'); b.disabled = lavora || s.aurei < n; parte2.append(prezzo(n, s.aurei), b); }
    else if (dentro) { const n = prezzoEstrai(o); if (n !== null) { const b = bottone(t('eco.togli'), () => chiedi({ azione: 'togli', ...dati }, () => { detto = { si: true, che: t('eco.tolto') }; }), 'forte grande'); b.disabled = lavora || s.aurei < n; parte2.append(prezzo(n, s.aurei), b); } }
    else {
      if (scelto && !ho.some(([id]) => id === scelto)) scelto = '';
      const adatti = ho.map(([id, n]) => ({ id, n, no: vietatoEco(o, quale, id) })).sort((a, b) => +!!a.no - +!!b.no);
      parte2.append(adatti.length ? el('div', 'tuoi', ...adatti.map((x) => tuo(x.id, x.n, x.no, () => { scelto = x.id === scelto ? '' : x.id; detto = null; disegna(); }))) : el('p', 'spiega', t('eco.nessuno')));
      if (adatti.length) {
        const id = scelto, b = bottone(t(id ? 'eco.metti' : 'eco.scegli', { p: perc(DATI.frammenti.riuscitaInserimento) }), () => chiedi({ azione: 'metti', ...dati, frammento: id }, (e) => { scelto = ''; detto = { si: !!e.riuscito, che: t(e.riuscito ? 'eco.riuscito' : 'eco.fallito', { nome: tr(voceCatalogo(id).nome) }) }; }), 'forte grande');
        b.disabled = lavora || !id; parte2.append(b, el('p', 'spiega', t('eco.se_fallisce')));
      }
    }
    parte2.append(bottone(t('fabbro.altro'), () => { uid = null; scelto = ''; detto = null; f.nascondiScheda(); disegna(); }, 'grande')); classe(nodo, 'lavora', lavora); nodo.replaceChildren(parte1, parte2);
  }
  disegna(); return { larga: 460, nodo, aggiorna(c) { if (!lavora && (c.has('borsa') || c.has('aurei')) && firma() !== vista) disegna(); } };
}

/** La finestra del Fabbro con le linguette. Con il dato 'echi' si apre sui frammenti, altrimenti il dato va alla forgia (il pezzo da metterci). */
export const conEchi = (forgia: Costruttore): Costruttore => (cx: Contesto, f: Finestre, dati?: string) => {
  stile(); const nodo = el('div', 'dal-fabbro'); let quale = dati === 'echi' ? 'echi' : 'forgia', dentro: Corpo = null!;
  const voce = (k: string, chiave: string) => { const b = el('button', k === quale ? 'si' : '', t(chiave)); b.addEventListener('click', () => { if (k !== quale) { dentro.chiusa?.(); quale = k; apri(); } }); return b; };
  const apri = () => { f.nascondiScheda(); dentro = quale === 'echi' ? echi(cx, f) : forgia(cx, f, dati === 'echi' ? undefined : dati); nodo.replaceChildren(el('div', 'linguette', voce('forgia', 'eco.forgia'), voce('echi', 'eco.titolo')), dentro.nodo); };
  apri(); return { larga: 460, nodo, aggiorna(c) { dentro.aggiorna?.(c); }, ogni() { dentro.ogni?.(); }, chiusa() { dentro.chiusa?.(); } };
};
