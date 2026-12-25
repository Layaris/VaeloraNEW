// Le terre lontane dal Borgo: due file (cedri, pietre e accampamenti) che si scaricano solo quando ci si avvicina, il Cedro Nero, i fuochi e l'aria di ogni zona.
import * as THREE from 'three';
import { POSE_TERRE, ZONE, type Zona } from '@vaelora/mappe';
import { caricaTexture } from '../grafica/carica.ts';
import type { Qualita } from '../grafica/qualita.ts';
import { BALZE, CEDRI } from './calcoli.ts';
import { creaFuochi } from './fuoco.ts';
import type { Pezzi } from './index.ts';
import { materialeFoglie, ombraFoglie, uniformi } from './materiali.ts';

export type Vesti = [THREE.BufferGeometry, THREE.Material, THREE.Material?][];
/** I modelli che stanno nel file delle terre nuove: i luoghi che li usano si compongono quando arriva. */
export const DOPO = /^(tenda|torre|monolite|lastra|porta_cripta|guglia_nera|falo)/;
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
    for (const [k, n] of ['cedro_a', 'cedro_b'].entries()) coda.push(() => b.bosco(CEDRI + k, veste(n), veste(n, '_l1'), veste(n, '_l2'), b.vicino * 0.8, medio, b.lontano * 0.8, per({ bassa: 12, media: 24, alta: 32, ultra: 50 }), q === 'media' ? 4 : 50, n, per({ bassa: 400, media: 900, alta: 1800, ultra: 2600 }), veste(n, '_l3'), per({ bassa: 20e3, media: 56e3, alta: 200e3, ultra: 9e5 })));
    const liv = per({ bassa: ['_l2', '_l3', '_l3'], media: ['_l1', '_l2', '_l3'], alta: ['', '_l1', '_l2'], ultra: ['', '', '_l1'] });
    for (const p of POSE_TERRE) if (p.m === 'cedro_nero') coda.push(() => {
      const mt = new THREE.Matrix4().compose(new THREE.Vector3(p.x, b.altezza(p.x, p.z) - 0.25, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.giro * gradi), new THREE.Vector3().setScalar(p.s ?? 1));
      const pezzi = (['_legno', '_foglie'] as const).map((n) => { const g = liv.map((l) => P.prendi('cedro_nero' + n + l)), m = new THREE.Mesh(g[2], n === '_legno' ? b.unico : verdeU); m.matrixAutoUpdate = false; m.matrix.copy(mt); m.matrixWorld.copy(mt); m.castShadow = q !== 'bassa'; m.receiveShadow = true; if (n === '_foglie') m.customDepthMaterial = buio; m.name = 'cedro_nero'; radice.add(m); return { m, g }; });
      giganti.push({ c: new THREE.Vector3(p.x, b.altezza(p.x, p.z) + 14 * (p.s ?? 1), p.z), pezzi });
    });
  };
  // --- pareti di roccia, pietre alte, tende, torri, porta della Cripta
  const fuochi: { f: ReturnType<typeof creaFuochi>; c: THREE.Vector3 }[] = [];
  const posa = async () => {
    const P = await b.apri('edifici/terre.glb'); if (chiuso) return; const v = (n: string): Vesti => [[P.prendi(n), b.solido, b.ombra]];
    for (const [k, n] of ['balza_a', 'balza_b'].entries()) coda.push(() => b.bosco(BALZE + k, v(n), v(n + '_l1'), v(n + '_l2'), per({ bassa: 0, media: 10, alta: 40, ultra: 90 }), per({ bassa: 16, media: 42, alta: 110, ultra: 220 }), b.lontano, per({ bassa: 0, media: 18, alta: 32, ultra: 50 }), 30, n, 400, null, per({ bassa: 14e3, media: 34e3, alta: 13e4, ultra: 4e5 })));
    coda.push(...b.luoghi(P));
    // fuochi da campo e bracieri: fiamma e faville, senza una luce vera (aggiungerne una a gioco avviato ferma il quadro)
    const accendi = (x: number, y: number, z: number, s: number) => coda.push(() => { const f = creaFuochi([new THREE.Vector3(0, 0, 0)], q); for (const l of f.gruppo.children.filter((o) => (o as THREE.Light).isLight)) f.gruppo.remove(l); const g = new THREE.Group(); g.add(f.gruppo); g.position.set(x, y, z); g.scale.setScalar(s); radice.add(g); g.updateMatrixWorld(true); fuochi.push({ f, c: g.position }); });
    for (const p of POSE_TERRE) if (p.m === 'falo') accendi(p.x, b.altezza(p.x, p.z) + 0.36, p.z, 0.95); else if (p.m === 'porta_cripta') for (const s of [-1, 1]) { const c = Math.cos(p.giro * gradi), n = Math.sin(p.giro * gradi); accendi(p.x + c * 3.55 * s + n * 2.6, b.altezza(p.x, p.z) + 1.42, p.z - n * 3.55 * s + c * 2.6, 0.62); }
  };
  return {
    /** Comincia a scaricare quello che serve vicino a un punto; con `tutto` aspetta e mette in scena subito. */
    async serve(x: number, z: number, tutto = false): Promise<void> {
      if (!cedri && Math.hypot(x, z) > 45 && Math.min(distaZona(x, z, 'cedrombra'), Math.hypot(x + 424, z - 321) - 40) < b.lontano + 50) cedri = pianta().catch((e) => { console.warn('cedri', e); });
      if (!pietre && Math.hypot(x, z) > 70) pietre = posa().catch((e) => { console.warn('terre', e); });
      if (tutto) { await Promise.all([cedri, pietre]); while (coda.length) coda.shift()!(); }
    },
    aggiorna(cam: THREE.Vector3, tempo: number) {
      coda.shift()?.(); // una cosa per fotogramma: niente scatti
      for (const g of giganti) { const d = g.c.distanceTo(cam), l = d < 46 ? 0 : d < 130 ? 1 : 2; for (const p of g.pezzi) { p.m.geometry = p.g[l]; p.m.visible = d < b.lontano * 1.7; p.m.castShadow = q !== 'bassa' && d < 70; } }
      for (const { f, c } of fuochi) { const d = c.distanceTo(cam); f.aggiorna(tempo, cam); f.gruppo.visible = d < 70; }
    },
    libera() { chiuso = true; coda.length = 0; for (const o of butta) o.dispose(); },
  };
}

/** L'aria cambia con la zona: più scura e fresca tra i cedri, calda e polverosa nella Gola, pallida ai Tumuli. Passa da una all'altra in un paio di secondi. */
export function creaAria() {
  const F = uniformi.uFoschia.value, S = uniformi.uFoschiaSole.value, base = [F.clone(), S.clone()] as const, bosco = [new THREE.Color(0.052, 0.125, 0.235), new THREE.Color(0.12, 0.20, 0.25)] as const, tumuli = [new THREE.Color(0.150, 0.190, 0.250), new THREE.Color(0.30, 0.31, 0.34)] as const, brace = [new THREE.Color(0.23, 0.135, 0.105), new THREE.Color(0.42, 0.25, 0.16)] as const, dens = uniformi.uDensita.value;
  const dentro = (x: number, z: number, id: Zona['id']) => 1 - THREE.MathUtils.smoothstep(distaZona(x, z, id), -34, 6);
  const o = {
    bosco: 0, brace: 0, tumuli: 0,
    applica() { F.copy(base[0]).lerp(bosco[0], o.bosco).lerp(tumuli[0], o.tumuli).lerp(brace[0], o.brace); S.copy(base[1]).lerp(bosco[1], o.bosco).lerp(tumuli[1], o.tumuli).lerp(brace[1], o.brace); uniformi.uDensita.value = dens * (1 + 0.7 * o.tumuli + 0.55 * o.bosco + 0.5 * o.brace); },
    scatta(x: number, z: number) { o.bosco = dentro(x, z, 'cedrombra'); o.brace = dentro(x, z, 'braci'); o.tumuli = dentro(x, z, 'tumuli'); o.applica(); },
    aggiorna(dt: number, x: number, z: number) { const k = 1 - Math.exp(-Math.min(0.1, dt) * 1.4), a = dentro(x, z, 'cedrombra'), c = dentro(x, z, 'braci'), e = dentro(x, z, 'tumuli'); if (Math.abs(e - o.tumuli) + Math.abs(a - o.bosco) + Math.abs(c - o.brace) < 1e-3) return; o.bosco += (a - o.bosco) * k; o.brace += (c - o.brace) * k; o.tumuli += (e - o.tumuli) * k; o.applica(); },
  };
  return o;
}
