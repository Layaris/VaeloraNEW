// LE COSE BELLE CHE SI PAGANO IN AUREI (docs/41, decise il 30/12/2026): le tinture dalla Mercante di Stoffe e i titoli dall'Araldo. Nessuna dà forza. Prezzi e colori vengono da dati/tinture.json e dati/villaggio.json: qui si guarda e si chiede, il server decide.
import type { Comando, StatoGiocatore } from '@vaelora/protocol';
import { costoTintura, TINTURE, tinturaDi, TITOLI_IN_VENDITA, VILLAGGIO, voceCatalogo } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, classe, copia, el, num, t, tr } from '../dom.ts';
import { iconaOggetto, simbolo } from '../icone-oggetti.ts';
import { misure } from '../misure.ts';
import { iconaDi, nomeOggetto } from '../oggetti-ui.ts';
import { mischia, tela } from '../pennello.ts';
import { ritrattoPersona } from '../ritratti-persone.ts';
import { figura } from './personaggio.ts';
import type { Corpo, Costruttore, Finestre } from './telaio.ts';

const FOGLIO = `
.tinte{display:grid;grid-template-columns:168u minmax(0,1fr);gap:9u 14u;margin-top:9u}.tinte .prova-t{position:relative;grid-row:1/3;height:auto;min-height:300u;border:1.5u solid #6d5b3e;outline:1.5u solid #000;overflow:hidden;background:radial-gradient(#3a2c20,#0c0907)}.tinte .prova-t .ic{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.tinte .prova-t::after{content:'';position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 20u #000c}
.tinte .campioni{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5u;align-content:start}.vi .campione{display:grid;grid-template-columns:38u minmax(0,1fr);gap:0 8u;align-items:center;min-height:46u;padding:3u 6u 3u 3u;text-align:left;color:#f2e6cb;background:linear-gradient(#2c231a,#15100c);border:1.5u solid #57482f;cursor:pointer}.campione canvas{grid-row:1/3;width:38u;height:38u;display:block;border:1u solid #0008}.campione b{align-self:end;font:600 14.5u/1.05 Cinzel,serif}.campione small{align-self:start;font-size:14u;color:#ffdf8a;font-variant-numeric:lining-nums}.campione small.no{color:var(--giu)}.campione small.su{color:var(--su)}.campione.si{border-color:#ffcf5a;outline:1.5u solid #ffcf5a;background:linear-gradient(#5b4522,#2a1f12)}
.tinte .dettagli{display:grid;gap:7u;align-content:end}.tinte .dettagli h4{margin:0;font:600 17u Cinzel,serif;color:#f2d79a}.tinte .dettagli .costo{font-size:15.5u}.tinte .dettagli .costo small{min-width:84u}.tinte .dettagli .spiega{margin:0;font-size:15.5u}.tinte>.nota-t{grid-column:1/3;margin:0;font-size:15.5u}.tinte .vuoto-t{grid-column:1/3;padding:40u 20u;text-align:center;color:#cdbf9f;font-size:18u}
.tocco .vi .campione,.vi.tocco .campione{min-height:max(46u,44px)}.tocco:not(.verticale) .tinte{grid-template-columns:150u minmax(0,1.15fr) minmax(0,1fr);grid-column:1/3;margin-top:5u}.tocco:not(.verticale) .tinte .prova-t{grid-row:1/2;min-height:236u}.tocco:not(.verticale) .tinte .dettagli{align-content:start}.tocco:not(.verticale) .tinte>:is(.nota-t,.vuoto-t){grid-column:1/4}.verticale .tinte{grid-template-columns:minmax(0,.72fr) minmax(0,1fr)}.verticale .tinte .campioni{grid-template-columns:minmax(0,1fr)}.verticale .tinte .prova-t{grid-row:1/2}.verticale .tinte .dettagli{grid-column:1/3}
.titoli-a{display:grid;gap:9u}.titoli-a .dice{display:grid;grid-template-columns:78u minmax(0,1fr);gap:14u;align-items:center}.titoli-a .dice canvas{width:78u;height:78u;display:block;border-radius:50%}.titoli-a .dice p{margin:0;font-size:18u;line-height:1.3;color:#f6ecd4}.titoli-a .riga-a{display:flex;align-items:center;justify-content:space-between;gap:12u}
.vendita{display:grid;gap:6u;grid-template-columns:repeat(2,minmax(0,1fr))}.titolo-a{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4u 10u;padding:8u 10u 9u;border:1.5u solid #57482f;background:linear-gradient(#2c231a,#15100c);align-items:center}.titolo-a.mio{border-color:#b08f55}.titolo-a>b{grid-column:1/3;font:600 17.5u/1.1 Cinzel,serif;color:#ffe2a0;display:flex;align-items:center;gap:7u}.vi .titolo-a>b .ic{width:18u;height:18u;flex:none}.titolo-a .cose-a{display:grid;gap:2u;font-size:15.5u;font-variant-numeric:lining-nums}.titolo-a .cose-a span{display:flex;align-items:center;gap:4u;color:#e9dcc0;font-weight:700}.titolo-a .cose-a span.no{color:var(--giu)}.titolo-a .cose-a .aur{color:#ffdf8a}.titolo-a .cose-a .ic{width:20u;height:22u;object-fit:contain}.titolo-a .bt{min-width:104u}
.titoli-a .altri-a{display:flex;flex-wrap:wrap;gap:7u}.titoli-a .altri-a .bt{min-height:34u;font-size:15.5u!important}.tocco .titoli-a .bt{min-height:44px}.verticale .vendita{grid-template-columns:minmax(0,1fr)}.tocco:not(.verticale) .titoli-a .dice{grid-template-columns:54u minmax(0,1fr)}.tocco:not(.verticale) .titoli-a .dice canvas{width:54u;height:54u}.tocco:not(.verticale) .titoli-a .dice p{font-size:16.5u;line-height:1.2}`;
const stile = () => { if (document.getElementById('stile-belle')) return; const s = document.createElement('style'); s.id = 'stile-belle'; s.textContent = misure(FOGLIO); document.head.append(s); };
/** quanti ne ho da spendere: le pile col lucchetto non contano, come sul server */ const ho = (s: StatoGiocatore, id: string) => s.borsa.reduce((n, o) => n + (o && o.id === id && !o.bloccato ? o.quanti : 0), 0);
const portafogli = (s: StatoGiocatore) => el('div', 'soldi', copia(iconaOggetto('aurei', 1, 0, 40)), el('b', '', num(s.aurei)));

/** una pezza di stoffa di quel colore, con tre pieghe e l'orlo cucito */
function pezza(colore: string) {
  const [q, x] = tela(76, 76), g = x.createLinearGradient(0, 0, 76, 12), scuro = mischia(colore, '#000000', 0.5), chiaro = mischia(colore, '#fff2d8', 0.28); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, i % 2 ? chiaro : i ? mischia(scuro, colore, 0.45) : scuro); x.fillStyle = g; x.fillRect(0, 0, 76, 76);
  x.globalAlpha = 0.16; x.strokeStyle = '#000'; x.lineWidth = 1; for (let i = 0; i < 76; i += 3) { x.beginPath(); x.moveTo(0, i + 0.5); x.lineTo(76, i + 0.5); x.stroke(); } x.globalAlpha = 0.75; x.strokeStyle = '#e8c98a'; x.lineWidth = 1.6; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(0, 69); x.lineTo(76, 69); x.stroke(); return q;
}

/** la linguetta «Tinture» della Mercante di Stoffe: la figura vera col colore addosso, prima di pagare */
export function tinture(cx: Contesto, f: Finestre): Corpo {
  stile(); const nodo = el('div', 'tinte'), quadro = el('div', 'prova-t'), pezze = new Map(TINTURE.map((q) => [q.id, pezza(q.colore)])); let scelta: string | null = null, viva: ReturnType<NonNullable<Contesto['figura']>> = undefined, montata = false;
  const armatura = () => cx.arch.stato?.indossato.armatura, prova = () => { if (typeof viva === 'function') viva.tinge?.(scelta ?? armatura()?.tinta); };
  const paga = (id: string | null, detto: string) => cx.operazione((op) => ({ t: 'tingi', op, id }) as Comando, (e) => { if (e.ok) { cx.avviso(detto, 'buono'); scelta = null; } if (nodo.isConnected) { disegna(); prova(); } });
  function disegna() {
    const s = cx.arch.stato, o = armatura(); if (!s) return; if (!o || !costoTintura(o, TINTURE[0]!)) return nodo.replaceChildren(el('p', 'vuoto-t', t(o ? 'motivo.non_si_tinge' : 'tinte.nuda'))); if (!montata) { montata = true; viva = cx.figura?.(quadro, s); if (!viva) quadro.replaceChildren(figura(s)); }
    const nome = nomeOggetto(o), ora = tinturaDi(o.tinta), q = tinturaDi(scelta), costo = q && costoTintura(o, q), dettagli = el('div', 'dettagli');
    const campioni = el('div', 'campioni', ...TINTURE.map((c) => { const addosso = o.tinta === c.id, b = el('button', 'campione' + (c.id === scelta || (!scelta && addosso) ? ' si' : ''), pezze.get(c.id)!, el('b', '', tr(c.nome)), el('small', addosso ? 'su' : s.aurei < c.aurei ? 'no' : '', addosso ? t('tinte.addosso') : num(c.aurei))); b.ariaPressed = String(c.id === scelta); b.addEventListener('click', () => { scelta = c.id === scelta || addosso ? null : c.id; disegna(); prova(); }); return b; }));
    if (q && costo) {
      let basta = true; const costi = el('div', 'costi'), voce = (ic: HTMLElement, che: string, n: number, serve: number) => { const ok = n >= serve; basta &&= ok; costi.append(el('div', 'costo' + (ok ? '' : ' manca'), ic, el('span', '', che), el('b', '', num(serve)), el('small', '', t('fabbro.ne_hai', { n: num(n) })))); };
      voce(copia(iconaOggetto('aurei', 1, 0, 48)), t('aurei_nome'), s.aurei, costo.aurei); for (const m of costo.materiali) voce(iconaDi(m.id, 0, 48), tr(voceCatalogo(m.id).nome), ho(s, m.id), m.quanti);
      const b = bottone(t(basta ? 'tinte.tingi' : s.aurei < costo.aurei ? 'fabbro.pochi_aurei' : 'motivo.materiali'), () => f.chiedi(t('tinte.chiedi', { pezzo: nome, colore: tr(q.nome), n: num(costo.aurei) }), t('tinte.tingi'), () => paga(q.id, t('tinte.fatta', { pezzo: nome, colore: tr(q.nome) }))), 'forte grande'); b.disabled = !basta; dettagli.append(el('h4', '', tr(q.nome)), costi, b);
    } else { dettagli.append(el('h4', '', nome), el('p', 'spiega', ora ? t('tinte.adesso', { colore: tr(ora.nome) }) : t('tinte.scegli'))); if (ora) dettagli.append(bottone(t('tinte.togli'), () => f.chiedi(t('tinte.togli_chiedi', { pezzo: nome }), t('tinte.togli'), () => paga(null, t('tinte.tolta', { pezzo: nome }))), 'grande')); }
    nodo.replaceChildren(quadro, campioni, dettagli, el('p', 'spiega nota-t', t('tinte.nota')));
  }
  disegna(); return { larga: 480, nodo, aggiorna(c) { if (c.has('borsa') || c.has('aurei') || c.has('indossato')) disegna(); }, chiusa() { if (typeof viva === 'function') viva(); viva = undefined; montata = false; } };
}

/** l'Araldo: le Compagnie da una parte, i titoli dall'altra. Un titolo è solo la scritta sopra il nome */
export const araldo: Costruttore = (cx, f) => {
  stile(); const nodo = el('div', 'titoli-a'), T = VILLAGGIO.titoli;
  const porta = (id: string | null) => cx.operazione((op) => ({ t: 'titolo', op, id }) as Comando);
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const miei = s.titoli ?? [], ora = s.titolo ?? null, presto = s.livello < T.dalLivello, altri = miei.filter((k) => !TITOLI_IN_VENDITA.some((v) => v.id === k));
    const righe = TITOLI_IN_VENDITA.map((v) => {
      const mio = miei.includes(v.id), nome = t('titolo.' + v.id), pochi = s.aurei < v.aurei, manca = v.cose.some((c) => ho(s, c.id) < c.quanti), testa = el('b', '', mio && copia(simbolo('fatto', 24)), nome);
      if (mio) return el('div', 'titolo-a mio', testa, el('div', 'cose-a', el('span', '', t(ora === v.id ? 'titoli.lo_porti' : 'titoli.tuo'))), bottone(t(ora === v.id ? 'titoli.togli' : 'titoli.porta'), () => porta(ora === v.id ? null : v.id), ora === v.id ? '' : 'forte'));
      const cose = el('div', 'cose-a', el('span', 'aur' + (pochi ? ' no' : ''), copia(iconaOggetto('aurei', 1, 0, 40)), num(v.aurei)), ...v.cose.map((c) => el('span', ho(s, c.id) < c.quanti ? 'no' : '', iconaDi(c.id, 0, 48), `${tr(voceCatalogo(c.id).nome)} ${num(Math.min(ho(s, c.id), c.quanti))}/${num(c.quanti)}`)));
      const b = bottone(t('negozio.compra'), () => f.chiedi(t('titoli.chiedi', { nome, n: num(v.aurei), cose: v.cose.map((c) => `${tr(voceCatalogo(c.id).nome)} x${num(c.quanti)}`).join(', ') }), t('negozio.compra'), () => cx.operazione((op) => ({ t: 'villaggio', op, fai: 'titolo', luogo: v.id }) as Comando, (e) => { if (e.ok) cx.avviso(t('titoli.gridato', { nome }), 'buono'); })), 'forte'); b.disabled = presto || pochi || manca; if (!presto && (pochi || manca)) b.title = t(pochi ? 'motivo.aurei' : 'motivo.materiali');
      return el('div', 'titolo-a', testa, cose, b);
    });
    nodo.replaceChildren(el('div', 'dice', copia(ritrattoPersona('araldo')), el('p', '', t('titoli.spiega'))), el('div', 'riga-a', bottone(t('storia.vai_a.araldo'), () => { cx.chiudi('araldo'); cx.apri('compagnia'); }), portafogli(s)), ...(presto ? [el('p', 'spiega', t('titoli.dal', { n: T.dalLivello }))] : []), el('div', 'vendita', ...righe),
      ...(altri.length ? [el('div', 'capo', el('span', '', t('titoli.guadagnati'))), el('div', 'altri-a', ...altri.map((k) => { const b = bottone(t('titolo.' + k), () => porta(ora === k ? null : k), ora === k ? 'forte' : ''); classe(b, 'si', ora === k); b.ariaPressed = String(ora === k); return b; }))] : []));
  }
  disegna(); return { titolo: t('png.araldo'), larga: 720, nodo, aggiorna(c) { if (c.has('aurei') || c.has('borsa') || c.has('titoli') || c.has('titolo') || c.has('livello')) disegna(); } };
};
