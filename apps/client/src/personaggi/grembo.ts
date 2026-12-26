// La gonna lunga di chi siede. In piedi è una campana attorno alle gambe; da seduti la stoffa si stende sulle cosce, gira sul ginocchio e scende fino ai piedi, mentre dietro copre il ceppo.
// Non si può ottenere girando le ossa: strati vicini seguono ossa diverse e si bucano. Qui ogni punto della veste passa per la stessa piega (una funzione continua del posto che ha in piedi), quindi strati e cuciture restano in ordine.
// Si calcola una volta sola per forma, e si scambia solo mentre si sta seduti. La misura la danno le ossa: vale per uomo e donna.
import * as THREE from 'three';

const sedute = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>(), STOFFA = /^(tab_|falda|rosso|str_|blu_|strac)/;
const morbido = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b), misto = THREE.MathUtils.lerp;

/** i pezzi della veste, numerati da 1: catene di triangoli che partono dalla vita e scendono sotto il ginocchio */
function veste(m: THREE.SkinnedMesh, g: THREE.BufferGeometry, P: Float32Array, /** quanto ogni pezzo sta sopra la gamba */ sopra: number[]): Uint8Array {
  const n = P.length / 3, di = new Int32Array(n), I = g.attributes.skinIndex!, W = g.attributes.skinWeight!, si = new Uint8Array(n), B = m.skeleton.bones, ix = g.index!; for (let i = 0; i < n; i++) di[i] = i;
  const capo = (a: number) => { while (di[a] !== a) a = di[a] = di[di[a]!]!; return a; }, doppi = new Map<string, number>();
  for (let i = 0; i < n; i++) { const k = `${P[i * 3]!.toFixed(3)},${P[i * 3 + 1]!.toFixed(3)},${P[i * 3 + 2]!.toFixed(3)}`, j = doppi.get(k); if (j === undefined) doppi.set(k, i); else di[capo(i)] = capo(j); }
  for (let i = 0; i < ix.count; i += 3) { const a = capo(ix.getX(i)); di[capo(ix.getX(i + 1))] = a; di[capo(ix.getX(i + 2))] = a; }
  const pezzi = new Map<number, { giu: number; su: number; dx: number; sx: number; telo: number; n: number; r: number }>(); for (let i = 0; i < n; i++) { const c = capo(i), y = P[i * 3 + 1]!; let p = pezzi.get(c); if (!p) pezzi.set(c, p = { giu: 9, su: -9, dx: 9, sx: -9, telo: 0, n: 0, r: 0 }); p.giu = Math.min(p.giu, y); p.su = Math.max(p.su, y); p.dx = Math.min(p.dx, P[i * 3]!); p.sx = Math.max(p.sx, P[i * 3]!); p.r += Math.hypot(P[i * 3]!, P[i * 3 + 2]!); p.n++; for (let k = 0; k < 4; k++) if (STOFFA.test(B[I.getComponent(i, k)]?.name ?? '')) p.telo += W.getComponent(i, k); }
  // in ordine, da sotto a sopra: le gonne intere dalla più stretta alla più larga, poi grembiuli e nastri
  const buoni = [...pezzi].filter(([, p]) => p.giu < -0.25 && p.su > 0.05 && p.su < 0.42 && p.telo / p.n > 0.03), intera = (p: { dx: number; sx: number }) => p.sx - p.dx > 0.45; buoni.sort(([, a], [, b]) => (intera(a) ? 0 : 1) - (intera(b) ? 0 : 1) || a.r / a.n - b.r / b.n);
  const posto = new Map(buoni.map(([c], i) => [c, i + 1] as const)); sopra.length = 0; let k = 0; for (const [, p] of buoni) sopra.push(intera(p) ? 0.026 * k++ - 0.008 : 0.026 * Math.max(1, k) + 0.006); for (let i = 0; i < n; i++) si[i] = Math.min(255, posto.get(capo(i)) ?? 0); return si;
}

/** la piega: da dove sta un punto in piedi a dove sta da seduti, attorno al bacino */
function piega(osso: (n: string) => THREE.Vector3, P: Float32Array, si: Uint8Array, sopra: number[]): (p: THREE.Vector3, q: number, out: THREE.Vector3) => void {
  const anca = osso('thigh_l'), gin = osso('calf_l'), cav = osso('foot_l'), coscia = anca.distanceTo(gin), alto = anca.y + 0.06, terra = anca.y - 0.15 * coscia - gin.distanceTo(cav) - 0.06; let orlo = 0; for (let i = 0; i < si.length; i++) if (si[i]) orlo = Math.max(orlo, alto - P[i * 3 + 1]!);
  const zg = anca.z + 0.96 * coscia + 0.03, yg = anca.y - 0.15 * coscia + 0.10, z0 = anca.z + 0.12, y0 = anca.y + 0.105, R = 0.085, l1 = Math.hypot(zg - z0, y0 - yg), l2 = R * Math.PI / 2, giu = yg - R - terra - 0.012, tutto = l1 + l2 + giu;
  // quanto è larga la campana in piedi, in media, a ogni altezza e direzione: chi sta fuori dalla media resta fuori, chi sta dentro resta dentro
  const A = 16, D = 10, Q = A * D, som = new Float32Array(Q * (sopra.length + 1)), num = new Float32Array(Q * (sopra.length + 1)), zc = anca.z - 0.02, ang = (x: number, z: number) => (Math.atan2(x, z - zc) / (2 * Math.PI) + 1) % 1 * A;
  for (let i = 0; i < si.length; i++) { if (!si[i]) continue; const d = alto - P[i * 3 + 1]!; if (d < -0.02) continue; const r = Math.hypot(P[i * 3]!, P[i * 3 + 2]! - zc), a = Math.round(ang(P[i * 3]!, P[i * 3 + 2]!)) % A, h = Math.min(D - 1, Math.max(0, Math.round((d / orlo) * (D - 1)))); const o = si[i]! * Q + h * A + a; som[o]! += r; num[o]!++; }
  for (let q = 1; q <= sopra.length; q++) for (let h = 0; h < D; h++) for (let a = 0; a < A; a++) { const o = q * Q + h * A + a; if (num[o]! >= 1) continue; let v = 0, k = 0; for (let e = 1; e < A && !k; e++) for (const b of [(a + e) % A, (a - e + A) % A]) { const z = q * Q + h * A + b; if (num[z]! >= 1) { v += som[z]! / num[z]!; k++; } } for (let e = 1; e < D && !k; e++) for (const b of [h - e, h + e]) { const z = q * Q + b * A + a; if (b >= 0 && b < D && num[z]! >= 1) { v += som[z]! / num[z]!; k++; } } num[o] = 0.0001; som[o] = 0.0001 * (k ? v / k : 0.25); }
  const media = (q: number, h: number, a: number) => { const o = q * Q + Math.min(D - 1, Math.max(0, h)) * A + ((a % A) + A) % A; return som[o]! / num[o]!; }, largo = (q: number, u: number, a: number) => { const h = u * (D - 1), hi = Math.floor(h), ai = Math.floor(a), fh = h - hi, fa = a - ai; return misto(misto(media(q, hi, ai), media(q, hi, ai + 1), fa), misto(media(q, hi + 1, ai), media(q, hi + 1, ai + 1), fa), fh); };
  return (p, q, out) => {
    const d = alto - p.y; if (d <= -0.10) { out.copy(p); return; } const u = THREE.MathUtils.clamp(d / orlo, 0, 1), r = Math.max(1e-4, Math.hypot(p.x, p.z - zc)), sn = p.x / r, cs = (p.z - zc) / r, davanti = morbido(-0.15, 0.62, cs), piega = THREE.MathUtils.clamp(r - largo(q, u, ang(p.x, p.z)), -0.03, 0.03), L = sopra[q - 1]! + piega * misto(0.8, 0.8 * morbido(l1 * 0.7, l1 + l2 * 2, u * tutto), davanti);
    // davanti: sulle cosce, attorno al ginocchio, giù fino a terra
    const s = u * tutto, X = misto(0.20, 0.325, morbido(0, l1, s)) + 0.02 * u, x = sn * X * (sopra[q - 1]! > 0.03 ? 1.10 : 1) /* il grembiule un filo più largo: copre lo spacco della sopravveste */, ax = Math.abs(x); let zf: number, yf: number, su: number, av: number;
    if (s < l1) { const t = s / l1; zf = misto(z0, zg, t); yf = misto(y0, yg, t) - 0.02 * Math.sin(Math.PI * t); su = 1; av = 0; } else if (s < l1 + l2) { const t = (s - l1) / R; zf = zg + R * Math.sin(t); yf = yg - R * (1 - Math.cos(t)); su = Math.cos(t); av = Math.sin(t); } else { zf = zg + R + 0.03 * ((s - l1 - l2) / giu); yf = yg - R - (s - l1 - l2); su = 0; av = 1; }
    const spalla = ax > 0.25 ? ((ax - 0.25) / 0.10) ** 2 * 0.07 : 0, valle = 0.035 * (1 - morbido(0.02, 0.17, ax)) * morbido(0.05, 0.3, s); yf -= (spalla + valle) * su; zf -= (spalla * 0.8 + valle * 0.9) * av;
    // dietro e ai lati: cade dai fianchi e copre il ceppo
    const zb = zc + 0.02 + cs * misto(0.17, 0.27, u), xb = sn * misto(0.20, 0.33, morbido(0, 0.6, u)), yb = alto - u * (alto - terra - 0.012);
    out.set(misto(xb + sn * L, x + sn * L * 0.9, davanti), misto(yb, yf + su * L, davanti), misto(zb + cs * L, zf + av * L, davanti)); if (out.y < terra + 0.008) out.y = terra + 0.008; out.lerpVectors(p, out, morbido(-0.10, 0.10, d));
  };
}

export function gonnaSeduta(m: THREE.SkinnedMesh, g: THREE.BufferGeometry): THREE.BufferGeometry {
  let s = sedute.get(g); if (s) return s; const B = m.skeleton.bones, A = g.attributes, n = A.position!.count, via = m.bindMatrix.clone().invert(), M = new THREE.Matrix4(), v = new THREE.Vector3();
  const trova = (nome: string) => B.findIndex((b) => b.name === nome), osso = (nome: string) => new THREE.Vector3().setFromMatrixPosition(M.copy(m.skeleton.boneInverses[trova(nome)]!).invert()), P = new Float32Array(n * 3); for (let i = 0; i < n; i++) v.fromBufferAttribute(A.position!, i).applyMatrix4(m.bindMatrix).toArray(P, i * 3);
  const sopra: number[] = [], bacino = trova('pelvis'), si = bacino < 0 || trova('foot_l') < 0 || !g.index ? new Uint8Array(n) : veste(m, g, P, sopra); if (!sopra.length) { sedute.set(g, g); return g; }
  const f = piega(osso, P, si, sopra), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), w = new Float32Array(n * 4), idx = new Uint16Array(n * 4), alto = osso('thigh_l').y + 0.06, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), N = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) { w[i * 4 + k] = A.skinWeight!.getComponent(i, k); idx[i * 4 + k] = A.skinIndex!.getComponent(i, k); } a.fromBufferAttribute(A.position!, i); N.fromBufferAttribute(A.normal!, i);
    if (si[i]) {
      v.fromArray(P, i * 3); N.transformDirection(m.bindMatrix); t1.set(Math.abs(N.y) < 0.9 ? 0 : 1, Math.abs(N.y) < 0.9 ? 1 : 0, 0).cross(N).normalize(); t2.crossVectors(N, t1); const q0 = si[i]!; f(v, q0, a); f(b.copy(v).addScaledVector(t1, 0.004), q0, b); f(c.copy(v).addScaledVector(t2, 0.004), q0, c); b.sub(a); c.sub(a); if (t1.crossVectors(b, c).lengthSq() > 1e-14) N.copy(t1).normalize(); a.applyMatrix4(via); N.transformDirection(via);
      // la veste sta ferma sul bacino; in vita torna ai suoi pesi, così il busto respira senza strappi
      const q = morbido(-0.06, 0.04, alto - v.y); if (q > 0) { let min = 0; for (let k = 1; k < 4; k++) if (w[i * 4 + k]! < w[i * 4 + min]!) min = k; const perso = w[i * 4 + min]!; let gia = -1; for (let k = 0; k < 4; k++) if (idx[i * 4 + k] === bacino && w[i * 4 + k]! > 0) gia = k; if (gia < 0) { gia = min; idx[i * 4 + min] = bacino; w[i * 4 + min] = 0; for (let k = 0; k < 4; k++) if (k !== min) w[i * 4 + k]! /= Math.max(1e-4, 1 - perso); } for (let k = 0; k < 4; k++) w[i * 4 + k] = w[i * 4 + k]! * (1 - q) + (k === gia ? q : 0); }
    }
    a.toArray(pos, i * 3); N.toArray(nor, i * 3);
  }
  s = new THREE.BufferGeometry(); for (const [nome, x] of Object.entries(A)) s.setAttribute(nome, x); s.setAttribute('position', new THREE.BufferAttribute(pos, 3)); s.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); s.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); s.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
  s.setIndex(g.index); s.groups = g.groups; s.boundingBox = g.boundingBox; s.boundingSphere = g.boundingSphere; s.userData.inPiedi = g; s.userData.stoffa = Int32Array.from([...si.keys()].filter((i) => si[i]!)); sedute.set(g, s); return s;
}
/** a metà strada tra in piedi e seduti: una copia di questa persona sola, che vive il tempo del passaggio */
function aMeta(m: THREE.SkinnedMesh, piedi: THREE.BufferGeometry, seduta: THREE.BufferGeometry, k: number) {
  let g = m.geometry; if (!g.userData.passa) { g = new THREE.BufferGeometry(); for (const [nome, a] of Object.entries(seduta.attributes)) g.setAttribute(nome, a); for (const nome of ['position', 'normal', 'skinWeight', 'skinIndex']) { const a = seduta.attributes[nome]!; g.setAttribute(nome, new THREE.BufferAttribute(a.array.slice(), a.itemSize).setUsage(THREE.DynamicDrawUsage)); } g.setIndex(seduta.index); g.groups = seduta.groups; g.boundingBox = seduta.boundingBox; g.boundingSphere = seduta.boundingSphere; g.userData.inPiedi = piedi; g.userData.passa = true; m.geometry = g; }
  const A = piedi.attributes, B = seduta.attributes, C = g.attributes, bacino = m.skeleton.bones.findIndex((b) => b.name === 'pelvis'), si = seduta.userData.stoffa as Int32Array, a = new THREE.Vector3(), b = new THREE.Vector3(), W = C.skinWeight!.array as Float32Array, I = C.skinIndex!.array as Uint16Array;
  for (const i of si) {
    C.position!.setXYZ(i, ...a.fromBufferAttribute(A.position!, i).lerp(b.fromBufferAttribute(B.position!, i), k).toArray()); C.normal!.setXYZ(i, ...a.fromBufferAttribute(A.normal!, i).lerp(b.fromBufferAttribute(B.normal!, i), k).normalize().toArray());
    let q = 0; for (let c = 0; c < 4; c++) if (B.skinIndex!.getComponent(i, c) === bacino) q += B.skinWeight!.getComponent(i, c); q *= k; let min = 0, gia = -1, tot = 0; for (let c = 0; c < 4; c++) { const w = A.skinWeight!.getComponent(i, c), o = A.skinIndex!.getComponent(i, c); W[i * 4 + c] = w; I[i * 4 + c] = o; if (o === bacino && w > 0) gia = c; if (w < W[i * 4 + min]!) min = c; }
    if (gia < 0) { gia = min; I[i * 4 + min] = bacino; W[i * 4 + min] = 0; } for (let c = 0; c < 4; c++) tot += W[i * 4 + c]!; for (let c = 0; c < 4; c++) W[i * 4 + c] = (W[i * 4 + c]! / (tot || 1)) * (1 - q) + (c === gia ? q : 0);
  }
  for (const nome of ['position', 'normal', 'skinWeight', 'skinIndex']) C[nome]!.needsUpdate = true;
}
/** la gonna tra in piedi (0) e seduta (1). Chi non si vede salta direttamente */
export function siediGonna(maglie: Iterable<THREE.SkinnedMesh>, quanto: number) {
  for (const m of maglie) {
    const prima = m.geometry, piedi = (prima.userData.inPiedi as THREE.BufferGeometry | undefined) ?? prima, k = m.visible ? quanto : quanto > 0.5 ? 1 : 0; if (k <= 0) m.geometry = piedi; else { const s = gonnaSeduta(m, piedi); if (s === piedi) continue; if (k >= 1) m.geometry = s; else aMeta(m, piedi, s, k * k * (3 - 2 * k)); }
    if (prima.userData.passa && m.geometry !== prima) { /* i pezzi in comune con le altre restano: si buttano solo i suoi */ for (const n of Object.keys(prima.attributes)) if (!['position', 'normal', 'skinWeight', 'skinIndex'].includes(n)) prima.deleteAttribute(n); prima.setIndex(null); prima.dispose(); }
  }
}
