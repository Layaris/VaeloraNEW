// La Storia nella finestra Missioni (docs/10.2, 17): i passaggi dell'atto accanto alle Cacce del Capitano, che cosa fare adesso e un tocco per andarci. Finché nessun atto è approvato (dati/missioni-storia.json) non si vede niente: solo le cacce.
// Qui stanno anche le parole e la strada di ogni passo: le usano il riquadro a destra (hud.ts) e il dialogo (dialogo.ts).
import type { StatoGiocatore, StatoMissione } from '@vaelora/protocol';
import { MOSTRI, STORIA, storiaAccesa, storiaDi, vociStoria, type MissioneStoria, type PassoStoria } from '@vaelora/shared';
import { carta } from '../carta.ts';
import type { Contesto } from '../contesto.ts';
import { bottone, copia, el, t, tr } from '../dom.ts';
import { simbolo } from '../icone-oggetti.ts';
import { portami, VERDE } from './missioni.ts';
import type { Corpo, Costruttore, Finestre } from './telaio.ts';

const FOGLIO = `
.dal-capitano>.linguette{margin-bottom:9u}.storia .trama{margin:2u 0 4u!important;font-size:16u;line-height:1.3;color:#d8caa8}.storia .capo b{white-space:nowrap}
.storia .tappa{display:flex;align-items:center;gap:11u;min-height:36u;padding:0 6u;border-bottom:1u solid #3a2f20;font-size:16.5u}.storia .tappa>i{flex:none;width:26u;text-align:center;font:600 16u Cinzel,serif;color:#a8966e}.storia .tappa>.ic{flex:none;width:20u;height:20u;margin:0 3u}.storia .tappa span{flex:1;min-width:0}.storia .tappa small{font-size:14.5u;color:#b3a585;white-space:nowrap;text-transform:lowercase}
.storia .tappa.fatta span{color:#a9c98f}.storia .tappa.poi span{color:#b8a988}.storia .caccia h4 small{white-space:nowrap}.storia .passo-m .chi span{line-height:1.2}.storia .passo-m .conto{width:auto;min-width:44u}.tocco .storia .passo-m .vai{width:max(38u,44px);height:max(38u,44px)}
.storia .manca{margin:6u 0 0!important;font-size:14.5u;color:#cdbf9f}.storia .caccia .grande{margin-top:10u}.storia .fine-atto{display:flex;align-items:center;gap:8u;margin:9u 6u 0!important;font-size:15.5u;color:#ffd98a}.storia .fine-atto .ic{width:20u;height:20u;flex:none}
.tocco:not(.verticale) .storia{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);gap:0 18u;align-content:start}.tocco:not(.verticale) .storia>:is(.capo,.trama){grid-column:1/3}.tocco:not(.verticale) .storia .caccia{grid-column:1;grid-row:3/span 8;display:flex;flex-direction:column;margin:2u 0 0;padding:5u 10u 8u}.tocco:not(.verticale) .storia .caccia .grande{margin:auto 0 0}.tocco:not(.verticale) .storia :is(.tappa,.fine-atto){grid-column:2}.tocco:not(.verticale) .storia .tappa{min-height:32u}.tocco:not(.verticale) .storia .fine-atto{margin:5u 6u 0!important}.tocco:not(.verticale) .storia:not(:has(.caccia)) :is(.tappa,.fine-atto){grid-column:auto}
.tocco:not(.verticale) .dal-capitano>.linguette{margin-bottom:2u}`;
const stile = () => { if (document.getElementById('stile-storia')) return; const s = document.createElement('style'); s.id = 'stile-storia'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };

export const titoloStoria = (q: MissioneStoria) => t(`storia.${q.id.slice(7)}.titolo`);
const inCorso = (s: StatoGiocatore, q: MissioneStoria) => s.missioni?.find((m) => m.id === q.id);
/** le parole di un passo: che cosa fare */
export const parolePasso = (p: PassoStoria) => (p.fai === 'parla' ? t('storia.parla.' + p.cosa) : t('storia.passo.' + p.fai, { n: p.fai === 'caccia' ? p.cosa : p.quanti, nome: p.fai === 'uccidi' ? tr(MOSTRI.get(p.cosa)?.nome ?? p.cosa) : '' }));
/** il passo da fare adesso, tra quelli ancora aperti */
const passoAdesso = (q: MissioneStoria, m: StatoMissione) => q.passi.findIndex((p, i) => (m.passi[i]?.fatti ?? 0) < p.quanti);
/** la caccia presa e non finita che questo passo chiede: nel riquadro si conta lei, con il titolo della storia */
const cacciaDi = (s: StatoGiocatore, p?: PassoStoria) => (p?.fai === 'caccia' ? s.missioni?.find((c) => c.id === 'caccia_' + p.cosa) : undefined);
/** una riga sola: che cosa fare adesso per la storia, e a che punto si è ("Volpe Rossa", "3/7") */
export function vocePasso(s: StatoGiocatore, q: MissioneStoria): { testo: string; conto?: string } {
  const m = inCorso(s, q); if (!m) return { testo: t('storia.parla.' + q.da) }; if (m.pronta) return { testo: t('storia.torna.' + q.a) }; const i = passoAdesso(q, m), p = q.passi[i]!, c = cacciaDi(s, p), manca = c?.passi.find((k) => k.fatti < k.quanti);
  if (c) return manca ? { testo: tr(MOSTRI.get(manca.cosa)?.nome ?? manca.cosa), conto: `${manca.fatti}/${manca.quanti}` } : { testo: t('storia.torna.capitano') };
  return { testo: parolePasso(p), ...(p.quanti > 1 && { conto: `${m.passi[i]?.fatti ?? 0}/${p.quanti}` }) };
}
/** questa persona ha qualcosa da dire a chi gioca, adesso */
export const parlaPer = (s: StatoGiocatore | null | undefined, chi: string) => { const v = s && vociStoria(s); return !!v && v.chi === chi && (v.che !== 'da' || v.q.livello <= s.livello); };
/** quello che il riquadro a destra segue: prima la storia (anche il passaggio ancora da prendere, se il livello basta), poi le cacce. Il telefono ne mostra una sola. La caccia che la storia sta chiedendo non si ripete: è già nella sua riga */
export function daSeguire(s: StatoGiocatore | null | undefined): (StatoMissione & { storia?: MissioneStoria })[] {
  if (!s) return []; const q = storiaDi(s), altre = (s.missioni ?? []).filter((m) => m.tipo !== 'storia'), m = q && inCorso(s, q); if (!q || (!m && q.livello > s.livello)) return altre;
  const sua = m && !m.pronta ? cacciaDi(s, q.passi[passoAdesso(q, m)]) : undefined; return [{ ...(m ?? { id: q.id, tipo: 'storia' as const, livello: q.livello, passi: [], pronta: false }), storia: q }, ...altre.filter((k) => k !== sua)];
}
const lontana = (cx: Contesto, chi: string) => { const d = cx.dove(chi); return !!d && !d.vicina; };
/** va dalla persona; se è già vicina, o se questa mappa non ce l'ha ancora, il dialogo si apre subito */
export function raggiungi(cx: Contesto, chi: string) { if (lontana(cx, chi)) cx.vaiDa(chi); else cx.apri('dialogo', chi); }
/** la finestra di mestiere di ogni persona della storia */
export const FINESTRA_DI: Record<string, [string, string?]> = { capitano: ['missioni', 'capitano'], fabbro: ['fabbro'], maestro_vie: ['abilita', 'maestro_vie'], saggio: ['saggio', 'saggio'], stalliere: ['stalliere', 'stalliere'] };
const daLui = (cx: Contesto, chi: string) => { if (lontana(cx, chi)) cx.vaiDa(chi); else cx.apri(...FINESTRA_DI[chi]!); };
/** porta dove si fa il passo di adesso, o apre la finestra giusta */
export function vaiAlPasso(cx: Contesto, q: MissioneStoria, quale?: number) {
  const s = cx.arch.stato; if (!s) return; const m = inCorso(s, q); if (!m) return raggiungi(cx, q.da); if (m.pronta) return raggiungi(cx, q.a); const p = q.passi[quale ?? passoAdesso(q, m)]; if (!p) return;
  const cammina = (f: () => void) => { if (cx.tocco) cx.chiudi(); f(); };
  switch (p.fai) {
    case 'parla': return raggiungi(cx, p.cosa); case 'indossa': return cx.apri('borsa'); case 'grado': return daLui(cx, 'fabbro'); case 'via': return daLui(cx, 'maestro_vie'); case 'prestito': return daLui(cx, 'stalliere');
    case 'sella': return cammina(() => cx.invia({ t: 'sella' })); case 'uccidi': return cammina(() => portami(cx, p.cosa));
    case 'caccia': { const c = s.missioni?.find((k) => k.id === 'caccia_' + p.cosa), manca = c && !c.pronta && c.passi.find((k) => k.fatti < k.quanti); return manca ? cammina(() => portami(cx, manca.cosa)) : cx.apri('missioni', 'capitano'); }
    case 'pietra': { // la Pietra che si vede, se ce n'è una; altrimenti il posto più vicino dove cadono
      const io = cx.arch.enti.get(cx.arch.io), via = (a: { x: number; z: number }) => Math.hypot(a.x - (io?.x ?? 0), a.z - (io?.z ?? 0)), vere = [...cx.arch.enti.values()].filter((e) => e.e.tipo === 'pietra' && e.azione !== 'morto'), k = [...(vere.length ? vere : (carta(cx.arch.mappa || 'valle_lumeria').mappa?.pietre ?? []))].sort((a, b) => via(a) - via(b))[0];
      if (!k) return cx.apri('mappa'); return cammina(() => { cx.azione({ a: 'vai', x: k.x, z: k.z }); cx.avviso(t('storia.una_pietra'), 'strada'); });
    }
  }
}

const storia: Costruttore = (cx) => {
  stile(); const nodo = el('div', 'missioni storia');
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const q = storiaDi(s), atto = q?.atto ?? STORIA[Math.max(0, (s.storia ?? 0) - 1)]!.atto, di = STORIA.filter((k) => k.atto === atto), fatte = di.filter((k) => k.numero <= (s.storia ?? 0)).length;
    const righe = di.map((k, i) => {
      if (k !== q) { const fatta = k.numero <= (s.storia ?? 0); return el('div', 'tappa ' + (fatta ? 'fatta' : 'poi'), fatta ? copia(simbolo('fatto', 40, VERDE)) : el('i', '', String(i + 1)), el('span', '', titoloStoria(k)), !fatta && el('small', '', t('storia.dal_livello', { n: k.livello }))); }
      const m = inCorso(s, k), presto = !m && k.livello > s.livello, chi = m?.pronta ? k.a : k.da;
      const passi = k.passi.map((p, j) => { const n = m?.passi[j]?.fatti ?? 0, basta = n >= p.quanti, vai = el('button', 'tondo vai', copia(simbolo('freccia'))); vai.title = t('missioni.portami'); vai.addEventListener('click', () => vaiAlPasso(cx, k, j));
        return el('div', 'passo-m' + (basta ? ' fatto' : ''), el('div', 'chi', el('span', '', parolePasso(p))), p.quanti > 1 && el('div', 'conto', el('b', '', `${n} / ${p.quanti}`)), basta ? copia(simbolo('fatto', 48, VERDE)) : m && vai); });
      const via = (!m || m.pronta) && bottone(presto ? t('storia.dal_livello', { n: k.livello }) : t((m ? 'storia.torna.' : 'storia.parla.') + chi), () => raggiungi(cx, chi), 'forte grande'); if (via) via.disabled = presto;
      const nota = !!via && !presto && !cx.dove(chi) && el('p', 'manca', t('storia.lontana'));
      return el('div', 'caccia' + (m?.pronta ? ' pronta' : ''), el('h4', '', titoloStoria(k), el('small', '', t(m ? (m.pronta ? 'missioni.pronta' : 'missioni.in_corso') : presto ? 'missioni.presto' : 'missioni.nuova'))), el('div', 'passi', ...passi), nota, via);
    });
    nodo.replaceChildren(el('div', 'capo', el('span', '', `${t('storia.atto', { n: atto })} · ${t(`storia.atto${atto}.titolo`)}`), el('b', '', t('missioni.fatte', { n: fatte, su: di.length }))), el('p', 'trama', q ? t(`storia.atto${atto}.trama`) : t('storia.finita')), ...righe, ...(q ? [el('p', 'fine-atto', copia(simbolo('corona', 40)), t('storia.premio_atto'))] : []));
  }
  disegna(); return { larga: 470, nodo, aggiorna(c) { if (c.has('missioni') || c.has('storia') || c.has('livello') || c.has('mappa')) disegna(); } };
};
/** La finestra Missioni con le linguette: si apre sulla storia finché ce n'è, dal Capitano (dato 'capitano') sulle cacce. Con la storia spenta è la finestra delle cacce e basta. */
export const conStoria = (cacce: Costruttore): Costruttore => (cx: Contesto, f: Finestre, dati?: string) => {
  if (!storiaAccesa()) return cacce(cx, f, dati);
  stile(); const s = cx.arch.stato, nodo = el('div', 'dal-capitano'); let quale = dati === 'capitano' || !s || !storiaDi(s) ? 'cacce' : 'storia', dentro: Corpo = null!;
  const voce = (k: string, chiave: string) => { const b = el('button', k === quale ? 'si' : '', t(chiave)); b.addEventListener('click', () => { if (k !== quale) { dentro.chiusa?.(); quale = k; apri(); } }); return b; };
  const apri = () => { f.nascondiScheda(); dentro = (quale === 'storia' ? storia : cacce)(cx, f); nodo.replaceChildren(el('div', 'linguette', voce('storia', 'storia.linguetta'), voce('cacce', 'storia.cacce')), dentro.nodo); };
  apri(); return { larga: 470, nodo, aggiorna(c) { dentro.aggiorna?.(c); }, ogni() { dentro.ogni?.(); }, chiusa() { dentro.chiusa?.(); } };
};
