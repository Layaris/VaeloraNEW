// La folla resta nei limiti (docs/36): il bilancio dei triangoli, chi ha il corpo vero, e i campi del corpo vero da cui si riprende la posa.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Comparse, Presenza } from '../gioco/altri.ts';
import { Figura, Folla, FOLLA, POSTI, ripartisci, type Voce } from './folla.ts';
import type { Qualita } from '../grafica/qualita.ts';

const COSTO = [2000, 750, 270, 100], somma = (v: Voce[], l: number[]) => v.reduce((s, q, i) => s + q.costo[l[i]], 0);
const gente = (n: number): Voce[] => Array.from({ length: n }, (_, i) => ({ d: 3 + i * 0.4, costo: COSTO, prima: 3 }));

describe('bilancio', () => {
  it.each(Object.keys(FOLLA) as Qualita[])('%s: 125 giocatori stanno nei triangoli concessi', (q) => { const v = gente(125), l = ripartisci(v, FOLLA[q].triangoli); expect(somma(v, l)).toBeLessThanOrEqual(FOLLA[q].triangoli); });
  it.each(Object.keys(FOLLA) as Qualita[])('%s: anche col minimo garantito nessuno a meno di dieci metri è una scatola', (q) => { const v = gente(125), l = ripartisci(v, FOLLA[q].minimo); v.forEach((x, i) => { if (x.d < 10) expect(l[i]).toBeLessThan(3); }); });
  it('i vicini stanno sempre almeno bene quanto i lontani', () => { const l = ripartisci(gente(125), 60_000); for (let i = 1; i < l.length; i++) expect(l[i]).toBeGreaterThanOrEqual(l[i - 1]); expect(l[0]).toBe(0); });
  it('anche senza bilancio tutti si vedono, con la figura minima', () => { expect(ripartisci(gente(50), 0).every((x) => x === 3)).toBe(true); });
  it('chi è sul confine non balla: rifacendo i conti con quello che ha già, resta uguale', () => { const v = gente(125), a = ripartisci(v, 40_000), b = ripartisci(v.map((q, i) => ({ ...q, prima: a[i], d: q.d + (i % 2 ? 0.15 : -0.15) })), 40_000); expect(b.filter((x, i) => x !== a[i]).length).toBeLessThan(6); });
  it('i limiti scelti stanno dentro quelli del gioco', () => { expect(FOLLA.bassa.triangoli).toBeLessThanOrEqual(25_000); expect(FOLLA.media.triangoli).toBeLessThanOrEqual(80_000); expect(FOLLA.alta.triangoli).toBeLessThanOrEqual(110_000); expect(POSTI).toBeGreaterThanOrEqual(155); });
});

/** un corpo vero finto: gli stessi campi, senza maglie */
const finto = () => { const corpo = { radice: new THREE.Group(), vicino: 0, corso: null, fase: 0, t: 0, guardia: 0, pesi: {}, inerzia: { pronta: true }, massa: { pronta: true }, accumulo: 0, passato: [] as number[], mossa() {}, aggiorna(dt: number) { this.passato.push(dt); } }; return { radice: corpo.radice, corpo, taglia: false, passa() {}, aspetto() {}, nemico() {}, stato() {}, mossa() {}, aggiorna() {}, libera() {}, scheda() {}, lavora() {}, gesto() {} }; };
const scena = (qualita: Qualita, conta: (id: number) => number = () => 0) => {
  const folla = new Folla(qualita, () => new THREE.Vector3(0, 1, 0), () => 0); folla.pronta = true; folla.aggiorna = (dt: number) => { for (const f of folla.tutte) f.velo = Math.max(0, Math.min(1, f.velo + Math.sign(f.meta - f.velo) * dt * 5)); }; folla.sa = () => true; folla.costo = () => COSTO;
  const camera = new THREE.PerspectiveCamera(60, 1.7, 0.1, 500); camera.position.set(0, 2, -5); camera.lookAt(0, 1, 20); camera.updateMatrixWorld(); let creati = 0; const c = new Comparse(folla, { scena: new THREE.Group(), camera, crea: () => { creati++; return finto() as never; }, conta });
  let t = 10; const passa = (g: Presenza[], n: number) => { for (let i = 0; i < n; i++) { t += 1 / 30; for (const p of g) { p.radice.visible = true; p.aggiorna(1 / 30, p.radice.position.distanceTo(camera.position)); } c.aggiorna(1 / 30, t); } };
  const nuovo = (id: number, x = (id % 11) - 5, z = 2 + id * 0.2) => { const p = new Presenza(c, { id, tipo: 'giocatore', modello: 'guerriero', nome: 'x', livello: 1, x, z, dir: 0, vita: 1, vitaMax: 1 } as never); p.radice.position.set(x, 0, z); return p; };
  return { folla, c, passa, nuovo, get creati() { return creati; } };
};
describe('chi ha il corpo vero', () => {
  it('pochi giocatori attorno: tutti veri', () => { const s = scena('media'), g = [1, 2, 3].map((i) => s.nuovo(i)); s.passa(g, 60); expect(g.every((p) => p.vero && !p.cede)).toBe(true); });
  it('in mezzo alla folla: solo i posti concessi, e il bersaglio c\'è anche se è lontano', () => { const s = scena('media', (id) => (id === 90 ? 3 : 0)), g = Array.from({ length: 125 }, (_, i) => s.nuovo(i)); s.passa(g, 90); const v = g.filter((p) => p.vero); expect(v.length).toBeLessThanOrEqual(FOLLA.media.veri + 1); expect(g[90].vero).toBeTruthy(); });
  it('chi è in sella tiene il corpo vero, entro il tetto, e chi ne è rimasto senza non lo prende sotto gli occhi', () => { const s = scena('media'), g = Array.from({ length: 125 }, (_, i) => s.nuovo(i)); s.passa(g, 60); for (const p of g.slice(60, 66)) p.scheda({ ...p.chi, sella: 1 }); s.passa(g, 30); const prima = g.filter((p) => p.chi.sella && p.vero); expect(prima.length).toBe(FOLLA.media.speciali); s.passa(g, 240); expect(g.filter((p) => p.chi.sella && p.vero)).toEqual(prima); prima[0].libera(); g.splice(g.indexOf(prima[0]), 1); s.passa(g, 60); expect(g.filter((p) => p.chi.sella && p.vero).length).toBe(FOLLA.media.speciali - 1); });
  it('trenta che vanno e trenta che arrivano, per dieci volte: i corpi non crescono', () => { const s = scena('alta'); let g = Array.from({ length: 125 }, (_, i) => s.nuovo(i)), id = 1000; s.passa(g, 60); for (let k = 0; k < 10; k++) { for (const p of g.splice(0, 30)) p.libera(); g = [...g, ...Array.from({ length: 30 }, () => s.nuovo(id++, (id % 9) - 4, 2 + (id % 40) * 0.5))]; s.passa(g, 30); } expect(s.creati).toBeLessThanOrEqual(Math.max(FOLLA.alta.pochi, FOLLA.alta.veri + 1 + FOLLA.alta.speciali)); });
});
describe('la posa passa da uno all\'altro', () => {
  it('personaggi/index.ts ha ancora i campi che la folla legge e scrive', () => { const f = readFileSync(fileURLToPath(new URL('./index.ts', import.meta.url)), 'utf8'); for (const n of ['corso', 'fase', 't', 'guardia', 'velMorbida', 'muove', 'corsa', 'corsaSu', 'pesi', 'taglio', 'accumulo', 'inerzia', 'massa', 'armadio', 'corredo', 'base0', 'modello']) expect(f, n).toMatch(new RegExp(`(private|readonly) (?:[^;]*?, )?${n}\\b`)); expect(f).toMatch(/private pronta = false/); });
  it('dalla figura al corpo e ritorno: stessa mossa, stesso istante', () => {
    const s = scena('alta'), p = s.nuovo(1); p.figura.corso = { nome: 'attacco2', t: 0.31, durata: 0.8, scala: 1, fine: 1, soloSopra: false }; const a = finto(); (a.corpo as { mossa: unknown }).mossa = (nome: string, durata: number) => { (a.corpo as { corso: unknown }).corso = { nome, t: 0, durata, scala: 1, fine: durata, soloSopra: false }; };
    p.incarna(a as never); expect(a.corpo.accumulo).toBe(0); expect(a.corpo.passato).toEqual([0]); // si mette in posa senza far passare tempo: un secondo di troppo spostava il passo
    expect((a.corpo.corso as unknown as { t: number }).t).toBeCloseTo(0.31); (a.corpo.corso as unknown as { t: number }).t = 0.5; p.svanisce(); expect(p.figura.corso?.nome).toBe('attacco2'); expect(p.figura.corso?.t).toBeCloseTo(0.5);
  });
});
describe('le figure', () => {
  it('una classe senza figura usa quella del Guerriero; ogni corpo ha la sua pesante', () => { const f = new Figura(() => null), v = (modello: string, armatura?: string, corpo?: 'm' | 'f') => { f.vesti({ modello, corpo, aspetto: { armatura, piuArma: 0, piuArmatura: 0 } }, ['guerriero', 'pesante', 'ninja', 'pesante_n', 'guerriera', 'pesante_f', 'ninja_f', 'pesante_nf']); return [f.forma, f.corredo]; }; expect(v('ninja')).toEqual(['ninja', 'pugnali']); for (const [arma, c] of [['spada_10', 'spada_ninja'], ['arco_10', 'arco'], ['pugnali_10', 'pugnali']]) { f.vesti({ modello: 'ninja', aspetto: { arma, piuArma: 0, piuArmatura: 0 } }, ['guerriero', 'ninja']); expect(f.corredo).toBe(c); } expect(v('sura')).toEqual(['guerriero', 'sciabola']); expect(v('guerriero', 'corazza_38')).toEqual(['pesante', 'sciabola']); expect(v('ninja', 'corazza_38')).toEqual(['pesante_n', 'pugnali']); expect(v('guerriero', 'corazza_38', 'f')).toEqual(['pesante_f', 'sciabola']); expect(v('ninja', 'corazza_38', 'f')).toEqual(['pesante_nf', 'pugnali']); expect(f.serie).toBeGreaterThan(0); expect(v('ninja', undefined, 'f')).toEqual(['ninja_f', 'pugnali']); expect(f.serie).toBe(-1); f.vesti({ modello: 'ninja', aspetto: { armatura: 'corazza_38', piuArma: 0, piuArmatura: 0 } }, ['guerriero', 'ninja']); expect([f.forma, f.serie]).toEqual(['ninja', -1]); });
  it('a mani vuote niente arma', () => { const f = new Figura(() => null); f.vesti({ modello: 'guerriero', aspetto: { piuArma: 0, piuArmatura: 0 } }, []); expect(f.disarmato).toBe(true); f.vesti({ modello: 'guerriero', aspetto: { arma: 'spada_1', piuArma: 0, piuArmatura: 0 } }, []); expect(f.disarmato).toBe(false); });
  const file = fileURLToPath(new URL('../../public/modelli/leggeri/personaggi/folla.glb', import.meta.url));
  it.skipIf(!existsSync(file))('pesano quanto promesso', () => { const b = readFileSync(file), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as { nodes: { name: string; mesh?: number }[]; meshes: { primitives: { indices: number }[] }[]; accessors: { count: number }[] }; expect(b.length).toBeLessThan(4.2e6); const max: Record<string, number[]> = { corpo: [2700, 760, 260, 90], arma: [320, 130, 60, 60] }; let n = 0; for (const q of j.nodes) if (q.mesh !== undefined) { const l = +q.name.slice(-1), t = j.accessors[j.meshes[q.mesh].primitives[0].indices].count / 3; n++; expect(t, q.name).toBeLessThanOrEqual(max[/^(sciabola|spadone|pugnali|arco)/.test(q.name) ? 'arma' : 'corpo'][l]); } expect(n % 4).toBe(0); });
});
