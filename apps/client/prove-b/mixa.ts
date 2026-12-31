// Rifà fuori tempo reale l'audio di un video dalle note prese in src/audio/annota.ts (tools/scatta.mjs --audio).
import type { Nota } from '../src/audio/annota.ts';
import { creaAudio } from '../src/audio/index.ts';
async function mixa(note: Nota[], sec: number): Promise<string> {
  const ctx = new OfflineAudioContext(2, Math.ceil(44100 * sec), 44100), a = creaAudio(ctx) as unknown as Record<string, (...d: unknown[]) => unknown>; await a.sblocca();
  let i = 0; const fino = (t: number) => { while (i < note.length && note[i][0] <= t + 1e-6) { const [, che, ...d] = note[i++]; if (che === 'volumi') Object.assign(a.volumi, d[0]); else a[che]?.(...d.map((x) => x ?? undefined)); } };
  fino(0); for (let t = 0.02; t < sec - 0.03; t += 0.02) void ctx.suspend(t).then(() => { fino(t); void ctx.resume(); });
  const b = await ctx.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), u = new Int16Array(l.length * 2); for (let k = 0; k < l.length; k++) { u[2 * k] = Math.max(-1, Math.min(1, l[k])) * 32767; u[2 * k + 1] = Math.max(-1, Math.min(1, r[k])) * 32767; }
  const y = new Uint8Array(u.buffer); let t = ''; for (let k = 0; k < y.length; k += 32768) t += String.fromCharCode(...y.subarray(k, k + 32768)); return btoa(t);
}
Object.assign(window, { mixa, PRONTO: true });
