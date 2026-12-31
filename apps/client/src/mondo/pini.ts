// I pini sulle creste: pochi triangoli a testa (tronco storto e palchi piatti), fusi nei pinnacoli che ci sono già. Nessun disegno in più, nessun ostacolo: stanno dove non si arriva.
import * as THREE from 'three';
const caso = (n: number) => { const s = Math.sin(n * 12.9898 + 4.137) * 43758.5453; return s - Math.floor(s); };

/** Dove crescono: i ripiani in alto della roccia, distanti fra loro. `libera` tiene sgombra la cima (c'è la pagoda). */
export function ripiani(roccia: THREE.BufferGeometry, m: THREE.Matrix4, quanti: number, seme: number, libera: boolean): THREE.Vector3[] {
  const p = roccia.attributes.position, n = roccia.attributes.normal, v = new THREE.Vector3(), punti: { v: THREE.Vector3; w: number }[] = []; let su = -1e9, giu = 1e9;
  for (let i = 0; i < p.count; i++) { const y = v.fromBufferAttribute(p, i).applyMatrix4(m).y; su = Math.max(su, y); giu = Math.min(giu, y); }
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); const h = (v.y - giu) / (su - giu); if (h > 0.5 && h < (libera ? 0.88 : 1.01) && n.getY(i) > 0.35) punti.push({ v: v.clone(), w: h * 1.3 + caso(i + seme * 17) }); }
  punti.sort((a, b) => b.w - a.w); const o: THREE.Vector3[] = []; for (const { v: q } of punti) { if (o.length >= quanti) break; if (o.every((k) => k.distanceTo(q) > 9)) o.push(q); } return o;
}
/** Tutti i pini di un pinnacolo, già nel mondo: `legno` va con la pietra, `chioma` col suo verde. Immagine e tinta le prendono in prestito dagli alberi del prato. */
export function pini(dove: THREE.Vector3[], seme: number, modelloLegno: THREE.BufferGeometry, modelloFoglie: THREE.BufferGeometry): { legno: THREE.BufferGeometry; chioma: THREE.BufferGeometry } {
  const L = { p: [] as number[], n: [] as number[], u: [] as number[], c: [] as number[], i: [] as number[] }, F = { p: [] as number[], n: [] as number[], u: [] as number[], c: [] as number[], i: [] as number[] };
  const uL = modelloLegno.attributes.uv.array, cL = modelloLegno.attributes.color.array, uF = modelloFoglie.attributes.uv.array;
  const schede: number[][] = []; for (let k = 0; k + 3 < uF.length / 2 && schede.length < 12; k += 4) { const s = [0, 1, 2, 3].map((j) => [uF[(k + j) * 2], uF[(k + j) * 2 + 1]]), a = Math.min(...s.map((x) => x[0])), b = Math.max(...s.map((x) => x[0])), c = Math.min(...s.map((x) => x[1])), d = Math.max(...s.map((x) => x[1])); if (b - a > 200 && d - c > 200 && b - a < 1100) schede.push([a, c, b, d]); }
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), q = new THREE.Vector3(), N = new THREE.Vector3();
  dove.forEach((base, k) => { const r = (j: number) => caso(seme * 31 + k * 7.7 + j), H = 7 + 4.5 * r(1), giro = r(2) * 6.283, piega = H * (0.12 + 0.16 * r(3)), asse = (t: number, o: THREE.Vector3) => o.set(base.x + Math.cos(giro) * piega * Math.sin(t * 2.4), base.y - 1.4 + H * t, base.z + Math.sin(giro) * piega * Math.sin(t * 2.4));
    const v0 = L.p.length / 3; for (let s = 0; s < 3; s++) { asse(s * 0.46, q); const g = H * 0.042 * (1 - s * 0.3); for (let l = 0; l < 4; l++) { const a = l * 1.571; L.p.push(q.x + Math.cos(a) * g, q.y, q.z + Math.sin(a) * g); L.n.push(Math.cos(a) * 127, 0, Math.sin(a) * 127, 0); L.u.push(uL[0], uL[1]); L.c.push(cL[0], cL[1], cL[2], cL[3]); } }
    for (let s = 0; s < 2; s++) for (let l = 0; l < 4; l++) { const a = v0 + s * 4 + l, b = v0 + s * 4 + (l + 1) % 4; L.i.push(a, a + 4, b, b, a + 4, b + 4); }
    // palchi: larghi e piatti in basso, una cupola in cima, ognuno sbilanciato da una parte
    const P = 5; for (let s = 0; s < P; s++) { const t = 0.46 + 0.54 * s / (P - 1), w = H * (0.36 - 0.19 * (s / (P - 1))) * (0.85 + 0.35 * r(10 + s)), a = giro + s * 2.4 + r(20 + s), fuori = s === P - 1 ? 0 : w * 0.62; asse(t, q); const cx = q.x + Math.cos(a) * fuori, cy = q.y, cz = q.z + Math.sin(a) * fuori;
      for (let j = 0; j < 3; j++) { const b = a + j * 1.571, [u0, v0u, u1, v1] = schede[Math.floor(r(30 + s * 3 + j) * schede.length)]; if (j < 2) { X.set(Math.cos(b) * w, 0, Math.sin(b) * w); Y.set(-Math.sin(b) * w * 0.12, w * 0.40, Math.cos(b) * w * 0.12); } else { X.set(Math.cos(b + 0.7) * w, w * 0.08, Math.sin(b + 0.7) * w); Y.set(-Math.sin(b + 0.7) * w, -w * 0.06, Math.cos(b + 0.7) * w); }
        const f0 = F.p.length / 3; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { F.p.push(cx + X.x * sx + Y.x * sy, cy + X.y * sx + Y.y * sy, cz + X.z * sx + Y.z * sy); N.set(X.x * sx * 0.5 + Y.x * sy, w * (0.35 + 0.65 * sy * (j < 2 ? 1 : 0.2)), X.z * sx * 0.5 + Y.z * sy).normalize(); F.n.push(N.x * 127, N.y * 127, N.z * 127, 0); F.u.push(sx < 0 ? u0 : u1, sy < 0 ? v0u : v1); F.c.push(j < 2 && sy < 0 ? 120 : 215, 84, 12, 0); }
        F.i.push(f0, f0 + 1, f0 + 2, f0, f0 + 2, f0 + 3); } } });
  const fai = (o: typeof L) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(o.n), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(o.u), 2, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(o.c), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(o.i), 1)); return g; }; return { legno: fai(L), chioma: fai(F) };
}
