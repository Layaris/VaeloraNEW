// Bancarelle (docs/13.2): la mia, che si prepara e resta aperta 24 ore, e quella di un altro, da guardare per comprare.
// Finché non si preme "Apri" la roba resta in borsa: quello che si prepara è solo un elenco qui.
import type { Comando, Evento, Oggetto, StatoBancarella, Vendita } from '@vaelora/protocol';
import { DATI, inSpiazzo, spiazzi, voceCatalogo } from '@vaelora/shared';
import type { Contesto, Esito } from '../contesto.ts';
import { bottone, classe, copia, decimali, el, haTesto, num, t } from '../dom.ts';
import { iconaOggetto } from '../icone-oggetti.ts';
import { coloreRarita, iconaDi, nomeOggetto, schedaOggetto } from '../oggetti-ui.ts';
import { pezzo } from './borsa.ts';
import type { Corpo, Costruttore, Finestre } from './telaio.ts';
import { misure } from '../misure.ts';

const B = DATI.commercio.bancarella, AMPLIA = DATI.commercio.ampliamento, QUOTA = DATI.commercio.tassa.quota, LETTERE = 32;
/** millisecondi: tanto basta premere un pezzo per leggere la sua scheda con il dito */ const TIENI = 350;
type C = Omit<Extract<Comando, { t: 'bancarella' }>, 't' | 'op'>;
const FOGLIO = `
.bn{display:grid;gap:9u}.bn .capo-bn{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8u 12u;align-items:center}.vi .bn input,.vi .bn-chiede input{height:38u;min-width:0;width:100%;box-sizing:border-box;padding:0 10u;font:700 17u 'Alegreya Sans',sans-serif;color:#ffe2a0;background:#17110c;border:1.5u solid #6e5a38;pointer-events:auto;user-select:text;-webkit-user-select:text}
.spiazzo-bn{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10u;align-items:center;padding:7u 10u;border:1.5u solid #8a6a34;background:#2a1c0cb0}.vi .spiazzo-bn .spiega{margin:0;color:#ffd98e}
.bn .colori{display:flex;gap:5u}.vi .bn .colori button{width:30u;height:30u;border:2u solid #57482f;outline:1.5u solid #000}.vi .bn .colori .si{border-color:#ffe2a0;box-shadow:0 0 9u #ffcf7a}
.bn .lista{display:grid;align-content:start;max-height:300u;overflow-y:auto;scrollbar-width:thin;scrollbar-color:#8a7450 #0000;touch-action:pan-y;border:1.5u solid #57482f;background:#0c0907a0;min-height:64u}
.bn .riga-v{display:grid;grid-template-columns:44u minmax(0,1fr) auto auto;align-items:center;gap:2u 10u;padding:5u 8u;border-bottom:1u solid #3a2f20}.riga-v .mini-v{width:44u;height:52u;background:#0c0907;border:1.5u solid #6d5b3e;padding:2u;cursor:pointer}.riga-v .mini-v canvas{width:100%;height:100%;object-fit:contain}.riga-v .nome-v{font-weight:700;font-size:16.5u;line-height:1.12;overflow-wrap:anywhere}.riga-v small{display:block;font-weight:500;font-size:14.5u;color:#cdbf9f}
.riga-v .costo{display:flex;align-items:center;gap:5u;font-weight:700;font-size:16.5u;color:#ffdf8a;font-variant-numeric:lining-nums;white-space:nowrap}.riga-v .costo .ic{width:20u;height:20u}.riga-v .costo.caro{color:var(--giu)}.riga-v .perche-v{width:132u;box-sizing:border-box;padding:4u 6px;font-size:16u;line-height:1.12;text-align:center;color:#ffab97;border:1.5u dashed #7d3f34}.riga-v .fai-v{display:flex;gap:5u}.riga-v .bt{white-space:nowrap}
.bn .mie{display:grid;grid-template-columns:repeat(auto-fill,minmax(50u,1fr));grid-auto-rows:66u;gap:3u;max-height:146u;overflow:auto;padding:4u;background:#0a0705;border:1.5u solid #57482f;touch-action:pan-y}.bn .prepara .mie{max-height:215u}.bn .mie .pezzo{height:66u;margin:0;cursor:pointer;touch-action:pan-y}
.bn .spiega{margin:0}.bn .conti-v{display:flex;justify-content:space-between;gap:12u;font-size:16u;color:#e8dcc0}.bn .conti-v b{color:#f2d79a}.bn .fondo-v{display:flex;gap:10u;align-items:center}.bn .fondo-v .bt{flex:1}.bn .vendite{display:grid;gap:2u;font-size:15.5u}.bn .vendite div{display:flex;justify-content:space-between;gap:10u}.bn .vendite b{color:#ffdf8a}
.bn-chiede{display:grid;gap:9u;width:100%}.bn-chiede label{display:grid;grid-template-columns:1fr 170u;gap:10u;align-items:center;text-align:left;font-size:17u}.bn-chiede .netto{color:#9fe08a;font-weight:700;margin:0}
.meta-bn{display:grid;gap:9u;align-content:start;min-width:0}.meta-bn>div{min-width:0}.cartello-bn,.tenda-bn{display:grid;gap:3u}.tenda-bn small{color:#cdbf9f;font-size:14.5u}.pc .bn .capo-bn:has(.tenda-bn){align-items:end}.vi .bn input.no{border-color:#e0604a}.sbaglio{color:#ffb09a;font-size:15u}.sbaglio:empty{display:none}.testa-q{display:flex;align-items:center;justify-content:center;gap:12u;font-size:19u}.mini-q{width:48u;height:58u;padding:2u;background:#0c0907;border:1.5u solid var(--rar)}.mini-q canvas{width:100%;height:100%;object-fit:contain}
.tocco .f-bancarella .corpo{overflow:hidden}.tocco .bn.mia{height:100%;box-sizing:border-box;grid-template-rows:auto minmax(0,1fr) auto;align-content:stretch}.verticale .meta-bn{overflow-y:auto;touch-action:pan-y;scrollbar-width:none}.tocco:not(.verticale) .meta-bn{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);align-content:stretch;gap:8u 16u;min-height:0}.tocco:not(.verticale) .meta-bn>div{overflow-y:auto;touch-action:pan-y;scrollbar-width:none;min-height:0}.tocco:not(.verticale) .tenda-bn{grid-template-columns:auto auto;align-items:center;gap:10u}.tocco:not(.verticale) .bn.mia{gap:6u}
.tocco .bn .lista,.tocco .bn .mie,.tocco .bn .prepara .mie{max-height:none}.tocco .bn .mie{grid-auto-rows:max-content}.tocco .bn .mie .pezzo{height:auto;aspect-ratio:3/4}.tocco .bn .mie{grid-template-columns:repeat(auto-fill,minmax(max(44px,48u),1fr))}.tocco .bn input,.tocco .bn-chiede input{height:max(44px,40u)!important;font-size:max(16px,17u)!important}.tocco .bn .colori button{width:max(44px,40u)!important;height:max(44px,40u)!important}.tocco .bn .bt,.tocco .riga-v .mini-v{min-height:44px;min-width:44px}
.verticale .bn .capo-bn{grid-template-columns:minmax(0,1fr)}.verticale .bn .colori{justify-content:space-between}.tocco .bn .riga-v{grid-template-columns:44px minmax(0,1fr) auto}.tocco .bn .riga-v .costo{grid-area:2/2}.tocco .bn .riga-v .mini-v,.tocco .bn .riga-v .fai-v{grid-row:1/3}.tocco .bn .riga-v .fai-v{grid-column:3}`;
const stile = () => { if (document.getElementById('stile-bancarella')) return; const s = document.createElement('style'); s.id = 'stile-bancarella'; s.textContent = misure(FOGLIO); document.head.append(s); };
const adesso = () => Date.now() / 1000, soldi = () => copia(iconaOggetto('aurei', 1, 0, 40));
/** Zanna di Lupo x20, Spada +4: il numero non va mai a capo da solo */ export const conQuanti = (o: Pick<Oggetto, 'id' | 'piu' | 'quanti'>) => (nomeOggetto(o) + (o.quanti > 1 ? ' x' + num(o.quanti) : '')).replace(/ (\+\d+|x[\d.,]+)$/, '\u00a0$1');
const netto = (prezzo: number) => prezzo - Math.ceil(prezzo * QUOTA), cifra = (s: string) => Number(s.replace(/\D/g, '')) || 0;
const chiedi = (cx: Contesto, c: C, f?: (e: Esito) => void) => cx.operazione((op) => ({ t: 'bancarella', op, ...c }), f);
/** qui si può aprire, o ce n'è già una mia: il pulsante nella borsa si vede solo allora */
export const ceBancarella = (cx: Contesto) => B.dove.some((d) => d.mappa === cx.arch.mappa) || !!cx.arch.stato?.bancarella?.merce.length || !!cx.arch.stato?.bancarella?.finoA;

function riga(cx: Contesto, f: Finestre, v: Vendita, caro: boolean, ...fai: HTMLElement[]) {
  const o = v.oggetto, mini = el('div', 'mini-v', iconaDi(o.id, o.piu, 64)), nome = el('div', 'nome-v', conQuanti(o), el('small', '', t('nome.livello', { n: voceCatalogo(o.id).livello }) + (o.quanti > 1 ? ' · ' + t(v.prezzo % o.quanti ? 'bancarella.uno_circa' : 'bancarella.uno_costa', { n: num(Math.max(1, Math.round(v.prezzo / o.quanti))) }) : ''))); nome.style.color = coloreRarita(o);
  const scheda = () => schedaOggetto(o, cx.arch.stato, { prezzo: t('negozio.costa', { n: num(v.prezzo) }) }); f.suggerisci(mini, scheda); if (cx.tocco) mini.addEventListener('click', () => f.mostraScheda(scheda(), mini.getBoundingClientRect(), true)); return el('div', 'riga-v', mini, nome, el('div', 'costo' + (caro ? ' caro' : ''), soldi(), num(v.prezzo)), el('div', 'fai-v', ...fai));
}
/** quanti e a quanto: il prezzo è per tutto il mucchio, e si legge subito quanto ne arriva davvero */
function quanto(f: Finestre, o: Oggetto, prima: { quanti: number; prezzo: number } | null, soloPrezzo: boolean, fatto: (quanti: number, prezzo: number) => void) {
  const q = el('input'), p = el('input'), dice = el('p', 'netto'); Object.assign(q, { type: 'text', inputMode: 'numeric', value: String(prima?.quanti ?? o.quanti) }); Object.assign(p, { type: 'text', inputMode: 'numeric', value: prima ? num(prima.prezzo) : '', maxLength: 13 });
  const conto = () => { const n = cifra(p.value), bello = n ? num(n) : ''; if (p.value !== bello) p.value = bello; /* i punti delle migliaia si mettono da soli */ dice.textContent = n ? t('bancarella.ne_ricevi', { n: num(netto(n)) }) : ' '; }; p.addEventListener('input', conto); conto();
  const ok = () => { const n = cifra(p.value); if (n < 1) return p.focus(); via(); fatto(Math.max(1, Math.min(o.quanti, cifra(q.value) || 1)), n); }; for (const c of [q, p]) c.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ok(); else if (e.key === 'Escape') via(); });
  const titolo = el('div', 'testa-q', el('div', 'mini-q', iconaDi(o.id, o.piu, 64)), el('b', '', nomeOggetto(o))); titolo.style.color = coloreRarita(o); titolo.style.setProperty('--rar', coloreRarita(o));
  const via = f.domanda(titolo, el('div', 'bn-chiede', o.quanti > 1 && !soloPrezzo ? el('label', '', t('bancarella.quanti', { n: o.quanti }), q) : null, el('label', '', t('bancarella.prezzo'), p), dice), el('div', 'due', bottone(t('no'), () => via()), bottone(t(prima ? 'bancarella.cambia' : 'bancarella.metti'), ok, 'forte'))); p.focus();
}

/** m: due banchi non si montano più vicini di così (packages/sim, SPAZIO), con un poco di margine */ const LARGO = 3.6;
/** il punto libero più vicino a me dentro uno spiazzo: ci si va col pulsante, senza cercarlo a mano */
function postoLibero(cx: Contesto): { x: number; z: number } | null {
  const io = cx.arch.enti.get(cx.arch.io); if (!io) return null; const png = [...cx.arch.enti.values()].filter((e) => e.e.tipo === 'png'); let m: { x: number; z: number } | null = null, d0 = Infinity;
  for (const p of spiazzi(cx.arch.mappa)) for (let r = 0; r <= p.raggio - 1; r += 1.5) for (let k = 0; k < (r ? 12 : 1); k++) {
    const x = p.x + Math.cos((k * Math.PI) / 6) * r, z = p.z + Math.sin((k * Math.PI) / 6) * r, d = Math.hypot(x - io.x, z - io.z); if (d < d0 && !png.some((e) => Math.hypot(e.x - x, e.z - z) < LARGO)) { d0 = d; m = { x, z }; }
  }
  return m;
}
/** quello che si sta preparando resta anche se si chiude la finestra per andare allo spiazzo */ let bozza: { uid: string; quanti: number; prezzo: number }[] = [], cartello = '';
/** La mia bancarella */
export const bancarella: Costruttore = (cx, f): Corpo => {
  stile(); const nodo = el('div', 'bn mia'); let colore = cx.arch.stato?.bancarella?.colore ?? 0, minuto = 0; const scritta = el('input'), sbaglio = el('small', 'sbaglio'); scritta.maxLength = LETTERE; scritta.placeholder = t('bancarella.cartello'); scritta.value = cartello || (cx.arch.stato?.bancarella?.scritta ?? '');
  const fuori = () => { const io = cx.arch.enti.get(cx.arch.io); return !!io && !inSpiazzo(cx.arch.mappa, io); }; let eraFuori = fuori();
  scritta.addEventListener('input', () => { cartello = scritta.value; if (scritta.value.trim()) { classe(scritta, 'no', false); sbaglio.textContent = ''; } });
  scritta.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') scritta.blur(); });
  /** i pezzi della borsa che si possono ancora mettere in vendita */
  function mie(tocca: (o: Oggetto) => void, messi: Set<string>) {
    return el('div', 'mie scorre', ...cx.arch.stato!.borsa.flatMap((o) => {
      if (!o || messi.has(o.uid)) return []; const k = pezzo(o), scheda = () => schedaOggetto(o, cx.arch.stato); k.title = nomeOggetto(o); f.suggerisci(k, scheda); let tenuto = false, orologio = 0; if (o.bloccato) k.classList.add('spento');
      if (cx.tocco) { k.addEventListener('pointerdown', () => { tenuto = false; orologio = window.setTimeout(() => { tenuto = true; f.mostraScheda(scheda(), k.getBoundingClientRect(), true); }, TIENI); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) k.addEventListener(e, () => clearTimeout(orologio)); }
      k.addEventListener('click', () => { if (tenuto) return; f.nascondiScheda(); if (o.bloccato) return cx.avviso(t('motivo.bloccato'), 'cattivo'); tocca(o); }); return [k];
    }));
  }
  const casella = (uid: string) => cx.arch.stato!.borsa.findIndex((o) => o?.uid === uid), togli = (fai: () => void) => { return bottone(t('bancarella.togli'), fai, 'piccolo'); };
  function prepara() {
    const borsa = cx.arch.stato!.borsa, posti = cx.arch.stato!.bancarella?.posti ?? B.oggetti; bozza = bozza.filter((v) => borsa.some((o) => o?.uid === v.uid && !o.bloccato && o.quanti >= v.quanti));
    const colori = el('div', 'colori', ...B.colori.map((c, i) => { const b = el('button', i === colore ? 'si' : ''); b.style.background = `repeating-linear-gradient(90deg,${c} 0 34%,#efe4cc 34% 50%)`; b.ariaLabel = t('bancarella.colore', { n: i + 1 }); b.addEventListener('click', () => { colore = i; disegna(); }); return b; }));
    const righe = bozza.map((v) => { const o = borsa.find((x) => x?.uid === v.uid)!, vero = { ...o, quanti: v.quanti }; return riga(cx, f, { oggetto: vero, prezzo: v.prezzo }, false, bottone(t('bancarella.prezzo_corto'), () => quanto(f, o, v, false, (quanti, prezzo) => { v.quanti = quanti; v.prezzo = prezzo; disegna(); }), 'piccolo'), togli(() => { bozza = bozza.filter((x) => x !== v); disegna(); })); });
    const apri = bottone(t('bancarella.apri', { n: B.ore }), () => { if (!scritta.value.trim()) { classe(scritta, 'no', true); sbaglio.textContent = t('bancarella.scritta_vuota'); return scritta.focus(); } chiedi(cx, { azione: 'apri', scritta: scritta.value.trim(), banco: 0, colore, merce: bozza.map((v) => ({ casella: casella(v.uid), quanti: v.quanti, prezzo: v.prezzo })) }, (e) => { if (e.ok) { bozza = []; cartello = ''; cx.avviso(t('bancarella.aperta'), 'buono'); } }); }, 'forte'); apri.disabled = !bozza.length || eraFuori;
    const strada = eraFuori && el('div', 'spiazzo-bn', el('p', 'spiega', t('bancarella.fuori_spiazzo')), bottone(t('bancarella.vai_spiazzo'), () => { const p = postoLibero(cx); if (!p) return cx.avviso(t('bancarella.spiazzi_pieni'), 'cattivo'); cx.azione({ a: 'vai', ...p }); cx.avviso(t('mappa.vai')); }, 'piccolo'));
    nodo.replaceChildren(el('div', 'capo-bn', el('div', 'cartello-bn', scritta, sbaglio), el('div', 'tenda-bn', el('small', '', t('bancarella.colore_tenda')), colori)), el('div', 'meta-bn scorre prepara', el('div', 'scorre', el('div', 'conti-v', el('b', '', t('bancarella.in_vendita', { n: bozza.length, su: posti })), el('span', '', t('bancarella.tassa', { p: decimali(QUOTA * 100) }))), el('div', 'lista scorre', ...(righe.length ? righe : [el('p', 'spiega', t('bancarella.scegli'))]))),
      el('div', 'scorre', el('div', 'conti-v', el('b', '', t('finestra.borsa'))), mie((o) => { if (bozza.length >= posti) return cx.avviso(t('bancarella.piena'), 'cattivo'); quanto(f, o, null, false, (quanti, prezzo) => { bozza.push({ uid: o.uid, quanti, prezzo }); disegna(); }); }, new Set(bozza.map((v) => v.uid))))), ...(strada ? [strada] : []), el('div', 'fondo-v', apri));
  }
  function resta(s: number) { return s >= 3600 ? t('bancarella.resta_ore', { n: Math.ceil(s / 3600) }) : t('bancarella.resta_minuti', { n: Math.max(1, Math.ceil(s / 60)) }); }
  function viva(b: StatoBancarella, aperta: boolean) {
    const righe = b.merce.map((v) => riga(cx, f, v, false, ...(aperta ? [bottone(t('bancarella.prezzo_corto'), () => quanto(f, v.oggetto, { quanti: v.oggetto.quanti, prezzo: v.prezzo }, true, (_, prezzo) => chiedi(cx, { azione: 'prezzo', uid: v.oggetto.uid, prezzo })), 'piccolo'), togli(() => chiedi(cx, { azione: 'togli', uid: v.oggetto.uid }))] : [bottone(t('bancarella.riprendi'), () => chiedi(cx, { azione: 'togli', uid: v.oggetto.uid }), 'forte')])));
    const vendite = b.vendite.length ? [el('div', 'conti-v', el('b', '', t('bancarella.vendute'))), el('div', 'vendite', ...b.vendite.slice(0, 6).map((v) => el('div', '', el('span', '', conQuanti(v)), el('b', '', '+' + num(v.aurei)))))] : [];
    nodo.replaceChildren(el('div', 'capo-bn', el('b', '', b.scritta), el('span', '', aperta ? resta(b.finoA - adesso()) : t('bancarella.chiusa_corto'))), el('div', 'meta-bn scorre', el('div', 'scorre', el('div', 'conti-v', el('b', '', t(aperta ? 'bancarella.in_vendita' : 'bancarella.da_prendere', { n: b.merce.length, su: b.posti })), aperta ? el('span', '', t('bancarella.tassa', { p: decimali(QUOTA * 100) })) : null), el('div', 'lista scorre', ...(righe.length ? righe : [el('p', 'spiega', t('bancarella.tutto_venduto'))]))),
      el('div', 'scorre', ...(aperta ? [el('div', 'conti-v', el('b', '', t('bancarella.aggiungi'))), mie((o) => quanto(f, o, null, false, (quanti, prezzo) => chiedi(cx, { azione: 'metti', casella: casella(o.uid), quanti, prezzo })), new Set())] : []), ...vendite, ...(b.incasso ? [el('p', 'spiega', t('bancarella.aspettano', { n: num(b.incasso) }))] : []))),
      el('div', 'fondo-v', AMPLIA.aurei > 0 && b.posti < AMPLIA.oggetti && bottone(t('bancarella.amplia', { n: AMPLIA.oggetti, aurei: num(AMPLIA.aurei) }), () => chiedi(cx, { azione: 'amplia' })), aperta && bottone(t('bancarella.chiudi'), () => f.chiedi(t('bancarella.chiudi_sicuro'), t('bancarella.chiudi'), () => chiedi(cx, { azione: 'chiudi' }, (e) => { if (e.ok) { const n = (e.dati as { restano: number }).restano; cx.avviso(t(n ? 'bancarella.chiusa_restano' : 'bancarella.chiusa_tutto', { n }), n ? 'cattivo' : 'buono'); } })))));
  }
  function disegna() { const s = cx.arch.stato; if (!s) return; f.nascondiScheda(true); const giri = () => [...nodo.querySelectorAll('.lista,.mie,.scorre')], alti = giri().map((n) => n.scrollTop), b = s.bancarella, aperta = !!b && b.finoA > adesso(); minuto = Math.floor(adesso() / 60); if (b && (aperta || b.merce.length)) viva(b, aperta); else prepara(); giri().forEach((n, i) => { n.scrollTop = alti[i] ?? 0; }); const w = nodo.closest<HTMLElement>('.finestra'); if (w && !cx.tocco && w.offsetTop + w.offsetHeight > cx.radice.clientHeight - 78 * cx.u) f.disponi(); }
  disegna(); return { titolo: t('bancarella.mia'), larga: cx.tocco ? 760 : 520, nodo, aggiorna(c) { if (c.has('borsa') || c.has('bancarella')) disegna(); }, ogni() { if (fuori() !== eraFuori) { eraFuori = !eraFuori; if (!cx.arch.stato?.bancarella?.finoA) disegna(); } if (Math.floor(adesso() / 60) !== minuto && cx.arch.stato?.bancarella?.finoA) disegna(); } };
};

type Vista = Extract<Evento, { t: 'bancarella' }>;
let vista: Vista | null = null, ridisegna: (() => void) | null = null;
/** La bancarella di un altro */
export const banco: Costruttore = (cx, f): Corpo => {
  stile(); const nodo = el('div', 'bn'), lista = el('div', 'lista scorre'), borsellino = el('b');
  function disegna() {
    const v = vista, s = cx.arch.stato; if (!v?.merce || !s) return; f.nascondiScheda(true); const alto = lista.scrollTop; borsellino.textContent = num(s.aurei);
    lista.replaceChildren(...(v.merce.length ? v.merce.map((k) => { const caro = k.prezzo > s.aurei, b = bottone(t('negozio.compra'), () => f.chiedi(t('bancarella.compri', { nome: conQuanti(k.oggetto), n: num(k.prezzo) }), t('negozio.compra'), () => chiedi(cx, { azione: 'compra', chi: v.id, uid: k.oggetto.uid, prezzo: k.prezzo }, (e) => { if (e.ok) cx.avviso(t('negozio.comprato', { nome: conQuanti(k.oggetto) }), 'buono'); })), 'forte'); return riga(cx, f, k, caro, caro ? el('div', 'perche-v', t('mercato.pochi_aurei')) : b); }) : [el('p', 'spiega', t('bancarella.niente'))])); lista.scrollTop = alto;
  }
  nodo.append(el('div', 'conti-v', el('span', '', t('bancarella.di', { nome: vista?.di ?? '' })), el('div', 'costo soldi-v', soldi(), borsellino)), lista); ridisegna = disegna; disegna();
  return { titolo: vista && (haTesto(vista.scritta) ? t(vista.scritta) : vista.scritta) || undefined, larga: cx.tocco ? 640 : 500, nodo, aggiorna(c) { if (c.has('aurei')) disegna(); }, chiusa() { ridisegna = null; vista = null; } };
};

export function creaBancarelle(cx: Contesto, f: Finestre) {
  return {
    evento(e: Evento) {
      if (e.t === 'esito' && e.op === 'bancarella_venduto') { const d = e.dati as { id: string; piu: number; quanti: number; aurei: number }; return cx.avviso(t('bancarella.venduta', { nome: conQuanti(d), n: num(d.aurei) }), 'buono'); }
      if (e.t !== 'bancarella') return; if (e.di === cx.arch.stato?.nome) { if (e.merce && !f.aperta('bancarella')) cx.apri('bancarella'); return; }
      if (!e.merce) { if (f.aperta('banco') && vista?.id === e.id) { cx.chiudi('banco'); cx.avviso(t('bancarella.chiusa')); } return; }
      const stessa = f.aperta('banco') && vista?.id === e.id; if (stessa) { vista = e; ridisegna?.(); } else { cx.chiudi('banco'); vista = e; cx.apri('banco'); }
    },
  };
}
