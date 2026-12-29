// I dieci famigli nelle finestre: il muso vero del modello 3D (tools/ritratti-famigli.mjs) sul medaglione di smalto delle classi, le uova e il nido fatti in Blender (art/sorgenti/icone/uova.py).
import { uovoDi, SPECIE, specieUovo } from '@vaelora/shared';
import { arrivata, figuraDi, inAttesa } from './immagini.ts';
import { alone, tela, vela, volume, type C2, type Materia, type Tela } from './pennello.ts';
import { M, medaglione } from './ritratti.ts';

const P = (d: string) => new Path2D(d), QUI = import.meta.env.BASE_URL + 'icone/famigli/';
/** smalto del medaglione, dal buio alla luce; tinta: il colore che lo fa riconoscere */
const ASPETTI: Record<string, { smalto: [string, string, string]; tinta: string }> = {
  riccio: { smalto: ['#0c0f04', '#33401a', '#a8b85a'], tinta: '#9a6a3c' },
  gufetto: { smalto: ['#060a14', '#22334e', '#8fb4dc'], tinta: '#8fa8c4' },
  volpe: { smalto: ['#160a02', '#5a3208', '#ffc860'], tinta: '#ffb84a' },
  lupacchiotto: { smalto: ['#0c0605', '#3a2420', '#e8704a'], tinta: '#8a8482' },
  tartaruga: { smalto: ['#02100c', '#0c4236', '#5ad8a8'], tinta: '#3fae88' },
  gazza: { smalto: ['#07080e', '#2a3044', '#b8c8e8'], tinta: '#cdd6e2' },
  lucertola: { smalto: ['#140302', '#541008', '#ff7a2a'], tinta: '#ff6a22' },
  lince: { smalto: ['#07030f', '#291348', '#9a6af0'], tinta: '#7a52c8' },
  leoncino: { smalto: ['#160402', '#6a1a08', '#ffb040'], tinta: '#ff8a2a' },
  draghetto: { smalto: ['#080b18', '#2c2a5c', '#f0d890'], tinta: '#f0e4c4' },
};
const immagini = new Map<string, Promise<HTMLImageElement | null>>();
/** se la rete inciampa la prossima volta si riprova */
const immagine = (nome: string) => { let p = immagini.get(nome); if (!p) immagini.set(nome, (p = new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => { immagini.delete(nome); r(null); }; i.src = QUI + nome + '.webp'; }))); return p; };
/** fuori dall'anello non c'è niente: il medaglione è tondo, non un quadrato */
const tondo = (x: C2) => { x.save(); x.setTransform(2, 0, 0, 2, 0, 0); x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.arc(50, 50, 49.6, 0, 7); x.fill(); x.restore(); };
const fatti = new Map<string, Tela>();
/** il ritratto rotondo; si dipinge una volta sola, e il muso arriva appena scende. Va copiato (dom.ts, copia) per metterlo in pagina */
export function ritrattoFamiglio(specie: string, stadio: 1 | 2 | 3 = 3): Tela {
  const nome = `${ASPETTI[specie] ? specie : 'riccio'}_${stadio}`; let q = fatti.get(nome); if (q) return q; let x: C2; [q, x] = tela(200, 200); medaglione(q, ASPETTI[specie]?.smalto ?? ASPETTI.riccio!.smalto, () => {}, 'famiglio-' + specie); tondo(x); inAttesa(q); fatti.set(nome, q); const t = q;
  void immagine(nome).then((i) => {
    if (!i) { fatti.delete(nome); return arrivata(t); } x.save(); x.setTransform(2, 0, 0, 2, 0, 0); x.beginPath(); x.arc(50, 50, 44.6, 0, 7); x.clip(); x.imageSmoothingQuality = 'high'; x.shadowColor = '#000000b0'; x.shadowBlur = 9; x.shadowOffsetY = 3; x.drawImage(i, 5, 5.5, 90, 90); x.shadowColor = 'transparent';
    const o = x.createRadialGradient(50, 44, 26, 50, 50, 46); o.addColorStop(0, '#00000000'); o.addColorStop(1, '#00000090'); x.fillStyle = o; x.fillRect(0, 0, 100, 100); x.restore(); arrivata(t);
  }); return q;
}

// ---------------------------------------------------------------- uova
const GUSCIO = 'M50 5 Q72 8 82 44 Q91 82 50 94 Q9 82 18 44 Q28 8 50 5Z', CALCE: Materia = M('#fbf4e2', '#cbbd9e', '#5e5038');
/** solo finché non arriva l'immagine vera: un guscio chiaro con le macchie del colore della specie */
function uovo(x: C2, specie: string) {
  const { tinta } = ASPETTI[specie] ?? ASPETTI.riccio!; volume(x, P(GUSCIO), CALCE, [14, 5, 72, 89], { bordo: 2, lucido: 0.6, grana: 0.25 }); x.save(); x.clip(P(GUSCIO)); x.globalAlpha = 0.8;
  for (const [a, b, r] of [[30, 34, 6], [64, 26, 5], [70, 52, 7.5], [26, 62, 5], [58, 80, 6], [36, 84, 3.5]] as const) { x.fillStyle = alone(x, a, b, r * 1.15, tinta, tinta, vela(tinta, 0)); x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.restore();
}
/** aggancio delle icone degli oggetti (icone-oggetti.ts): le uova, 'uovo_<specie>' */
export const formaUovo = (id: string): [number, number, (x: C2) => void] | undefined => { const s = specieUovo(id); return s && [1, 1, (x) => uovo(x, s.id)]; };
export const formeUova = () => [...SPECIE.keys()].map(uovoDi);

// ---------------------------------------------------------------- il nido
const CREPE = ['M50 34 L45 42 L53 49 L47 57', 'M53 49 L63 53 L68 47 M45 42 L35 45 L31 40', 'M47 57 L54 65 L49 72 M63 53 L70 60 M35 45 L30 54 M31 40 L22 42 M68 47 L78 49'];
const tratto = (x: C2, colore: string, w: number, d: string) => { x.strokeStyle = colore; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.stroke(P(d)); };
/** Il nido con dentro l'uovo di questa specie: dietro, uovo, davanti, uno sull'altro (l'uovo si muove da solo, nel foglio di stile). crepe: 0 intero, 1 un filo, 2 si vede, 3 si apre */
export function quadroNido(specie: string, crepe: 0 | 1 | 2 | 3): [Tela, Tela, Tela] {
  const pezzo = (dipingi: (x: C2) => Promise<void>): Tela => { const [q, x] = tela(360, 300); inAttesa(q); void dipingi(x).then(() => arrivata(q)); return q; }, intero = (nome: string) => pezzo(async (x) => { const i = await immagine(nome); if (i) x.drawImage(i, 0, 0, 360, 300); });
  return [intero('nido_dietro'), pezzo(async (x) => {
    const i = await figuraDi(uovoDi(specie), 1, 1), L = 178; x.save(); x.translate(180 - L / 2, 28); if (i) { x.shadowColor = '#000000a0'; x.shadowBlur = 16; x.shadowOffsetY = 8; x.drawImage(i, 0, 0, L, L); x.shadowColor = 'transparent'; } x.scale(L / 100, L / 100); if (!i) uovo(x, specie);
    x.translate(50, 50); x.rotate(0.12); x.scale(0.8, 0.8); x.translate(-50, -50); for (const d of CREPE.slice(0, crepe)) { if (crepe === 3) { x.save(); x.shadowColor = '#ffd870'; x.shadowBlur = 22; tratto(x, '#ffe89a', 3.4, d); x.restore(); tratto(x, '#fffbe0', 1.5, d); } else { tratto(x, '#1c0e06', 1.9, d); tratto(x, '#ffffff50', 0.7, d.replace(/M(\d+) (\d+)/g, (_, a, b) => `M${+a + 1.4} ${+b + 0.9}`)); } } x.restore();
  }), intero('nido_davanti')];
}
