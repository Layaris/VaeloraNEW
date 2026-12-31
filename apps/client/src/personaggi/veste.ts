// La veste lunga (Sciamana) sta fuori dalle gambe. Le ossa dei teli finiscono al ginocchio e sotto la stoffa va dritta: correndo, stinco e piede la bucavano a ogni passo.
// Qui ogni punto della veste guarda le due gambe vere di quel fotogramma: se una spinge più in fuori di lui, la stoffa ci si appoggia sopra e da lì pende. Lo fa la scheda video mentre veste il corpo,
// quindi vale anche per ombre, bagliori ed energia addosso, e non costa niente a chi non porta la gonna lunga.
import * as THREE from 'three';

const TELO = /^(tab_|falda|rosso|str_|blu_|strac)/, GAMBA = ['thigh_', 'calf_', 'foot_', 'ball_'] as const;
/** quanto la stoffa sta fuori dal mezzo della gamba, metri */ const SCOSTA = 0.075;
/** la stoffa tesa su una gamba fa una tenda: larga così quando la sfiora, e tanto di più per ogni metro che la gamba sporge. Di lato, e in su verso la vita */ const LATO = [0.15, 0.55] as const, SU = [0.10, 0.80] as const;
/** la gonna di sotto resta più vicina alla gamba, quella di sopra le passa sopra con agio, i grembiuli ancora sopra: metri */ const STRATO = (i: number) => (i ? 0.022 + 0.012 * (i - 1) : -0.02), /** la gonna di sotto ha i punti radi: tesa quanto l'altra la bucherebbe fra un punto e l'altro */ SOTTO = 0.75;
/** i nastri stanno sopra a tutto: che strato sono, e di quanto vengono verso chi guarda (sullo schermo non si spostano) così un telo non li taglia mai, e quello di sopra resta sopra */ const NASTRI = 6, SOPRA = 0.12;
/** metri fra il dritto e la fodera di un telo */ const FODERA = 0.02;
/** la gonna di sotto è rossa e i teli bianchi le ballano addosso: dove si sfiorano spuntava a macchie. Scivola di tanto lungo lo sguardo di chi guarda: non si sposta di un punto sullo schermo, ma vincono sempre i teli. Davanti no, lì copre lei la gamba: si avvicinano i due teli, che così coprono netti anche il grembiule */ const DIETRO = 0.08, DAVANTI = 0.045;
/** da un risalto in giù la stoffa pende e rientra piano: metri di rientro per metro di caduta */ const PENDE = 0.30;

/** quanto (metri) la gamba spinge in fuori, lungo `dir` che è orizzontale, un punto della veste. La stessa regola è scritta sotto per la scheda video */
export function spinta(p: THREE.Vector3, dx: number, dz: number, strato: number, gambe: readonly THREE.Vector3[][]) {
  let m = 0; const una = (x: number, y: number, z: number) => { const ax = x - p.x, az = z - p.z, f = ax * dx + az * dz + SCOSTA + strato; if (f <= 0) return; const l = (az * dx - ax * dz) / (LATO[0] + LATO[1] * f), h = p.y - y, s = h > 0 ? h / (SU[0] + SU[1] * f) : 0, c = 1 - (l * l + s * s) ** 0.7; if (c > 0) m = Math.max(m, (f + (h < 0 ? h * PENDE : 0)) * c); };
  for (const g of gambe) { const tra = (a: THREE.Vector3, b: THREE.Vector3, k: number) => una(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k); tra(g[0]!, g[1]!, 0.65); for (let i = 0; i < 4; i++) tra(g[1]!, g[2]!, i / 4); for (let i = 0; i < 3; i++) tra(g[2]!, g[3]!, i / 2); }
  return m;
}
/** la stoffa tirata in fuori accorcia: l'orlo sale di tanto */ export const ALZA = 0.35;
const n = (x: number) => x.toFixed(4);
const CAPO = /* glsl */`
attribute vec4 aVeste;
float vesteUna( vec3 p, vec3 d, vec3 g, float m ) { vec2 a = g.xz - p.xz; float f = dot( a, d.xy ) + ${n(SCOSTA)} + d.z; if ( f <= 0. ) return m; float l = ( a.y * d.x - a.x * d.y ) / ( ${n(LATO[0])} + ${n(LATO[1])} * f ), h = p.y - g.y, s = max( h, 0. ) / ( ${n(SU[0])} + ${n(SU[1])} * f ), c = max( 0., 1. - pow( l * l + s * s + 1e-6, .7 ) ); return max( m, ( f + min( h, 0. ) * ${n(PENDE)} ) * c ); }
float vesteGamba( vec3 p, vec3 d, mat4 g, float m ) { m = vesteUna( p, d, mix( g[0].xyz, g[1].xyz, .65 ), m ); for ( int i = 0; i < 4; i ++ ) m = vesteUna( p, d, mix( g[1].xyz, g[2].xyz, float( i ) * .25 ), m ); for ( int i = 0; i < 3; i ++ ) m = vesteUna( p, d, mix( g[2].xyz, g[3].xyz, float( i ) * .5 ), m ); return m; }
`, CORPO = /* glsl */`
	float fuori = length( aVeste.xy ); if ( fuori > .5 ) { // le gambe sono scritte in coda alla tavola delle ossa: quattro punti ciascuna, e nel quarto numero il verso del corpo e quanto conta
		int lato = textureSize( boneTexture, 0 ).x; float ultima = float( lato * lato / 4 ); mat4 gs = getBoneMatrix( ultima - 1. ), gd = getBoneMatrix( ultima - 2. ); float quanto = gs[2].w;
		if ( quanto > 0. ) { float cs = gs[0].w, sn = gs[1].w; vec2 v = aVeste.xy / fuori; vec3 d = vec3( v.x * cs + v.y * sn, v.y * cs - v.x * sn, aVeste.z );
			vec3 qui = skinned.xyz / skinned.w; /* i pesi compressi non fanno uno esatto: lontano dall'origine del mondo sarebbe mezzo metro */ float m = max( 0., vesteGamba( qui, d, gd, vesteGamba( qui, d, gs, 0. ) ) - fuori + 1. ) * quanto * aVeste.w * skinned.w; skinned.xz += d.xy * m; skinned.y += ${n(ALZA)} * m; }
		vec3 via = skinned.xyz / skinned.w - cameraPosition; float avanti = smoothstep( .1, .6, aVeste.y / fuori ); skinned.xyz += via / max( length( via ), .1 ) * ( ( aVeste.z < 0. ? ${n(DIETRO)} * ( 1. - avanti ) : aVeste.z > .06 ? ( ${n(-SOPRA)} - 9. * ( aVeste.z - .06 ) ) * ( 1. - avanti ) : aVeste.z > .03 ? ${n(-DAVANTI)} * avanti : 0. ) * ( aVeste.z > .06 ? aVeste.w : smoothstep( .1, .6, aVeste.w ) ) * quanto * skinned.w ); /* da seduti niente: in grembo ci sono le mani */ }
`;
THREE.ShaderChunk.skinning_pars_vertex = THREE.ShaderChunk.skinning_pars_vertex.replace(/#endif\s*$/, CAPO + '#endif\n');
THREE.ShaderChunk.skinning_vertex = THREE.ShaderChunk.skinning_vertex.replace('transformed = ( bindMatrixInverse', CORPO + '\ttransformed = ( bindMatrixInverse');

/** Segna i punti della veste: verso di fuori, quanto sta sopra la gamba, quanto si muove (in vita niente). Una volta sola per forma. Dice se la veste c'è */
export function cuciVeste(m: THREE.SkinnedMesh): boolean {
  const g = m.geometry; if (g.userData.veste !== undefined) return g.userData.veste as boolean; g.userData.veste = false; const P = g.getAttribute('position'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), ix = g.index, B = m.skeleton.bones; if (!P || !I || !W || !ix) return false;
  // dove stanno i punti e le ossa quando il corpo è a riposo, in metri del corpo
  const di = (nome: string) => B.findIndex((b) => b.name === nome); if (['pelvis', ...['l', 'r'].flatMap((l) => GAMBA.map((o) => o + l))].some((o) => di(o) < 0)) return false; /* i pezzi d'armatura portano solo le ossa che usano, senza piedi: qui si fermava tutto e l'eroe restava senza corazza */ const N = P.count, X = new Float32Array(N * 3), v = new THREE.Vector3(), M = new THREE.Matrix4(), posto = (o: number) => new THREE.Vector3().setFromMatrixPosition(M.copy(m.skeleton.boneInverses[o]!).invert()); const anca = posto(di('thigh_l')), anca2 = posto(di('thigh_r')), piede = posto(di('foot_l'));
  for (let i = 0; i < N; i++) v.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix).toArray(X, i * 3);
  const capi = new Int32Array(N), capo = (a: number) => { while (capi[a] !== a) a = capi[a] = capi[capi[a]!]!; return a; }, doppi = new Map<string, number>(); for (let i = 0; i < N; i++) { capi[i] = i; const k = `${X[i * 3]!.toFixed(3)},${X[i * 3 + 1]!.toFixed(3)},${X[i * 3 + 2]!.toFixed(3)}`, j = doppi.get(k); if (j === undefined) doppi.set(k, i); else capi[i] = capo(j); }
  for (let i = 0; i < ix.count; i += 3) { const a = capo(ix.getX(i)); capi[capo(ix.getX(i + 1))] = a; capi[capo(ix.getX(i + 2))] = a; }
  // pezzi di stoffa che partono dalla vita e scendono sotto metà coscia: prima le gonne intere, che stanno sotto, poi teli e grembiuli dal più interno al più esterno
  const pezzi = new Map<number, { giu: number; su: number; dx: number; sx: number; telo: number; n: number; r: number }>(); for (let i = 0; i < N; i++) { const c = capo(i), y = X[i * 3 + 1]!; let p = pezzi.get(c); if (!p) pezzi.set(c, p = { giu: 9, su: -9, dx: 9, sx: -9, telo: 0, n: 0, r: 0 }); p.giu = Math.min(p.giu, y); p.su = Math.max(p.su, y); p.dx = Math.min(p.dx, X[i * 3]!); p.sx = Math.max(p.sx, X[i * 3]!); p.r += Math.hypot(X[i * 3]!, X[i * 3 + 2]!); p.n++; for (let k = 0; k < 4; k++) if (TELO.test(B[I.getComponent(i, k)]?.name ?? '')) p.telo += W.getComponent(i, k); }
  const buoni = [...pezzi].filter(([, p]) => p.giu < piede.y + (anca.y - piede.y) * 0.60 && p.su > anca.y - 0.06 && p.telo / p.n > 0.1).sort(([, a], [, b]) => (a.sx - a.dx > 0.45 ? 0 : 1) - (b.sx - b.dx > 0.45 ? 0 : 1) || a.r / a.n - b.r / b.n); if (!buoni.length) return false;
  /* i nastri della fascia sono una maglia a parte, più corti della gonna: se non seguono anche loro le gambe, camminando un telo gli esce davanti e dietro si apre uno spicchio (31/12) */ const corta = Math.min(...buoni.map(([, p]) => p.giu)) > piede.y + 0.25; if (corta && !m.parent?.children.some((c) => c !== m && (c as THREE.SkinnedMesh).isSkinnedMesh && cuciVeste(c as THREE.SkinnedMesh))) return false;
  const strato = new Map(buoni.map(([c], i) => [c, corta ? i + NASTRI : i] as const)), gambe = ['l', 'r'].map((l) => GAMBA.map((o) => posto(di(o + l)))), dati = new Float32Array(N * 4), NN = g.getAttribute('normal'), nn = new THREE.Vector3(), zc = (anca.z + anca2.z) / 2 - 0.01;
  for (let i = 0; i < N; i++) { const s = strato.get(capo(i)); if (s === undefined) continue; v.fromArray(X, i * 3); const r = Math.hypot(v.x, v.z - zc); if (r < 1e-3) continue; const dritto = corta && v.z < zc ? 1 : 0 /* i nastri vanno indietro dritti: ognuno col suo raggio si allargavano */, dx = dritto ? 0 : v.x / r, dz = dritto ? -1 : (v.z - zc) / r, giu = anca.y - v.y, w = corta ? THREE.MathUtils.clamp((giu + 0.06) / 0.42, 0, 1) /* i nastri hanno i punti radi: solo una rampa dritta resta in ordine anche fra un punto e l'altro */ : THREE.MathUtils.smoothstep(giu, 0.05, 0.30); if (w <= 0) continue; /* la fodera rossa guarda in dentro: spinta fino allo stesso posto del dritto lo bucava a strisce, sta due centimetri più sotto */ const f = STRATO(s) - (s && !corta && NN && (nn.fromBufferAttribute(NN, i).transformDirection(m.bindMatrix), nn.x * dx + nn.z * dz < 0) ? FODERA : 0), da = 1 + spinta(v, dx, dz, f, gambe); /* quello che la gamba spinge già a riposo non conta: sta nella lunghezza del verso */ dati.set([dx * da, dz * da, f, s ? w : w * THREE.MathUtils.lerp(SOTTO, 1, THREE.MathUtils.smoothstep(dz, -0.3, 0.4)) /* davanti, nello spacco, c'è solo lei: lì copre il ginocchio per intero */], i * 4); }
  g.setAttribute('aVeste', new THREE.BufferAttribute(dati, 4)); return g.userData.veste = true;
}
/** Le gambe di adesso vanno in coda alla tavola delle ossa quando la tavola si rifà. `quanto` lo decide il personaggio: 0 da lontano e da seduto */
export function seguiGambe(m: THREE.SkinnedMesh, quanto: { v: number }, corpo: THREE.Object3D) {
  const s = m.skeleton as THREE.Skeleton & { gambe?: boolean }; if (s.gambe) return; const o = ['l', 'r'].map((l) => GAMBA.map((k) => s.bones.find((b) => b.name === k + l))); if (o.flat().some((b) => !b)) return; if (!s.boneTexture) s.computeBoneTexture(); const T = s.boneMatrices as Float32Array; if (T.length / 16 < s.bones.length + 2) return; s.gambe = true;
  const vero = s.update; s.update = function () {
    vero.call(this); const D = this.boneMatrices as Float32Array, fine = D.length, c = corpo.matrixWorld.elements, l = Math.hypot(c[8]!, c[10]!) || 1;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const e = o[j]![i]!.matrixWorld.elements, k = fine - 16 * (j + 1) + i * 4; D[k] = e[12]!; D[k + 1] = e[13]!; D[k + 2] = e[14]!; } D[fine - 13] = c[10]! / l; D[fine - 9] = c[8]! / l; D[fine - 5] = quanto.v; };
}
