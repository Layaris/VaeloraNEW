// Le terre lontane dal Borgo: due file (cedri, pietre e accampamenti) che si scaricano solo quando ci si avvicina, il Cedro Nero, i fuochi e l'aria di ogni zona.
import { dopo } from '../grafica/dopo.ts';
import * as THREE from 'three';
import { dalSentiero, fuoriConca, POSE_TERRE, ZONE, type Zona } from '@vaelora/mappe';
import { caricaModello, caricaTexture } from '../grafica/carica.ts';
import type { Qualita } from '../grafica/qualita.ts';
import { BALZE, CEDRI } from './calcoli.ts';
import { creaFuochi } from './fuoco.ts';
import { creaFuocoCampo } from './fuoco-campo.ts';
import type { Pezzi } from './index.ts';
import { GLSL_FOSCHIA, GLSL_RUMORE, materialeFoglie, ombraFoglie, uniformi } from './materiali.ts';

export type Vesti = [THREE.BufferGeometry, THREE.Material, THREE.Material?][];
/** I modelli che stanno nel file delle terre nuove: i luoghi che li usano si compongono quando arriva. */
export const DOPO = /^(tenda|colonna_|torre|monolite|lastra|porta_cripta|guglia_nera|falo|insegna|sacco)/;
type DatiBosco = [pieno: Vesti, rado: Vesti, minimo: Vesti | null, vicino: number, medio: number, lontano: number, ombraFino: number, maxVicini: number, nome: string, quanti: number, remoto?: Vesti | null, tetto?: number];
interface Banco { q: Qualita; radice: THREE.Group; vicino: number; lontano: number; solido: THREE.Material; unico: THREE.Material; ombra: THREE.Material; altezza: (x: number, z: number) => number; apri(file: string): Promise<Pezzi>; bosco(t: number, ...a: DatiBosco): void; luoghi(p: Pezzi): (() => void)[] }

const gradi = Math.PI / 180, distaZona = (x: number, z: number, id: string) => ZONE.reduce((m, c) => (c.id === id ? Math.min(m, Math.hypot(x - c.x, z - c.z) - c.raggio) : m), Infinity);

export function creaTerre(b: Banco) {
  const { q, radice } = b, per = <T>(v: Record<Qualita, T>) => v[q], coda: (() => void)[] = [], butta: { dispose(): void }[] = []; let cedri: Promise<void> | null = null, pietre: Promise<void> | null = null, chiuso = false;
  // --- Cedrombra: i cedri del bosco e i due giganti che si vedono da lontano
  const giganti: { c: THREE.Vector3; pezzi: { m: THREE.Mesh; g: THREE.BufferGeometry[] }[] }[] = [];
  const pianta = async () => {
    const [P, aghi] = await Promise.all([b.apri('natura/cedri.glb'), caricaTexture('/texture/mondo/aghi_bc.ktx2', true, false)]); if (chiuso) return;
    const verde = materialeFoglie(q, aghi, true), verdeU = materialeFoglie(q, aghi, true), buio = ombraFoglie(aghi); butta.push(aghi, verde, verdeU, buio);
    const veste = (n: string, l = ''): Vesti => [[P.prendi(n + '_legno' + l), b.solido, b.ombra], [P.prendi(n + '_foglie' + l), verde, buio]], medio = per({ bassa: 8, media: 20, alta: 58, ultra: 120 });
    for (const [k, n] of ['cedro_a', 'cedro_b'].entries()) coda.push(() => b.bosco(CEDRI + k, veste(n), veste(n, '_l1'), veste(n, '_l2'), b.vicino * 0.8, medio, b.lontano * 0.8, per({ bassa: 12, media: 24, alta: 32, ultra: 50 }), q === 'media' ? 4 : 50, n, per({ bassa: 400, media: 900, alta: 1800, ultra: 2600 }), veste(n, '_l3'), per({ bassa: 20e3, media: 56e3, alta: 180e3, ultra: 9e5 })));
    const liv = per({ bassa: ['_l2', '_l3', '_l3'], media: ['_l1', '_l2', '_l3'], alta: ['', '_l1', '_l2'], ultra: ['', '', '_l1'] });
    for (const p of POSE_TERRE) if (p.m === 'cedro_nero') coda.push(() => {
      const mt = new THREE.Matrix4().compose(new THREE.Vector3(p.x, b.altezza(p.x, p.z) - 0.25, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.giro * gradi), new THREE.Vector3().setScalar(p.s ?? 1));
      const pezzi = (['_legno', '_foglie'] as const).map((n) => { const g = liv.map((l) => P.prendi('cedro_nero' + n + l)), m = new THREE.Mesh(g[2], n === '_legno' ? b.unico : verdeU); m.matrixAutoUpdate = false; m.matrix.copy(mt); m.matrixWorld.copy(mt); m.castShadow = q !== 'bassa'; m.receiveShadow = true; if (n === '_foglie') m.customDepthMaterial = buio; m.name = 'cedro_nero'; radice.add(m); return { m, g }; });
      giganti.push({ c: new THREE.Vector3(p.x, b.altezza(p.x, p.z) + 14 * (p.s ?? 1), p.z), pezzi });
    });
  };
  // --- pareti di roccia, pietre alte, tende, torri, porta della Cripta
  const fuochi: { f: { gruppo: THREE.Group; aggiorna(t: number, cam: THREE.Vector3): void }; c: THREE.Vector3 }[] = [], bivacchi: THREE.Object3D[] = [];
  /** cose del gioco messe qui solo per bellezza */ const arredo = (pp: typeof POSE_TERRE) => { for (const bivacco of pp) void caricaModello(`modelli/cose/${bivacco.m}.glb`).then((g) => coda.push(() => { if (chiuso) return; const o = g.scene.clone(true); o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = q !== 'bassa'; m.receiveShadow = true; } }); o.position.set(bivacco.x, b.altezza(bivacco.x, bivacco.z), bivacco.z); o.rotation.y = bivacco.giro * gradi; o.name = bivacco.m; radice.add(o); o.updateMatrixWorld(true); bivacchi.push(o); })).catch((e) => { console.warn('bivacco', e); }); };
  let cova = false; const nido = () => { cova = true; arredo(POSE_TERRE.filter((p) => p.m === 'cova')); };
  const posa = async () => {
    const P = await b.apri('edifici/terre.glb'); if (chiuso) return; const v = (n: string): Vesti => [[P.prendi(n), b.solido, b.ombra]];
    for (const [k, n] of ['balza_a', 'balza_b'].entries()) coda.push(() => b.bosco(BALZE + k, v(n), v(n + '_l1'), v(n + '_l2'), per({ bassa: 0, media: 10, alta: 40, ultra: 90 }), per({ bassa: 16, media: 42, alta: 110, ultra: 220 }), b.lontano, per({ bassa: 0, media: 18, alta: 32, ultra: 50 }), 30, n, 400, null, per({ bassa: 14e3, media: 34e3, alta: 13e4, ultra: 4e5 })));
    coda.push(...b.luoghi(P));
    // fuochi da campo e bracieri: fiamma e faville, senza una luce vera (aggiungerne una a gioco avviato ferma il quadro)
    // i falò della valle sono cose del gioco e il modello lo mette lui; quello dei predoni è solo arredo, e il modello lo mettiamo qui
    arredo(POSE_TERRE.filter((p) => p.m === 'falo' && p.g === 'campo'));
    const accendi = (x: number, y: number, z: number, s: number) => coda.push(() => { const f = creaFuochi([new THREE.Vector3(0, 0, 0)], q); for (const l of f.gruppo.children.filter((o) => (o as THREE.Light).isLight)) f.gruppo.remove(l); const g = new THREE.Group(); g.add(f.gruppo); g.position.set(x, y, z); g.scale.setScalar(s); radice.add(g); g.updateMatrixWorld(true); fuochi.push({ f, c: g.position }); });
    for (const p of POSE_TERRE) if (p.m === 'falo') coda.push(() => { const f = creaFuocoCampo(q, (dx, dz) => b.altezza(p.x + dx, p.z + dz)); f.gruppo.position.set(p.x, b.altezza(p.x, p.z), p.z); radice.add(f.gruppo); f.gruppo.updateMatrixWorld(true); fuochi.push({ f, c: f.gruppo.position }); }); else if (p.m === 'porta_cripta') for (const s of [-1, 1]) { const c = Math.cos(p.giro * gradi), n = Math.sin(p.giro * gradi); accendi(p.x + c * 3.55 * s + n * 2.6, b.altezza(p.x, p.z) + 0.86, p.z - n * 3.55 * s + c * 2.6, 1.15); }
  };
  const fumi = creaFumi(q, b.altezza); radice.add(fumi);
  return {
    /** Comincia a scaricare quello che serve vicino a un punto; con `tutto` aspetta e mette in scena subito. */
    async serve(x: number, z: number, tutto = false): Promise<void> {
      if (!cedri && Math.hypot(x, z) > 45 && Math.min(distaZona(x, z, 'cedrombra'), Math.hypot(x + 424, z - 321) - 40) < b.lontano + 50) cedri = pianta().catch((e) => { console.warn('cedri', e); });
      if (!cova && Math.hypot(x, z) < 90) { cova = true; dopo(async () => nido()); } // il nido dell'Allevatrice sta nel Borgo: non aspetta le terre, ma nemmeno l'ingresso aspetta lui
      if (!pietre && Math.hypot(x, z) > 70) pietre = posa().catch((e) => { console.warn('terre', e); });
      if (tutto) { await Promise.all([cedri, pietre]); while (coda.length) coda.shift()!(); }
    },
    aggiorna(cam: THREE.Vector3, tempo: number) { fumi.visible = distaZona(cam.x, cam.z, 'braci') < 70;
      coda.shift()?.(); // una cosa per fotogramma: niente scatti
      for (const g of giganti) { const d = g.c.distanceTo(cam), l = d < 46 ? 0 : d < 130 ? 1 : 2; for (const p of g.pezzi) { p.m.geometry = p.g[l]; p.m.visible = d < b.lontano * 1.7; p.m.castShadow = q !== 'bassa' && d < 70; } }
      for (const { f, c } of fuochi) { const d = c.distanceTo(cam); f.aggiorna(tempo, cam); f.gruppo.visible = d < 90; } for (const o of bivacchi) o.visible = o.position.distanceTo(cam) < 80;
    },
    libera() { chiuso = true; (fumi.material as THREE.Material).dispose(); coda.length = 0; for (const o of butta) o.dispose(); },
  };
}

/** Fumo dalle crepe della Gola: veli sottili sempre girati verso chi guarda, un disegno solo. Alla base prende il colore della brace. */
function creaFumi(q: Qualita, altezza: (x: number, z: number) => number): THREE.Mesh {
  const n = { bassa: 14, media: 26, alta: 44, ultra: 60 }[q], p: number[] = [], c: number[] = [], ix: number[] = []; let k = 0, s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let giri = 0; k < n && giri < 4000; giri++) { const x = 330 + r() * 160, z = -240 + r() * 370, d = fuoriConca(x, z); if (d > -1 || d < -26 || distaZona(x, z, 'braci') > -8 || dalSentiero(x, z) < 5) { r(); continue; } const g = 0.75 + r() * 1.1; for (const [a, b] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { p.push(x, altezza(x, z) - 0.2, z); c.push(a * g, b, g, r() * 0 + k * 0.618); } const o = k * 4; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); k++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('velo', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...uniformi }, vertexShader: `attribute vec4 velo; uniform vec3 uCam; varying vec3 vP; varying vec3 vV; void main(){ vec2 d=normalize(uCam.xz-position.xz+1e-4); vec3 p=position; p.xz+=vec2(-d.y,d.x)*velo.x*(1.1+2.4*velo.y)+vec2(1.6,1.1)*velo.y*velo.y*velo.z; p.y+=velo.y*8.5*velo.z; vP=p; vV=vec3(velo.x/velo.z,velo.y,velo.w); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float uTempo; varying vec3 vP; varying vec3 vV; ${GLSL_FOSCHIA}${GLSL_RUMORE}
void main(){ float t=uTempo*.32, h=vV.y; vec2 u=vec2(vV.x*1.1+vV.z*31.,h*3.2-t*(1.+.4*fract(vV.z))); u.x+=(rum(u*.9+vec2(0.,-t))-.5)*.9; float a=rum(u*1.3)*.55+rum(u*2.9+7.)*.30+rum(u*6.3)*.15, x=abs(vV.x+(rum(vec2(h*2.4-t,vV.z*9.))-.5)*1.1*h); a=smoothstep(.34,.86,a)*(1.-smoothstep(.35,.92,x))*smoothstep(.0,.10,h)*(1.-smoothstep(.35,1.,h))*smoothstep(2.,9.,distance(vP,uCam))*.8;
if(a<.004) discard; vec3 c=mix(vec3(.50,.165,.045),vec3(.125,.100,.092),smoothstep(.0,.42,h)); gl_FragColor=vec4(foschia(c,vP),a); #include <tonemapping_fragment>
#include <colorspace_fragment>
}`.replace('; #include <tone', ';\n#include <tone') });
  const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.matrixAutoUpdate = false; e.renderOrder = 6; e.name = 'fumi'; return e;
}

/** L'aria cambia con la zona: verde e umida tra i cedri, calda e fumosa nella Gola, fredda e bassa ai Tumuli, appena velata sul lago. Passa da una all'altra in un paio di secondi. */
export function creaAria() {
  const C = (r: number, g: number, b: number) => new THREE.Color(r, g, b), F = uniformi.uFoschia.value.clone(), S = uniformi.uFoschiaSole.value.clone(), base = [F.clone(), S.clone()] as const, dens = uniformi.uDensita.value, B = uniformi.uBruma.value.clone(), col = new THREE.Color();
  // [foschia lontana, verso il sole, foschia bassa, quanta bassa, quanto più densa]
  const ARIE = { bosco: ['cedrombra', C(0.045, 0.135, 0.165), C(0.13, 0.225, 0.2), C(0.085, 0.165, 0.15), 0.5, 0.75], tumuli: ['tumuli', C(0.15, 0.19, 0.25), C(0.28, 0.31, 0.36), C(0.27, 0.315, 0.375), 0.72, 0.65], brace: ['braci', C(0.135, 0.115, 0.125), C(0.30, 0.205, 0.165), C(0.22, 0.125, 0.085), 0.36, 0.05], lago: ['lago', C(0.078, 0.160, 0.320), C(0.225, 0.30, 0.40), C(0.3, 0.4, 0.47), 0.2, 0] } as const, nomi = ['bosco', 'tumuli', 'brace', 'lago'] as const;
  const dentro = (x: number, z: number, id: Zona['id']) => 1 - THREE.MathUtils.smoothstep(distaZona(x, z, id), -34, 6);
  const o = {
    bosco: 0, brace: 0, tumuli: 0, lago: 0, /** l'aria di questo posto in pieno giorno: l'ora e il tempo la cambiano in atmosfera.ts */ foschia: F, verso: S, bruma: B, densita: dens,
    applica() { F.copy(base[0]); S.copy(base[1]); let d = 1, a = 0; col.setRGB(0, 0, 0); for (const n of nomi) { const k = o[n], v = ARIE[n]; F.lerp(v[1], k); S.lerp(v[2], k); d += v[5] * k; a += v[4] * k; col.r += v[3].r * v[4] * k; col.g += v[3].g * v[4] * k; col.b += v[3].b * v[4] * k; } o.densita = dens * d; uniformi.uVelo.value = o.tumuli; if (a > 0) B.set(col.r / a, col.g / a, col.b / a, Math.min(0.8, a)); else B.w = 0; },
    scatta(x: number, z: number, y?: number) { for (const n of nomi) o[n] = dentro(x, z, ARIE[n][0]); if (y !== undefined) uniformi.uPiano.value = y; o.applica(); },
    aggiorna(dt: number, x: number, z: number, y: number) { const t = Math.min(0.1, dt), k = 1 - Math.exp(-t * 1.4); uniformi.uPiano.value += (y - uniformi.uPiano.value) * (1 - Math.exp(-t * 0.7)); let m = 0; for (const n of nomi) { const v = dentro(x, z, ARIE[n][0]); m += Math.abs(v - o[n]); } if (m < 1e-3) return; for (const n of nomi) o[n] += (dentro(x, z, ARIE[n][0]) - o[n]) * k; o.applica(); },
  };
  return o;
}
