// Mappa della zona: si ingrandisce, si sposta, si tocca per andarci. I nomi dei compagni compaiono solo al passaggio o al tocco (docs/17.4).
import { DATI, MOSTRI, spiazzi } from '@vaelora/shared';
import { CAPI, prossimi } from '../calendario.ts';
import { carta } from '../carta.ts';
import { classe, copia, el, t, tr } from '../dom.ts';
import { simbolo } from '../icone-oggetti.ts';
import { alone, tela } from '../pennello.ts';
import { iconaSegno, segno, type Segno, VENE } from '../segni.ts';
import { missioniDi } from '../segno-missione.ts';
import { mieiPosti, nomePosto, segnalibri, stile as stileSegnalibri } from './segnalibri.ts';
import type { Costruttore } from './telaio.ts';

const N = 1200, ZOOM_MASSIMO = 5, PASSO = 1.5, NOMI_PNG_DA = 2.2, /** le vene sono poche: il nome arriva prima */ NOMI_VENE_DA = 1.4, /** sotto questo ingrandimento la carta si legge per zone: impronte piccole, posti piccoli nascosti */ VICINO_DA = 1.4, SOGLIA = 7;
interface Punto { tipo: Segno; x: number; z: number; r: number; nome: string; colore: string; /** il minerale di una vena */ cosa?: string }
/** quello che si può nascondere dalla carta; la scelta resta finché si gioca */
const FILTRI = ['persone', 'mostri', 'vene', 'pietra', 'gruppo', 'sicura'] as const; type Filtro = (typeof FILTRI)[number]; const spenti = new Set<Filtro>(); let pagina: 'luoghi' | 'segnalibri' | 'calendario' = 'luoghi';
export const mappa: Costruttore = (cx, f) => {
  const id = cx.arch.mappa || 'valle_lumeria', disteso = cx.tocco && innerWidth > innerHeight, L = disteso ? Math.round((N * (Math.min(innerWidth / cx.u, 844) - 330)) / (innerHeight / cx.u - 92)) : N, FORMA = L / N, [q, x] = tela(L, N), c = carta(id), M = c.mappa, vista = c.lato * 0.94, dati = DATI.mappe.mappe.find((m) => m.id === id), g = cx.tocco ? 1.7 : 1;
  let meta: { x: number; z: number } | null = null, ultimo = -1, zoom = Math.max(1, FORMA), ox = 0, oz = 0, sopra: Punto | null = null, scelto: string | null = null, posti: [Punto, number, number][] = [], tane: typeof posti = [];
  void c.subito(); /** il nome di ogni zona una volta sola: nel suo cerchio più largo che non ha il villaggio in mezzo, sennò si leggono uno sull'altro */ const zone = [...new Map([...(M?.zone ?? [])].filter((z) => !(M?.sicure ?? []).some((s) => Math.hypot(s.x - z.x, s.z - z.z) < s.raggio)).sort((a, b) => a.raggio - b.raggio).map((z) => [z.id, z])).values()];
  const attesa = el('p', 'attesa-carta', t('mappa.si_disegna')), largo = () => vista / zoom, ax = (v: number) => ((v - ox) / largo()) * N + L / 2, az = (v: number) => ((v - oz) / largo() + 0.5) * N;
  const fermo = () => { const m = (vista - largo()) / 2, mx = Math.max(0, (vista - largo() * FORMA) / 2); ox = Math.max(-mx, Math.min(mx, ox)); oz = Math.max(-m, Math.min(m, oz)); };
  /** ingrandisce tenendo fermo il punto sotto il dito o il mouse (0..1 nel foglio) */
  function ingrandisci(k: number, a = 0.5, b = 0.5) { const px = ox + (a - 0.5) * largo() * FORMA, pz = oz + (b - 0.5) * largo(); zoom = Math.max(1, FORMA, Math.min(ZOOM_MASSIMO, zoom * k)); ox = px - (a - 0.5) * largo() * FORMA; oz = pz - (b - 0.5) * largo(); fermo(); disegna(); }

  function punti(): Punto[] {
    const mis = missioniDi(cx.arch), v: Punto[] = (spenti.has('persone') ? [] : (M?.png ?? [])).map((p) => { const k = mis.get(p.id); return { tipo: k ?? 'png', x: p.x, z: p.z, r: k ? 19 : 13, nome: t('png.' + p.id), colore: k === 'pronta' ? '#a8e6ff' : k === 'alta' ? '#d0cabb' : '#ffe08a' }; });
    mieiPosti(cx).forEach((s, i) => { if (s) v.push({ tipo: 'posto', x: s.x, z: s.z, r: 15, nome: nomePosto(s, i), colore: '#f4b8ff' }); });
    if (!spenti.has('vene')) for (const q of M?.vene ?? []) v.push({ tipo: 'vena', x: q.x, z: q.z, r: 21, nome: t('png.vena_' + q.cosa), colore: VENE[q.cosa]?.[0] ?? '#dff4ff', cosa: q.cosa });   // docs/14.4
    if (!spenti.has('pietra')) for (const e of cx.arch.enti.values()) if (e.e.tipo === 'pietra') v.push({ tipo: 'pietra', x: e.x, z: e.z, r: 21, nome: e.e.nome, colore: '#ffb868' });
    for (const q of cx.arch.segnalati()) if (!spenti.has(q.cosa === 'nome' ? 'mostri' : 'pietra')) v.push({ tipo: q.cosa, x: q.x, z: q.z, r: q.cosa === 'pietra' ? 21 : 15, nome: q.nome ?? t('mappa.segnalato_' + q.cosa), colore: q.cosa === 'nome' ? '#ffb09a' : q.cosa === 'pietra' ? '#ffb868' : '#bfeaff' });   // li sente il famiglio
    if (!spenti.has('gruppo')) for (const m of cx.arch.gruppo?.membri ?? []) if (m.id !== cx.arch.io) v.push({ tipo: 'gruppo', x: m.x, z: m.z, r: 14, nome: m.nome, colore: '#a8e6ff' }); return v;
  }
  const nelFoglio = (a: number, b: number) => a >= 0 && a <= L && b >= 0 && b <= N;
  /** un segno che cade sul bordo rientra quel tanto che basta: intero o niente, mai tagliato */
  const intero = (a: number, b: number, r: number): [number, number] => (nelFoglio(a, b) ? [Math.max(r, Math.min(L - r, a)), Math.max(r, Math.min(N - r, b))] : [a, b]);
  /** chi sta troppo vicino si scosta quel tanto che basta a vederlo: la tua freccia non copre nessuno */
  function scosta(P: Punto[], k: number, io?: { x: number; z: number }) {
    const v: [Punto, number, number][] = P.map((p) => [p, ax(p.x), az(p.z)]), mx = io ? ax(io.x) : -999, mz = io ? az(io.z) : -999;
    const via = (o: [Punto, number, number], a: number, b: number, d: number, meta1: number) => { let dx = o[1] - a, dz = o[2] - b, l = Math.hypot(dx, dz); if (l >= d) return 0; if (l < 0.5) { dx = 1; dz = 0.4; l = 1.08; } const q = ((d - l) / l) * meta1; o[1] += dx * q; o[2] += dz * q; return 1; };
    for (let giro = 0; giro < 24; giro++) { let mossi = 0; for (let i = 0; i < v.length; i++) { mossi += via(v[i], mx, mz, 19 * g + v[i][0].r * k, 1); for (let j = i + 1; j < v.length; j++) { const d = (v[i][0].r + v[j][0].r) * k * 0.92, [, a, b] = v[j]; mossi += via(v[j], v[i][1], v[i][2], d, 0.5); via(v[i], a, b, d, 0.5); } } if (!mossi) break; }
    for (const o of v) [o[1], o[2]] = intero(o[1], o[2], o[0].r * k + 6); return v;
  }
  function disegna() {
    const s = c.tela.width / c.lato, l = largo(), mio = cx.arch.stato?.livello ?? 1, scritte: [number, number, string, string, number, /** misura del segno; negativa: la scritta va sopra */ number?][] = [], gp = g * Math.min(1, 0.5 + zoom * 0.24), io = cx.arch.enti.get(cx.arch.io), messi: number[][] = []; tane = []; posti = scosta(punti(), gp, io); classe(attesa, 'si', !c.bozza);
    x.fillStyle = '#2a2418'; x.fillRect(0, 0, L, N); x.imageSmoothingQuality = 'high'; x.drawImage(c.tela, (ox - (l * FORMA) / 2 + c.lato / 2) * s, (oz - l / 2 + c.lato / 2) * s, l * FORMA * s, l * s, 0, 0, L, N); x.fillStyle = '#c89a5a1c'; x.fillRect(0, 0, L, N);
    if (!spenti.has('sicura')) for (const z of M?.sicure ?? []) { const r = (z.raggio / l) * N; x.strokeStyle = '#0c140a90'; x.setLineDash([14, 10]); for (const [k, w] of [['#0c140aa0', 7], ['#a6ec90', 3.5]] as const) { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); x.arc(ax(z.x), az(z.z), r, 0, 7); x.stroke(); } x.setLineDash([]); scritte.push([ax(z.x), az(z.z) + r + 28 * g, dati?.centro ? tr(dati.centro) : t('mappa.villaggio'), '#ffe2a0', 31]); }
    /* le zone: il nome su due righe e i livelli, tutto dentro il foglio e mai uno sull'altro. A mappa intera un posto piccolo dentro una zona aspetta che si ingrandisca */ const lontana = zoom < VICINO_DA * Math.max(1, FORMA), nomiZone: { a: number; b: number; w: number; h: number; f: number; righe: string[] }[] = [];
    for (const z of [...zone].sort((p, q) => q.raggio - p.raggio)) { const f = (cx.tocco ? 29 : 38) * g, a0 = ax(z.x), b0 = az(z.z); if ((lontana && z.raggio < 60) || a0 < 0 || a0 > L || b0 < 0 || b0 > N) continue; const parole = tr(z.nome).toUpperCase().split(' '); let k = 1, meglio = Infinity; for (let i = 1; i < parole.length; i++) { const d = Math.max(parole.slice(0, i).join(' ').length, parole.slice(i).join(' ').length); if (d < meglio) { meglio = d; k = i; } }
      const righe = [parole.slice(0, k).join(' '), parole.slice(k).join(' '), t('zona.livelli', { da: z.livelli[0], a: z.livelli[1] })].filter(Boolean); x.font = `600 ${f}px Cinzel,serif`; const w = Math.max(...righe.map((q) => x.measureText(q).width)) + f * 0.6, h = righe.length * f * 1.08 + 6, a = Math.max(w / 2 + 8, Math.min(L - w / 2 - 8, a0)); let b = Math.max(h / 2 + 8, Math.min(N - h / 2 - 8, b0)); const suo = nomiZone.find((q) => Math.abs(q.a - a) < (q.w + w) / 2 && Math.abs(q.b - b) < (q.h + h) / 2); if (suo) b = Math.min(N - h / 2 - 8, suo.b + (suo.h + h) / 2 + 6); nomiZone.push({ a, b, w, h, f, righe }); messi.push([a, b, w, h]); }
    const sottoNome = (a: number, b: number) => lontana && nomiZone.some((q) => Math.abs(q.a - a) < q.w / 2 + 6 && Math.abs(q.b - b) < q.h / 2 + 6);
    // dove si aprono le bancarelle (dati/commercio.json)
    if (!spenti.has('persone')) for (const p of spiazzi(id)) { const a = ax(p.x), o = az(p.z), r = Math.max(9 * g, (p.raggio / l) * N), nome = t('bancarella.titolo_molte'), acceso = scelto === nome; x.fillStyle = acceso ? '#ffb84a70' : '#ffb84a38'; x.beginPath(); x.arc(a, o, r, 0, 7); x.fill(); for (const [k, w] of [['#0c0804c0', 6], ['#ffc66a', 3]] as const) { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); x.arc(a, o, r, 0, 7); x.stroke(); } if (acceso || zoom >= NOMI_PNG_DA) scritte.push([a, o, nome, '#ffd98e', acceso ? 27 : 23, r]); }
    if (!spenti.has('mostri')) for (const b of M?.branchi ?? []) {
      // il territorio del branco: un cerchio sottile e un'impronta, non una macchia di luce sul prato
      const m = MOSTRI.get(b.mostro); if (!m) continue; const dl = m.livello - mio, k = dl > 5 ? '#ff7a60' : dl > 2 ? '#ffb068' : dl < -8 ? '#d0cabb' : '#f0dc84', a = ax(b.x), o = az(b.z), R = Math.max(34 * g, (b.raggio / l) * N), acceso = scelto === m.nome, r = (acceso ? 19 : lontana ? 10 : 15) * g; if (!acceso && sottoNome(a, o)) continue;
      x.fillStyle = alone(x, a, o, R, '#120a0400', '#120a0412', acceso ? k + '50' : '#120a0466'); x.beginPath(); x.arc(a, o, R, 0, 7); x.fill(); x.setLineDash([5, 8]); x.lineCap = 'round'; for (const [c1, w] of [['#0c0804b0', 5], [k + (acceso ? 'ff' : 'b0'), acceso ? 3.6 : 2.2]] as const) { x.strokeStyle = c1; x.lineWidth = w; x.beginPath(); x.arc(a, o, R, 0, 7); x.stroke(); } x.setLineDash([]); x.lineCap = 'butt';
      if (!nelFoglio(a, o)) continue; const [a1, o1] = intero(a, o, r * 1.2 + 4), nome = `${tr(m.nome)} · ${m.livello}`, toccato = sopra?.tipo === 'branco' && sopra.nome === nome; tane.push([{ tipo: 'branco', x: b.x, z: b.z, r: 15, nome, colore: k }, a1, o1]); segno(x, 'branco', a1, o1, r, 0, false, k); messi.push([a1, o1, r * 2, r * 2]); /* da lontano solo l'impronta: il nome arriva ingrandendo, o toccandola */ if (acceso || toccato || zoom >= NOMI_PNG_DA) scritte.push([a1, o1, nome, k, acceso || toccato ? 28 : 24, -r]);
    }
    if (io) { x.shadowColor = '#000'; x.shadowBlur = 10; segno(x, 'tu', ax(io.x), az(io.z), 19 * g, Math.PI - io.dir); x.shadowBlur = 0; messi.push([ax(io.x), az(io.z), 32 * g, 38 * g]); }
    for (const [p, a, b] of posti) if (nelFoglio(a, b)) { messi.push([a, b, p.r * 1.7 * gp, p.r * 2 * gp]); segno(x, p.tipo, a, b, p.r * gp, 0, true, p.cosa); } for (const [p, a, b] of posti) { const io = p === sopra || (sopra && p.nome === sopra.nome) || p.nome === scelto; if (io || p.tipo === 'pietra' || (p.tipo === 'posto' && pagina === 'segnalibri') || p.tipo === 'nuova' || p.tipo === 'pronta' || ((p.tipo === 'png' || p.tipo === 'alta') && zoom >= NOMI_PNG_DA) || (p.cosa && zoom >= NOMI_VENE_DA)) scritte.push([a, b, p.nome, p.colore, io ? 27 : 23, p.r * gp]); }
    if (meta) { x.strokeStyle = '#ffe08a'; x.lineWidth = 4; for (const r of [10, 22]) { x.beginPath(); x.arc(ax(meta.x), az(meta.z), r * g, 0, 7); x.stroke(); } }
    x.save(); x.scale(FORMA, 1); x.fillStyle = alone(x, N / 2, N / 2, N * 0.74, '#00000000', '#00000000', '#1a0e0450', '#0a0502d0'); x.fillRect(0, 0, N, N); x.restore();
    // i nomi delle zone sono scritti sulla carta, senza targhetta
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; for (const { a, b, h, f, righe } of nomiZone) righe.forEach((s1, i) => { const livelli = i === righe.length - 1, y = b - h / 2 + f * (0.62 + i * 1.08), m = livelli ? f * 0.86 : f; x.font = livelli ? `700 ${m}px 'Alegreya Sans',sans-serif` : `600 ${m}px Cinzel,serif`; x.shadowColor = '#000a'; x.shadowBlur = 8; x.strokeStyle = '#160c05e8'; x.lineWidth = m * 0.24; x.strokeText(s1, a, y); x.shadowBlur = 0; x.fillStyle = livelli ? '#ffd98a' : '#fff3d2'; x.fillText(s1, a, y); });
    // le targhette per ultime e mai una sull'altra (IN10): sotto il segno, sopra, a destra, a sinistra, poi via via più lontano
    { const u = N / (disteso ? innerHeight / cx.u - 92 : cx.tocco ? innerWidth / cx.u - 30 : 418), lato = 44, alto = 3 * lato + 14; messi.push([L - (10 + lato / 2) * u, N - (10 + alto / 2) * u, (lato + 6) * u, (alto + 6) * u]); } // sotto i tre pulsanti in basso a destra non ci vanno nomi
    const messe = messi; x.textAlign = 'center'; x.textBaseline = 'middle';
    // i nomi dei branchi cedono il posto: prima persone e luoghi, poi le bestie più vicine al tuo livello; chi non trova spazio resta con la sua impronta e il nome arriva ingrandendo
    const peso = (q: (typeof scritte)[number]) => ((q[5] ?? 0) >= 0 || q[4] > 24 ? -1 : Math.abs(Number(/\d+$/.exec(q[2])?.[0] ?? 0) - mio)); scritte.sort((p, q) => peso(p) - peso(q));
    for (const [a, b, s1, k, g0, r0 = 0] of scritte) { const r = Math.abs(r0);
      if (a < 0 || a > L || b < 0 || b > N) continue; const f = g0 * g; x.font = `700 ${f}px 'Alegreya Sans',sans-serif`; const w = x.measureText(s1).width + 26, h = f * 1.45, giu = r + h / 2 + 4, lato = r + w / 2 + 6;
      const dove: [number, number][] = [...(r0 < 0 ? [[0, -giu] as [number, number]] : []), [0, giu * +!!r], [0, -giu], [lato, 0], [-lato, 0], [lato, giu * 0.7], [-lato, giu * 0.7], [lato, -giu * 0.7], [-lato, -giu * 0.7]]; for (let i = 1; i < 6; i++) dove.push([0, giu + i * h * 0.7], [0, -giu - i * h * 0.7]);
      const dentro = ([p, z]: [number, number]) => [Math.max(w / 2 + 8, Math.min(L - w / 2 - 8, a + p)), Math.max(h / 2 + 8, Math.min(N - h / 2 - 8, b + z))], libero = ([X, Y]: number[]) => !messe.some((q) => Math.abs(q[0] - X) < (q[2] + w) / 2 + 3 && Math.abs(q[1] - Y) < (q[3] + h) / 2 + 3), posto = dove.map(dentro).find(libero); if (!posto && r0 < 0 && g0 <= 24) continue; const [xx, y] = posto ?? dentro(dove[0]);
      messe.push([xx, y, w, h]); x.fillStyle = '#0c0806e0'; x.fillRect(xx - w / 2, y - h / 2, w, h); x.strokeStyle = '#a98f5e'; x.lineWidth = 1.5; x.strokeRect(xx - w / 2, y - h / 2, w, h); x.fillStyle = k; x.fillText(s1, xx, y + 1);
    }
  }
  const vai = (m: { x: number; z: number }) => { meta = { x: m.x, z: m.z }; cx.azione({ a: 'vai', ...meta }); cx.avviso(t('mappa.vai')); disegna(); };
  /** segni della carta e branchi con il livello: si tocca una riga e ci si va */
  function legenda() {
    const io = cx.arch.enti.get(cx.arch.io), mio = cx.arch.stato?.livello ?? 1, visti = new Set<string>();
    const branchi = [...(M?.branchi ?? [])].sort((a, b) => (MOSTRI.get(a.mostro)?.livello ?? 0) - (MOSTRI.get(b.mostro)?.livello ?? 0) || Math.hypot(a.x - (io?.x ?? 0), a.z - (io?.z ?? 0)) - Math.hypot(b.x - (io?.x ?? 0), b.z - (io?.z ?? 0))).filter((b) => MOSTRI.has(b.mostro) && !visti.has(b.mostro) && visti.add(b.mostro));
    const evidenzia = (n: HTMLElement, nome: string) => { if (cx.tocco) return; n.addEventListener('pointerenter', () => { scelto = nome; disegna(); }); n.addEventListener('pointerleave', () => { scelto = null; disegna(); }); };
    const mis = missioniDi(cx.arch), png = (M?.png ?? []).map((p) => { const nome = t('png.' + p.id), b = el('button', 'voce', el('i', 'punto', copia(iconaSegno(mis.get(p.id) ?? 'png'))), el('span', '', nome)); b.addEventListener('click', () => vai(p)); evidenzia(b, nome); return b; });
    if (spiazzi(id).length) { const nome = t('bancarella.titolo_molte'), b = el('button', 'voce', el('i', 'punto spiazzo-c'), el('span', '', nome)), d = (p: { x: number; z: number }) => Math.hypot(p.x - (io?.x ?? 0), p.z - (io?.z ?? 0)); b.addEventListener('click', () => vai([...spiazzi(id)].sort((p, q) => d(p) - d(q))[0]!)); evidenzia(b, nome); png.push(b); }
    const mostri = branchi.map((b) => { const m = MOSTRI.get(b.mostro)!, dl = m.livello - mio, r = el('button', 'voce ' + (dl > 5 ? 'forte' : dl > 2 ? 'duro' : dl < -8 ? 'debole' : ''), el('span', '', tr(m.nome)), el('b', '', String(m.livello))); r.addEventListener('click', () => vai(b)); return r; });
    const minerali = [...new Set((M?.vene ?? []).map((q) => q.cosa))].map((cosa) => { const nome = t('png.vena_' + cosa), b = el('button', 'voce', el('i', 'punto', copia(iconaSegno('vena', cosa))), el('span', '', nome)), d = (p: { x: number; z: number }) => Math.hypot(p.x - (io?.x ?? 0), p.z - (io?.z ?? 0)); b.addEventListener('click', () => vai(M!.vene!.filter((q) => q.cosa === cosa).sort((p, q) => d(p) - d(q))[0]!)); evidenzia(b, nome); return b; });
    const SEGNO: Record<Filtro, Segno> = { persone: 'png', mostri: 'branco', vene: 'vena', pietra: 'pietra', gruppo: 'gruppo', sicura: 'sicura' };
    const filtri = FILTRI.map((k) => { const b = el('button', 'filtro', el('i', 'punto', copia(iconaSegno(SEGNO[k]))), el('span', '', t('mappa.filtro_' + k))), segna = () => { classe(b, 'giu', spenti.has(k)); b.setAttribute('aria-pressed', String(!spenti.has(k))); }; segna(); b.addEventListener('click', () => { if (!spenti.delete(k)) spenti.add(k); segna(); sopra = null; disegna(); }); return b; });
    return el('div', 'luoghi', el('div', 'capo', el('span', '', t('mappa.mostra'))), el('div', 'mostra', ...filtri), png.length > 0 && el('div', 'capo', el('span', '', t('mappa.persone'))), ...png, minerali.length > 0 && el('div', 'capo', el('span', '', t('mappa.vene'))), ...minerali, mostri.length > 0 && el('div', 'capo', el('span', '', t('mappa.mostri'))), ...mostri);
  }
  /** gli appuntamenti del mondo, dal più vicino; i minuti si aggiornano da soli */
  const quando = (m: number) => (m < 1440 ? t('mappa.tra', { t: resta(m) }) : t('mappa.tra_giorni', { n: Math.floor(m / 1440), h: Math.floor((m % 1440) / 60) }));
  const resta = (m: number) => (m < 60 ? t('mappa.minuti', { n: m }) : t('mappa.ore', { h: Math.floor(m / 60), m: String(m % 60).padStart(2, '0') }));
  function calendario() {
    const righe = prossimi(new Date()).map((e) => { const corso = e.aperto && e.tra <= 0, giorno = e.fra === 0 ? t('mappa.oggi') : e.fra === 1 ? t('mappa.domani') : t('giorno.' + e.giorno);
      return el('div', 'evento' + (corso ? ' corso' : e.aperto ? '' : ' poi'), el('div', 'ora', el('b', '', e.tuttoIlGiorno ? t('mappa.tutto_il_giorno') : e.ora), el('small', '', giorno)), el('div', 'cosa', el('span', '', tr(e.nome)), el('small', e.aperto ? '' : 'arrivo', (!e.aperto ? t('mappa.in_arrivo') : corso ? t('mappa.in_corso', { t: resta(e.durata + e.tra) }) : quando(e.tra)) + (e.alterne && !corso ? ' · ' + t('mappa.alterne') : '')))); });
    const capi = CAPI.map((b) => el('div', 'evento' + (b.aperto ? '' : ' poi'), el('i', 'punto', copia(simbolo('teschio'))), el('div', 'cosa', el('span', '', tr(b.nome)), el('small', '', tr(b.mappa))), el('div', 'ogni', el('small', '', t('mappa.ogni_ore', { da: b.da, a: b.a })), !b.aperto && el('small', 'arrivo', t('mappa.in_arrivo')))));
    return el('div', 'calendario', el('div', 'capo', el('span', '', t('mappa.appuntamenti'))), ...righe, el('div', 'capo', el('span', '', t('mappa.capi'))), ...capi, el('p', 'spiega', t('mappa.nota_calendario')));
  }
  stileSegnalibri(); const fianco = el('div', 'legenda'), schede = (['luoghi', 'segnalibri', 'calendario'] as const).map((k) => { const b = el('button', '', t('mappa.' + k)); b.addEventListener('click', () => { pagina = k; riempi(); }); return [k, b] as const; }), dentro = el('div', 'dentro scorre'); let minuto = 0, segni: ReturnType<typeof segnalibri> | null = null;
  const riempi = () => { for (const [k, b] of schede) classe(b, 'si', k === pagina); minuto = Math.floor(Date.now() / 60000); segni = pagina === 'segnalibri' ? segnalibri(cx, f) : null; dentro.replaceChildren(segni?.nodo ?? (pagina === 'luoghi' ? legenda() : calendario())); disegna(); };
  fianco.append(el('div', 'linguette tre', ...schede.map((s) => s[1])), dentro); riempi();
  // --- dita e mouse: si trascina, si pizzica, si tocca
  const dita = new Map<number, [number, number]>(); let mosso = false; const frazione = (e: { clientX: number; clientY: number }) => { const r = q.getBoundingClientRect(); return [(e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height, r.width] as const; };
  const vicino = (a: number, b: number, lato: number) => { let m: Punto | null = null, d0 = ((cx.tocco ? 24 : 15) / lato) * L; for (const [p, px, pz] of [...posti, ...tane]) { const d = Math.hypot(px - a * L, pz - b * N); if (d < d0) { d0 = d; m = p; } } return m; };
  q.addEventListener('pointerdown', (e) => { e.preventDefault(); q.setPointerCapture(e.pointerId); if (!dita.size) mosso = false; dita.set(e.pointerId, [e.clientX, e.clientY]); });
  q.addEventListener('pointermove', (e) => {
    const p = dita.get(e.pointerId), [a, b, lato] = frazione(e); if (!p) { if (cx.tocco) return; const v = vicino(a, b, lato); if (v?.nome !== sopra?.nome) { sopra = v; q.style.cursor = v ? 'pointer' : ''; disegna(); } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (!mosso && dita.size === 1 && Math.hypot(dx, dy) < SOGLIA) return; mosso = true;
    if (dita.size === 2) { const o = [...dita].find(([k]) => k !== e.pointerId)![1], prima = Math.hypot(p[0] - o[0], p[1] - o[1]), f = frazione({ clientX: (e.clientX + o[0]) / 2, clientY: (e.clientY + o[1]) / 2 }); dita.set(e.pointerId, [e.clientX, e.clientY]); return ingrandisci(Math.hypot(e.clientX - o[0], e.clientY - o[1]) / (prima || 1), f[0], f[1]); }
    dita.set(e.pointerId, [e.clientX, e.clientY]); ox -= (dx / lato) * largo() * FORMA; oz -= (dy / lato) * largo() * FORMA; fermo(); disegna();
  });
  const su = (e: PointerEvent) => {
    if (!dita.delete(e.pointerId) || mosso || dita.size || e.type !== 'pointerup') return; const [a, b, lato] = frazione(e), v = vicino(a, b, lato);
    // con il dito il primo tocco su un segno dice chi è, il secondo ci porta
    if (v && cx.tocco && sopra?.nome !== v.nome) { sopra = v; return disegna(); } sopra = cx.tocco ? null : sopra; vai(v ?? { x: ox + (a - 0.5) * largo() * FORMA, z: oz + (b - 0.5) * largo() });
  }; q.addEventListener('pointerup', su); q.addEventListener('pointercancel', su); q.addEventListener('pointerleave', () => { if (sopra && !cx.tocco) { sopra = null; disegna(); } });
  q.addEventListener('wheel', (e) => { e.preventDefault(); const [a, b] = frazione(e); ingrandisci(e.deltaY < 0 ? 1.2 : 1 / 1.2, a, b); }, { passive: false });
  const tondo = (s: 'piu' | 'meno' | 'personaggio', k: string, f: () => void) => { const b = el('button', 'tondo z-' + s, copia(simbolo(s))); b.title = t(k); b.addEventListener('click', f); return b; };
  const centra = () => { const io = cx.arch.enti.get(cx.arch.io); if (!io) return; zoom = Math.max(zoom, 2.4); ox = io.x; oz = io.z; fermo(); disegna(); };
  if (disteso) { ox = cx.arch.enti.get(cx.arch.io)?.x ?? 0; oz = cx.arch.enti.get(cx.arch.io)?.z ?? 0; fermo(); }
  disegna(); return { titolo: dati && tr(dati.nome), larga: 860, nodo: el('div', 'mappa', el('div', 'foglio', el('div', 'carta', q, attesa, el('div', 'zoom', tondo('piu', 'mappa.ingrandisci', () => ingrandisci(PASSO)), tondo('meno', 'mappa.riduci', () => ingrandisci(1 / PASSO)), tondo('personaggio', 'mappa.centra', centra))), el('p', 'spiega', t(cx.tocco ? 'mappa.aiuto_tocco' : 'mappa.aiuto'))), fianco), aggiorna(c) { if (pagina === 'luoghi' && (c.has('missioni') || c.has('cacciaFatta') || c.has('livello'))) riempi(); if (pagina === 'segnalibri' && (c.has('segnalibri') || c.has('segnalibroA') || c.has('mappa'))) riempi(); }, ogni() { segni?.ogni(); if (pagina === 'calendario' && minuto !== Math.floor(Date.now() / 60000)) riempi(); const o = Math.floor(cx.arch.ora * 4); if (o !== ultimo && !dita.size) { ultimo = o; disegna(); } } };
};
