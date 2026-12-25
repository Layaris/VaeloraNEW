// Gli incarichi del Borgo nella finestra Missioni (docs/35, punto 5): quelli presi, quelli da prendere, il prossimo che arriva; per ognuno il premio. In fondo i titoli guadagnati, da portare sopra la testa.
import type { Comando, Oggetto } from '@vaelora/protocol';
import { curvaDi, INCARICHI, incarichiDi, type MissioneStoria, pezzoPer, siPuoFare, voceCatalogo } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, copia, el, num, t } from '../dom.ts';
import { iconaOggetto, simbolo } from '../icone-oggetti.ts';
import { iconaDi, nomeOggetto, schedaOggetto } from '../oggetti-ui.ts';
import { cartaMissione, inCorso, qui, titoloStoria } from './storia.ts';
import type { Costruttore, Finestre } from './telaio.ts';

const FOGLIO = `
.incarichi .caccia+.caccia{margin-top:10u}.incarichi .premio{flex-wrap:wrap;gap:6u 12u}.incarichi .premio .premio-o{width:44u;height:44u}.incarichi .premio .voce-p{display:flex;align-items:center;gap:6u;font-size:15.5u;color:#ffd98a}.incarichi .premio .voce-p .ic{width:19u;height:19u;flex:none}
.incarichi .lascia-i{display:flex;justify-content:flex-end;margin-top:6u}.incarichi .lascia-i .bt{min-height:34u;font-size:15u!important}.tocco .incarichi .lascia-i .bt{min-height:44px}.incarichi .prossimo{margin:10u 0 4u!important;font-size:16u;color:#cdbf9f}
.incarichi .titoli-i{display:flex;flex-wrap:wrap;gap:7u;margin:6u 0 4u}.incarichi .titoli-i .bt{min-height:36u;font-size:15.5u!important}.tocco .incarichi .titoli-i .bt{min-height:44px}
.tocco:not(.verticale) .missioni.incarichi{display:grid;grid-template-columns:1fr 1fr;gap:10u 14u;align-items:start}.tocco:not(.verticale) .missioni.incarichi>*{grid-column:1/3!important;grid-row:auto!important}.tocco:not(.verticale) .missioni.incarichi>.caccia{grid-column:auto!important;margin:0!important;height:100%;box-sizing:border-box}`;
const stile = () => { if (document.getElementById('stile-incarichi')) return; const s = document.createElement('style'); s.id = 'stile-incarichi'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };

/** i pezzi che dà, com'è fatto quello della propria classe */
export const pezziDi = (cx: Contesto, q: MissioneStoria): Oggetto[] => (q.premio.pezzi ?? []).map((p) => { const s = cx.arch.stato!, id = pezzoPer(s.classe, s.indossato.arma?.id, p); return { uid: '-', id, quanti: 1, piu: p.piu, rarita: p.rarita ?? 'comune', livello: voceCatalogo(id).serie ?? voceCatalogo(id).livello } as Oggetto; });
/** il premio di una missione, in una riga: esperienza, Aurei, oggetti, titolo */
export function premioDi(cx: Contesto, f: Finestre, q: MissioneStoria): HTMLElement {
  const P = q.premio, s = cx.arch.stato!, cose: Oggetto[] = [...pezziDi(cx, q), ...(P.oggetti ?? []).map((o): Oggetto => ({ uid: '-', id: o.id, quanti: o.quanti, piu: 0, rarita: 'comune', livello: voceCatalogo(o.id).livello }) as Oggetto)];
  const icone = cose.map((o) => { const n = el('div', 'premio-o', iconaDi(o.id, o.piu, 56), o.quanti > 1 && el('b', 'piu', '×' + o.quanti)); f.suggerisci(n, () => schedaOggetto(o, s)); if (cx.tocco) n.addEventListener('click', () => f.mostraScheda(schedaOggetto(o, s), n.getBoundingClientRect(), true)); return n; }), scelta = (P.pezzi?.length ?? 0) > 1;
  const voce = (icona: string, testo: string) => el('span', 'voce-p', copia(simbolo(icona, 40)), testo), titolo = P.titolo && (P.titolo === 'via' ? t(s.via ? 'incarichi.titolo_premio' : 'incarichi.titolo_via', { nome: s.via ? t('titolo.' + s.via) : '' }) : t('incarichi.titolo_premio', { nome: t('titolo.' + P.titolo) }));
  return el('div', 'premio', !!P.esperienza && el('span', 'esp-p', t('diario.esp', { n: num(Math.round(curvaDi(q.livello).expPerSalire * P.esperienza)) })), !!P.aurei && el('span', 'aur', copia(iconaOggetto('aurei', 1, 0, 32)), num(P.aurei)), ...icone.flatMap((n, i) => (i && scelta ? [el('small', '', t('missioni.oppure')), n] : [n])), cose.length === 1 && el('span', 'nome-p', nomeOggetto(cose[0]!)), !!titolo && voce('corona', titolo), !!P.libro && voce('abilita', t('incarichi.libro')), !!P.dono && voce('corona', t('incarichi.famiglio')), q.passi.some((p) => p.fai === 'stadio') && voce('sella', t('incarichi.cavallo')), !!q.subito?.canna && voce('corona', t('incarichi.canna')), !!P.puntiAbilita && voce('abilita', t('storia.premio', { n: P.puntiAbilita })));
}

export const incarichi: Costruttore = (cx, f) => {
  stile(); const nodo = el('div', 'missioni storia incarichi');
  const manda = (crea: (op: string) => Comando) => cx.operazione(crea);
  function disegna() {
    const s = cx.arch.stato, M = qui(cx.arch); if (!s || !M) return; const alto = nodo.scrollTop, tutti = incarichiDi(s, M), peso = (q: MissioneStoria) => { const m = inCorso(s, q); return m?.pronta ? 0 : m ? 1 : 2; }, lista = tutti.sort((a, b) => peso(a) - peso(b) || a.livello - b.livello), poi = INCARICHI.filter((q) => q.livello > s.livello && siPuoFare(q, M)).sort((a, b) => a.livello - b.livello)[0], titoli = s.titoli ?? [];
    nodo.replaceChildren(el('div', 'capo', el('span', '', t('incarichi.villaggio')), el('b', '', t('incarichi.fatti', { n: s.incarichi?.length ?? 0 }))),
      ...lista.map((q) => { const m = inCorso(s, q); return cartaMissione(cx, q, el('div', '', el('div', 'paga', el('div', 'capo', el('span', '', t('missioni.ricompensa'))), premioDi(cx, f, q)), !!m && !m.pronta && el('div', 'lascia-i', bottone(t('incarichi.lascia'), () => f.chiedi(t('incarichi.lascia_sicuro'), t('incarichi.lascia'), () => manda((op) => ({ t: 'missione', op, id: q.id, azione: 'lascia' }) as Comando)))))); }),
      ...(lista.length ? [] : [el('p', 'prossimo', poi ? t('incarichi.niente', { n: poi.livello }) : t('incarichi.niente_piu'))]),
      ...(lista.length && poi ? [el('div', 'tappa poi', el('i', '', ''), el('span', '', titoloStoria(poi)), el('small', '', t('storia.dal_livello', { n: poi.livello })))] : []),
      ...(titoli.length ? [el('div', 'capo', el('span', '', t('incarichi.titoli'))), el('p', 'spiega', t('incarichi.porta')), el('div', 'titoli-i', ...[null, ...titoli].map((k) => bottone(k ? t('titolo.' + k) : t('incarichi.nessun_titolo'), () => manda((op) => ({ t: 'titolo', op, id: k }) as Comando), (s.titolo ?? null) === k ? 'forte' : '')))] : []));
    nodo.scrollTop = alto;
  }
  disegna(); return { larga: 470, nodo, aggiorna(c) { if (c.has('missioni') || c.has('incarichi') || c.has('livello') || c.has('mappa') || c.has('titoli') || c.has('titolo') || c.has('storia')) disegna(); } };
};
