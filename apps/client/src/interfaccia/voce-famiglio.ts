// I pensieri del proprio famiglio, in un fumetto sopra la sua testa (docs/14.2, "carattere" in dati/famigli.json): cambiano con l'indole e con quello che succede. Li legge solo il padrone.
// Pochi e brevi: mai in battaglia, mai sopra una finestra, mai due di fila uguali. Spento nei dati = niente.
import { misure } from './misure.ts';
import type { Evento } from '@vaelora/protocol';
import { carattereDi, conCarattere, conCibo, DATI } from '@vaelora/shared';
import type { VistaMondo } from '../contratti.ts';
import type { Contesto } from './contesto.ts';
import { el, haTesto, scrivi, t } from './dom.ts';

/** secondi che resta, in più per lettera; quanto si aspetta tra un pensiero e l'altro qualunque cosa succeda; ogni quanto si lamenta della fame */ const RESTA = 3, PER_LETTERA = 0.045, RESPIRO = 7, FAME = 60, /** dopo un gesto parla una volta su tre */ PARLA = 0.35;
/** queste passano sempre avanti: le ha chieste il giocatore o sono momenti che contano */ const SUBITO = new Set(['mangia', 'preferito', 'carezza', 'cresce', 'ritorno', 'caduto']);
/** dove provare, in larghezze e altezze del fumetto: prima il posto giusto, poi i più vicini */ const POSTI = [[0, 0], [0.32, 0], [-0.32, 0], [0, 1], [0.32, 1], [-0.32, 1], [0, 2], [0.32, 2], [-0.32, 2], [0, 3], /* sul telefono dritto sopra ci sono chat, missione e gruppo: allora di fianco alla testa */ [0.6, -0.85], [-0.6, -0.85]] as const;
export function creaVoceFamiglio(cx: Contesto, caso: () => number = Math.random) {
  if (!document.getElementById('stile-voce-f')) { const s = document.createElement('style'); s.id = 'stile-voce-f'; s.textContent = misure(`.voce-f{position:absolute;left:0;top:0;max-width:190u;padding:4u 10u;font-size:15u;--minimo:13px;line-height:1.18;font-style:italic;color:#3a2410;background:#fff4dcf2;border:1.5u solid #b98a4a;border-radius:12u;box-shadow:0 2u 7u #0008;pointer-events:none;visibility:hidden;will-change:transform;text-align:center}.voce-f i{position:absolute;left:50%;bottom:-5u;width:8u;height:8u;margin-left:-4u;background:#fff4dc;border:solid #b98a4a;border-width:0 1.5u 1.5u 0;transform:rotate(45deg)}.verticale .voce-f{max-width:150u}.con-finestra .voce-f{display:none}`); document.head.append(s); }
  const n = el('div', 'voce-f'); let largo = 0, alto = 0, fino = 0, ultimo = 0, ultimaFame = -FAME, poi = 20, detta = '', saluta = false; const testo = el('span'), coda = el('i'); n.append(testo, coda); /* sopra i nomi, che altrimenti si scrivono addosso alla frase, e sotto pulsanti e finestre */ const nomi = cx.radice.querySelector('.scritte'); if (nomi) nomi.after(n); else cx.radice.prepend(n);
  const mio = () => { const s = cx.arch.stato; return s?.famigli?.lista.find((f) => f.uid === s.famiglio?.uid); };
  function di(chiave: string, subito = false): boolean {
    if (!conCarattere() || (!subito && cx.arch.ora - ultimo < RESPIRO)) return false; let k = 0; while (haTesto(`${chiave}.${k}`)) k++; if (!k) return false; let i = Math.floor(caso() * k); if (k > 1 && `${chiave}.${i}` === detta) i = (i + 1) % k;
    detta = `${chiave}.${i}`; const s = t(detta); scrivi(testo, s); largo = n.offsetWidth; alto = n.offsetHeight; ultimo = cx.arch.ora; fino = ultimo + RESTA + s.length * PER_LETTERA; return true;
  }
  const voce = (occasione: string) => { const f = mio(); return !!f && di(`famiglio.voce.${carattereDi(f).indole}.${occasione}`, SUBITO.has(occasione)); };
  return {
    evento(e: Evento) {
      if (!conCarattere()) return; if (e.t === 'benvenuto') { fino = 0; saluta = true; return; }
      if (e.t === 'famiglio' && e.chi === cx.arch.io) { if (e.fa === 'mangia') voce(e.gusto ? 'preferito' : 'mangia'); else if (e.fa === 'carezza' || e.fa === 'cresce') voce(e.fa); } else if (e.t === 'caduto' && e.chi === cx.arch.io) voce('caduto');
    },
    /** pieni: i rettangoli dell'interfaccia, dove non si scrive */ aggiorna(v: VistaMondo, pieni: DOMRect[], /** dov'è scritto il nome di chi gioca: la frase del famiglio non lo copre */ nome?: readonly number[]) {
      if (!conCarattere()) return; const ora = cx.arch.ora, q = v.famiglio?.(), f = mio();
      if (q && f && !v.lotta) {
        if (saluta) { saluta = false; if (f.visto !== undefined || f.nato !== undefined) voce('ritorno'); poi = ora + DATI.famigli.carattere.frasi; }
        if (q.gesto && caso() < PARLA) di('famiglio.gesto.' + q.gesto);
        const fame = conCibo() && (f.pancia ?? 1) <= DATI.famigli.cibo.fame; if (fame && ora - ultimaFame > FAME && voce('fame')) ultimaFame = ora;
        if (ora > poi) { poi = ora + DATI.famigli.carattere.frasi * (0.7 + caso() * 0.6); if (!fame) voce('ozio'); }
      }
      // sopra la testa; se lì c'è un pulsante o la chat ci si scosta quel poco che basta, altrimenti sul telefono dritto non si leggerebbe quasi mai
      let si = false; if (q && ora < fino && q.x > -40 && q.x < cx.radice.clientWidth + 40 && q.y > 0 && q.y < cx.radice.clientHeight) for (const [dx, dy] of POSTI) {
        const x = Math.round(Math.max(4, Math.min(cx.radice.clientWidth - largo - 4, q.x - largo / 2 + dx * largo))), y = Math.round(q.y - alto - 8 * cx.u - dy * alto); if (!(x > 2 && y > 2 && x + largo < cx.radice.clientWidth - 2 && pieni.every((r) => x > r.right || x + largo < r.x || y > r.bottom || y + alto < r.y) && (!nome || x > nome[0]! + nome[2]! || x + largo < nome[0]! || y > nome[1]! + nome[3]! || y + alto + 6 * cx.u < nome[1]!))) continue; si = true; n.style.transform = `translate(${x}px,${y}px)`; coda.style.left = Math.max(12, Math.min(largo - 12, q.x - x)) + 'px'; break; }
      n.style.visibility = si ? 'visible' : 'hidden';
    },
  };
}
