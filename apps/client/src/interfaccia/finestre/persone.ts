// Vita sociale (docs/16.1, 16.2, 17.8): il menu che si apre toccando un altro giocatore, il suo equipaggiamento, l'elenco degli amici, da chi si accettano le richieste.
// Il server decide sempre: qui si nascondono solo le voci a cui direbbe di no di sicuro.
import type { Comando, CosaChiesta, Evento, RigaAmico } from '@vaelora/protocol';
import { DATI, gradoFama, puo } from '@vaelora/shared';
import type { Contesto, Persona } from '../contesto.ts';
import { bottone, classe, copia, el, num, t, tr } from '../dom.ts';
import { iconaOggetto, simbolo } from '../icone-oggetti.ts';
import { immaginiFerme } from '../immagini.ts';
import { compagnoVicino, scegliGesto } from '../gesti.ts';
import { coloreFama, titoloFama } from '../modo.ts';
import { schedaOggetto } from '../oggetti-ui.ts';
import { ritratto } from '../ritratti.ts';
import { pezzo } from './borsa.ts';
import { accetta, cartaInvito } from './compagnia.ts';
import { sfida } from './duello.ts';
import { figura, POSTI, SUE } from './personaggio.ts';
import type { Costruttore, Finestre } from './telaio.ts';
import { misure } from '../misure.ts';

const FOGLIO = `
.menu-persona{position:absolute;z-index:74;display:none;width:236u;padding:5u;background:#120d0af5;background-clip:padding-box;pointer-events:auto}.menu-persona.si{display:block}
.menu-persona header{display:flex;align-items:baseline;gap:8u;padding:3u 8u 6u;border-bottom:1.5u solid #57482f;margin-bottom:3u}.menu-persona header b{font:600 17.5u Cinzel,serif;color:#f2d79a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.menu-persona header small{font-size:14.5u;color:#cdbf9f;white-space:nowrap}
.menu-persona .voci-m{display:grid;gap:1u}.menu-persona .voci-m button{min-height:32u;padding:0 9u;text-align:left;font-size:16.5u;color:#eadfc6;border-left:3u solid #0000}.menu-persona .voci-m button:is(:hover,:focus-visible){background:linear-gradient(90deg,#6a4e2899,#2c201400);border-left-color:#d9a441;color:#fff}.menu-persona .voci-m .grave{color:#ffb09a}
.tocco .menu-persona{width:min(340u,calc(100vw - 20px))}.tocco .menu-persona .voci-m{grid-template-columns:1fr 1fr;gap:4u}.tocco .menu-persona .voci-m button{min-height:max(44px,42u);background:#241a11;border:1.5u solid #57482f;line-height:1.1}.tocco .menu-persona .voci-m button:last-child:nth-child(odd){grid-column:1/3}.tocco.sceglie-persona :is(.azioni,.tasto-schiva,.tasto-salta,.levetta,.chat,.zona-sicura,.azione){visibility:hidden}.tocco.sceglie-persona .azioni *{visibility:hidden}
.bersaglio.giocatore .su{pointer-events:auto;cursor:pointer}.bersaglio.giocatore .su::after{content:'';width:7u;height:7u;border:solid #d9b877;border-width:0 2u 2u 0;transform:translateY(-2u) rotate(45deg)}
.osservato{display:grid;gap:9u;justify-items:center}.osservato .chi-o{text-align:center}.osservato .chi-o small{display:block;font-size:16u;color:#d8ccb0}.osservato .fama-o{font-weight:700}.osservato .pezzo{cursor:pointer}
.tocco:not(.verticale) .osservato{grid-template-columns:320u minmax(0,1fr);align-items:start;gap:0 22u}.tocco:not(.verticale) .osservato .spiega{grid-column:2}.tocco:not(.verticale) .osservato .manichino{grid-row:1/3}
.amici-f{display:grid;gap:7u}.amici-f>.linguette,.gruppo-f>.linguette{padding:0;margin:0}.amici-f .in-cima{display:flex;align-items:center;justify-content:space-between;gap:12u;font-size:16u}.amici-f .in-cima b{color:#f2d79a}
.amici-f .cerca-a{display:flex;gap:8u}.amici-f input,.vi .nota-a{flex:1;min-width:0;height:36u;padding:0 10u;font:500 16u 'Alegreya Sans',sans-serif;color:#f1e7d3;background:#17110c;border:1.5u solid #6e5a38;pointer-events:auto;user-select:text;-webkit-user-select:text}.vi .nota-a{width:100%;flex:none}
.amico-r{display:flex;align-items:center;gap:10u;padding:5u 2u;border-bottom:1u solid #3a2f20}.amico-r .volto{position:relative;width:42u;height:42u;flex:none}.amico-r .volto>canvas{width:100%;height:100%;border-radius:50%;border:2u solid #9a835a}.amico-r .volto i{position:absolute;right:-2u;bottom:-1u;width:14u;height:14u;border-radius:50%;border:2u solid #120d0a;background:#7a7266}
.amico-r.collegato .volto i{background:#74d85a}.amico-r.assente .volto i{background:#e8b13c}.amico-r.bancarella .volto i{background:#5ab8e8}.amico-r.scollegato{opacity:.62}.amico-r .chi{flex:1;min-width:0;display:grid}.amico-r .chi span{font-weight:700;font-size:17u;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.amico-r small{font-size:14.5u;color:#cdbf9f;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.amico-r small.nota-s{color:#f0c98a;font-style:italic}.amico-r .bt{flex:none}
.tocco .amici-f input,.tocco .nota-a{height:44px;font-size:max(16px,16u)}.tocco .linguette-g button{height:max(44px,40u)}.tocco .linguette-g{width:100%!important}/* quattro linguette su un telefono dritto: il nome più lungo non tocca i bordi */.verticale .linguette-g button{flex:1 1 auto;font-size:14.5u;padding:0 5u}.tocco .amico-r .bt{min-height:44px}
.vi .richiesta{display:flex;align-items:center;gap:8u;margin:3u 0;font-size:16u}.richiesta>span{flex:1;min-width:0}.richiesta .scelta{gap:4u;flex:none}.vi .richiesta .bt{flex:none;padding:0 7u!important;font-size:14.5u;min-width:64u;white-space:nowrap}.tocco .richiesta .bt{min-height:44px}
.schede button{padding:0 9u}.tocco .schede button{flex:1 1 auto;padding:0 5u;font-size:14.5u}.schede .ha::after{content:'';display:inline-block;width:6u;height:6u;margin:0 0 2u 5u;transform:rotate(45deg);background:#e9a6ff}.scrivi .dove{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:none}
.tocco:not(.verticale) .amici-f{grid-template-columns:auto minmax(0,1fr);gap:6u 18u;align-items:center}.tocco:not(.verticale) .amici-f>:is(.linguette,.elenco-a){grid-column:1/3}.tocco:not(.verticale) .amico-r{padding:3u 2u}.tocco:not(.verticale) .amico-r .chi{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:0 12u;align-items:baseline}.tocco:not(.verticale) .amico-r.scollegato .chi{grid-template-columns:1fr}
.amicizia{z-index:18;pointer-events:auto}`;
export const stilePersone = () => { if (document.getElementById('stile-persone')) return; const s = document.createElement('style'); s.id = 'stile-persone'; s.textContent = misure(FOGLIO); document.head.append(s); };
const stile = () => stilePersone();
/** quanto è lunga una nota: la stessa misura della simulazione */ const NOTA = 60;
/** secondi: quanto vale una richiesta, come nella simulazione */ const INVITO = 60;
/** secondi: ogni quanto l'elenco aperto si chiede di nuovo, perché gli amici camminano */ const RILEGGI = 5;
type Osservato = Extract<Evento, { t: 'osservato' }>;
const amicoDi = (cx: Contesto, nome: string) => cx.arch.amici.find((a) => a.nome.toLowerCase() === nome.toLowerCase());
const mandaAmico = (cx: Contesto, c: Omit<Extract<Comando, { t: 'amico' }>, 't'>) => cx.invia({ t: 'amico', ...c });

/** le voci adatte a quella persona, nell'ordine di docs/17.8. Quella che non c'è ancora (il profilo) non si mostra */
function voci(cx: Contesto, f: Finestre, p: Persona): { testo: string; fai(): void; grave?: boolean }[] {
  const s = cx.arch.stato!, { nome } = p, id = p.id ?? [...cx.arch.enti].find(([, n]) => n.e.tipo === 'giocatore' && n.e.nome === nome)?.[0], n = id === undefined ? undefined : cx.arch.enti.get(id), a = amicoDi(cx, nome), g = cx.arch.gruppo, quando = (si: unknown, testo: string, fai: () => void, grave = false) => (si ? [{ testo: t(testo), fai, grave }] : []);
  const mioRegno = !n?.e.regno || n.e.regno === s.regno, dentro = g?.membri.some((m) => m.nome === nome), chi = id ?? a?.id, cmp = cx.arch.compagnia, senza = cx.rete && mioRegno && a?.stato !== 'scollegato' && !n?.e.compagnia, chiama = (azione: 'invita' | 'firma') => cx.operazione((op) => ({ t: 'compagnia', op, azione, nome })), qui = a && a.x !== undefined && a.mappa === cx.arch.mappa && a.canale === undefined;
  return [
    ...quando(mioRegno && a?.stato !== 'scollegato', 'sociale.sussurra', () => cx.sussurra(nome)),
    ...quando(n && s.livello >= DATI.regole.scambio.dalLivello, 'scambio.chiedi', () => cx.invia({ t: 'scambio', azione: 'chiedi', chi: id! })),
    ...quando(chi !== undefined && mioRegno && !dentro && (!g || g.capo === cx.arch.io), 'sociale.invita', () => cx.invia({ t: 'gruppo', azione: 'invita', chi: chi! })),
    ...quando(senza && cmp?.mia && puo(cmp.mia.gradi, cmp.mia.grado, 'invitare'), 'compagnia.invita', () => chiama('invita')),
    ...quando(senza && !cmp?.mia && cmp?.carta && cmp.carta.firme.length < DATI.compagnie.fondazione.firme && !cmp.carta.firme.includes(nome), 'compagnia.chiedi_firma', () => chiama('firma')),
    ...quando(n && s.livello >= DATI.regole.pvp.livelloMinimo, 'sociale.sfida', () => sfida(cx, f, id!, nome)),
    ...quando(id !== undefined && compagnoVicino(cx, id), 'gesto.insieme', () => scegliGesto(cx, f, compagnoVicino(cx, id), true)),
    ...quando(!a && mioRegno, 'sociale.aggiungi', () => mandaAmico(cx, { azione: 'chiedi', ...(id === undefined ? { nome } : { chi: id }) })),
    ...quando(n, 'sociale.guarda', () => cx.invia({ t: 'osserva', chi: id! })),
    ...quando(qui, 'sociale.raggiungi', () => { cx.chiudi(); cx.azione({ a: 'vai', x: a!.x!, z: a!.z! }); cx.avviso(t('missioni.vado', { nome })); }),
    ...quando(a, 'sociale.nota', () => scriviNota(cx, f, a!)),
    ...quando(a, 'sociale.togli', () => f.chiedi(t('sociale.togli_sicuro', { nome }), t('sociale.togli'), () => mandaAmico(cx, { azione: 'togli', nome })), true),
    ...quando(cx.rete, 'sociale.blocca', () => f.chiedi(t('sociale.blocca_sicuro', { nome }), t('sociale.blocca'), () => cx.operazione((op) => ({ t: 'ignora', op, nome, si: true }), (e) => { if (e.ok) cx.avviso(t('persona.ignorato', { nome }), 'buono'); })), true),
    ...quando(cx.rete, 'persona.segnala', () => cx.apri('persona', nome), true),
  ];
}
function scriviNota(cx: Contesto, f: Finestre, a: RigaAmico) {
  const c = el('input', 'nota-a'); c.maxLength = NOTA; c.value = a.nota ?? ''; c.placeholder = t('sociale.nota_vuota'); const salva = () => { via(); mandaAmico(cx, { azione: 'nota', nome: a.nome, nota: c.value.trim() }); };
  c.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') salva(); else if (e.key === 'Escape') via(); }); const via = f.domanda(el('p', '', t('sociale.nota_di', { nome: a.nome })), c, el('div', 'due', bottone(t('no'), () => via()), bottone(t('sociale.salva'), salva, 'forte'))); c.focus();
}

export function creaPersone(cx: Contesto, f: Finestre) {
  stile(); const menu = el('div', 'menu-persona targa'), arriva = el('div', 'invito targa amicizia'); cx.radice.append(menu, arriva);
  const chiudi = () => { const c = menu.classList.contains('si'); classe(menu, 'si', false); classe(cx.radice, 'sceglie-persona', false); return c; }, fine = () => { classe(arriva, 'si', false); invito = 0; }; let fino = 0, /** l'invito della Compagnia che si sta leggendo */ invito = 0;
  /** il dito che ha aperto il menu tenendo premuto, quando si alza, non sceglie una voce: vale solo un tocco nuovo */ let stesso = false;
  window.addEventListener('pointerdown', (e) => { stesso = false; if (!menu.contains(e.target as Node)) chiudi(); }, true);
  return {
    /** Esc: true se c'era un menu da chiudere */ chiudi,
    apri(p: Persona, x: number, y: number) {
      const s = cx.arch.stato; if (!s || p.nome === s.nome || cx.arch.stato!.vita <= 0) return; const v = voci(cx, f, p); if (!v.length) return; const n = p.id === undefined ? undefined : cx.arch.enti.get(p.id), livello = n?.e.livello ?? amicoDi(cx, p.nome)?.livello; f.nascondiScheda(); if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
      menu.replaceChildren(el('header', '', el('b', '', p.nome), livello ? el('small', '', t('nome.livello', { n: livello })) : null), el('div', 'voci-m', ...v.map((k) => { const b = el('button', k.grave ? 'grave' : '', k.testo); b.addEventListener('click', (e) => { if (stesso && e.detail) return; chiudi(); k.fai(); }); return b; }))); classe(menu, 'si', true); classe(cx.radice, 'sceglie-persona', true); stesso = true;
      const r = cx.radice.getBoundingClientRect(), m = 10, dentro = (q: number, lato: number, tutto: number) => Math.max(m, Math.min(q, tutto - lato - m)); const k = getComputedStyle(cx.radice), orlo = (n: string) => parseFloat(k.getPropertyValue(n)) || 0; /* mai sotto la tacca */ menu.style.left = Math.max(m + orlo('--sl'), dentro(x - r.x + 6, menu.offsetWidth, r.width - orlo('--sr'))) + 'px'; menu.style.top = Math.max(m + orlo('--st'), dentro(y - r.y - 6, menu.offsetHeight, r.height - orlo('--sb'))) + 'px';
    },
    evento(e: Evento) {
      if (e.t === 'benvenuto') { fine(); chiudi(); } else if (e.t === 'osservato') { visto = e; cx.apri('osservato'); }
      else if (e.t === 'compagnia') {
        const i = e.inviti.find((q) => q.id === invito) ?? (e.nuovo ? e.inviti.find((q) => q.id === e.nuovo) : undefined); if (!i) { if (invito) fine(); return; } if (i.id === invito || cx.aperta('compagnia')) return; const r = (si: boolean) => () => { fine(); accetta(cx, i, si); };
        arriva.replaceChildren(el('div', 'con-stemma', ...cartaInvito(cx, i)), bottone(t(i.genere === 'firma' ? 'compagnia.firma' : 'compagnia.accetta'), r(true), 'forte'), bottone(t('compagnia.rifiuta'), r(false))); classe(arriva, 'si', true); invito = i.id; fino = cx.arch.ora + INVITO;
      } else if (e.t === 'amici' && e.invito) {
        const { da, nome, livello } = e.invito, r = (azione: 'accetta' | 'rifiuta') => () => { fine(); mandaAmico(cx, { azione, chi: da }); }; invito = 0; fino = cx.arch.ora + INVITO;
        arriva.replaceChildren(el('p', '', t('sociale.ti_chiede', { nome, n: livello })), bottone(t('sociale.accetta'), r('accetta'), 'forte'), bottone(t('sociale.rifiuta'), r('rifiuta'))); classe(arriva, 'si', true);
      }
    },
    ogni() { if (fino && cx.arch.ora > fino) { fino = 0; fine(); } },
  };
}

let visto: Osservato | null = null;
/** Quello che ha indosso un altro: pezzi, gradi e Incisioni. La borsa non si vede mai */
export const osservato: Costruttore = (cx, f) => {
  stile(); const o = visto!, cl = DATI.classi.classi.find((c) => c.id === o.classe)!, via = cl.dottrine.find((d) => d.id === o.via), quadro = el('div', 'figura'), manichino = el('div', 'manichino', quadro), grado = gradoFama(o.fama); let chiusa = false;
  const dipingi = () => { if (!chiusa) quadro.replaceChildren(figura(o)); }; dipingi(); if (quadro.firstElementChild instanceof HTMLCanvasElement) void immaginiFerme().then(dipingi);
  for (const [p, forma] of POSTI) {
    const q = o.indossato[p], n = el('div', 'posto p-' + p + (q ? '' : ' vuoto')); n.title = t('posto.' + p); manichino.append(n); if (!q) { n.append(copia(iconaOggetto(SUE[o.classe]?.[p] ?? forma, 1, 0, 64)), el('small', '', t('posto.' + p))); continue; }
    const k = pezzo(q), scheda = () => schedaOggetto(q, null, { indossato: true, prezzo: '' }); n.append(k); f.suggerisci(k, scheda); if (cx.tocco) k.addEventListener('click', () => f.mostraScheda(scheda(), k.getBoundingClientRect(), true));
  }
  const fama = el('small', 'fama-o', o.coperto ? t('fama.coperta') : titoloFama(o.regno, grado)); fama.style.color = coloreFama(o.coperto ? 0 : grado);
  return { titolo: o.nome, larga: cx.tocco ? 640 : 460, nodo: el('div', 'osservato', manichino, el('div', 'chi-o', el('small', '', `${tr(cl.nome)} · ${t('nome.livello', { n: o.livello })}`), el('small', '', via ? tr(via.nome) : t('abilita.nessuna_via')), el('small', 'regno-' + o.regno, t('regno.' + o.regno)), fama), el('p', 'spiega', t(cx.tocco ? 'sociale.guarda_tocca' : 'sociale.guarda_passa'))), chiusa() { chiusa = true; } };
};

/** Gruppo, Cerca, Compagnia e Amici sono quattro finestre con le stesse linguette sopra */
export const linguette = (cx: Contesto, quale: 'gruppo' | 'cerca' | 'compagnia' | 'amici') => el('div', 'linguette linguette-g', ...(['gruppo', 'cerca', 'compagnia', 'amici'] as const).map((k) => { const b = el('button', k === quale ? 'si' : '', t(k === 'gruppo' ? 'finestra.gruppo' : k === 'cerca' ? 'cerca.linguetta' : k === 'compagnia' ? 'compagnia.titolo' : 'sociale.titolo')); b.addEventListener('click', () => { if (k !== quale) cx.apri(k); }); return b; }));
export const conLinguette = (dentro: Costruttore): Costruttore => (cx, f, dati) => { stile(); const c = dentro(cx, f, dati); return { ...c, nodo: el('div', 'gruppo-f', linguette(cx, 'gruppo'), c.nodo) }; };

const ORDINE: Record<RigaAmico['stato'], number> = { collegato: 0, bancarella: 1, assente: 2, scollegato: 3 };
export const amici: Costruttore = (cx) => {
  stile(); const elenco = el('div', 'elenco-a'), conta = el('b'), assente = el('button', 'spunta', el('i'), el('span', '', t('sociale.assente'))), campo = el('input'); campo.maxLength = 16; campo.placeholder = t('sociale.per_nome'); let chiesto = cx.arch.ora; mandaAmico(cx, { azione: 'elenco' });
  const aggiungi = () => { const nome = campo.value.trim(); if (!nome) return campo.focus(); campo.value = ''; mandaAmico(cx, { azione: 'chiedi', nome }); };
  campo.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') aggiungi(); else if (e.key === 'Escape') campo.blur(); }); assente.addEventListener('click', () => cx.invia({ t: 'assente', si: !cx.arch.stato?.assente }));
  function dove(a: RigaAmico): string {
    if (a.stato === 'scollegato') return t('sociale.stato.scollegato'); const io = cx.arch.enti.get(cx.arch.io), pezzi = [a.stato === 'collegato' ? '' : t('sociale.stato.' + a.stato), a.canale !== undefined ? t('canali.numero', { n: a.canale }) : '', a.mappa && a.mappa !== cx.arch.mappa ? t('sociale.altra_mappa') : a.x !== undefined && a.canale === undefined && io ? t('sociale.a_metri', { n: num(Math.hypot(a.x - io.x, a.z! - io.z)) }) : ''].filter(Boolean); return pezzi.join(' · ');
  }
  function disegna() {
    const l = [...cx.arch.amici].sort((a, b) => ORDINE[a.stato] - ORDINE[b.stato] || a.nome.localeCompare(b.nome)); conta.textContent = t('sociale.quanti', { n: l.filter((a) => a.stato !== 'scollegato').length, su: l.length }); classe(assente, 'si', !!cx.arch.stato?.assente);
    elenco.replaceChildren(...(l.length ? l.map((a) => {
      const altro = bottone(t('sociale.altro'), () => { const r = altro.getBoundingClientRect(); cx.menu({ nome: a.nome, ...(a.id !== undefined && cx.arch.enti.has(a.id) && { id: a.id }) }, r.left, r.bottom + 8); }, 'piccolo');
      return el('div', 'amico-r ' + a.stato, el('div', 'volto', a.classe ? ritratto(a.classe, 'f') /* sempre l'emblema: il volto dipinto è il mio */ : copia(simbolo('personaggio', 64), ''), el('i')), el('div', 'chi', el('span', '', a.nome), a.classe ? el('small', '', `${t('classe.' + a.classe)} · ${t('nome.livello', { n: a.livello! })}`) : null, el('small', '', dove(a)), a.nota ? el('small', 'nota-s', a.nota) : null), a.stato === 'scollegato' ? null : bottone(t('sociale.sussurra'), () => cx.sussurra(a.nome), 'piccolo forte'), altro);
    }) : [el('p', 'spiega', t(cx.tocco ? 'sociale.vuoto_tocco' : 'sociale.vuoto'))]));
  }
  disegna(); return { titolo: t('sociale.titolo'), larga: 560, nodo: el('div', 'amici-f', linguette(cx, 'amici'), el('div', 'in-cima', conta, assente), el('div', 'cerca-a', campo, bottone(t('sociale.aggiungi_corto'), aggiungi)), elenco), aggiorna(c) { if (c.has('amici') || c.has('assente')) disegna(); }, ogni() { if (cx.arch.ora - chiesto > RILEGGI) { chiesto = cx.arch.ora; mandaAmico(cx, { azione: 'elenco' }); } } };
};

/** "Richieste degli altri", dentro le Impostazioni: una riga per ogni cosa che gli altri possono chiedermi */
const COSE: CosaChiesta[] = ['scambio', 'gruppo', 'duello', 'amicizia', 'sussurri', 'osserva', 'compagnia'];
export function richiesteAltri(cx: Contesto) {
  stile(); const nodo = el('div', 'richieste');
  const disegna = () => { const r = cx.arch.stato?.richieste ?? {}; nodo.replaceChildren(...COSE.map((cosa) => el('div', 'richiesta', el('span', '', t('richieste.' + cosa)), el('div', 'scelta', ...(['tutti', ...(cosa === 'osserva' || cosa === 'amicizia' ? [] : ['amici'] as const), 'nessuno'] as const).map((da) => bottone(t('richieste.da_' + da), () => cx.invia({ t: 'richieste', cosa, da }), (r[cosa] ?? 'tutti') === da ? 'si' : '')))))); };
  disegna(); return { nodo, disegna };
}
