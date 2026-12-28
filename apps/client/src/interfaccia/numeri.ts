// I numeri del danno: grandi, sopra chi li riceve, uno per ogni colpo. Regola (Daniele, 28/12/2026): un colpo dato o preso si legge SEMPRE.
// Non cercano posto e non si nascondono mai: stanno davanti ai nomi, il più nuovo nasce sulla testa e spinge in su i vecchi.
import type { Evento, IdEntita } from '@vaelora/protocol';
import type { VistaMondo } from '../contratti.ts';
import { aTerra, sopraTesta } from './altezze.ts';
import type { Contesto } from './contesto.ts';
import { num, t } from './dom.ts';
import { sfuma, tela, type Tela } from './pennello.ts';

const FONT = "'Alegreya Sans',Candara,'Segoe UI',sans-serif", MASSIMO = 48, MEMORIA = 300;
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
interface Numero { s: Scritta | null; stile: Stile; chi: IdEntita; /** pixel dalla testa di chi lo riceve */ dx: number; su: number; /** quanto lo hanno spinto in su i numeri nati dopo */ spinta: number; meta: number; t: number; verso: number; alto: number; /** ultimo posto a schermo: se il corpo sparisce il numero finisce lì */ px: number; py: number }

export function creaNumeri(cx: Contesto) {
  const pronte = new Map<string, Scritta>(), vivi: Numero[] = [], serie = new Map<IdEntita, number>();
  const inArrivo: { a: IdEntita; testo: string; stile: Stile }[] = [];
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
    evento(e: Evento) {
      if (e.t !== 'colpo' || !cx.imp.danni) return; const io = cx.arch.io, mio = e.a === io;
      const stile: Stile = e.tipo === 'mancato' ? (e.parato ? 'parato' : 'mancato') : e.tipo === 'cura' ? 'cura' : mio ? (e.critico ? 'subitoCritico' : 'subito') : e.tipo === 'dot' ? 'dot' : e.da !== io ? 'altrui' : e.critico ? 'critico' : 'normale';
      if (inArrivo.length < MASSIMO) inArrivo.push({ a: e.a, stile, testo: stile === 'mancato' || stile === 'parato' ? t(`danno.${stile}`) : (stile === 'cura' ? '+' : '') + num(e.pieno ?? e.danno) }); // sul colpo che uccide si mostra quanto valeva intero
      if (e.critico && e.da === io && cx.tocco && cx.imp.vibra) navigator.vibrate?.(18);
    },
    disegna(x: CanvasRenderingContext2D, d: number, W: number, H: number, dt: number, vista: VistaMondo, nascosti: boolean, /** pulsanti e finestre: lì sotto un numero non si legge */ vietati: readonly DOMRect[], sporca: (x: number, y: number, w: number, h: number) => void) {
      if (nascosti) { inArrivo.length = 0; vivi.length = 0; return; }
      const u = Math.max(0.78, Math.min(1.3, cx.u)) * (1 + ((cx.imp.testi ?? 1) - 1) * 0.6); // chi vuole i testi grandi li ha grandi anche qui
      for (const a of inArrivo.splice(0)) {
        const e = cx.arch.enti.get(a.a), alto = e ? sopraTesta(e.e) : 2, p = dove(vista, a.a, alto); if (!p || p.x < -60 || p.x > W + 60) continue;
        const crit = a.stile === 'critico' || a.stile === 'subitoCritico', s = dipinta(x, a.testo, Math.round(STILI[a.stile][0] * u), a.stile, d, crit ? t('danno.critico') : '');
        const n = (serie.get(a.a) ?? 0) + 1; serie.set(a.a, n); if (serie.size > 80) serie.clear(); const verso = n % 2 ? 1 : -1;
        // chi ne prende tanti: il nuovo nasce sulla testa, quelli di prima salgono quel tanto che basta per restare leggibili
        for (const v of vivi) if (v.chi === a.a && v.s) { const suV = v.su + v.meta, manca = s.h * 0.62 + v.s.h * 0.1 - suV; if (manca > 0 && Math.abs(v.dx) < (v.s.w + s.w) * 0.45) v.meta += manca; }
        if (vivi.length >= MASSIMO) vivi.shift();
        const mio = a.a === cx.arch.io; vivi.push({ s, stile: a.stile, chi: a.a, dx: mio ? verso * 34 * u : verso * (crit ? 6 : 16) * u, su: mio ? -30 * u : 0, spinta: 0, meta: 0, t: 0, verso, alto, px: p.x, py: p.y });
      }
      for (let i = vivi.length - 1; i >= 0; i--) if (vivi[i].t >= STILI[vivi[i].stile][3]) vivi.splice(i, 1);
      for (const n of vivi) { // dal più vecchio al più nuovo: quello appena nato sta davanti
        const s = n.s!, durata = STILI[n.stile][3], crit = n.stile === 'critico' || n.stile === 'subitoCritico', p = n.t / durata;
        const e = cx.arch.enti.get(n.chi); if (e?.azione === 'morto') n.alto += (Math.max(1.3, aTerra(sopraTesta(e.e))) - n.alto) * Math.min(1, dt * 3);
        const q = e && dove(vista, n.chi, n.alto); if (q) { n.px = q.x; n.py = q.y; }
        n.spinta += (n.meta - n.spinta) * Math.min(1, dt * 16);
        // salta fuori grande, si ferma, sale piano e alla fine rimpicciolisce: il critico scatta di più e trema appena
        const entra = Math.min(1, n.t / (crit ? 0.13 : 0.09)), k = (crit ? 1.9 - 0.9 * entra : 1.55 - 0.55 * entra) * (p > 0.72 ? 1 - ((p - 0.72) / 0.28) * 0.45 : 1), sale = (crit ? 34 : 52) * u * (1 - (1 - p) ** 2), trema = crit && n.t < 0.32 ? Math.sin(n.t * 95) * 3.2 * u * (1 - n.t / 0.32) : 0;
        const w = s.w * k, h = s.h * k, a = Math.min(1, n.t / 0.03 + 0.35) * (p > 0.78 ? (1 - p) / 0.22 : 1); let cxn = Math.max(s.w / 2 + 6, Math.min(W - s.w / 2 - 6, n.px + n.dx + n.verso * p * (crit ? 4 : 20) * u + trema)), cyn = Math.max(s.h / 2 + 8, Math.min(H - s.h / 2 - 8, n.py - s.h / 2 - n.su - n.spinta - sale));
        for (const r of vietati) if (cxn + s.w / 2 > r.x && cxn - s.w / 2 < r.right && cyn + s.h / 2 > r.y && cyn - s.h / 2 < r.bottom) { // si sposta fuori dal bordo più vicino, non sparisce mai
          const vie: [number, number][] = [[r.x - s.w / 2 - 3 - cxn, 0], [r.right + s.w / 2 + 3 - cxn, 0], [0, r.y - s.h / 2 - 3 - cyn], [0, r.bottom + s.h / 2 + 3 - cyn]]; const via = vie.filter(([a, b]) => cxn + a - s.w / 2 > 0 && cxn + a + s.w / 2 < W && cyn + b - s.h / 2 > 0 && cyn + b + s.h / 2 < H).sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]))[0]; if (via) { cxn += via[0]; cyn += via[1]; }
        }
        n.t += dt;
        if (n.stile === 'critico' && n.t < 0.42) { lampo ??= faiLampo(); const f = n.t / 0.42, lw = s.w * (1.25 + f * 0.75), lh = s.h * (1.5 + f * 0.6); x.globalAlpha = (1 - f) ** 1.4; x.globalCompositeOperation = 'lighter'; x.drawImage(lampo, cxn - lw / 2, cyn - lh / 2, lw, lh); x.globalCompositeOperation = 'source-over'; sporca(cxn - lw / 2, cyn - lh / 2, lw, lh); }
        x.globalAlpha = Math.max(0, a); x.drawImage(s.q, cxn - w / 2, cyn - h / 2, w, h); sporca(cxn - w / 2, cyn - h / 2, w, h);
      }
      x.globalAlpha = 1;
    },
  };
}
