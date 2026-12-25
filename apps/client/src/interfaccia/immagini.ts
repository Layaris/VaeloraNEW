// Aggancio alle immagini degli oggetti fatte in Blender (public/icone/oggetti, elenco in indice.json). Se un'immagine c'è si usa quella, altrimenti resta il nostro disegno.
// Nomi: "<forma>.webp" oppure "<forma>-<livello da cui vale>.webp" (spada-1, spada-10, spada-20...). La fucina è public/icone/fucina.webp.
import type { Tela } from './pennello.ts';

const RADICE = import.meta.env.BASE_URL + 'icone/', FINE = 192; // pixel per casella tenuti in memoria: bastano anche agli schermi fitti
type Figura = ImageBitmap | null;
const file = new Map<string, string>(), figure = new Map<string, Promise<Figura>>(); let elenco: Promise<void> | null = null, inCorso = 0; const attesa: (() => void)[] = [];
/** l'elenco può essere una lista di nomi o un oggetto, anche a più livelli: contano solo i nomi dei file */
function leggi(v: unknown, su = ''): void {
  if (typeof v === 'string') { const f = /\.\w+$/.test(v) ? v : v + '.webp', nome = f.split('/').at(-1)!.replace(/\.\w+$/, ''); file.set(nome, f); if (su && !/^\d+$/.test(su)) file.set(su, f); }
  else if (Array.isArray(v)) for (const k of v) leggi(k); else if (v && typeof v === 'object') { const o = v as Record<string, unknown>; if (typeof o.file === 'string') leggi(o.file, su); else for (const [k, w] of Object.entries(o)) if (typeof w === 'string' ? /\.webp$/.test(w) : typeof w === 'object') leggi(w, su ? `${su}-${k}` : k); }
}
export const immagini = () => (elenco ??= fetch(RADICE + 'oggetti/indice.json').then(async (r) => { if (r.ok && /json/.test(r.headers.get('content-type') ?? '')) leggi(await r.json()); }).catch(() => undefined));
/** I file arrivano una volta sola e restano qui; se la rete inciampa si riprova, così un'icona non resta per sempre con il disegno di riserva. */
const scaricati = new Map<string, Promise<Blob | null>>();
function scarica(url: string, calma = false): Promise<Blob | null> {
  let p = scaricati.get(url); if (p) return p; const prendi = () => fetch(url, { priority: calma ? 'low' : 'high' }).then((r) => (r.ok && /image/.test(r.headers.get('content-type') ?? '') ? r.blob() : null));
  scaricati.set(url, (p = prendi().catch(() => new Promise<void>((r) => setTimeout(r, 900)).then(prendi)).catch(() => { scaricati.delete(url); return null; }))); return p;
}
/** Le immagini scendono già durante il caricamento, prima quelle della borsa: aprendo una finestra ci sono tutte. */
export async function precarica(prime: string[]) {
  await immagini(); const di = (f: string) => [...file].filter(([k]) => k === f || k.replace(/-\d+$/, '') === f).map(([, v]) => v), fila = [...new Set([...prime.flatMap(di), ...file.values()])];
  await Promise.all(Array.from({ length: 4 }, async () => { for (let f = fila.shift(); f; f = fila.shift()) await scarica(RADICE + 'oggetti/' + f, true); }));
}
function carica(url: string, largo: number): Promise<Figura> {
  let p = figure.get(url); if (!p) { inCorso++; figure.set(url, (p = scarica(url).then(async (f) => { if (!f) return null; const b = await createImageBitmap(f); return b.width > largo ? createImageBitmap(b, { resizeWidth: largo, resizeQuality: 'high' }) : b; }).catch(() => null).finally(() => { if (!--inCorso) for (const f of attesa.splice(0)) f(); }))); } return p;
}
/** l'immagine giusta per forma e livello, o null se non è ancora stata fatta. Alcune serie hanno i colori del regno ("corazza_umbrar-32"): a parità di livello vince quella */
export async function figuraDi(forma: string, livello: number, caselle: number, regno = ''): Promise<Figura> {
  await immagini(); let nome = file.has(forma) ? forma : '', da = -1; const sua = `${forma}_${regno}`; for (const k of file.keys()) { const m = /^(.+)-(\d+)$/.exec(k); if (!m || (m[1] !== forma && m[1] !== sua) || +m[2] > Math.max(1, livello)) continue; const v = +m[2] + (m[1] === sua ? 0.5 : 0); if (v > da) { da = v; nome = k; } }
  return nome ? carica(RADICE + 'oggetti/' + file.get(nome)!, caselle * FINE) : null;
}
export const fucinaVera = async (): Promise<Figura> => { await immagini(); return file.size ? carica(RADICE + 'fucina.webp', 1100) : null; };
/** Le copie si ricampionano sulla misura vera a schermo: lasciare rimpicciolire al browser seghetta i bordi sugli schermi normali. */
const madri = new WeakMap<Tela, Tela>(), misure = new WeakMap<Tela, number>(), attese = new WeakMap<Tela, WeakRef<Tela>[]>(), avvisi = new WeakMap<Tela, (() => void)[]>();
const forma = (c: Tela, m: Tela) => { const r = `${m.width} / ${m.height}`; if (c.style.aspectRatio !== r) c.style.aspectRatio = r; };
function ridipingi(c: Tela) {
  const m = madri.get(c); if (!m) return; forma(c, m); const k = Math.min(1, misure.get(c) ?? 1), w = Math.max(1, Math.round(m.width * k)), h = Math.max(1, Math.round(m.height * k)), x = c.getContext('2d')!;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else x.clearRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, w, h);
}
const guardia = new ResizeObserver((v) => { for (const { target, contentRect: r } of v) { const c = target as Tela, m = madri.get(c); if (!m || !r.width || !r.height) continue; const k = Math.min(r.width / m.width, r.height / m.height) * Math.min(3, devicePixelRatio || 1), giusta = k > 0.9 ? 1 : k; if (Math.abs((misure.get(c) ?? 1) - giusta) > 0.004) { misure.set(c, giusta); ridipingi(c); } } });
/** le proporzioni sono quelle della madre: arrotondando i pixel la misura non deve muoversi, altrimenti si ridipinge senza fine */
export function copiata(da: Tela, a: Tela) { da = madri.get(da) ?? da; /* la copia di una copia segue l'originale, altrimenti resterebbe vuota se l'immagine arriva dopo */ madri.set(a, da); forma(a, da); attese.get(da)?.push(new WeakRef(a)); guardia.observe(a); }
/** la tela aspetta la sua immagine: quando arriva si aggiornano tutte le copie già fatte */
export const inAttesa = (q: Tela) => { attese.set(q, []); };
export function arrivata(q: Tela) { for (const r of attese.get(q) ?? []) { const c = r.deref(); if (c) ridipingi(c); } attese.delete(q); for (const f of avvisi.get(q) ?? []) f(); avvisi.delete(q); }
/** quando questa tela ha il suo disegno definitivo */
export const pronta = (q: Tela) => new Promise<void>((r) => { if (!attese.has(q)) r(); else avvisi.set(q, [...(avvisi.get(q) ?? []), r]); });
/** quando non c'è più niente in arrivo */
export const immaginiFerme = async () => { await immagini(); await new Promise<void>((r) => setTimeout(r)); if (inCorso) await new Promise<void>((r) => attesa.push(r)); };
