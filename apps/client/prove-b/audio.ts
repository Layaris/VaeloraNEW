// Pagina con i pulsanti per ascoltare, e banco di prova con OfflineAudioContext (tools/b/prova-audio.mjs).
import { creaAudio, suonoAbilita, SUONI } from '../src/audio/index.ts';
import { creaMotore } from '../src/audio/motore.ts';
import type { Strato } from '../src/audio/musica.ts';
import { cuoci, RICETTE } from '../src/audio/ricette.ts';

const $ = (id: string) => document.getElementById(id)!;
const audio = creaAudio(); let lotta = false, prima = performance.now();
const GRUPPI: [string, RegExp][] = [['Passi e movimento', /^(passo|schiv|salto|atterra)/], ['Colpi', /^(fend|frec|manc|colp|parata|veleno|peric|batt|morte|rialz|cura|pozi|stord)/], ['Abilità', /^ab_/], ['Bestie e nemici', /^(lupo|cingh|orso|ossa|bestia|uomo)/], ['Pietra Mistica', /^pietra/], ['Premi e Fabbro', /^(livello|esper|racc|aurei|bott|fabb)/], ['Interfaccia', /^ui_/], ['Luoghi', /./]];
const visti = new Set<string>();
const tasto = (testo: string, f: () => void, dove: HTMLElement) => { const b = document.createElement('button'); b.textContent = testo; b.onclick = async () => { await audio.sblocca(); $('stato').textContent = JSON.stringify(audio.misure()); f(); }; dove.append(b); };
const sezione = (t: string) => { const d = document.createElement('div'), h = document.createElement('h2'); h.textContent = t; d.append(h); $('tutto').append(d); return d; };
const mus = sezione('Musica e luoghi'); for (const l of ['borgo', 'valle', 'notte', 'interno', 'silenzio']) tasto(l, () => audio.ambiente(l), mus); tasto('combattimento sì/no', () => { lotta = !lotta; }, mus);
for (const [t, re] of GRUPPI) { const d = sezione(t); for (const s of SUONI) if (!visti.has(s) && re.test(s)) { visti.add(s); tasto(s.replace(/^(ab|ui)_/, '').replaceAll('_', ' '), () => audio.suona(s), d); } }
for (const k of ['generale', 'musica', 'effetti', 'ambiente'] as const) { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'range'; i.max = '1'; i.step = '0.01'; i.value = String(audio.volumi[k]); i.oninput = () => { audio.volumi[k] = +i.value; }; l.append(k + ' ', i); $('volumi').append(l); }
const giro = () => { const o = performance.now(); audio.aggiorna(Math.min(0.1, (o - prima) / 1000), { x: 0, y: 1.6, z: 0, dir: 0 }, lotta); prima = o; requestAnimationFrame(giro); }; giro();

/** rende un pezzo fuori tempo reale. ogni: funzione chiamata ogni 50 ms di suono */
async function rendi(sec: number, prepara: (m: ReturnType<typeof creaMotore>) => (t: number) => void, soloMusica = false): Promise<string> {
  const ctx = new OfflineAudioContext(2, 44100 * sec, 44100); let s = 12345; const caso = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const m = creaMotore(ctx, { caso }); for (const [id, r] of Object.entries(RICETTE)) if (!soloMusica || id.startsWith('mu_')) for (let v = 0; v < r.varianti; v++) m.riponi(id, v, cuoci(id, v));
  m.gruppi.ambiente.gain.value = 0.5; if (!soloMusica) m.gruppi.musica.gain.value = 0.56; const passo = prepara(m); passo(0); for (let t = 0.05; t < sec - 0.06; t += 0.05) void ctx.suspend(t).then(() => { passo(t); void ctx.resume(); });
  const b = await ctx.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), u = new Int16Array(l.length * 2);
  let oltre = 0; for (let i = 0; i < l.length; i++) { u[2 * i] = l[i] * 32767; u[2 * i + 1] = r[i] * 32767; if (Math.abs(l[i]) > 0.7 || Math.abs(r[i]) > 0.7) oltre++; }
  (window as any).OLTRE = oltre / l.length; const y = new Uint8Array(u.buffer); let t = ''; for (let i = 0; i < y.length; i += 32768) t += String.fromCharCode(...y.subarray(i, i + 32768)); return btoa(t);
}
Object.assign(window, {
  audio, suonoAbilita, SUONI,
  brano: (nome: string, sec: number, strati: Partial<Record<Strato, number>> = {}) => rendi(sec, (m) => { for (const [k, v] of Object.entries(strati)) m.musica.strato(k as Strato, v!, 0.05); m.musica.suona(nome, 0.1); return () => m.musica.scrivi(); }, true),
  uno: (id: string, sec: number) => rendi(sec, (m) => { let f = false; return () => { if (!f) { f = true; m.suona(id, undefined, 1, 0.1); } }; }),
  lato: async (x: number) => { const b = Uint8Array.from(atob(await rendi(1, (m) => { m.ascolta({ x: 0, y: 0, z: 0, dir: 0 }); let f = false; return () => { if (!f) { f = true; m.suona('colpo', { x, y: 0, z: 6 }, 1, 0.1); } }; })), (c) => c.charCodeAt(0)), i = new Int16Array(b.buffer); let l = 0, r = 0; for (let k = 0; k < i.length; k += 2) { l += i[k] ** 2; r += i[k + 1] ** 2; } return 10 * Math.log10(r / l); },
  caduta: () => rendi(11, (m) => { m.continuo('letto_vento', undefined, 1, 'ambiente'); m.suona('pietra_annuncio', { x: -60, y: 0, z: -60 }, 1, 0.3); m.suona('pietra_cade', { x: -8, y: 20, z: -10 }, 1, 2.2); m.suona('pietra_impatto', { x: -4, y: 0, z: -8 }, 1, 5.2); m.suona('pietra_ondata', { x: -4, y: 0, z: -8 }, 1, 8); return () => {}; }),
  mischia: (sec: number) => rendi(sec, (m) => { // 40 mostri e 20 giocatori addosso, con musica di battaglia
    m.musica.strato('ritmo', 1, 0.05); m.musica.strato('pericolo', 1, 0.05); m.musica.strato('melodia', 0, 0.05); m.musica.suona('valle', 0.1); m.ascolta({ x: 0, y: 1.6, z: 0, dir: 0 }); let k = 7; const c = () => (k = (k * 48271) % 2147483647) / 2147483647; const ids = ['fendente', 'fendente_forte', 'colpo', 'colpo_critico', 'lupo_morso', 'lupo_guaito', 'lupo_morte', 'ab_ruota_tempesta', 'ab_fendente_sole', 'ab_fuoco_area', 'ab_fulmine_area', 'colpito', 'passo_erba', 'passo_terra'];
    return () => { m.musica.scrivi(); for (let i = 0; i < 4; i++) { const a = c() * 6.28, d = c() * 25; m.suona(ids[Math.floor(c() * ids.length)], { x: Math.sin(a) * d, y: 0, z: Math.cos(a) * d }); } }; }),
  PRONTO: true,
});
