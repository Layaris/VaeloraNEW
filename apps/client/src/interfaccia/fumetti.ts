// Fumetti sopra la testa di chi scrive ai vicini (docs/16.1). Pochi alla volta, solo testo, e spariscono da soli: in piazza non devono coprire il gioco.
import type { Evento, IdEntita } from '@vaelora/protocol';
import type { VistaMondo } from '../contratti.ts';
import type { Contesto } from './contesto.ts';
import { el } from './dom.ts';

/** quanti insieme, secondi che restano (di più se il testo è lungo), altezza in metri, quanto lasciare per il nome in unità, distanza massima in metri */ const INSIEME = 8, RESTA = 4, PER_LETTERA = 0.05, ALTEZZA = 2.35, NOME = 56, LONTANO = 40;
const FOGLIO = `
.fumetti{position:absolute;inset:0;overflow:hidden;pointer-events:none}.fumetto{position:absolute;left:0;top:0;max-width:230u;padding:5u 11u;font-size:15.5u;line-height:1.2;color:#2a1c0c;background:#f6ead0f0;border:1.5u solid #7a5a2c;border-radius:10u;box-shadow:0 2u 7u #0009;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;will-change:transform;visibility:hidden}
.con-finestra .fumetti{display:none}`;
export function creaFumetti(cx: Contesto) {
  if (!document.getElementById('stile-fumetti')) { const s = document.createElement('style'); s.id = 'stile-fumetti'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); }
  const suolo = el('div', 'fumetti'), vivi = new Map<IdEntita, { n: HTMLElement; fino: number; w: number; h: number }>(); cx.radice.prepend(suolo);
  const via = (id: IdEntita) => { vivi.get(id)?.n.remove(); vivi.delete(id); };
  return {
    evento(e: Evento) {
      if (e.t === 'benvenuto') { for (const id of [...vivi.keys()]) via(id); return; } if (e.t !== 'chat' || e.canale !== 'vicini' || !e.da) return;
      const id = [...cx.arch.enti].find(([, n]) => n.e.tipo === 'giocatore' && n.e.nome === e.da)?.[0]; if (id === undefined) return; via(id); if (vivi.size >= INSIEME) via(vivi.keys().next().value!);
      const n = el('div', 'fumetto', e.testo); suolo.append(n); vivi.set(id, { n, fino: cx.arch.ora + RESTA + e.testo.length * PER_LETTERA, w: n.offsetWidth, h: n.offsetHeight });
    },
    aggiorna(v: VistaMondo) {
      for (const [id, f] of vivi) {
        if (cx.arch.ora > f.fino || !cx.arch.enti.has(id)) { via(id); continue; }
        const p = v.sulloSchermo(id, ALTEZZA), si = !!p && p.distanza < LONTANO; f.n.style.visibility = si ? 'visible' : 'hidden'; if (si) f.n.style.transform = `translate(${Math.round(p.x - f.w / 2)}px,${Math.round(p.y - f.h - NOME * cx.u)}px)`;
      }
    },
  };
}
