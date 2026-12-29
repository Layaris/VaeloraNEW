// I suoni registrati (tools/suoni): pochi file, ognuno con tanti pezzi e un indice. Se un file non arriva, quei nomi li fa il calcolo (ricette.ts).
import { SR, type Suono } from './sintesi.ts';
type Indice = Record<string, { anello: boolean; suoni: Record<string, [da: number, dura: number][]> }>;
/** prima quello che si sente subito */ const ORDINE = ['base', 'luoghi', 'musica', 'bestie', 'forza'];
const RADICE = import.meta.env.BASE_URL + 'suoni/';

/** lo schiocco a 20 ms dall'inizio: dice di quanti campioni il formato ha spostato tutto */
export function scarto(s: Float32Array): number { const n = Math.min(s.length, Math.round(0.2 * SR)); let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(s[i])); for (let i = 0; i < n; i++) if (Math.abs(s[i]) > m * 0.5) return m > 0.2 ? i - Math.round(0.02 * SR) : 0; return 0; }
/** taglia i pezzi di un file già letto. Gli strati dei colpi e i passi restano tutti anche sul telefono: sono cortissimi, e sono quelli che si ripetono di più */
export function pezzi(s: Float32Array, suoni: Indice[string]['suoni'], massimo: number, prendi: (id: string, v: number, s: Suono) => void) {
  const k = scarto(s); for (const [id, l] of Object.entries(suoni)) l.slice(0, /^(s|passo)_/.test(id) ? 9 : massimo).forEach(([da, dura], v) => { const a = Math.max(0, Math.round(da * SR) + k); prendi(id, v, s.slice(a, a + Math.round(dura * SR))); });
}
export async function leggiIndice(): Promise<Indice> { try { const r = await fetch(RADICE + 'indice.json'); return r.ok && /json/.test(r.headers.get('content-type') ?? '') ? ((await r.json()) as Indice) : {}; } catch { return {}; } }
/** scarica e consegna; ritorna i nomi che non sono arrivati */
export async function registrati(indice: Indice, massimo: number, prendi: (id: string, v: number, s: Suono) => void): Promise<string[]> {
  const persi: string[] = [];
  for (const p of Object.keys(indice).sort((a, b) => ORDINE.indexOf(a) - ORDINE.indexOf(b))) {
    try { const r = await fetch(`${RADICE}${p}.mp3`); if (!r.ok) throw new Error(String(r.status)); const b = await new OfflineAudioContext(1, 1, SR).decodeAudioData(await r.arrayBuffer()); pezzi(b.getChannelData(0), indice[p].suoni, massimo, prendi); }
    catch (e) { console.warn('suoni', p, e); persi.push(...Object.keys(indice[p].suoni)); }
  }
  return persi;
}
