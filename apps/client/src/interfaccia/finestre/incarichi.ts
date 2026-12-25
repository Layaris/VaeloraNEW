// Gli incarichi del Borgo nella finestra Missioni (docs/35, punto 5): quelli presi, quelli da prendere, il prossimo che arriva; per ognuno il premio. In fondo i titoli guadagnati, da portare sopra la testa.
import type { Comando, Oggetto, StatoGiocatore } from '@vaelora/protocol';
import { curvaDi, INCARICHI, incarichiDi, type MissioneStoria, pezzoPer, siPuoFare, voceCatalogo } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, copia, el, num, t } from '../dom.ts';
import { iconaOggetto, simbolo } from '../icone-oggetti.ts';
import { iconaDi, nomeOggetto, schedaBreve, schedaOggetto } from '../oggetti-ui.ts';
import { cartaMissione, inCorso, parolePasso, passoAdesso, qui, titoloStoria } from './storia.ts';
import type { Costruttore, Finestre } from './telaio.ts';

const FOGLIO = `
.incarichi .caccia,.vi .incarichi .riga-i{margin:7u 0 0!important}.incarichi .caccia{scroll-margin:6u 0 52u}.incarichi .caccia h4{cursor:pointer;gap:8u}.incarichi .caccia h4 .apri-i{transform:none}.incarichi .caccia h4 small{margin-left:auto}
.apri-i{width:15u!important;height:15u!important;flex:none;transform:rotate(180deg);opacity:.85}
.vi .riga-i{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2u 12u;align-items:center;width:100%;box-sizing:border-box;min-height:max(58u,56px);padding:6u 12u;text-align:left;border:1.5u solid #5d4d36;border-radius:6u;background:#0d0a08a0;color:#f1e7d3;cursor:pointer}.vi .riga-i:hover{border-color:#d8b56a}.vi .riga-i.pronta{border-color:#ffcf5a;box-shadow:inset 0 0 20u #ffae4028}
.riga-i .t{font:600 17u Cinzel,serif;color:#f2d79a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.riga-i .stato{display:flex;align-items:center;gap:8u;font-size:14.5u;color:#b8a988;white-space:nowrap}.vi .riga-i.pronta .stato{color:#ffcf5a;font-weight:700}.riga-i .cosa{font-size:15.5u;line-height:1.15;color:#d8caa8}.riga-i .p{display:flex;align-items:center;justify-content:flex-end;gap:5u;font-size:14.5u;font-weight:700;color:#c9e8ff;white-space:nowrap}.riga-i .p .ic{width:24u;height:24u}.riga-i .p .s{width:17u;height:17u}
.scelta-p{display:flex;gap:8u;flex:1 1 100%;min-width:0}.vi .pezzo-p{flex:1 1 0;min-width:0;display:grid;justify-items:center;align-content:start;gap:5u;padding:7u 5u;border:2u solid #5d4d36;border-radius:5u;background:#0d0a07b0;color:#f1e7d3;cursor:pointer}.vi .pezzo-p:hover{border-color:#b8955a}.vi .pezzo-p.scelto{border-color:#ffcf5a;background:#3a280ec0;box-shadow:0 0 12u #ffb03060,inset 0 0 14u #ffae4030}.pezzo-p .premio-o{width:52u!important;height:52u!important}.pezzo-p .premio-o .ic{width:44u!important;height:44u!important;max-width:none;max-height:none;transform:none!important}.pezzo-p .nome-p{font-size:15u;line-height:1.12;font-weight:600;text-align:center;overflow-wrap:break-word;color:#f1e7d3}.vi .pezzo-p.scelto .nome-p{color:#ffe08a}.vi .scheda-p{position:relative;box-sizing:border-box;flex:1 1 100%;width:100%;min-width:0;min-height:52u;padding:5u 34u 6u 12u;text-align:left;font-weight:400;border:1.5u solid #5d4d36;border-radius:5u;background:#0d0a07d0;color:#f1e7d3}.vi button.scheda-p{cursor:pointer}.vi button.scheda-p:hover{border-color:#d8b56a}.vi .scheda-p.vuota{display:grid;align-items:center;border-style:dashed;font-size:15u;color:#b3a585;padding:5u 12u}
.scheda-p>.apri-i{position:absolute;right:11u;top:19u}.scheda-p.intera>.apri-i{transform:none}.breve{display:grid;gap:2u;font-size:16u;line-height:1.2}.breve .nome-b{font:600 16u Cinzel,serif;color:var(--rar);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.breve .riga{gap:9u}.breve .riga span{flex:none}.scheda-p .riga b{font-size:17u}.scheda-p .riga i{text-align:left;font-size:15.5u}.vi .scheda-p.intera{max-height:min(300u,46vh);overflow:auto;overscroll-behavior:contain}
.incarichi .premio{flex-wrap:wrap;gap:6u 12u}.incarichi .premio .premio-o{width:44u;height:44u}.incarichi .premio .voce-p{display:flex;align-items:center;gap:6u;font-size:15.5u;color:#ffd98a}.incarichi .premio .voce-p .ic{width:19u;height:19u;flex:none}
.incarichi .lascia-i{display:flex;justify-content:flex-end;margin-top:6u}.incarichi .lascia-i .bt{min-height:34u;font-size:15u!important}.tocco .incarichi .lascia-i .bt{min-height:44px}.incarichi .prossimo{margin:10u 0 4u!important;font-size:16u;color:#cdbf9f}
.incarichi .titoli-i{display:flex;flex-wrap:wrap;gap:7u;margin:6u 0 4u}.incarichi .titoli-i .bt{min-height:36u;font-size:15.5u!important}.tocco .incarichi .titoli-i .bt{min-height:44px}
.tocco:not(.verticale) .missioni.incarichi{display:grid;grid-template-columns:1fr 1fr;gap:10u 14u;align-items:start}.tocco:not(.verticale) .missioni.incarichi>*{grid-column:1/3!important;grid-row:auto!important}.tocco:not(.verticale) .missioni.incarichi>.riga-i{grid-column:auto!important;margin:0!important;height:100%}.tocco:not(.verticale) .missioni.incarichi>.caccia{margin:0!important;display:grid;grid-template-columns:1fr 1fr;gap:4u 18u;padding:6u 12u 8u}.tocco:not(.verticale) .missioni.incarichi>.caccia>*{grid-column:2}.tocco:not(.verticale) .missioni.incarichi>.caccia>h4{grid-column:1/3}.tocco:not(.verticale) .missioni.incarichi>.caccia>.passi{grid-column:1;grid-row:2/span 4}`;
const stile = () => { if (document.getElementById('stile-incarichi')) return; const s = document.createElement('style'); s.id = 'stile-incarichi'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };

/** i pezzi che dà, com'è fatto quello della propria classe */
export const pezziDi = (cx: Contesto, q: MissioneStoria): Oggetto[] => (q.premio.pezzi ?? []).map((p) => { const s = cx.arch.stato!, id = pezzoPer(s.classe, s.indossato.arma?.id, p); return { uid: '-', id, quanti: 1, piu: p.piu, rarita: p.rarita ?? 'comune', livello: voceCatalogo(id).serie ?? voceCatalogo(id).livello } as Oggetto; });
/** la scelta fra più premi: icona e nome. Quello scelto ha il bordo d'oro; decide solo il pulsante, che resta spento finché non si sceglie */
export function sceltaPezzi(cx: Contesto, f: Finestre, pezzi: Oggetto[], scelto: number, tocca: (i: number) => void): HTMLElement {
  stile(); return el('div', 'scelta-p', ...pezzi.map((o, i) => { const b = el('button', 'pezzo-p' + (i === scelto ? ' scelto' : ''), el('span', 'premio-o', iconaDi(o.id, o.piu, 64), o.piu > 0 && el('b', 'piu', '+' + o.piu)), el('b', 'nome-p', nomeOggetto(o))); b.setAttribute('aria-pressed', String(i === scelto)); f.suggerisci(b, () => (i === scelto ? null : schedaOggetto(o, cx.arch.stato!))); b.addEventListener('click', () => { f.nascondiScheda(); tocca(i); }); return b; }));
}
/** la scheda del pezzo scelto, DENTRO la finestra sotto i pezzi: due righe, e un tocco la apre intera lì dove sta. Una scheda che galleggia sul telefono copre sempre qualcosa. Prima di scegliere tiene il posto, così scegliendo non si sposta nulla */
export function schedaScelta(cx: Contesto, o: Oggetto | undefined, intera: boolean, gira: () => void): HTMLElement {
  stile(); if (!o) return el('div', 'scheda-p vuota', t('missioni.qui_scheda')); const freccia = copia(simbolo('freccia', 32)); freccia.classList.add('apri-i');
  const n = el('button', 'scheda-p' + (intera ? ' intera' : ''), intera ? schedaOggetto(o, cx.arch.stato!, { prezzo: '' }) : schedaBreve(o, cx.arch.stato!), freccia); n.setAttribute('aria-expanded', String(intera)); n.addEventListener('click', gira); return n;
}
/** il premio di una missione, in una riga: esperienza, Aurei, oggetti, titolo */
export function premioDi(cx: Contesto, f: Finestre, q: MissioneStoria, senzaPezzi = false): HTMLElement {
  const P = q.premio, s = cx.arch.stato!, cose: Oggetto[] = [...(senzaPezzi ? [] : pezziDi(cx, q)), ...(P.oggetti ?? []).map((o): Oggetto => ({ uid: '-', id: o.id, quanti: o.quanti, piu: 0, rarita: 'comune', livello: voceCatalogo(o.id).livello }) as Oggetto)];
  const icone = cose.map((o) => { const n = el('div', 'premio-o', iconaDi(o.id, o.piu, 56), o.quanti > 1 && el('b', 'piu', '×' + o.quanti)); f.suggerisci(n, () => schedaOggetto(o, s)); if (cx.tocco) n.addEventListener('click', () => f.mostraScheda(schedaOggetto(o, s), n.getBoundingClientRect(), true)); return n; }), scelta = cose.length > 1 && (P.pezzi?.length ?? 0) > 1;
  const voce = (icona: string, testo: string) => el('span', 'voce-p', copia(simbolo(icona, 40)), testo), titolo = P.titolo && (P.titolo === 'via' ? t(s.via ? 'incarichi.titolo_premio' : 'incarichi.titolo_via', { nome: s.via ? t('titolo.' + s.via) : '' }) : t('incarichi.titolo_premio', { nome: t('titolo.' + P.titolo) }));
  return el('div', 'premio', !!P.esperienza && el('span', 'esp-p', t('diario.esp', { n: num(Math.round(curvaDi(q.livello).expPerSalire * P.esperienza)) })), !!P.aurei && el('span', 'aur', copia(iconaOggetto('aurei', 1, 0, 32)), num(P.aurei)), ...icone.flatMap((n, i) => (i && scelta ? [el('small', '', t('missioni.oppure')), n] : [n])), cose.length === 1 && el('span', 'nome-p', nomeOggetto(cose[0]!)), !!titolo && voce('corona', titolo), !!P.libro && voce('abilita', t('incarichi.libro')), !!P.dono && voce('corona', t('incarichi.famiglio')), q.passi.some((p) => p.fai === 'stadio') && voce('sella', t('incarichi.cavallo')), !!q.subito?.canna && voce('corona', t('incarichi.canna')), !!P.puntiAbilita && voce('abilita', t('storia.premio', { n: P.puntiAbilita })));
}

export const incarichi: Costruttore = (cx, f) => {
  /** la scheda aperta: una alla volta */ let aperto = '';
  const freccia = () => { const k = copia(simbolo('freccia', 32)); k.classList.add('apri-i'); return k; };
  function apri(id: string) { aperto = aperto === id ? '' : id; f.nascondiScheda(); disegna(); nodo.querySelector('.caccia')?.scrollIntoView({ block: 'nearest' }); }
  /** due righe: il nome e a che punto si è, che cosa fare e che cosa si vince */
  function chiusa(q: MissioneStoria, s: StatoGiocatore) {
    const m = inCorso(s, q), k = m ? Math.max(0, passoAdesso(q, m)) : 0, p = q.passi[k]!, P = q.premio, cose = [...pezziDi(cx, q), ...(P.oggetti ?? []).map((o) => ({ id: o.id, piu: 0 }))].slice(0, 3);
    const b = el('button', 'riga-i' + (m?.pronta ? ' pronta' : ''), el('span', 't', titoloStoria(q)), el('span', 'stato', m && !m.pronta && p.quanti > 1 ? `${m.passi[k]?.fatti ?? 0} / ${p.quanti}` : t(m ? (m.pronta ? 'missioni.pronta' : 'missioni.in_corso') : 'missioni.nuova'), freccia()), el('span', 'cosa', m?.pronta ? t('storia.torna.' + q.a) : parolePasso(p)),
      el('span', 'p', !!P.esperienza && '+' + num(Math.round(curvaDi(q.livello).expPerSalire * P.esperienza)), ...cose.map((o) => iconaDi(o.id, o.piu, 40)), ...[P.titolo && 'corona', P.libro && 'abilita', P.dono && 'corona', P.puntiAbilita && 'abilita', q.passi.some((x) => x.fai === 'stadio') && 'sella', q.subito?.canna && 'corona'].filter(Boolean).map((x) => { const c = copia(simbolo(x as string, 32)); c.classList.add('s'); return c; }))); b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => apri(q.id)); return b;
  }
  function scheda(q: MissioneStoria, s: StatoGiocatore) {
    const m = inCorso(s, q), n = cartaMissione(cx, q, el('div', 'paga-i', premioDi(cx, f, q), !!m && !m.pronta && el('div', 'lascia-i', bottone(t('incarichi.lascia'), () => f.chiedi(t('incarichi.lascia_sicuro'), t('incarichi.lascia'), () => manda((op) => ({ t: 'missione', op, id: q.id, azione: 'lascia' }) as Comando)))))), h = n.querySelector('h4')!; h.append(freccia()); h.addEventListener('click', () => apri(q.id)); return n;
  }
  stile(); const nodo = el('div', 'missioni storia incarichi');
  const manda = (crea: (op: string) => Comando) => cx.operazione(crea);
  function disegna() {
    const s = cx.arch.stato, M = qui(cx.arch); if (!s || !M) return; const alto = nodo.scrollTop, tutti = incarichiDi(s, M), peso = (q: MissioneStoria) => { const m = inCorso(s, q); return m?.pronta ? 0 : m ? 1 : 2; }, lista = tutti.sort((a, b) => peso(a) - peso(b) || a.livello - b.livello), poi = INCARICHI.filter((q) => q.livello > s.livello && siPuoFare(q, M)).sort((a, b) => a.livello - b.livello)[0], titoli = s.titoli ?? [];
    nodo.replaceChildren(el('div', 'capo', el('span', '', t('incarichi.villaggio')), el('b', '', t('incarichi.fatti', { n: s.incarichi?.length ?? 0 }))),
      ...lista.map((q) => (q.id === aperto ? scheda(q, s) : chiusa(q, s))),
      ...(lista.length ? [] : [el('p', 'prossimo', poi ? t('incarichi.niente', { n: poi.livello }) : t('incarichi.niente_piu'))]),
      ...(lista.length && poi ? [el('div', 'tappa poi', el('i', '', ''), el('span', '', titoloStoria(poi)), el('small', '', t('storia.dal_livello', { n: poi.livello })))] : []),
      ...(titoli.length ? [el('div', 'capo', el('span', '', t('incarichi.titoli'))), el('p', 'spiega', t('incarichi.porta')), el('div', 'titoli-i', ...[null, ...titoli].map((k) => bottone(k ? t('titolo.' + k) : t('incarichi.nessun_titolo'), () => manda((op) => ({ t: 'titolo', op, id: k }) as Comando), (s.titolo ?? null) === k ? 'forte' : '')))] : []));
    nodo.scrollTop = alto;
  }
  disegna(); return { larga: 470, nodo, aggiorna(c) { if (c.has('missioni') || c.has('incarichi') || c.has('livello') || c.has('mappa') || c.has('titoli') || c.has('titolo') || c.has('storia')) disegna(); } };
};
