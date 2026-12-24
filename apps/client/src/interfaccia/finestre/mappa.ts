// Mappa della zona: si ingrandisce, si sposta, si tocca per andarci. I nomi dei compagni compaiono solo al passaggio o al tocco (docs/17.4).
import { DATI, MOSTRI } from '@vaelora/shared';
import { carta } from '../carta.ts';
import { classe, copia, el, t } from '../dom.ts';
import { simbolo } from '../icone-oggetti.ts';
import { alone, tela } from '../pennello.ts';
import { iconaSegno, segno, type Segno } from '../segni.ts';
import type { Costruttore } from './telaio.ts';

const N = 1200, ZOOM_MASSIMO = 5, PASSO = 1.5, NOMI_PNG_DA = 2.2, SOGLIA = 7;
interface Punto { tipo: Segno; x: number; z: number; r: number; nome: string; colore: string }
export const mappa: Costruttore = (cx) => {
  const id = cx.arch.mappa || 'valle_lumeria', [q, x] = tela(N, N), c = carta(id), M = c.mappa, vista = c.lato * 0.94, dati = DATI.mappe.mappe.find((m) => m.id === id), g = cx.tocco ? 1.7 : 1;
  let meta: { x: number; z: number } | null = null, ultimo = -1, zoom = 1, ox = 0, oz = 0, sopra: Punto | null = null, scelto: string | null = null;
  const attesa = el('p', 'attesa-carta', t('mappa.si_disegna')), largo = () => vista / zoom, ax = (v: number) => ((v - ox) / largo() + 0.5) * N, az = (v: number) => ((v - oz) / largo() + 0.5) * N;
  const fermo = () => { const m = (vista - largo()) / 2; ox = Math.max(-m, Math.min(m, ox)); oz = Math.max(-m, Math.min(m, oz)); };
  /** ingrandisce tenendo fermo il punto sotto il dito o il mouse (0..1 nel foglio) */
  function ingrandisci(k: number, a = 0.5, b = 0.5) { const px = ox + (a - 0.5) * largo(), pz = oz + (b - 0.5) * largo(); zoom = Math.max(1, Math.min(ZOOM_MASSIMO, zoom * k)); ox = px - (a - 0.5) * largo(); oz = pz - (b - 0.5) * largo(); fermo(); disegna(); }

  function punti(): Punto[] {
    const v: Punto[] = (M?.png ?? []).map((p) => ({ tipo: 'png', x: p.x, z: p.z, r: 13, nome: t('png.' + p.id), colore: '#ffe08a' }));
    for (const e of cx.arch.enti.values()) if (e.e.tipo === 'pietra') v.push({ tipo: 'pietra', x: e.x, z: e.z, r: 21, nome: e.e.nome, colore: '#ffb868' });
    for (const m of cx.arch.gruppo?.membri ?? []) if (m.id !== cx.arch.io) v.push({ tipo: 'gruppo', x: m.x, z: m.z, r: 14, nome: m.nome, colore: '#a8e6ff' }); return v;
  }
  function disegna() {
    const s = c.tela.width / c.lato, l = largo(), mio = cx.arch.stato?.livello ?? 1, scritte: [number, number, string, string, number, number?][] = [], gp = g * Math.min(1, 0.5 + zoom * 0.24), P = punti(), messi: number[][] = []; classe(attesa, 'si', !c.bozza);
    x.fillStyle = '#2a2418'; x.fillRect(0, 0, N, N); x.imageSmoothingQuality = 'high'; x.drawImage(c.tela, (ox - l / 2 + c.lato / 2) * s, (oz - l / 2 + c.lato / 2) * s, l * s, l * s, 0, 0, N, N); x.fillStyle = '#c89a5a1c'; x.fillRect(0, 0, N, N);
    x.strokeStyle = '#f0dcae1c'; x.lineWidth = 1.5; const passo = zoom > 2.6 ? 25 : zoom > 1.4 ? 50 : 100; for (let k = Math.ceil((-c.lato / 2) / passo) * passo; k < c.lato / 2; k += passo) { x.beginPath(); x.moveTo(ax(k), 0); x.lineTo(ax(k), N); x.moveTo(0, az(k)); x.lineTo(N, az(k)); x.stroke(); }
    for (const z of M?.sicure ?? []) { const r = (z.raggio / l) * N; x.strokeStyle = '#0c140a90'; x.setLineDash([14, 10]); for (const [k, w] of [['#0c140aa0', 7], ['#a6ec90', 3.5]] as const) { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); x.arc(ax(z.x), az(z.z), r, 0, 7); x.stroke(); } x.setLineDash([]); scritte.push([ax(z.x), az(z.z) + r + 28 * g, dati?.centro ?? t('mappa.villaggio'), '#ffe2a0', 31]); }
    for (const b of M?.branchi ?? []) { const m = MOSTRI.get(b.mostro); if (!m) continue; const dl = m.livello - mio, k = dl > 5 ? '#ff7a60' : dl > 2 ? '#ffb068' : dl < -8 ? '#c4c0b4' : '#f0dc84', R = Math.max(46, (b.raggio / l) * N * 1.5); x.fillStyle = alone(x, ax(b.x), az(b.z), R, k + '6a', k + '30', k + '00'); x.fillRect(ax(b.x) - R, az(b.z) - R, R * 2, R * 2); scritte.push([ax(b.x), az(b.z), `${m.nome} · ${m.livello}`, k, 25]); }
    for (const p of P) { messi.push([ax(p.x), az(p.z), p.r * 1.7 * gp, p.r * 2 * gp]); segno(x, p.tipo, ax(p.x), az(p.z), p.r * gp); } for (const p of P) { const io = p === sopra || (sopra && p.nome === sopra.nome) || p.nome === scelto; if (io || p.tipo === 'pietra' || (p.tipo === 'png' && zoom >= NOMI_PNG_DA)) scritte.push([ax(p.x), az(p.z), p.nome, p.colore, io ? 27 : 23, p.r * gp]); }
    if (meta) { x.strokeStyle = '#ffe08a'; x.lineWidth = 4; for (const r of [10, 22]) { x.beginPath(); x.arc(ax(meta.x), az(meta.z), r * g, 0, 7); x.stroke(); } }
    const io = cx.arch.enti.get(cx.arch.io); if (io) { x.shadowColor = '#000'; x.shadowBlur = 14; segno(x, 'tu', ax(io.x), az(io.z), 25 * g, Math.PI - io.dir); x.shadowBlur = 0; }
    x.fillStyle = alone(x, N / 2, N / 2, N * 0.74, '#00000000', '#00000000', '#1a0e0450', '#0a0502d0'); x.fillRect(0, 0, N, N);
    // le targhette per ultime e mai una sull'altra (IN10): sotto il segno, sopra, a destra, a sinistra, poi via via più lontano
    const messe = messi; if (io) messe.push([ax(io.x), az(io.z), 40 * g, 48 * g]); x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const [a, b, s1, k, g0, r = 0] of scritte) {
      if (a < -40 || a > N + 40 || b < -40 || b > N + 40) continue; const f = g0 * g; x.font = `700 ${f}px 'Alegreya Sans',sans-serif`; const w = x.measureText(s1).width + 26, h = f * 1.45, giu = r + h / 2 + 4, lato = r + w / 2 + 6;
      const posti: [number, number][] = [[0, giu * +!!r], [0, -giu], [lato, 0], [-lato, 0], [lato, giu * 0.7], [-lato, giu * 0.7], [lato, -giu * 0.7], [-lato, -giu * 0.7]]; for (let i = 1; i < 6; i++) posti.push([0, giu + i * h * 0.7], [0, -giu - i * h * 0.7]);
      const dentro = ([p, z]: [number, number]) => [Math.max(w / 2 + 8, Math.min(N - w / 2 - 8, a + p)), Math.max(h / 2 + 8, Math.min(N - h / 2 - 8, b + z))], libero = ([X, Y]: number[]) => !messe.some((q) => Math.abs(q[0] - X) < (q[2] + w) / 2 + 3 && Math.abs(q[1] - Y) < (q[3] + h) / 2 + 3), [xx, y] = posti.map(dentro).find(libero) ?? dentro(posti[0]);
      messe.push([xx, y, w, h]); x.fillStyle = '#0c0806e0'; x.fillRect(xx - w / 2, y - h / 2, w, h); x.strokeStyle = '#a98f5e'; x.lineWidth = 1.5; x.strokeRect(xx - w / 2, y - h / 2, w, h); x.fillStyle = k; x.fillText(s1, xx, y + 1);
    }
  }
  const vai = (m: { x: number; z: number }) => { meta = { x: m.x, z: m.z }; cx.azione({ a: 'vai', ...meta }); cx.avviso(t('mappa.vai')); disegna(); };
  /** segni della carta e branchi con il livello: si tocca una riga e ci si va */
  function legenda() {
    const io = cx.arch.enti.get(cx.arch.io), mio = cx.arch.stato?.livello ?? 1, voce = (k: Segno) => el('div', 'voce', el('i', 'punto', copia(iconaSegno(k))), el('span', '', t('mappa.' + k))), visti = new Set<string>();
    const branchi = [...(M?.branchi ?? [])].sort((a, b) => (MOSTRI.get(a.mostro)?.livello ?? 0) - (MOSTRI.get(b.mostro)?.livello ?? 0) || Math.hypot(a.x - (io?.x ?? 0), a.z - (io?.z ?? 0)) - Math.hypot(b.x - (io?.x ?? 0), b.z - (io?.z ?? 0))).filter((b) => MOSTRI.has(b.mostro) && !visti.has(b.mostro) && visti.add(b.mostro));
    const evidenzia = (n: HTMLElement, nome: string) => { if (cx.tocco) return; n.addEventListener('pointerenter', () => { scelto = nome; disegna(); }); n.addEventListener('pointerleave', () => { scelto = null; disegna(); }); };
    const png = (M?.png ?? []).map((p) => { const nome = t('png.' + p.id), b = el('button', 'voce', el('i', 'punto', copia(iconaSegno('png'))), el('span', '', nome)); b.addEventListener('click', () => vai(p)); evidenzia(b, nome); return b; });
    const mostri = branchi.map((b) => { const m = MOSTRI.get(b.mostro)!, dl = m.livello - mio, r = el('button', 'voce ' + (dl > 5 ? 'forte' : dl > 2 ? 'duro' : dl < -8 ? 'debole' : ''), el('span', '', m.nome), el('b', '', String(m.livello))); r.addEventListener('click', () => vai(b)); return r; });
    return el('div', 'legenda', el('div', 'segni', voce('tu'), voce('gruppo'), voce('pietra'), voce('sicura')), png.length > 0 && el('div', 'capo', el('span', '', t('mappa.persone'))), ...png, mostri.length > 0 && el('div', 'capo', el('span', '', t('mappa.mostri'))), ...mostri);
  }
  // --- dita e mouse: si trascina, si pizzica, si tocca
  const dita = new Map<number, [number, number]>(); let mosso = false; const frazione = (e: { clientX: number; clientY: number }) => { const r = q.getBoundingClientRect(); return [(e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height, r.width] as const; };
  const vicino = (a: number, b: number, lato: number) => { let m: Punto | null = null, d0 = ((cx.tocco ? 24 : 15) / lato) * N; for (const p of punti()) { const d = Math.hypot(ax(p.x) - a * N, az(p.z) - b * N); if (d < d0) { d0 = d; m = p; } } return m; };
  q.addEventListener('pointerdown', (e) => { e.preventDefault(); q.setPointerCapture(e.pointerId); if (!dita.size) mosso = false; dita.set(e.pointerId, [e.clientX, e.clientY]); });
  q.addEventListener('pointermove', (e) => {
    const p = dita.get(e.pointerId), [a, b, lato] = frazione(e); if (!p) { if (cx.tocco) return; const v = vicino(a, b, lato); if (v?.nome !== sopra?.nome) { sopra = v; q.style.cursor = v ? 'pointer' : ''; disegna(); } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (!mosso && dita.size === 1 && Math.hypot(dx, dy) < SOGLIA) return; mosso = true;
    if (dita.size === 2) { const o = [...dita].find(([k]) => k !== e.pointerId)![1], prima = Math.hypot(p[0] - o[0], p[1] - o[1]), f = frazione({ clientX: (e.clientX + o[0]) / 2, clientY: (e.clientY + o[1]) / 2 }); dita.set(e.pointerId, [e.clientX, e.clientY]); return ingrandisci(Math.hypot(e.clientX - o[0], e.clientY - o[1]) / (prima || 1), f[0], f[1]); }
    dita.set(e.pointerId, [e.clientX, e.clientY]); ox -= (dx / lato) * largo(); oz -= (dy / lato) * largo(); fermo(); disegna();
  });
  const su = (e: PointerEvent) => {
    if (!dita.delete(e.pointerId) || mosso || dita.size || e.type !== 'pointerup') return; const [a, b, lato] = frazione(e), v = vicino(a, b, lato);
    // con il dito il primo tocco su un segno dice chi è, il secondo ci porta
    if (v && cx.tocco && sopra?.nome !== v.nome) { sopra = v; return disegna(); } sopra = cx.tocco ? null : sopra; vai(v ?? { x: ox + (a - 0.5) * largo(), z: oz + (b - 0.5) * largo() });
  }; q.addEventListener('pointerup', su); q.addEventListener('pointercancel', su); q.addEventListener('pointerleave', () => { if (sopra && !cx.tocco) { sopra = null; disegna(); } });
  q.addEventListener('wheel', (e) => { e.preventDefault(); const [a, b] = frazione(e); ingrandisci(e.deltaY < 0 ? 1.2 : 1 / 1.2, a, b); }, { passive: false });
  const tondo = (s: 'piu' | 'meno' | 'personaggio', k: string, f: () => void) => { const b = el('button', 'tondo z-' + s, copia(simbolo(s))); b.title = t(k); b.addEventListener('click', f); return b; };
  const centra = () => { const io = cx.arch.enti.get(cx.arch.io); if (!io) return; zoom = Math.max(zoom, 2.4); ox = io.x; oz = io.z; fermo(); disegna(); };
  disegna(); return { titolo: dati?.nome, larga: 860, nodo: el('div', 'mappa', el('div', 'foglio', el('div', 'carta', q, attesa, el('div', 'zoom', tondo('piu', 'mappa.ingrandisci', () => ingrandisci(PASSO)), tondo('meno', 'mappa.riduci', () => ingrandisci(1 / PASSO)), tondo('personaggio', 'mappa.centra', centra))), el('p', 'spiega', t(cx.tocco ? 'mappa.aiuto_tocco' : 'mappa.aiuto'))), legenda()), ogni() { const o = Math.floor(cx.arch.ora * 4); if (o !== ultimo && !dita.size) { ultimo = o; disegna(); } } };
};
