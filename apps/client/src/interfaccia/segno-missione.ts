// Il segno sopra chi ha una missione (docs/10.8): una pergamena luminosa sopra il nome, oro se è nuova, azzurra se è da consegnare, grigia se il livello non basta.
// Oggi le missioni sono le Cacce del Capitano, la storia e gli incarichi del Borgo; chi ne aggiunge altre le mette in `missioniDi`, e segno, minimappa e mappa le mostrano da soli.
import { storiaAccesa, voci, vociStoria } from '@vaelora/shared';
import type { Archivio } from './archivio.ts';
import type { VistaMondo } from '../contratti.ts';
import { sopraTesta } from './altezze.ts';
import type { Contesto } from './contesto.ts';
import { el } from './dom.ts';
import { prossima } from './finestre/missioni.ts';
import { oggi, qui } from './finestre/storia.ts';
import { iconaSegno, type Pergamena } from './segni.ts';

const URGE: Record<Pergamena, number> = { alta: 0, nuova: 1, pronta: 2 };
/** persona della mappa -> che pergamena ha per chi gioca; manca se non ha niente, o se la missione è già in corso */
export function missioniDi(a: Pick<Archivio, 'mappa' | 'stato'>): Map<string, Pergamena> {
  const v = new Map<string, Pergamena>(), s = a.stato; if (!s) return v; const mappa = qui(a); const c = prossima(s), m = c && (s.missioni ?? []).find((k) => k.id === 'caccia_' + c.livello), q = vociStoria(s, mappa);
  // chi ha più cose da dire mostra la più urgente: da consegnare, poi nuova, poi quella che aspetta il livello
  const metti = (chi: string, che: Pergamena) => { const prima = v.get(chi); if (!prima || URGE[che] > URGE[prima]) v.set(chi, che); };
  if (m?.pronta) metti('capitano', 'pronta'); else if (c && !m) metti('capitano', c.livello <= s.livello ? 'nuova' : 'alta');
  if (q) metti(q.chi, q.che !== 'da' ? 'pronta' : q.q.livello <= s.livello ? 'nuova' : 'alta');
  if (mappa && storiaAccesa()) for (const k of voci(s, mappa, oggi())) if (!k.q.numero) metti(k.chi, k.che !== 'da' ? 'pronta' : 'nuova'); return v;
}
/** quanto è grande, in unità; sotto quanto non scende mai, in pixel; da che distanza comincia a rimpicciolire, metri; spazio che lascia per il nome quando non si legge */ const LATO = 40, MINIMO = 22, INTERO = 14, ARIA = 0.5;
const FOGLIO = `
.segni-missione{position:absolute;inset:0;overflow:hidden;pointer-events:none}.segno-m{position:absolute;left:0;top:0;width:${LATO}u;height:${LATO}u;transform-origin:50% 100%;visibility:hidden}.segno-m canvas{width:100%;height:100%;display:block;animation:segno-m 2.2s ease-in-out infinite}
.segno-m.nuova canvas{filter:drop-shadow(0 0 5u #ffcf4a) drop-shadow(0 0 13u #ffb020)}.segno-m.pronta canvas{filter:drop-shadow(0 0 5u #8fe2ff) drop-shadow(0 0 13u #3ab4ff)}.segno-m.alta canvas{animation:none;opacity:.86;filter:drop-shadow(0 1u 3u #000)}
@keyframes segno-m{50%{transform:translateY(-4u)}}@media(prefers-reduced-motion:reduce){.segno-m canvas{animation:none}}.con-finestra .segni-missione{display:none}`;
export function creaSegnoMissione(cx: Contesto) {
  if (!document.getElementById('stile-segno-m')) { const s = document.createElement('style'); s.id = 'stile-segno-m'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); }
  const suolo = el('div', 'segni-missione'), segni = new Map<string, { n: HTMLElement; tipo: string }>(); cx.radice.prepend(suolo); /** chi ha che cosa si rilegge cinque volte al secondo, o subito se cambia la scheda: a ogni fotogramma creava memoria per niente */ let chi = new Map<string, Pergamena>(), stato: Archivio['stato'] | undefined, fatto = -9;
  return {
    /** cima: dove è finito il nome di qualcuno, se si legge */ aggiorna(v: VistaMondo, pieni: DOMRect[], cima: (id: number) => readonly number[] | undefined, copreNomi: (id: number, x: number, y: number, g: number) => boolean) {
      if (cx.arch.stato !== stato || Math.abs(cx.arch.ora - fatto) > 0.2) { stato = cx.arch.stato; fatto = cx.arch.ora; chi = missioniDi(cx.arch); } for (const [id, s] of segni) if (chi.get(id) !== s.tipo) { s.n.remove(); segni.delete(id); } if (!chi.size) return; const visti = new Set<string>();
      for (const [id, e] of cx.arch.enti) {
        const tipo = e.e.tipo === 'png' && chi.get(e.e.modello); if (!tipo || visti.has(e.e.modello)) continue; const testa = v.sulloSchermo(id, sopraTesta(e.e)); if (!testa) continue; const p = { ...testa }, c = cima(id); visti.add(e.e.modello);
        let s = segni.get(e.e.modello); if (!s) { segni.set(e.e.modello, (s = { n: el('div', 'segno-m ' + tipo, iconaSegno(tipo)), tipo })); suolo.append(s.n); }
        // si vede da lontano: rimpicciolisce poco, e mai sotto una misura che si legge. Sta sopra il nome; se il nome non si vede, sopra la testa
        const lato = LATO * cx.u, k = Math.max(MINIMO / lato, Math.min(1, INTERO / p.distanza)), g = lato * k, su = (c ? c[1]! - 2 : p.y - g * ARIA) - g, posti: [number, number][] = [[(c ? c[0]! + c[2]! / 2 : p.x) - g / 2, Math.max(2, su)]];
        if (c) posti.push([c[0]! + c[2]!, c[1]! + c[3]! / 2 - g / 2], [c[0]! - g, c[1]! + c[3]! / 2 - g / 2]); else for (const d of [0.8, -0.8, 1.6, -1.6, 2.4, -2.4]) posti.push([posti[0]![0] + d * g, posti[0]![1]]); // se sopra c'è l'interfaccia si mette accanto al nome, o si scosta quel poco che basta
        const buoni = posti.filter(([x, y]) => x > 0 && x + g < cx.radice.clientWidth && y + g < cx.radice.clientHeight && pieni.every((r) => x >= r.right || x + g <= r.x || y >= r.bottom || y + g <= r.y)), dove = buoni.find(([x, y]) => !copreNomi(id, x, y, g)) ?? buoni[0]; // prima dove non copre il nome di un altro
        s.n.style.visibility = dove ? 'visible' : 'hidden'; if (dove) s.n.style.transform = `translate(${Math.round(dove[0] - (lato - g) / 2)}px,${Math.round(dove[1] - (lato - g))}px) scale(${k.toFixed(2)})`;
      }
      for (const [id, s] of segni) if (!visti.has(id)) s.n.style.visibility = 'hidden';
    },
  };
}
