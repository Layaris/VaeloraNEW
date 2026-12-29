import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { AltroGiocatore } from '../gioco/altri.ts';
import { vestiRegno } from '../personaggi/regno.ts';
import { comeIlCorpo, firma, GRADI, METALLO, PEZZI, Potenziamenti, qualePezzo, QUANTE, senzaBagliore, SOTTO_ABILITA, SPENTO, studiaPunte, studiaTeli, vicinanza } from './potenziamento.ts';

/** un personaggio ridotto all'osso: un corpo con due ossa e una lama */
function finto() {
  const radice = new THREE.Group(), osso = new THREE.Bone(), g = new THREE.BoxGeometry(0.5, 1.8, 0.3, 2, 6, 2).translate(0, 0.9, 0), n = g.attributes.position.count; osso.name = 'pelvis';
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); const w = new Float32Array(n * 4); for (let i = 0; i < n; i++) w[i * 4] = 1; g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
  const corpo = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial()); corpo.add(osso); corpo.bind(new THREE.Skeleton([osso])); const lama = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 0.02, 1, 8, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial()), puntaLama = new THREE.Object3D(), baseLama = new THREE.Object3D(); puntaLama.position.y = 1; lama.add(puntaLama, baseLama); radice.add(corpo, lama);
  return { radice, corpo, lama, puntaLama, baseLama, ossa: new Map<string, THREE.Object3D>([['pelvis', osso]]), stato() {}, mossa() {}, aggiorna() {} };
}
/** sempre gli stessi numeri a caso: con quelli veri, una volta su venti la dozzina di granelli di polvere lasciava vuoto un lato e la prova falliva da sola */ const vero = Math.random; let seme = 1; beforeEach(() => { seme = 4711; Math.random = () => (seme = (seme * 16807) % 2147483647) / 2147483647; }); afterEach(() => { Math.random = vero; });
const camera = (z: number) => { const c = new THREE.PerspectiveCamera(); c.position.set(0, 1, z); c.updateMatrixWorld(true); return c; };
const passa = (p: Potenziamenti, da: number, sec: number, c: THREE.Camera) => { for (let i = 0; i < sec * 60; i++) p.aggiorna(1 / 60, da + i / 60, c); };
/** quante istanze di quel tipo (0 stella, 1 alone, 2 punta, 3 fiammella, 4 rune) e la più luminosa */
const conta = (p: Potenziamenti, tipo: number) => { const g = p.mesh.geometry as THREE.InstancedBufferGeometry, a = g.attributes.iAsse, c = g.attributes.iCol; let n = 0, alfa = 0; for (let i = 0; i < g.instanceCount; i++) if (a.getW(i) === tipo) { n++; alfa = Math.max(alfa, c.getW(i)); } return { n, alfa }; };
const scena = () => { const s = new THREE.Scene(), p = new Potenziamenti(s, 'media'); return { s, p, quante: () => (p.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount }; };

describe('bagliore del potenziamento', () => {
  it('il metallo si schiarisce a ogni passo, da +0 a +9; stelle e polvere solo da +7, sempre più ricche', () => {
    expect([0, 3, 4, 6, 7, 8, 9, 12, undefined].map(firma)).toEqual([null, 3, 4, 6, 7, 8, 9, 9, null]); expect(METALLO).toHaveLength(10); expect([METALLO[0].spento, METALLO[0].acceso, METALLO[0].specchio]).toEqual([0, 0, 0]);
    for (let i = 1; i < 10; i++) { for (const k of ['spento', 'acceso', 'specchio'] as const) expect(METALLO[i][k]).toBeGreaterThan(METALLO[i - 1][k]); expect(METALLO[i].acceso).toBeGreaterThanOrEqual(METALLO[i].spento); } // la brillantezza non scende mai
    for (const k of ['arma', 'armatura'] as const) { expect(GRADI[7][k].stelle).toBeLessThan(GRADI[8][k].stelle); expect(GRADI[8][k].stelle).toBeLessThan(GRADI[9][k].stelle); expect(GRADI[7][k].ogni).toBeGreaterThan(GRADI[8][k].ogni); expect(GRADI[8][k].ogni).toBeGreaterThan(GRADI[9][k].ogni); }
    expect(GRADI[7].armatura.aria).toBeGreaterThan(0); expect(GRADI[8].armatura.aria).toBeGreaterThan(GRADI[7].armatura.aria); expect(GRADI[9].armatura.aria).toBeGreaterThan(GRADI[8].armatura.aria);
  });
  it('a ogni grado si accende un pezzo nuovo, trovato da osso e altezza', () => {
    const davanti = [['spine_03', 0.15, 1.52, 0.1], ['lowerarm_l', 0.5, 1.1, 0], ['calf_r', -0.12, 0.3, 0.05], ['calf_l', 0.12, 0.52, 0.05], ['upperarm_l', 0.25, 1.55, 0], ['spine_03', 0.02, 1.45, 0.12], ['pelvis', 0.02, 1.2, 0.15]] as const;
    const spalle = [['neck_01', 0.05, 1.58, -0.1], ['pelvis', 0.02, 1.15, -0.15], ['spine_02', 0.1, 1.3, -0.12], ['spine_03', 0, 1.45, -0.12], ['clavicle_l', 0.24, 1.6, -0.02]] as const;
    expect(davanti.map(([o, x, y, z]) => qualePezzo(o, x, y, z))).toEqual([1, 1, 2, 2, 3, 5, 4]); expect(spalle.map(([o, x, y, z]) => qualePezzo(o, x, y, z))).toEqual([1, 5, 2, 4, 3]); // da +1 a +5 ogni grado accende un pezzo grande, davanti e di spalle; le falde (+6) e il contorno (+7) chiudono
    expect(qualePezzo('head', 0, 1.7, 0)).toBe(PEZZI.capo); expect(qualePezzo('thigh_l', 0.1, 0.9, 0)).toBe(PEZZI.fianchi);
    for (let i = 1; i <= 6; i++) expect(METALLO[i].acceso - METALLO[i].spento).toBeGreaterThan(0.3); // il pezzo appena acceso stacca da quelli che aspettano
  });
  it('una maglia con la sua scala interna trova gli stessi posti del corpo', () => {
    const fai = (k: number) => { const o = new THREE.Bone(); o.name = 'pelvis'; o.position.y = k; o.updateMatrixWorld(true); const m = new THREE.SkinnedMesh(new THREE.BoxGeometry(k, k * 2, k), new THREE.MeshStandardMaterial()); m.bind(new THREE.Skeleton([o], [new THREE.Matrix4().makeScale(1 / k, 1 / k, 1 / k).multiply(new THREE.Matrix4().makeTranslation(0, -k, 0))]), new THREE.Matrix4()); return m; };
    const r = { arma: false, da: new THREE.Vector3(0, -1, 0), per: new THREE.Vector3(1, 1, 1) }, a = fai(1), b = fai(100), q = comeIlCorpo(b, a, r), y = (v: number, z: typeof r) => (v - z.da.y) * z.per.y; expect(y(150, q)).toBeCloseTo(y(1.5, r), 4); expect(comeIlCorpo(a, a, r)).toBe(r);
  });
  it('fino a +6 niente istanze, e i nove gradi usano lo stesso programma', () => {
    const { s, p, quante } = scena(), f = finto(), c = camera(4), b = p.per(f), nudo = f.lama.material, chiavi = new Set<string>(), visti = new Set<unknown>([nudo]); s.add(f.radice);
    for (let g = 1; g <= 9; g++) { b.imposta({ arma: 'x', piuArma: g, piuArmatura: g }); passa(p, 200 + g * 5, 3, c); if (g <= 6) expect(quante()).toBe(0); else expect(quante()).toBeGreaterThan(0); chiavi.add((f.lama.material as THREE.Material).customProgramCacheKey()); visti.add(f.lama.material); }
    expect(chiavi.size).toBe(1); expect(visti.size).toBe(10); b.imposta({ arma: 'x', piuArma: 0, piuArmatura: 0 }); passa(p, 260, 0.1, c); expect(f.lama.material).toBe(nudo);
  });
  it('la polvere sta attorno a tutto il corpo, dai piedi alla testa', () => {
    const { s, p } = scena(), f = finto(), c = camera(5), b = p.per(f); s.add(f.radice); b.imposta({ piuArma: 0, piuArmatura: 8 }); passa(p, 300, 3, c); const g = p.mesh.geometry as THREE.InstancedBufferGeometry, q = g.attributes.iPos, lati = new Set<number>(); let basso = 9, alto = 0, n = 0;
    for (let i = 0; i < g.instanceCount; i++) { const x = q.getX(i), z = q.getZ(i), r = Math.hypot(x, z); if (r < 0.34) continue; n++; expect(r).toBeLessThan(1.4); basso = Math.min(basso, q.getY(i)); alto = Math.max(alto, q.getY(i)); lati.add((x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)); }
    expect(n).toBeGreaterThan(10); expect(basso).toBeLessThan(0.9); expect(alto).toBeGreaterThan(1.3); expect(lati.size).toBe(4);
  });
  it('si spegne con la distanza: stelle a zero e materiale di partenza', () => {
    expect(vicinanza(5)).toBe(1); expect(vicinanza(SPENTO)).toBe(0); expect(vicinanza(60)).toBe(0);
    const { s, p, quante } = scena(), f = finto(), nudo = f.lama.material; s.add(f.radice); const b = p.per(f); b.imposta({ arma: 'x', piuArma: 9, piuArmatura: 9 });
    passa(p, 10, 1, camera(5)); expect(quante()).toBeGreaterThan(3); expect(f.lama.material).not.toBe(nudo); expect(senzaBagliore(f.lama.material)).toBe(nudo);
    passa(p, 11, 1, camera(40)); expect(quante()).toBe(0); expect(p.mesh.visible).toBe(false); expect(f.lama.material).toBe(nudo);
  });
  it('la scheda che torna aggiorna subito, e lampeggia solo se il grado sale', () => {
    const { s, p } = scena(), f = finto(), g = new AltroGiocatore(f as never, 'umbrar').luccica(p); s.add(f.radice); const b = [...p.tutti][0], c = camera(4); const di = (a: number, r: number) => g.aspetto({ arma: 'x', piuArma: a, piuArmatura: r });
    di(7, 0); passa(p, 20, 0.1, c); expect(b.lampo(20.2, true)).toBe(0); const sette = f.lama.material; di(8, 0); passa(p, 20.1, 0.1, c); expect(f.lama.material).not.toBe(sette); expect(b.lampo(20.3, true)).toBeGreaterThan(0); expect(b.lampo(20.3, false)).toBe(0);
    passa(p, 20.2, 2, c); di(7, 0); passa(p, 22.2, 0.1, c); expect(b.lampo(22.4, true)).toBe(0); expect(f.lama.material).toBe(sette); di(0, 0); passa(p, 22.3, 0.1, c); expect(senzaBagliore(f.lama.material)).toBe(f.lama.material);
    di(9, 9); passa(p, 22.4, 0.1, c); vestiRegno(f.radice, 'umbrar', true); const rosso = f.lama.material; passa(p, 22.5, 0.1, c); expect(senzaBagliore(f.lama.material)).toBe(rosso); g.nemico(false); passa(p, 22.6, 0.1, c); expect(senzaBagliore(f.lama.material)).not.toBe(rosso); // diventa nemico e torna amico: il bagliore resta sopra i colori giusti
    g.libera(); expect(p.tutti.size).toBe(0);
  });
  it('cambiando arma il bagliore passa sulla lama nuova', () => {
    const { s, p } = scena(), f = Object.assign(finto(), { armaCambiata: undefined as (() => void) | undefined }), c = camera(4); s.add(f.radice); const b = p.per(f); b.imposta({ arma: 'x', piuArma: 9, piuArmatura: 0 }); passa(p, 60, 0.1, c); const altra = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2, 0.02, 1, 8, 1).translate(0, 1, 0), new THREE.MeshStandardMaterial()), nudo = altra.material;
    f.lama.removeFromParent(); altra.add(f.puntaLama, f.baseLama); f.puntaLama.position.y = 2; f.radice.add(altra); f.armaCambiata!(); passa(p, 61, 0.1, c); expect(altra.material).not.toBe(nudo); expect(b.lame[0].m).toBe(altra);
  });
  it('chi combatte con due pugnali li ha accesi tutti e due, ognuno con le sue stelle e il suo alone', () => {
    const { s, p } = scena(), f = Object.assign(finto(), { coppia: null as null | { punta: THREE.Object3D; base: THREE.Object3D }, armaCambiata: undefined as (() => void) | undefined }), c = camera(4), sinistra = f.lama.clone(), nudo = f.lama.material; s.add(f.radice); f.radice.position.set(3, 0, 0); f.lama.position.x = 0.6; sinistra.position.x = -0.6; const b = p.per(f); expect(b.lame).toHaveLength(1);
    f.radice.add(sinistra); f.coppia = { punta: sinistra.children[0], base: sinistra.children[1] }; f.armaCambiata!(); b.imposta({ arma: 'x', piuArma: 8, piuArmatura: 0 }); passa(p, 70, 2, c); expect(b.lame.map((q) => q.m)).toEqual([f.lama, sinistra]); expect(sinistra.material).not.toBe(nudo); expect(f.lama.material).toBe(sinistra.material); expect(conta(p, 1).n).toBe(2);
    const lati = new Set<boolean>(); for (let i = 0; i < b.puntiLama; i++) lati.add(b.punto(true, i, new THREE.Vector3())!.x > 3); expect(lati.size).toBe(2);
    sinistra.visible = false; passa(p, 72, 0.1, c); expect(conta(p, 1).n).toBe(1); // riposta: niente alone dove il ferro non si vede
    f.coppia = null; sinistra.removeFromParent(); f.armaCambiata!(); expect(b.lame).toHaveLength(1);
  });
  it('cento giocatori a +9 vicini restano dentro i posti, e a luci spente spariscono', () => {
    const { s, p, quante } = scena(), c = camera(6); const tutti = Array.from({ length: 100 }, (_, i) => { const f = finto(); f.radice.position.set((i % 10) - 5, 0, -Math.floor(i / 10)); s.add(f.radice); f.radice.updateMatrixWorld(true); const b = p.per(f); b.imposta({ arma: 'x', piuArma: 9, piuArmatura: 9 }); return b; });
    passa(p, 40, 2, c); expect(quante()).toBeGreaterThan(100); expect(quante()).toBeLessThanOrEqual(QUANTE.media.posti + QUANTE.media.fermi); for (const b of tutti) b.velo = b.veloCorpo = 0; passa(p, 42, 2, c); expect(quante()).toBe(0);
  });
  it('la parte fissa dice il grado: cesello solo da +8, nero, orli che bruciano, punte e fiammelle solo a +9', () => {
    const g = GRADI; for (const k of ['arma', 'armatura'] as const) { expect(g[7][k].filo).toBeGreaterThan(0); expect(g[7][k].cesello).toBe(0); expect(g[8][k].cesello).toBeGreaterThan(0); expect(g[8][k].scuro + g[8][k].fiamme + g[8][k].salgono).toBe(0); expect(g[9][k].scuro).toBe(1); expect(g[9][k].fiamme).toBeGreaterThan(0); }
    expect([g[7].armatura.brucia, g[8].armatura.brucia, g[9].armatura.brucia]).toEqual([0, 0, 1]); expect(g[8].armatura.corna).toBe(0); expect(g[9].armatura.corna).toBe(1);
  });
  it('le rune compaiono solo a +9 e da fermi, e spariscono al primo passo', () => {
    const { s, p } = scena(), f = finto(), c = camera(5), b = p.per(f); s.add(f.radice); b.imposta({ arma: 'x', piuArma: 8, piuArmatura: 8 }); passa(p, 80, 2, c); expect(conta(p, 4).n).toBe(0);
    b.imposta({ arma: 'x', piuArma: 9, piuArmatura: 9 }); passa(p, 82, 0.3, c); expect(conta(p, 4).n).toBe(0); passa(p, 82.3, 2, c); expect(conta(p, 4).n).toBe(1); f.radice.position.x += 0.2; f.radice.updateMatrixWorld(true); passa(p, 84.3, 0.05, c); expect(conta(p, 4).n).toBe(0);
  });
  it('più la lama corre, più l’alone si fa sottile', () => {
    const { s, p } = scena(), f = finto(), c = camera(5), b = p.per(f); s.add(f.radice); b.imposta({ arma: 'x', piuArma: 8, piuArmatura: 0 }); passa(p, 90, 2, c); const ferma = conta(p, 1).alfa; expect(ferma).toBeGreaterThan(0.3);
    for (let i = 0; i < 30; i++) { f.lama.rotation.z += 0.2; f.radice.updateMatrixWorld(true); p.aggiorna(1 / 60, 92 + i / 60, c); } expect(b.lame[0].corsa).toBeGreaterThan(6); expect(conta(p, 1).alfa).toBeLessThan(ferma * 0.45);
  });
  it('l’orlo di un telo si trova anche con quattro vertici, i capelli no', () => {
    const pezzo = { arma: false, da: new THREE.Vector3(), per: new THREE.Vector3(1, 1, 1) }, telo = new THREE.PlaneGeometry(0.2, 0.6).translate(0, 0.8, 0.2), capelli = new THREE.PlaneGeometry(0.2, 0.2).translate(0, 1.7, 0.1); studiaTeli(telo, pezzo); studiaTeli(capelli, pezzo);
    for (let i = 0; i < 4; i++) { if (telo.attributes.position.getY(i) < 0.6) expect(telo.attributes.aFilo.getX(i)).toBeCloseTo(1); else expect(telo.attributes.aFilo.getX(i)).toBeLessThan(-1); expect(capelli.attributes.aFilo.getX(i)).toBe(-9); }
  });
  it('un’abilità accesa abbassa la lama, mai l’armatura sotto il 70%', () => {
    const { s, p } = scena(), f = finto(), c = camera(5), b = p.per(f, 'solenne', true); s.add(f.radice); b.imposta({ arma: 'x', piuArma: 9, piuArmatura: 9 }); b.cala(0); passa(p, 100, 1, c); expect([b.velo, b.veloCorpo]).toEqual([1, 1]); expect(conta(p, 1).n).toBeGreaterThan(0);
    b.cala(1); passa(p, 101, 1, c); expect(b.velo).toBeCloseTo(SOTTO_ABILITA.lama); expect(b.veloCorpo).toBeGreaterThanOrEqual(0.7); expect(b.vive.corpo.value).toBeGreaterThanOrEqual(0.7); expect(b.vive.forza.value).toBeLessThan(0.1); expect(conta(p, 4).alfa).toBeGreaterThan(0.3); expect(conta(p, 1).alfa).toBeLessThan(0.1);
  });
  it('le punte sulle spalle si accendono da sole quando il modello ha gli spallacci', () => {
    const corpo = (nomi: string[]) => { const g = new THREE.BoxGeometry(1, 1.8, 0.3, 4, 6, 2).translate(0, 0.9, 0), p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), w = new Float32Array(n * 4), ossa = nomi.map((o) => Object.assign(new THREE.Bone(), { name: o })); ossa.forEach((o) => { o.position.set(o.name.endsWith('_l') ? 0.3 : -0.3, 1.5, 0); o.updateMatrixWorld(true); }); for (let i = 0; i < n; i++) { w[i * 4] = 1; si[i * 4] = p.getX(i) > 0 ? 0 : 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial()); m.bind(new THREE.Skeleton(ossa)); return m; };
    expect(studiaPunte(corpo(['upperarm_l', 'upperarm_r']), null)).toHaveLength(0); const si = studiaPunte(corpo(['spallaccio_l', 'spallaccio_r']), null); expect(si).toHaveLength(6); expect(new Set(si.map((x) => x.osso))).toEqual(new Set(['spallaccio_l', 'spallaccio_r'])); for (const x of si) expect(x.q.y).toBeGreaterThan(x.p.y);
    expect(studiaPunte(corpo(['upperarm_l', 'upperarm_r']), null, { arma: false, da: new THREE.Vector3(), per: new THREE.Vector3(1, 1, 1) })).toHaveLength(6);
  });
});
