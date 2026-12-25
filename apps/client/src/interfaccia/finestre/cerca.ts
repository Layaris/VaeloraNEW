// Cerca compagni (docs/01.7): annunci, "trovami un gruppo", gruppi aperti vicino a me. E le due domande che arrivano mentre si gioca: il capo che chiama a sé (docs/01.5) e chi vuole entrare.
import type { AnnuncioGruppo, Evento } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, classe, el, num, t } from '../dom.ts';
import { linguette } from './persone.ts';
import type { Costruttore } from './telaio.ts';

const FOGLIO = `
.cerca-f{display:grid;gap:8u}.cerca-f>.linguette{padding:0;margin:0}.cerca-f .annuncio-r{display:flex;align-items:center;gap:10u;padding:7u 2u;border-bottom:1u solid #3a2f20}.annuncio-r .chi{flex:1;min-width:0;display:grid;gap:1u}.annuncio-r .chi span{font-weight:700;font-size:16.5u;overflow-wrap:anywhere}.annuncio-r .chi b{font:600 15.5u Cinzel,serif;color:#f2d79a}.annuncio-r small{font-size:14.5u;color:#cdbf9f}.annuncio-r.mio{background:linear-gradient(90deg,#6a4e2844,#2c201400)}
.annuncio-m{display:grid;gap:9u}.annuncio-m .riga-m{display:flex;align-items:center;gap:9u;flex-wrap:wrap;font-size:16u}.vi .annuncio-m .scelta{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.vi .annuncio-m input{height:36u;padding:0 10u;font:500 16u 'Alegreya Sans',sans-serif;color:#f1e7d3;background:#17110c;border:1.5u solid #6e5a38;pointer-events:auto;user-select:text;-webkit-user-select:text;box-sizing:border-box;width:100%}.vi .annuncio-m .riga-m input{width:62u;text-align:center}
.vi.verticale .annuncio-m .scelta{grid-template-columns:repeat(2,minmax(0,1fr))}.tocco .annuncio-m .bt,.tocco .cerca-f .bt{min-height:44px}.vi.tocco .annuncio-m input{height:44px;font-size:max(16px,16u)}.cerca-f .attesa{display:grid;gap:8u;justify-items:center;text-align:center;font-size:17u;padding:8u}.cerca-f .attesa b{color:#ffe2a0}
.tocco:not(.verticale) .cerca-f .linguette-g{grid-column:1}.chiamata{z-index:19;pointer-events:auto}`;
const stile = () => { if (document.getElementById('stile-cerca')) return; const s = document.createElement('style'); s.id = 'stile-cerca'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };
/** secondi: ogni quanto l'elenco aperto si chiede di nuovo */ const RILEGGI = 5;
/** secondi: quanto vale una richiesta di entrare, come nella simulazione */ const VALE = 60;
const R = DATI.gruppo.ricerca, RUOLI = ['resiste', 'cura', 'colpisce'] as const;
type Ricerca = Extract<Evento, { t: 'ricerca_gruppo' }>;
let ultima: Ricerca = { t: 'ricerca_gruppo', annunci: [] }, cambiate = 0, scheda: 'annunci' | 'trovami' | 'vicini' = 'annunci';

export const cerca: Costruttore = (cx) => {
  stile(); const nodo = el('div', 'cerca-f'), parte = el('div'); let scrivo = false, visto = -1, chiesto = cx.arch.ora; cx.invia({ t: 'cerca', azione: 'elenco' });
  const mio = () => ultima.annunci.find((a) => a.capo === cx.arch.io), capo = () => !cx.arch.gruppo || cx.arch.gruppo.capo === cx.arch.io;
  function riga(a: AnnuncioGruppo, dove: boolean) {
    const posti = DATI.gruppo.massimoGiocatori - a.membri, tuo = a.capo === cx.arch.io, livello = cx.arch.stato!.livello, entra = tuo ? null : bottone(t(a.aperto ? 'cerca.entra' : 'cerca.chiedi'), () => cx.invia({ t: 'cerca', azione: 'chiedi', chi: a.capo }), 'piccolo forte'); if (entra) entra.disabled = !!cx.arch.gruppo || livello < a.da || livello > a.a;
    return el('div', 'annuncio-r' + (tuo ? ' mio' : ''), el('div', 'chi', el('b', '', t('cerca.att_' + a.attivita)), a.testo ? el('span', '', a.testo) : null, el('small', '', [tuo ? t('cerca.tuo') : `${a.nome} · ${t('nome.livello', { n: a.livello })}`, t('cerca.livelli', { da: a.da, a: a.a }), t(posti === 1 ? 'cerca.posto' : 'cerca.posti', { n: posti }), a.ruolo ? t('cerca.serve', { chi: t('cerca.' + a.ruolo) }) : '', dove ? (a.dist < 10 ? t('cerca.qui') : t('cerca.metri', { n: num(a.dist) })) : ''].filter(Boolean).join(' · '))), entra);
  }
  function modulo() {
    const m = mio(), l = cx.arch.stato!.livello, fin = DATI.gruppo.differenzaMassimaLivelli, max = DATI.regole.livelloMassimo; let attivita = m?.attivita ?? R.attivita[0]!, ruolo = m?.ruolo ?? null, aperto = m?.aperto ?? true;
    const testo = el('input'), da = el('input'), a = el('input'); testo.maxLength = R.testo; testo.value = m?.testo ?? ''; testo.placeholder = t('cerca.testo'); for (const [c, v] of [[da, m?.da ?? Math.max(1, l - fin)], [a, m?.a ?? Math.min(max, l + fin)]] as const) { c.type = 'text'; c.inputMode = 'numeric'; c.maxLength = 3; c.value = String(v); }
    const manda = () => { const giusto = (c: HTMLInputElement, altrimenti: number) => { const n = Math.round(Number(c.value)); return n >= 1 && n <= max ? n : altrimenti; }, x = giusto(da, 1), y = giusto(a, max); scrivo = false; cx.invia({ t: 'cerca', azione: 'annuncia', testo: testo.value.trim(), attivita, da: Math.min(x, y), a: Math.max(x, y), ...(ruolo && { ruolo }), aperto }); disegna(); };
    for (const c of [testo, da, a]) c.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') manda(); else if (e.key === 'Escape') c.blur(); });
    const scelte = <T extends string>(voci: readonly T[], nome: (v: T) => string, ora: () => T, metti: (v: T) => void) => { const n = el('div', 'scelta'), dip = () => n.replaceChildren(...voci.map((v) => bottone(nome(v), () => { metti(v); dip(); }, ora() === v ? 'si' : ''))); dip(); return n; };
    const apri = el('button', 'spunta' + (aperto ? ' si' : ''), el('i'), el('span', '', t('cerca.aperto'))); apri.addEventListener('click', () => { aperto = !aperto; classe(apri, 'si', aperto); });
    return el('div', 'annuncio-m', el('div', 'capo', el('span', '', t('cerca.che_cosa'))), scelte(R.attivita, (v) => t('cerca.att_' + v), () => attivita, (v) => { attivita = v; }), testo, el('div', 'riga-m', el('span', '', t('cerca.dal')), da, el('span', '', t('cerca.al')), a), el('div', 'capo', el('span', '', t('cerca.chi'))), scelte(['chiunque', ...RUOLI] as const, (v) => t(v === 'chiunque' ? 'cerca.chiunque' : 'cerca.r_' + v), () => ruolo ?? 'chiunque', (v) => { ruolo = v === 'chiunque' ? null : v; }), apri, el('div', 'due', bottone(t('no'), () => { scrivo = false; disegna(); }), bottone(t('cerca.metti'), manda, 'forte')));
  }
  function disegna() {
    visto = cambiate; const schede = el('div', 'scelta', ...(['annunci', 'trovami', 'vicini'] as const).map((k) => bottone(t('cerca.' + k), () => { scheda = k; scrivo = false; disegna(); }, scheda === k ? 'si' : '')));
    if (scheda === 'annunci') parte.replaceChildren(...(scrivo ? [modulo()] : [...(ultima.annunci.length ? ultima.annunci.map((a) => riga(a, false)) : [el('p', 'spiega', t('cerca.vuoto'))]), capo() ? el('div', 'due', ...(mio() ? [bottone(t('cerca.togli'), () => cx.invia({ t: 'cerca', azione: 'ritira' }))] : []), bottone(t(mio() ? 'cerca.cambia' : 'cerca.scrivi'), () => { scrivo = true; disegna(); }, 'forte')) : '']));
    else if (scheda === 'vicini') { const l = ultima.annunci.filter((a) => a.aperto && a.capo !== cx.arch.io).sort((a, b) => a.dist - b.dist); parte.replaceChildren(el('p', 'spiega', t(l.length ? 'cerca.spiega_vicini' : 'cerca.vuoto_vicini')), ...l.map((a) => riga(a, true))); }
    else if (cx.arch.gruppo) parte.replaceChildren(el('p', 'spiega', t('cerca.hai_gruppo')));
    else if (ultima.attesa) parte.replaceChildren(el('div', 'attesa', el('b', '', t('cerca.aspetti', { cosa: t('cerca.att_' + ultima.attesa) })), el('span', '', t('cerca.insieme', { n: Math.max(0, (ultima.insieme ?? 1) - 1) })), bottone(t('cerca.smetti'), () => cx.invia({ t: 'cerca', azione: 'lascia' }))));
    else parte.replaceChildren(el('div', 'annuncio-m', el('p', 'spiega', t('cerca.spiega_trova')), el('div', 'scelta', ...R.attivita.map((v) => bottone(t('cerca.att_' + v), () => cx.invia({ t: 'cerca', azione: 'trova', attivita: v }), 'forte')))));
    nodo.replaceChildren(linguette(cx, 'cerca'), schede, parte);
  }
  disegna(); return { titolo: t('cerca.titolo'), larga: 600, nodo, aggiorna(c) { if (c.has('gruppo') && !scrivo) disegna(); }, ogni() { if (cambiate !== visto && !scrivo) disegna(); if (cx.arch.ora - chiesto > RILEGGI) { chiesto = cx.arch.ora; cx.invia({ t: 'cerca', azione: 'elenco' }); } } };
};

/** nella finestra Gruppo, per il capo con Comando 10: chiama tutti a sé, oppure tra quanto potrà */
export function richiama(cx: Contesto) {
  const da = cx.arch.gruppo?.richiamoA; if (da === undefined) return ''; const manca = da - cx.arch.ora, b = bottone(manca > 0 ? t('gruppo.richiama_tra', { m: Math.ceil(manca / 60) }) : t('gruppo.richiama'), () => { cx.chiudi(); cx.invia({ t: 'gruppo', azione: 'richiamo' }); }, 'forte richiama'); b.disabled = manca > 0; return b;
}

/** le domande che arrivano mentre si gioca: una alla volta, la più nuova */
export function creaCompagni(cx: Contesto) {
  stile(); const n = el('div', 'invito targa chiamata'); cx.radice.append(n); let fino = 0; const via = () => { fino = 0; classe(n, 'si', false); };
  function chiedi(testo: string, finoA: number, si: [string, () => void], no: [string, () => void]) { fino = finoA; const b = (k: [string, () => void], c = '') => bottone(k[0], () => { via(); k[1](); }, c); n.replaceChildren(el('p', '', testo), b(si, 'forte'), b(no)); classe(n, 'si', true); }
  return {
    evento(e: Evento) {
      if (e.t === 'benvenuto') { via(); ultima = { t: 'ricerca_gruppo', annunci: [] }; cambiate++; } else if (e.t === 'ricerca_gruppo') { const prima = JSON.stringify(ultima); ultima = e; if (JSON.stringify(e) !== prima) cambiate++; }
      else if (e.t === 'gruppo' && e.richiamo) chiedi(t('gruppo.ti_chiama', { nome: e.richiamo.nome }), e.richiamo.finoA, [t('gruppo.vieni'), () => { cx.chiudi(); cx.invia({ t: 'gruppo', azione: 'vieni' }); }], [t('gruppo.resta'), () => {}]);
      else if (e.t === 'gruppo' && e.chiede) { const { da, nome, livello, classe: cl } = e.chiede; chiedi(t('cerca.vuole_entrare', { nome, n: livello, classe: t('classe.' + cl) }), cx.arch.ora + VALE, [t('gruppo.accetta'), () => cx.invia({ t: 'cerca', azione: 'accogli', chi: da })], [t('gruppo.rifiuta'), () => cx.invia({ t: 'cerca', azione: 'respingi', chi: da })]); }
    },
    ogni() { if (fino && cx.arch.ora > fino) via(); },
  };
}
