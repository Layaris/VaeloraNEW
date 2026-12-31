// I numeri del danno: grandi, sopra chi li riceve, uno per ogni colpo. Regola (Daniele, 28/12/2026): un colpo dato o preso si legge SEMPRE.
// Nascono sopra il nome di chi li riceve e salgono tutti alla stessa velocità, così due numeri vicini restano separati finché durano. Se il posto è preso si spostano poco più in là: mai via.
import type { Evento, IdEntita } from '@vaelora/protocol';
import type { VistaMondo } from '../contratti.ts';
import { aTerra, sopraTesta } from './altezze.ts';
import type { Contesto } from './contesto.ts';
import { num, t } from './dom.ts';
import { sfuma, tela, type Tela } from './pennello.ts';

const FONT = "'Alegreya Sans',Candara,'Segoe UI',sans-serif", MASSIMO = 48, /** numeri di colpi fra altri, insieme a schermo: in una guerra o in piazza coprivano tutto. I miei, dati e presi, non hanno limite */ TERZI = 4, MEMORIA = 300, /** s tra due numeri sulla stessa testa: chi colpisce tre volte insieme si legge tre volte, a cascata */ CASCATA = 0.07, /** pixel al secondo verso l'alto, uguale per tutti: chi nasce staccato resta staccato */ SALITA = 46;
/** sinistra, alto, largo, alto */ export type Riquadro = readonly number[];
export interface Attorno { /** nomi e barre già a schermo: x, y, largo, alto, chi */ nomi: readonly Riquadro[]; /** il viso del mio personaggio */ viso: Riquadro | null; suo(id: IdEntita): Riquadro | undefined }
const NESSUNO: Attorno = { nomi: [], viso: null, suo: () => undefined }, /** quanta parte di a sta sopra b, da 0 a 1 */ sopra = (a: number, b: number, w: number, h: number, r: Riquadro) => { const o = Math.min(a + w, r[0] + r[2]) - Math.max(a, r[0]), v = Math.min(b + h, r[1] + r[3]) - Math.max(b, r[1]); return o > 0 && v > 0 ? 0.25 + (o * v) / (w * h) : 0; };
type Stile = 'normale' | 'critico' | 'altrui' | 'dot' | 'cura' | 'subito' | 'subitoCritico' | 'mancato' | 'parato';
/** corpo in pixel, colori dall'alto in basso, bordo, quanto dura in secondi */
const STILI: Record<Stile, [number, string[], string, number]> = {
  normale: [36, ['#fffbd2', '#ffe93b', '#f2b200'], '#241400', 0.95],
  critico: [62, ['#ffffff', '#ffd23a', '#ff6a00'], '#3a0a00', 1.35],
  altrui: [22, ['#f4f1e6', '#d9d2bd', '#b3aa90'], '#15120c', 0.8],
  dot: [28, ['#f3d8ff', '#c98aff', '#8a34dc'], '#1c0632', 0.85],
  cura: [32, ['#eaffd4', '#7df266', '#25ad3e'], '#06280c', 0.95],
  subito: [34, ['#ffd9cc', '#ff4a30', '#c4140a'], '#2a0200', 0.95],
  subitoCritico: [50, ['#fff0e8', '#ff3a22', '#a80606'], '#2a0000', 1.25],
  mancato: [25, ['#f3eee2', '#cfc7b4', '#a79e8a'], '#14110e', 0.8],
  parato: [27, ['#f2fbff', '#a6dcff', '#5aa2d8'], '#061625', 0.85],
};
interface Scritta { q: Tela; w: number; h: number }
interface Numero { s: Scritta | null; /** un colpo fra altri: né dato né preso da me */ terzi: boolean; stile: Stile; chi: IdEntita; /** pixel dalla testa di chi lo riceve al centro del numero */ dx: number; su: number; /** quanto sale al secondo */ passo: number; /** quanto lo ha spinto in su un numero nato dopo, se la visuale li ha avvicinati */ spinta: number; meta: number; t: number; alto: number; /** di quanto deve scostarsi di lato, e a che punto è */ di: number; fianco: number; /** scostamento dal mio viso */ lato: number; /** misure delle sole cifre, senza l'aria attorno */ bw: number; bh: number; /** ultimo posto a schermo: se il corpo sparisce il numero finisce lì */ px: number; py: number }

export function creaNumeri(cx: Contesto) {
  const pronte = new Map<string, Scritta>(), vivi: Numero[] = [], serie = new Map<IdEntita, number>();
  const inArrivo: { a: IdEntita; testo: string; stile: Stile; terzi: boolean }[] = [], libera = new Map<IdEntita, number>(); let ora = 0;
  let lampo: Tela | null = null;

  /** cifre piegate in avanti, grasse, con il bordo scuro: si leggono su erba, neve e fuoco */
  function dipinta(x: CanvasRenderingContext2D, testo: string, px: number, stile: Stile, d: number, sotto: string): Scritta {
    const chiave = `${testo}|${px}|${stile}|${d}`, gia = pronte.get(chiave); if (gia) return gia;
    if (pronte.size > MEMORIA) for (const k of [...pronte.keys()].slice(0, MEMORIA / 2)) pronte.delete(k);
    const [, colori, bordo] = STILI[stile], f = `700 ${px}px ${FONT}`, p2 = px * 0.36, aria = sotto ? p2 * 1.02 : 0; x.font = f;
    const w = Math.ceil(x.measureText(testo).width + px * 0.75), h = Math.ceil(px * 1.18 + aria), [q, y] = tela(w * d, h * d);
    y.scale(d, d); y.textAlign = 'center'; y.textBaseline = 'alphabetic'; y.lineJoin = 'round';
    const riga = (s: string, base: number, b: number, k: string[]) => {
      y.save(); y.transform(1, 0, -0.16, 1, 0.16 * (base - b * 0.35), 0); y.font = `700 ${b}px ${FONT}`;
      y.shadowColor = '#000000d0'; y.shadowBlur = b * 0.14 * d; y.shadowOffsetY = b * 0.05 * d; y.strokeStyle = bordo; y.lineWidth = Math.max(4, b * 0.22); y.strokeText(s, w / 2, base); y.shadowColor = 'transparent';
      const c = sfuma(y, 0, base - b * 0.68, 0, base + b * 0.02, ...k); y.strokeStyle = y.fillStyle = c; y.lineWidth = b * 0.05; y.strokeText(s, w / 2, base); y.fillText(s, w / 2, base); y.restore();
    };
    riga(testo, h - px * 0.26, px, colori); if (sotto) riga(sotto, p2 * 1.12, p2, ['#ffffff', colori[1]]);
    const s = { q, w, h }; pronte.set(chiave, s); return s;
  }
  /** il lampo dietro un critico: luce calda con punte irregolari, mai raggi dritti e uguali */
  const faiLampo = () => { const [q, y] = tela(256, 160); y.translate(128, 80); const g = y.createRadialGradient(0, 0, 4, 0, 0, 78); g.addColorStop(0, '#fff3c8d8'); g.addColorStop(0.32, '#ffae3c90'); g.addColorStop(0.7, '#ff5a1030'); g.addColorStop(1, '#ff400000'); y.scale(1.6, 1); y.fillStyle = g; y.beginPath();
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = i % 2 ? 34 + ((i * 7) % 11) : 58 + ((i * 13) % 21); y[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } y.closePath(); y.fill(); return q; };

  /** sopra la testa vera quando si sa dov'è, altrimenti sopra il punto della mappa */ const dove = (vista: VistaMondo, id: IdEntita, alto: number) => (id === cx.arch.io && cx.arch.enti.get(id)?.azione !== 'morto' && vista.cima?.(id, false)) || vista.sulloSchermo(id, alto);
  return {
    svuota() { pronte.clear(); },
    /** quanti numeri ci sono adesso, i miei e quelli fra altri */ quanti() { const tutti = [...inArrivo, ...vivi], terzi = tutti.filter((n) => n.terzi).length; return { miei: tutti.length - terzi, terzi }; },
    evento(e: Evento) {
      if (e.t !== 'colpo' || !cx.imp.danni) return; const io = cx.arch.io, mio = e.a === io, terzi = !mio && e.da !== io; if (terzi && this.quanti().terzi >= TERZI) return;
      const stile: Stile = e.tipo === 'mancato' ? (e.parato ? 'parato' : 'mancato') : e.tipo === 'cura' ? 'cura' : mio ? (e.critico ? 'subitoCritico' : 'subito') : terzi ? 'altrui' : e.tipo === 'dot' ? 'dot' : e.critico ? 'critico' : 'normale';
      if (inArrivo.length < MASSIMO) inArrivo.push({ a: e.a, terzi, stile, testo: stile === 'mancato' || stile === 'parato' ? t(`danno.${stile}`) : (stile === 'cura' ? '+' : '') + num(e.pieno ?? e.danno) }); // sul colpo che uccide si mostra quanto valeva intero
      if (e.critico && e.da === io && cx.tocco && cx.imp.vibra) navigator.vibrate?.(18);
    },
    disegna(x: CanvasRenderingContext2D, d: number, W: number, H: number, dt: number, vista: VistaMondo, nascosti: boolean, /** pulsanti e finestre: lì sotto un numero non si legge */ vietati: readonly DOMRect[], sporca: (x: number, y: number, w: number, h: number) => void, attorno: Attorno = NESSUNO) {
      if (nascosti) { inArrivo.length = 0; vivi.length = 0; return; }
      const u = Math.max(0.68, Math.min(1.3, cx.u * (cx.tocco ? 0.8 : 1))) * (1 + ((cx.imp.testi ?? 1) - 1) * 0.6); // chi vuole i testi grandi li ha grandi anche qui
      ora += dt; if (libera.size > 80) libera.clear();
      for (const n of vivi) { // dove sta adesso chi lo ha ricevuto
        const e = cx.arch.enti.get(n.chi); if (e?.azione === 'morto') n.alto += (Math.max(1.3, aTerra(sopraTesta(e.e))) - n.alto) * Math.min(1, dt * 3);
        const q = e && dove(vista, n.chi, n.alto); if (q) { n.px = q.x; n.py = q.y; }
      }
      const zone: Riquadro[] = vietati.map((r) => [r.x, r.y, r.width, r.height]);
      const y = (n: Numero, spinta: number) => n.py - n.su - n.passo * n.t - spinta;
      for (const a of inArrivo.splice(0)) {
        const crit = a.stile === 'critico' || a.stile === 'subitoCritico', quando = libera.get(a.a) ?? 0; if (!crit && quando > ora + 1e-4) { inArrivo.push(a); continue; } // un critico non fa la fila
        const e = cx.arch.enti.get(a.a), alto = e ? sopraTesta(e.e) : 2, p = dove(vista, a.a, alto); if (!p || p.x < -60 || p.x > W + 60) continue;
        const px = Math.round(STILI[a.stile][0] * u), s = dipinta(x, a.testo, px, a.stile, d, crit ? t('danno.critico') : ''), bw = s.w - px * 0.45, bh = crit ? px * 1.16 : px * 0.76;
        const n = (serie.get(a.a) ?? 0) + 1; serie.set(a.a, n); if (serie.size > 80) serie.clear(); const verso = n % 2 ? 1 : -1; libera.set(a.a, ora + CASCATA);
        const mio = a.a === cx.arch.io, piedi = mio ? vista.sulloSchermo(a.a, 0) : null, corpo = piedi ? Math.max(40, piedi.y - p.y) : 0, durata = STILI[a.stile][3], passo = mio ? Math.min(SALITA * u, (corpo * 0.3) / durata) : SALITA * u;
        // i miei colpi presi escono dalle spalle; quelli dei nemici appena sopra il loro nome, se c'è
        const nome = attorno.suo(a.a), cima = !mio && nome && nome[1] < p.y + 4 && nome[1] > p.y - 130 && Math.abs(nome[0] + nome[2] / 2 - p.x) < 60 ? nome[1] - 2 : p.y - 6;
        const x0 = mio ? verso * (corpo * 0.3 + bw / 2) : 0, /** di lato al corpo, non sopra: il personaggio si vede sempre intero (29/12) */ y0 = mio ? p.y + corpo * 0.5 : cima - bh / 2, sale = passo * durata * 0.8; let meglio = Infinity, dx = x0, su = p.y - y0;
        for (let i = mio ? -3 : crit ? -1 : -5; i <= (mio ? 0 : 7); i++) for (let j = -4; j <= 4; j++) {
          const lato = j * verso * bw * 0.27, cxn = p.x + x0 + lato, cyn = y0 - i * bh * 0.5, l = cxn - bw / 2, b = cyn - bh / 2; let costo = Math.abs(lato) * (crit ? 1.6 : 0.7) + Math.abs(cyn - y0) * (i < 0 ? 1.3 : 1) + (Math.abs(x0 + lato) > (mio ? Math.abs(x0) + 16 : 56) ? 90 : mio && Math.abs(x0 + lato) < Math.abs(x0) - 4 ? 60 : 0);
          if (l < 4 || l + bw > W - 4 || b - sale * 0.5 < 4 || b + bh > H - 4) costo += 900; if (costo >= meglio) continue;
          for (const v of vivi) if (!crit || v.stile === 'critico' || v.stile === 'subitoCritico') costo += (crit ? 160 : 420) * /* un critico si mette al centro: sono gli altri a fargli posto */ sopra(l, b, bw, bh, [v.px + v.dx + v.di - v.bw / 2 - 2, y(v, v.meta) - v.bh / 2 - 1, v.bw + 4, v.bh + 2]);
          for (const r of zone) costo += 600 * sopra(l, b - sale, bw, bh + sale, r);
          if (attorno.viso) costo += 300 * sopra(l, b - sale, bw, bh + sale, attorno.viso);
          if (costo < meglio) for (const r of attorno.nomi) costo += 130 * sopra(l, b - sale * 0.6, bw, bh + sale * 0.6, r);
          if (costo < meglio) { meglio = costo; dx = x0 + lato; su = p.y - cyn; }
        }
        if (vivi.length >= MASSIMO) vivi.shift(); vivi.push({ s, terzi: a.terzi, stile: a.stile, chi: a.a, dx, su, passo, spinta: 0, meta: 0, t: 0, alto, di: 0, fianco: 0, lato: 0, bw, bh, px: p.x, py: p.y });
      }
      for (let i = vivi.length - 1; i >= 0; i--) if (vivi[i].t >= STILI[vivi[i].stile][3]) vivi.splice(i, 1);
      // la visuale gira e i nemici si muovono: se due numeri si avvicinano, il più vecchio sale quel tanto che basta
      for (let i = vivi.length - 2; i >= 0; i--) {
        const v = vivi[i]!, cv = y(v, 0), cx0 = v.px + v.dx; let su = 0, via = 0; const urta = (n: Numero, a: number, b: number) => Math.abs(n.px + n.dx + n.di - cx0 - a) < (n.bw + v.bw) / 2 && Math.abs(y(n, n.meta) - cv + b) < (n.bh + v.bh) / 2;
        for (let giro = 0; giro < 2; giro++) for (let j = i + 1; j < vivi.length; j++) { const n = vivi[j]!; if (!urta(n, via, su)) continue; const sopra = cv - y(n, n.meta) + (n.bh + v.bh) / 2, destra = n.px + n.dx + n.di + (n.bw + v.bw) / 2 - cx0, sinistra = destra - n.bw - v.bw, fianco = Math.abs(destra) < Math.abs(sinistra) ? destra : sinistra; if (cv - sopra - v.bh / 2 < 6 || Math.abs(fianco - via) < (sopra - su) * 0.7) via = fianco; else su = Math.max(su, sopra); }
        v.meta = Math.min(su, (v.chi === cx.arch.io ? 16 : 90) * u); v.di = Math.max(-80 * u, Math.min(80 * u, via));
      }
      for (const n of vivi) { // dal più vecchio al più nuovo: quello appena nato sta davanti
        const s = n.s!, durata = STILI[n.stile][3], crit = n.stile === 'critico' || n.stile === 'subitoCritico', p = n.t / durata;
        n.spinta += (n.meta - n.spinta) * Math.min(1, dt * 22); n.fianco += (n.di - n.fianco) * Math.min(1, dt * 22);
        // salta fuori grande, si ferma, sale piano e alla fine rimpicciolisce: il critico scatta di più e trema appena
        const entra = Math.min(1, n.t / (crit ? 0.13 : 0.09)), k = (crit ? 1.9 - 0.9 * entra : 1.55 - 0.55 * entra) * (p > 0.72 ? 1 - ((p - 0.72) / 0.28) * 0.45 : 1), trema = crit && n.t < 0.32 ? Math.sin(n.t * 95) * 3.2 * u * (1 - n.t / 0.32) : 0;
        const w = s.w * k, h = s.h * k, a = Math.min(1, n.t / 0.03 + 0.35) * (p > 0.78 ? (1 - p) / 0.22 : 1); let cxn = Math.max(s.w / 2 + 6, Math.min(W - s.w / 2 - 6, n.px + n.dx + n.fianco + trema)), cyn = Math.max(s.h / 2 + 8, Math.min(H - s.h / 2 - 8, y(n, n.spinta)));
        const tocca = (r: Riquadro, a = cxn, b = cyn) => a + n.bw / 2 > r[0] && a - n.bw / 2 < r[0] + r[2] && b + n.bh / 2 > r[1] && b - n.bh / 2 < r[1] + r[3];
        { const v = attorno.viso, meta = v && tocca(v, cxn, cyn) ? (n.dx + n.lato >= 0 ? v[0] + v[2] + n.bw / 2 + 2 : v[0] - n.bw / 2 - 2) - cxn : null; n.lato += ((meta ?? n.lato) - n.lato) * Math.min(1, dt * 60); cxn += n.lato; } // il mio viso resta libero: il numero scivola di lato
        for (let giro = 0; giro < 2; giro++) for (const r of zone) if (tocca(r)) { // si sposta fuori dal bordo più vicino, non sparisce mai
          const vie: [number, number][] = [[r[0] - n.bw / 2 - 3, cyn], [r[0] + r[2] + n.bw / 2 + 3, cyn], [cxn, r[1] - n.bh / 2 - 3], [cxn, r[1] + r[3] + n.bh / 2 + 3]]; const via = vie.filter(([a, b]) => a - n.bw / 2 > 0 && a + n.bw / 2 < W && b - n.bh / 2 > 0 && b + n.bh / 2 < H && !zone.some((q) => tocca(q, a, b))).sort((a, b) => Math.hypot(a[0] - cxn, a[1] - cyn) - Math.hypot(b[0] - cxn, b[1] - cyn))[0]; if (via) { cxn = via[0]; cyn = via[1]; }
        }
        n.t += dt;
        if (n.stile === 'critico' && n.t < 0.42) { lampo ??= faiLampo(); const f = n.t / 0.42, lw = s.w * (1.25 + f * 0.75), lh = s.h * (1.5 + f * 0.6); x.globalAlpha = (1 - f) ** 1.4; x.globalCompositeOperation = 'lighter'; x.drawImage(lampo, cxn - lw / 2, cyn - lh / 2, lw, lh); x.globalCompositeOperation = 'source-over'; sporca(cxn - lw / 2, cyn - lh / 2, lw, lh); }
        x.globalAlpha = Math.max(0, a); x.drawImage(s.q, cxn - w / 2, cyn - h / 2, w, h); sporca(cxn - w / 2, cyn - h / 2, w, h);
      }
      x.globalAlpha = 1;
    },
  };
}
