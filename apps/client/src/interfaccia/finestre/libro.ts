// LEGGERE UN LIBRO D'ABILITÀ (docs/03.3): prima si dice quante volte riesce, poi si vede com'è andata. Il caso lo decide la simulazione.
import type { Comando, StatoAbilita } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, copia, el, t } from '../dom.ts';
import { iconaAbilita } from '../icone-abilita.ts';
import { NOME_ABILITA } from '../hud.ts';
import type { Finestre } from './telaio.ts';

const G = DATI.regole.abilita.gradi, R = DATI.regole.abilita.lettura.riuscita;
export const PASSI = Number(/\d+/.exec(G.B.come)![0]);
/** a quale grado portano i libri, e quante volte su 10 riesce una lettura. Niente: a questa abilità i libri non servono */
export const lettura = (a: StatoAbilita | undefined) => { const poi = a?.grado === 'C' ? 'B' as const : a?.grado === 'B' ? 'A' as const : null; return poi && { poi, su10: Math.round(R[poi] * 10), livello: G[poi].livelloMinimo }; };

export function leggiLibro(cx: Contesto, f: Finestre, id: string, casella: () => number) {
  const a = cx.arch.stato!.abilita.find((k) => k.id === id)!, L = lettura(a)!, prima = a.libri ?? 0, da = a.grado!, manca = Math.ceil(((a.leggiA ?? 0) - cx.arch.ora) / 60);
  const tacche = (n: number, nuova = false) => el('div', 'tacche', el('b', 'da', da), ...Array.from({ length: PASSI }, (_, i) => el('i', (i < n ? 'si' : '') + (nuova && i === n - 1 ? ' nuova' : ''))), el('b', 'a', L.poi));
  const testa = () => el('div', 'casella ferma grande', copia(iconaAbilita(id)), el('div', 'bordo')), nome = NOME_ABILITA.get(id) ?? '';
  const pagina = el('div', 'lettura'), via = f.domanda(pagina), chiudi = (testo: string) => bottone(t(testo), () => via());
  // l'ultimo passo aspetta il livello del grado: si dice prima, il libro non si consuma
  const presto = prima + 1 >= PASSI && cx.arch.stato!.livello < L.livello;
  const leggi = bottone(t('libro.leggi'), () => {
    leggi.disabled = true;
    cx.operazione((op) => ({ t: 'usa', op, casella: casella() }) as Comando, (e) => {
      if (!e.ok) return via(); const d = e.dati as { riuscito: boolean; libri: number; grado: string }, salita = d.riuscito && d.grado !== da, n = salita ? PASSI : d.libri;
      pagina.className = 'lettura ' + (d.riuscito ? 'bene' : 'male');
      pagina.replaceChildren(testa(), el('h4', '', t(d.riuscito ? 'libro.riuscita' : 'libro.fallita')), tacche(n, d.riuscito), el('p', '', salita ? t('ogg.grado', { nome, g: d.grado }) : t(d.riuscito ? 'libro.avanti' : 'libro.resta', { nome, n, su: PASSI })), chiudi('libro.chiudi'));
    });
  }, 'forte'); leggi.disabled = presto;
  pagina.append(testa(), el('h4', '', nome), tacche(prima), el('p', '', t('libro.passi', { n: prima, su: PASSI, g: L.poi })), el('p', 'quante', t('libro.riesce', { n: L.su10 })),
    el('p', 'spiega', t('libro.spiega')), ...(presto ? [el('p', 'spiega no', t('libro.livello', { n: L.livello }))] : manca > 0 ? [el('p', 'spiega', t('libro.aspetta', { t: manca >= 60 ? t('abilita.tra_ore', { o: Math.floor(manca / 60), m: manca % 60 }) : t('abilita.tra_minuti', { m: manca }) }))] : []), el('div', 'due', chiudi('libro.non_ora'), leggi));
}
