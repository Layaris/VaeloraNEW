// Nomi, barre della vita e numeri del danno: una sola tela sopra il mondo. Le scritte si dipingono una volta e poi si copiano.
// Si ripulisce solo dove si era disegnato. I nomi non si sovrappongono: vince il più vicino (IN1).
import type { Evento, IdEntita } from '@vaelora/protocol';
import { MOSTRI, RARITA } from '@vaelora/shared';
import type { VistaMondo } from '../contratti.ts';
import type { Ente } from './archivio.ts';
import type { Contesto } from './contesto.ts';
import { num, t } from './dom.ts';
import { sfuma, tela, type Tela } from './pennello.ts';

const FONT = "'Alegreya Sans',Candara,'Segoe UI',sans-serif", DISTANZA_NOMI = 46, MASSIMO_NUMERI = 40, MEMORIA = 400, VICINO = 60;
/** altezza della scritta sopra i piedi, metri */ const ALTO: Record<string, number> = { giocatore: 2.15, png: 2.2, mostro: 1.7, pietra: 3.6, bottino: 0.75 };
interface Scritta { q: Tela; w: number; h: number }
interface Numero { s: Scritta | null; x: number; y: number; /** dove si ferma salendo */ fine: number; vx: number; vy: number; t: number; durata: number; k: number }
type Stile = 'normale' | 'critico' | 'dot' | 'cura' | 'subito' | 'mancato';
const STILI: Record<Stile, [number, string[], string]> = {
  normale: [23, ['#ffffff', '#ffffff', '#c9d0da'], '#10131a'], critico: [38, ['#fff7c4', '#ffcf3e', '#e07a10'], '#3a1402'], dot: [20, ['#f3d8ff', '#c06aff', '#7a28c8'], '#1c0632'],
  cura: [23, ['#eaffd4', '#6ee85a', '#1f9a34'], '#06280c'], subito: [25, ['#ffd0c0', '#ff5a40', '#c01c10'], '#2c0402'], mancato: [19, ['#e8e2d4', '#c4bba8', '#a09784'], '#14110e'],
};

export function creaScritte(cx: Contesto) {
  const [q, x] = tela(1, 1); q.className = 'scritte'; cx.radice.append(q);
  let d = 1, sporchi: [number, number, number, number][] = [], W = 0, H = 0;
  const pronte = new Map<string, Scritta>(), numeri: Numero[] = Array.from({ length: MASSIMO_NUMERI }, () => ({ s: null, x: 0, y: 0, fine: 0, vx: 0, vy: 0, t: 0, durata: 1, k: 1 }));
  const inArrivo: { a: IdEntita; testo: string; stile: Stile }[] = [], raffiche = new Map<IdEntita, { n: number; t: number }>();
  /** rettangoli dell'interfaccia dove le scritte non entrano */ let vietati: DOMRect[] = [];

  function dipinta(testo: string, px: number, colori: string[], bordo: string, sotto = ''): Scritta {
    const chiave = `${testo}|${px}|${colori[0]}${colori[1] ?? ''}|${sotto}|${d}`; let s = pronte.get(chiave); if (s) return s;
    if (pronte.size > MEMORIA) for (const k of [...pronte.keys()].slice(0, MEMORIA / 2)) pronte.delete(k);
    const f = `700 ${px}px ${FONT}`; x.font = f; const w1 = x.measureText(testo).width, p2 = px * 0.82; x.font = `500 ${p2}px ${FONT}`; const w2 = sotto ? x.measureText(sotto).width : 0;
    const w = Math.ceil(Math.max(w1, w2) + px * 0.7), h = Math.ceil(px * 1.35 + (sotto ? p2 * 1.1 : 0)), [c, y] = tela(w * d, h * d); y.scale(d, d); y.textAlign = 'center'; y.textBaseline = 'alphabetic'; y.lineJoin = 'round';
    const riga = (s: string, a: number, b: number, k: string[]) => { y.font = b === px ? f : `500 ${b}px ${FONT}`; y.shadowColor = '#000000c0'; y.shadowBlur = 3 * d; y.shadowOffsetY = d; y.strokeStyle = bordo; y.lineWidth = Math.max(2.4, b * 0.17); y.strokeText(s, w / 2, a); y.shadowColor = 'transparent'; y.fillStyle = k.length > 1 ? sfuma(y, 0, a - b * 0.75, 0, a + b * 0.05, ...k) : k[0]; y.fillText(s, w / 2, a); };
    if (sotto) riga(sotto, p2 * 1.02, p2, ['#e8dcc0']); riga(testo, h - px * 0.34, px, colori);
    s = { q: c, w, h }; pronte.set(chiave, s); return s;
  }
  function metti(s: Scritta, px: number, py: number, k = 1, a = 1) { const w = s.w * k, h = s.h * k; x.globalAlpha = a; x.drawImage(s.q, px, py, w, h); sporchi.push([px, py, w, h]); }
  function barra(px: number, py: number, w: number, v: number, c: [string, string]) {
    x.globalAlpha = 1; const h = 6; x.fillStyle = '#0a0705e6'; x.fillRect(px - 2, py - 2, w + 4, h + 4); x.strokeStyle = '#a98f5e'; x.lineWidth = 1; x.strokeRect(px - 1.5, py - 1.5, w + 3, h + 3);
    x.fillStyle = sfuma(x, 0, py, 0, py + h, c[0], c[1]); x.fillRect(px, py, w * Math.max(0, Math.min(1, v)), h); x.fillStyle = '#ffffff40'; x.fillRect(px, py, w * v, 1.6); sporchi.push([px - 4, py - 4, w + 8, h + 8]);
  }
  function nomeDi(n: Ente, scelto: boolean): Scritta {
    const { e } = n, mio = cx.arch.stato?.livello ?? 1, base = (cx.tocco ? 14 : 16.5) * Math.max(0.9, Math.min(1.25, cx.u));
    if (e.tipo === 'bottino') return dipinta(e.nome, base * (e.rarita === 'raro' || e.rarita === 'leggendario' ? 1.12 : 0.92), [RARITA.get(e.rarita ?? 'comune')?.colore ?? '#e6e6e6'], '#0c0907');
    if (e.tipo === 'png') return dipinta(e.nome, base * 1.05, ['#ffe9a0', '#ffd866', '#f0b83a'], '#1c1204');
    if (e.tipo === 'giocatore') { const amico = cx.arch.gruppo?.membri.some((g) => g.id === e.id); return dipinta(e.nome, base, [e.ostile ? '#ff8a70' : amico ? '#8fe0ff' : '#ffffff'], '#0c0a08', t('nome.livello', { n: e.livello })); }
    const dl = e.livello - mio, tipo = MOSTRI.get(e.modello)?.tipo, colore = e.tipo === 'pietra' ? '#ffb45a' : dl > 5 ? '#ff6a50' : dl > 2 ? '#ffb070' : dl < -8 ? '#b8b4aa' : '#f4ecd8';
    return dipinta(e.nome, base * (tipo && tipo !== 'normale' ? 1.1 : 0.96) * (scelto ? 1.06 : 1), [colore], '#0c0907', t('nome.livello', { n: e.livello }));
  }

  const cime = new Map<IdEntita, [number, number, number, number]>(), posto = new Map<IdEntita, number>();
  return {
    q,
    misura(w: number, h: number, dpr: number) { d = Math.min(2, Math.max(1, dpr)); W = w; H = h; q.width = Math.round(w * d); q.height = Math.round(h * d); pronte.clear(); },
    vieta(r: DOMRect[]) { vietati = r; },
    evento(e: Evento) {
      if (e.t !== 'colpo' || !cx.imp.danni) return;
      const stile: Stile = e.tipo === 'mancato' ? 'mancato' : e.tipo === 'cura' ? 'cura' : e.tipo === 'dot' ? 'dot' : e.a === cx.arch.io ? 'subito' : e.critico ? 'critico' : 'normale';
      if (inArrivo.length < MASSIMO_NUMERI) inArrivo.push({ a: e.a, stile, testo: stile === 'mancato' ? t('danno.mancato') : (stile === 'cura' ? '+' : '') + num(e.danno) });
      if (e.critico && e.da === cx.arch.io && cx.tocco && cx.imp.vibra) navigator.vibrate?.(18);
    },
    disegna(dt: number, vista: VistaMondo, nascosti: boolean) {
      x.setTransform(d, 0, 0, d, 0, 0); for (const [a, b, w, h] of sporchi) x.clearRect(a - 3, b - 3, w + 6, h + 6); sporchi = [];
      if (nascosti) { inArrivo.length = 0; for (const n of numeri) n.s = null; return; }
      const occupati: [number, number, number, number][] = vietati.map((r) => [r.x, r.y, r.width, r.height]), io = vista.io;
      const libero = (a: number, b: number, w: number, h: number) => occupati.every((r) => a > r[0] + r[2] || a + w < r[0] || b > r[1] + r[3] || b + h < r[1]);
      const nomiQui = occupati.slice(0, 0); cime.clear(); if (posto.size > 300) posto.clear();
      if (cx.imp.nomi) {
        const fila: [number, number, number, IdEntita, Ente][] = [];
        for (const [id, n] of cx.arch.enti) {
          if (id === cx.arch.io || (n.azione === 'morto' && n.e.tipo !== 'giocatore')) continue; const m = Math.hypot(n.x - io.x, n.z - io.z); if (m > DISTANZA_NOMI && id !== vista.bersaglio) continue;
          const p = vista.sulloSchermo(id, ALTO[n.e.tipo] ?? 2); if (p) fila.push([id === vista.bersaglio ? -1 : p.distanza, p.x, p.y, id, n]);
        }
        fila.sort((a, b) => a[0] - b[0] || a[3] - b[3]);
        for (const [m, px, py, id, n] of fila) {
          const scelto = id === vista.bersaglio, conBarra = (n.e.tipo === 'mostro' || n.e.tipo === 'pietra' || (n.e.tipo === 'giocatore' && n.vita < 1)) && (scelto || cx.arch.ora - n.colpitoA < 6 || n.vita < 1), s = nomeDi(n, scelto), bw = scelto ? 92 : 70, w = Math.max(s.w, conBarra ? bw + 6 : 0), h = s.h + (conBarra ? 11 : 0), a = px - w / 2;
          // se il posto è occupato il nome si alza di un gradino, e ci resta finché serve: così non balla
          let b = py - h; const prima = posto.get(id) ?? 0; let g = -1; for (const k of [prima, 0, 1, 2]) if (libero(a - 5, py - h - k * h * 0.55, w + 10, h)) { g = k; break; } if (g < 0) { posto.delete(id); continue; } posto.set(id, g); b -= g * h * 0.55; const giu = b + h;
          if (a < 2 || b < 2 || a + w > W - 2 || py > H - 2) continue; occupati.push([a, b, w, h]); nomiQui.push([a, b, w, h]); cime.set(id, [a, b, w, h]);
          metti(s, px - s.w / 2, b, 1, scelto ? 1 : Math.max(0.55, 1.15 - m / DISTANZA_NOMI / 1.4)); if (conBarra) barra(px - bw / 2, giu - 9, bw, n.vita, n.e.tipo === 'giocatore' && !n.e.ostile ? ['#7fe070', '#2c8a2a'] : n.e.tipo === 'pietra' ? ['#ffb45a', '#a04a10'] : ['#f0503c', '#8a1408']);
        }
      }
      for (const a of inArrivo.splice(0)) {
        const n = cx.arch.enti.get(a.a), testa = vista.sulloSchermo(a.a, ALTO[n?.e.tipo ?? 'giocatore'] ?? 2); if (!testa) continue; const { x: cx0, y: cy0 } = testa, piedi = vista.sulloSchermo(a.a, 0)?.y ?? cy0 + 60, corpo = Math.max(24, piedi - cy0);
        const r = raffiche.get(a.a) ?? { n: 0, t: -9 }; r.n = cx.arch.ora - r.t < 0.5 ? r.n + 1 : 0; r.t = cx.arch.ora; raffiche.set(a.a, r); if (raffiche.size > 60) raffiche.clear();
        const libera = numeri.find((k) => !k.s) ?? numeri.reduce((u, v) => (v.t > u.t ? v : u)), [px, colori, bordo] = STILI[a.stile], s = dipinta(a.testo, Math.round(px * Math.max(0.85, Math.min(1.3, cx.u))), colori, bordo), crit = a.stile === 'critico', conta = crit || a.stile === 'subito', w = s.w * 0.84, h = s.h * 0.72;
        // chi riceve il colpo: la colonna dai piedi alla cima del nome. Un numero sta al massimo a VICINO pixel da lì, altrimenti si salta: meglio uno in meno che uno di cui non si capisce il padrone
        const cima = cime.get(a.a), su0 = Math.min(cy0, cima ? cima[1] : cy0), mezzo = cima ? Math.max(cima[2] / 2, 20) : 22, prima = r.n % 2 ? 1 : -1, vicino = VICINO * Math.max(1, cx.u);
        const lontano = (u: number, v: number) => Math.hypot(Math.max(0, Math.abs(u - cx0) - w / 2), Math.max(0, su0 - v - h / 2, v - h / 2 - piedi));
        const posti: [number, number, number][] = [], fianco = Math.min(corpo * 0.3, 40) + w / 2 + 4;
        if (a.stile === 'subito') for (let g = 0; g < 4; g++) for (const v of [0, prima, -prima]) posti.push([cx0 + v * (w * 0.7 + 4), cy0 + corpo * (0.36 + g * 0.17), 1]); // quello che si subisce esce dal corpo
        else { const alto: [number, number, number] = [cx0, su0 - h / 2 - 8, 0], staccato = cy0 - su0 > (cima?.[3] ?? 0) * 1.5; if (!staccato) posti.push(alto); /* se il nome si è alzato per far posto a un altro, il numero resta accanto al corpo */ for (let g = 0; g < 5; g++) { for (const v of [prima, -prima]) posti.push([cx0 + v * (g < 2 ? mezzo + w / 2 + 5 : fianco), cy0 - (cima ? cima[3] * 0.4 : 0) + g * h * 1.05, 1]); posti.push([cx0 + (g % 2 ? 1 : -1) * g * 5, cy0 + h * (0.7 + g * 1.05), 1]); } for (const v of [prima, -prima]) posti.push([cx0 + v * w * 0.6, su0 - h / 2 - 8, 0]); if (staccato) posti.push(alto); }
        const volo = ([u, v, calmo]: [number, number, number]) => { const su = calmo ? 13 : crit ? 26 : 28; return [u - w / 2, v - h / 2 - su, w, h + su]; };
        const sgombro = (q: [number, number, number]) => { const [k, z, w, h] = volo(q); return lontano(q[0], q[1]) <= vicino && k > 4 && k + w < W - 4 && z > 4 && z + h < H - 4 && !vietati.some((r) => k < r.right && k + w > r.x && z < r.bottom && z + h > r.y) && !nomiQui.some((r) => k < r[0] + r[2] - 3 && k + w > r[0] + 3 && z < r[1] + r[3] && z + h > r[1]); };
        const urtati = (q: [number, number, number]) => { const [k, z, w, h] = volo(q); return numeri.filter((r) => r !== libera && r.s && r.t < r.durata * 0.85 && Math.abs(r.x - k - w / 2) < (r.s.w * 0.84 + w) / 2 && z < r.y + r.s.h * 0.36 && z + h > r.fine - r.s.h * 0.36); };
        const liberi = posti.filter(sgombro); let buono = liberi.find((q) => !urtati(q).length);
        // affollato: un colpo critico o uno subito prende il posto dei numeri vecchi, gli altri si saltano
        if (!buono && conta && liberi.length) { buono = liberi[0]; for (const q of urtati(buono)) q.s = null; } if (!buono) continue;
        const [nx, ny, calmo] = buono, vy = calmo ? -28 : crit ? -46 : -62, durata = crit ? 1.15 : 0.9;
        Object.assign(libera, { s, x: nx, y: ny, fine: ny + (vy * durata) / 2, vx: 0, vy, t: 0, durata, k: crit ? 1 : 0.94 });
      }
      for (const n of numeri) if (n.s) {
        n.t += dt; const p = n.t / n.durata; if (p >= 1) { n.s = null; continue; } n.x += n.vx * dt; n.y += n.vy * dt * (1 - p); const k = n.k * (p < 0.12 ? 1.7 - (p / 0.12) * 0.7 : 1);
        metti(n.s, n.x - (n.s.w * k) / 2, n.y - (n.s.h * k) / 2, k, Math.min(p > 0.65 ? (1 - p) / 0.35 : 1, cx.tocco ? Math.max(0, Math.min(1, (n.y / cx.u - 66) / 12)) : 1));
      }
      x.globalAlpha = 1;
    },
  };
}
export type Scritte = ReturnType<typeof creaScritte>;
