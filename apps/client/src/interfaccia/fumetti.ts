// Fumetti sopra la testa di chi scrive ai vicini (docs/16.1). Pochi alla volta, solo testo, e spariscono da soli: in piazza non devono coprire il gioco.
import type { Evento, IdEntita } from '@vaelora/protocol';
import type { VistaMondo } from '../contratti.ts';
import type { Contesto } from './contesto.ts';
import { el } from './dom.ts';

/** quanti insieme, secondi che restano (di più se il testo è lungo), altezza in metri, quanto lasciare per il nome in unità, distanza massima in metri */ const INSIEME = 8, RESTA = 4, PER_LETTERA = 0.05, ALTEZZA = 2.35, NOME = 56, LONTANO = 40;
const FOGLIO = `
.fumetti{position:absolute;inset:0;overflow:hidden;pointer-events:none}.fumetto{position:absolute;left:0;top:0;max-width:230u;padding:5u 11u;font-size:15.5u;line-height:1.2;color:#2a1c0c;background:#f6ead0f0;border:1.5u solid #7a5a2c;border-radius:10u;box-shadow:0 2u 7u #0009;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;will-change:transform;visibility:hidden}.verticale .fumetto{max-width:112u;box-sizing:border-box;padding:4u 8u;font-size:15u;-webkit-line-clamp:4}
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
    /** pieni: i rettangoli dell'interfaccia, dove un fumetto non va mai. Torna i posti presi: i nomi degli altri li lasciano liberi */ aggiorna(v: VistaMondo, pieni: DOMRect[], cima: (id: IdEntita) => readonly number[] | undefined): [IdEntita, number[]][] {
      const messi: [IdEntita, number[]][] = [], W = cx.radice.clientWidth, H = cx.radice.clientHeight, usati: [number, number, number, number][] = [], libero = (x: number, y: number, w: number, h: number) => x >= 4 && y >= 4 && x + w <= W - 4 && y + h <= H - 4 && pieni.every((r) => x >= r.right + 4 || x + w <= r.x - 4 || y >= r.bottom + 4 || y + h <= r.y - 4) && usati.every(([a, b, c, d]) => x >= a + c || x + w <= a || y >= b + d || y + h <= b);
      for (const [id, f] of vivi) {
        if (cx.arch.ora > f.fino || !cx.arch.enti.has(id)) { via(id); continue; }
        const p = v.sulloSchermo(id, ALTEZZA), c = cima(id); if (!c && !f.n.querySelector('b')) { f.n.prepend(el('b', '', cx.arch.enti.get(id)!.e.nome + ': ')); f.w = f.n.offsetWidth; f.h = f.n.offsetHeight; } /* il suo nome non si vede: lo dice il fumetto */ const mx = c ? c[0] + c[2] / 2 : p?.x ?? 0, my = c ? c[1] - 4 : (p?.y ?? 0) - NOME * cx.u; let posto: [number, number] | null = null;
        // sopra il nome; se lì c'è l'interfaccia si sposta di lato, poi si avvicina al nome; se non c'è posto si legge solo in chat
        if (p && p.distanza < LONTANO) for (const giu of [0, 12, 22]) { for (const lato of [0, -0.05, 0.05, -0.15, 0.15, -0.3, 0.3, -0.6, 0.6]) { const x = Math.round(mx - f.w / 2 + lato * f.w), y = Math.round(my - f.h + (c ? 0 : giu * cx.u)); if (libero(x, y, f.w, f.h)) { posto = [x, y]; break; } } if (posto) break; }
        f.n.style.visibility = posto ? 'visible' : 'hidden'; if (posto) { usati.push([posto[0], posto[1], f.w, f.h]); messi.push([id, usati.at(-1)!]); f.n.style.transform = `translate(${posto[0]}px,${posto[1]}px)`; }
      }
      return messi;
    },
  };
}
