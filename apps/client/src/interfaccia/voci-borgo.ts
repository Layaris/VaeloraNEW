// Le voci del Borgo: la gente in piazza parla tra sé, si risponde e commenta chi passa, in un fumetto sopra la testa (dati/voci.json, testi voci.*). Solo colore: nessuna missione, nessun premio.
// Poche e brevi: una alla volta, solo da vicino, mai in battaglia, mai sopra una finestra o un pulsante; una frase torna solo quando sono finite le altre.
import { VOCI } from '@vaelora/shared';
import type { VistaMondo } from '../contratti.ts';
import type { Contesto } from './contesto.ts';
import { el, haTesto, scrivi, t } from './dom.ts';
import { misure } from './misure.ts';
import { Regia, type Chi } from './regia-voci.ts';

export function creaVociBorgo(cx: Contesto, caso: () => number = Math.random) {
  if (!document.getElementById('stile-voci-b')) { const s = document.createElement('style'); s.id = 'stile-voci-b'; s.textContent = misure(`.voce-b{position:absolute;left:0;top:0;max-width:210u;padding:5u 11u;font-size:15u;--minimo:13px;line-height:1.2;color:#2a1c0c;background:#f6ead0ee;border:1.5u solid #7a5a2c;border-radius:10u;box-shadow:0 2u 7u #0008;pointer-events:none;visibility:hidden;opacity:0;transition:opacity .18s;will-change:transform;text-align:center}.voce-b i{position:absolute;left:50%;bottom:-5u;width:8u;height:8u;margin-left:-4u;background:#f6ead0;border:solid #7a5a2c;border-width:0 1.5u 1.5u 0;transform:rotate(45deg)}.verticale .voce-b{max-width:150u}.con-finestra .voce-b{display:none}`); document.head.append(s); }
  const n = el('div', 'voce-b'), testo = el('span'), coda = el('i'), regia = new Regia(haTesto, caso); n.append(testo, coda); const nomi = cx.radice.querySelector('.scritte'); if (nomi) nomi.after(n); else cx.radice.prepend(n);
  let largo = 0, alto = 0, fino = 0, poi = 4, chi = '', si = false;
  const di = (b: { id: string; chiave: string }) => { const s = t(b.chiave); scrivi(testo, s); largo = n.offsetWidth; alto = n.offsetHeight; chi = b.id; fino = cx.arch.ora + VOCI.resta + s.length * VOCI.perLettera; };
  const io = (): Chi | null => { const s = cx.arch.stato, e = s && cx.arch.enti.get(cx.arch.io)?.e; return s ? { livello: s.livello, vita: s.vita / Math.max(1, s.vitaMax), grado: e?.aspetto?.piuArma ?? 0 } : null; };
  return {
    aggiorna(v: VistaMondo, pieni: DOMRect[], cima: (id: number) => readonly number[] | undefined) {
      if (!VOCI.acceso) return; const ora = cx.arch.ora, g = v.gente?.() ?? null; if (ora + 60 < fino) fino = poi = ora; // l'orologio è ripartito: altro canale o altra mappa
      if (!g || v.lotta) { regia.zitti(); fino = 0; poi = Math.max(poi, ora + 4); } else if (ora > fino + (regia.aperto ? VOCI.risposta : 0)) {
        const r = regia.aperto ? regia.risposta((id) => g.persone.some((p) => p.id === id)) : null; if (r) { di(r); poi = fino + 4; } else if (ora > poi) { poi = ora + VOCI.pausa[0] + caso() * (VOCI.pausa[1] - VOCI.pausa[0]); const b = regia.scegli(ora, g, io()); if (b) { di(b); poi += fino - ora; } }
      }
      const p = ora < fino && g ? g.persone.find((q) => q.id === chi) : undefined; let ok = false;
      if (p) { // sopra il nome se ce l'ha, altrimenti sopra la testa; se lì c'è l'interfaccia si scosta un poco, e se non c'è posto tace
        let su = p.y - 8 * cx.u; for (const [id, e] of cx.arch.enti) if (e.e.tipo === 'png' && e.e.modello === chi) { const c = cima(id); if (c) su = Math.min(su, c[1]! - 7 * cx.u); break; } const W = cx.radice.clientWidth, H = cx.radice.clientHeight, mio = cima(cx.arch.io); // il nome di chi gioca non si copre: la frase gli passa sopra
        for (const dx of [0, 0.3, -0.3, 0.55, -0.55]) { const x = Math.round(p.x - largo / 2 + dx * largo); let y = Math.round(su - alto); if (mio && x < mio[0]! + mio[2]! && x + largo > mio[0]! && y < mio[1]! + mio[3]! && y + alto + 6 * cx.u > mio[1]!) y = Math.round(mio[1]! - alto - 8 * cx.u); if (x < 4 || y < 4 || x + largo > W - 4 || y + alto > H - 4 || pieni.some((r) => x < r.right + 4 && x + largo > r.x - 4 && y < r.bottom + 4 && y + alto > r.y - 4)) continue; ok = true; n.style.transform = `translate(${x}px,${y}px)`; coda.style.left = Math.max(12, Math.min(largo - 12, p.x - x)) + 'px'; break; }
      }
      if (ok !== si) { si = ok; n.style.visibility = ok ? 'visible' : 'hidden'; n.style.opacity = ok ? '1' : '0'; }
    },
    /** per le prove */ get chi() { return si ? chi : ''; },
  };
}
