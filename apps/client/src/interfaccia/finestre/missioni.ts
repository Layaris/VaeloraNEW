// Missioni: le Cacce del Capitano (docs/10.3), prese e consegnate dal menu. Dice sempre cosa, dove e quanto manca; un tocco porta sul posto.
import type { Comando, Oggetto, StatoGiocatore, StatoMissione } from '@vaelora/protocol';
import { apparizioniDi, curvaDi, DATI, MOSTRI, oggettiCaccia, pezzoPer, premioCaccia, testiMissione, voceCatalogo } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { carta } from '../carta.ts';
import { bottone, copia, el, num, t, tr } from '../dom.ts';
import { iconaOggetto, simbolo } from '../icone-oggetti.ts';
import { iconaDi, nomeOggetto, schedaOggetto } from '../oggetti-ui.ts';
import { portaCripta } from './cripta.ts';
import { schedaScelta, sceltaPezzi } from './incarichi.ts';
import type { Costruttore } from './telaio.ts';

export const VERDE = { chiaro: '#eaffd4', medio: '#7fd858', scuro: '#1f5a18' };
const CACCE = DATI.cacce.cacce, QUANTE_DOPO = 3;
const quota = (testo: string) => Number(/^\d+/.exec(testo)?.[0] ?? 0) / 100;
type Branco = { x: number; z: number; raggio?: number };
/** i branchi di quel mostro nella mappa in cui si è, dal più vicino */
function branchi(cx: Pick<Contesto, 'arch'>, mostro: string): Branco[] {
  const io = cx.arch.enti.get(cx.arch.io), lontano = (b: { x: number; z: number }) => Math.hypot(b.x - (io?.x ?? 0), b.z - (io?.z ?? 0));
  const M = carta(cx.arch.mappa || 'valle_lumeria').mappa; return (M ? [...M.branchi, ...apparizioniDi(M)] : []).filter((b) => b.mostro === mostro).sort((a, b) => lontano(a) - lontano(b));
}
/** il più vicino */
export const branco = (cx: Contesto, mostro: string): { x: number; z: number } | null => branchi(cx, mostro)[0] ?? null;
/** dove andare a cacciarlo adesso: se si è già dentro al suo branco e non ne è rimasto nessuno, si va al prossimo; se quello è l'unico si aspetta (null) */
export function dovePortare(cx: Pick<Contesto, 'arch'>, mostro: string): Branco | null | undefined {
  const v = branchi(cx, mostro), b = v[0]; if (!b) return undefined; const io = cx.arch.enti.get(cx.arch.io), attorno = Math.max(10, b.raggio ?? 0);
  if (!io || Math.hypot(b.x - io.x, b.z - io.z) > attorno || [...cx.arch.enti.values()].some((n) => n.e.tipo === 'mostro' && n.e.modello === mostro && n.azione !== 'morto' && Math.hypot(n.x - b.x, n.z - b.z) < attorno * 2)) return b;
  return v[1] ?? null;
}
/** dove vive quel mostro: la zona, se è in questa mappa, altrimenti l'altra mappa */
function luogo(cx: Contesto, mostro: string): string {
  const z = MOSTRI.get(mostro)?.zona, qui = cx.arch.mappa || 'valle_lumeria', m = DATI.mappe.mappe.find((k) => k.zone.some((a) => a.id === z)) ?? DATI.mappe.mappe.find((k) => k.dungeon?.some((d) => d === z));
  if (!m) return ''; const zona = m.zone.find((a) => a.id === z); return tr(m.id === qui && zona ? zona.nome : m.nome);
}
export function portami(cx: Contesto, mostro: string) { const giu = MOSTRI.get(mostro)?.zona === 'cripta' && portaCripta(cx); if (giu) { cx.azione({ a: 'vai', x: giu.x, z: giu.z }); return cx.avviso(t('missioni.vado', { nome: t('cripta.nome') }), 'strada'); } const b = dovePortare(cx, mostro); if (b === null) return cx.avviso(t('missioni.rinascono'), 'normale'); if (!b) { cx.apri('mappa'); const l = luogo(cx, mostro); return cx.avviso(l ? t('missioni.vive_a', { nome: tr(MOSTRI.get(mostro)?.nome ?? ''), luogo: l }) : t('missioni.non_qui'), 'strada'); } cx.azione({ a: 'vai', x: b.x, z: b.z }); cx.avviso(t('missioni.vado', { nome: tr(MOSTRI.get(mostro)?.nome ?? '') }), 'strada'); }
/** la caccia che si può prendere adesso, o quella che aspetta il livello giusto */
export const prossima = (s: StatoGiocatore) => CACCE.find((c) => c.livello === (s.cacciaFatta ?? 0) + 1);
export const daPrendere = (s: StatoGiocatore) => { const c = prossima(s); return !!c && c.livello <= s.livello && !(s.missioni ?? []).some((m) => m.id === 'caccia_' + c.livello); };
export const titoloMissione = (m: Pick<StatoMissione, 'livello' | 'id'>) => (/^(storia|borgo)_/.test(m.id) ? t(testiMissione(m.id) + '.titolo') : t('missioni.caccia', { n: m.livello }));

export const missioni: Costruttore = (cx, f) => {
  const nodo = el('div', 'missioni');
  const manda = (id: string, azione: 'prendi' | 'consegna' | 'lascia', scelta?: string) => cx.operazione((op) => ({ t: 'missione', op, id, azione, ...(scelta && { scelta }) }) as Comando, (e) => {
    if (!e.ok || azione !== 'consegna') return; const d = e.dati as { esperienza: number; aurei: number; oggetto?: Pick<Oggetto, 'id' | 'piu'> };
    cx.avviso(t(d.oggetto ? 'missioni.premio_oggetto' : 'missioni.premio', { e: num(d.esperienza), a: num(d.aurei), nome: d.oggetto ? nomeOggetto(d.oggetto) : '' }), 'buono');
  });
  function consegna(id: string, m: StatoMissione, premi: Oggetto[]) {
    if (!m.scelte?.length) return manda(id, 'consegna');
let scelto = -1, intera = false; const posto = el('div'), ok = bottone('', () => { via(); manda(id, 'consegna', m.scelte![scelto]); }, 'forte'), via = f.domanda(el('p', '', t('missioni.scegli')), posto, el('div', 'fai', bottone(t('no'), () => via()), ok));
    const mostra = () => { posto.replaceChildren(sceltaPezzi(cx, f, premi, scelto, (i) => { scelto = i; mostra(); }), schedaScelta(cx, premi[scelto], intera, () => { intera = !intera; mostra(); })); ok.disabled = scelto < 0; ok.classList.toggle('manca', scelto < 0); ok.textContent = t(scelto < 0 ? 'missioni.scegli_pezzo' : 'missioni.prendi_questo'); }; mostra();
  }
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const fatte = s.cacciaFatta ?? 0, c = prossima(s), alto = nodo.scrollTop;
    const dentro: (Node | false)[] = [el('div', 'capo', el('span', '', t('missioni.del_capitano')), el('b', '', t('missioni.fatte', { n: fatte, su: CACCE.length })))];
    if (!c) dentro.push(el('p', 'spiega', t('missioni.finite'))); else {
      const id = 'caccia_' + c.livello, m = (s.missioni ?? []).find((k) => k.id === id), presto = s.livello < c.livello;
      const premi = premioCaccia(c.livello).map((p): Oggetto => { const oid = pezzoPer(s.classe, s.indossato.arma?.id, p); return { uid: '-', id: oid, quanti: 1, piu: p.piu, rarita: 'comune', livello: voceCatalogo(oid).serie ?? voceCatalogo(oid).livello }; });
      const righe = c.bersagli.map((b, i) => {
        const fatti = m?.passi[i]?.fatti ?? 0, basta = fatti >= b.quanti, dove = branco(cx, b.mostro), dato = MOSTRI.get(b.mostro), vai = el('button', 'tondo vai', copia(simbolo('freccia'))); vai.title = t(dove ? 'missioni.portami' : 'missioni.apri_mappa'); vai.addEventListener('click', () => { portami(cx, b.mostro); if (dove && cx.tocco) cx.chiudi(); });
        const barra = el('i', 'avanzo'); barra.style.setProperty('--v', String(Math.min(1, fatti / b.quanti)));
        return el('div', 'passo-m' + (basta ? ' fatto' : ''), el('div', 'chi', el('span', '', tr(dato?.nome ?? b.nome)), el('small', '', t('nome.livello', { n: dato?.livello ?? c.livello }) + ' · ' + (luogo(cx, b.mostro) || t('missioni.non_qui')))), el('div', 'conto', el('b', '', `${fatti} / ${b.quanti}`), barra), basta ? copia(simbolo('fatto', 48, VERDE)) : vai);
      });
      const oggetti = premi.map((o) => { const n = el('div', 'premio-o', iconaDi(o.id, o.piu, 56), el('b', 'piu', '+' + o.piu)); f.suggerisci(n, () => schedaOggetto(o, s)); if (cx.tocco) n.addEventListener('click', () => f.mostraScheda(schedaOggetto(o, s), n.getBoundingClientRect(), true)); return n; });
      const premio = el('div', 'premio', el('span', 'esp-p', t('diario.esp', { n: num(curvaDi(c.livello).expPerSalire * quota(c.esperienza)) })), el('span', 'aur', copia(iconaOggetto('aurei', 1, 0, 32)), num(c.aurei)), ...oggetti.flatMap((n, i) => (i ? [el('small', '', t('missioni.oppure')), n] : [n])), premi.length === 1 && el('span', 'nome-p', nomeOggetto(premi[0]!)), ...oggettiCaccia(c.livello).map((o) => { const n = el('div', 'premio-o', iconaDi(o.id, 0, 56)), v: Oggetto = { uid: '-', id: o.id, quanti: 1, piu: 0, rarita: 'comune', livello: 1 }; f.suggerisci(n, () => schedaOggetto(v, s)); if (cx.tocco) n.addEventListener('click', () => f.mostraScheda(schedaOggetto(v, s), n.getBoundingClientRect(), true)); return el('span', 'nome-p', n, nomeOggetto(v)); }));
      const fai = !m ? bottone(presto ? t('missioni.dal_livello', { n: c.livello }) : t('missioni.prendi'), () => manda(id, 'prendi'), 'forte grande') : m.pronta ? bottone(t('missioni.consegna'), () => consegna(id, m, premi), 'forte grande') : bottone(t('missioni.lascia'), () => f.chiedi(t('missioni.lascia_sicuro'), t('missioni.lascia'), () => manda(id, 'lascia')));
      fai.disabled = !m && presto; dentro.push(el('div', 'caccia' + (m?.pronta ? ' pronta' : ''), el('h4', '', t('missioni.caccia', { n: c.livello }), el('small', '', t(m ? (m.pronta ? 'missioni.pronta' : 'missioni.in_corso') : presto ? 'missioni.presto' : 'missioni.nuova'))), el('div', 'passi', ...righe), el('div', 'paga', el('div', 'capo', el('span', '', t('missioni.ricompensa'))), premio, fai)));
      const dopo = CACCE.filter((k) => k.livello > c.livello).slice(0, QUANTE_DOPO); if (dopo.length) dentro.push(el('div', 'capo', el('span', '', t('missioni.dopo'))), ...dopo.map((k) => el('div', 'riga', el('b', 'n', String(k.livello)), el('span', '', k.bersagli.map((b) => `${b.quanti} × ${tr(MOSTRI.get(b.mostro)?.nome ?? b.nome)}`).join(' · ')))));
    }
    nodo.replaceChildren(...dentro.filter((n): n is Node => !!n)); nodo.scrollTop = alto;
  }
  disegna(); return { larga: 470, nodo, aggiorna(c) { if (c.has('missioni') || c.has('cacciaFatta') || c.has('livello') || c.has('mappa')) disegna(); } };
};
