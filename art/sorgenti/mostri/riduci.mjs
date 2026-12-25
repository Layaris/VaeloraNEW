// riduce una forma a n triangoli senza bloccarsi sui bordi strappati: node riduci.mjs punti.f32 facce.u32 n uscita.u32
import { readFileSync, writeFileSync } from 'node:fs'; import { MeshoptSimplifier as M } from 'meshoptimizer';
const [, , fp, ff, n, fu] = process.argv, b = (f) => { const x = readFileSync(f); return x.buffer.slice(x.byteOffset, x.byteOffset + x.length); }; await M.ready;
const P = new Float32Array(b(fp)); let F = new Uint32Array(b(ff)); const t = +n * 3;
for (const e of [0.02, 0.05, 0.12, 0.4, 1]) { if (F.length <= t) break; F = M.simplify(F, P, 3, t, e)[0]; }
if (F.length > t * 1.15) F = M.simplifySloppy(F, P, 3, null, t, 1)[0];
writeFileSync(fu, new Uint8Array(F.buffer, F.byteOffset, F.byteLength));
