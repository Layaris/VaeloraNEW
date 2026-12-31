// Le ricette di tutti i suoni: strati veri (attacco, corpo, coda), ognuna con più varianti. Tutto scritto da noi, nessun file esterno.
import { creaCaso, type Caso } from '@vaelora/shared';
import { archi, coda, corda, crea, decade, filtro, flauto, gola, insieme, inviluppo, metti, modi, modula, rifinisci, rumore, satura, serie, soffio, tonfo, vuoto, type Suono } from './sintesi.ts';

export interface Ricetta {
  varianti: number;
  /** 1 = non si taglia mai, 4 = il primo a sparire */ priorita: 1 | 2 | 3 | 4;
  /** volume di partenza */ vol: number;
  /** metri oltre i quali non si sente */ portata?: number;
  /** suono continuo: secondi di incrocio tra fine e inizio */ anello?: number;
  /** quanto riverbero del luogo, 0..1 */ eco?: number;
  fai(c: Caso, v: number): Suono;
}
const P2 = Math.PI * 2;
const R: Record<string, Ricetta> = {};
const r = (id: string, varianti: number, priorita: 1 | 2 | 3 | 4, vol: number, fai: Ricetta['fai'], opz: Partial<Ricetta> = {}) => { R[id] = { varianti, priorita, vol, fai, ...opz }; };

// ------------------------------------------------------------ pezzi comuni
/** aria tagliata: un soffio che sale e scende di tono, più una sottile scia di lama */
const aria = (c: Caso, sec: number, f: number, peso: number, lama = 0.12): Suono => {
  const m = sec * c.tra(0.38, 0.5), giro = (t: number) => Math.exp(-(((t - m) / (sec * 0.3)) ** 2));
  return insieme(sec + 0.12,
    [soffio(sec, c, (t) => f * (0.45 + giro(t)), 1.6, [[0, 0], [m, 1], [sec, 0]]), 1],
    [soffio(sec, c, (t) => f * 0.32 * (0.5 + giro(t)), 1.1, [[0, 0], [m * 1.1, 1], [sec, 0]]), peso],
    [modula(modi(sec + 0.1, serie(c.tra(1750, 2100), 'lama', 0.07, 0.7), c), (t) => giro(t - 0.02)), lama]);
};
const carne = (c: Caso, forza = 1): Suono => satura(insieme(0.34,
  [soffio(0.02, c, 3400, 0.8, [[0, 1], [0.02, 0]]), 0.75], [tonfo(0.26, 190 * c.tra(0.9, 1.1), 62, 0.065 * forza), 0.95],
  [soffio(0.12, c, (t) => 1100 - 5200 * t, 1.1, [[0, 0], [0.004, 1], [0.12, 0]]), 0.9], [soffio(0.16, c, 420, 1.4, [[0, 0], [0.02, 1], [0.16, 0]]), 0.9], [modi(0.2, serie(310 * c.tra(0.9, 1.1), 'legno', 0.022), c), 0.45]), 1.8); // la saturazione dà armoniche: il colpo resta chiaro anche nell'altoparlante del telefono
const metallo = (c: Caso, f: number, tau: number, vol: number): Suono => insieme(tau * 5, [modi(tau * 5, serie(f * c.tra(0.96, 1.04), 'lama', tau, 0.82), c), vol], [soffio(0.015, c, 6000, 0.8, [[0, 1], [0.015, 0]]), 0.5]);
const sassi = (c: Caso, sec: number, quanti: number, fMin: number, fMax: number): Suono => { const s = vuoto(sec); for (let i = 0; i < quanti; i++) { const t = sec * 0.85 * c.numero() ** 1.7; metti(s, modi(0.12, serie(c.tra(fMin, fMax), 'pietra', c.tra(0.008, 0.03), 0.8)), t, c.tra(0.1, 0.6) * (1 - t / sec)); } return s; };
const campanelle = (c: Caso, sec: number, note: number[], passo: number, tau = 0.5): Suono => { const s = vuoto(sec); note.forEach((f, i) => metti(s, modi(sec - i * passo, [[f, tau, 0.6], [f * 2.76, tau * 0.45, 0.22], [f * 5.4, tau * 0.2, 0.1], [f * 1.003, tau * 0.9, 0.3]], c), i * passo, 1 - i * 0.04)); return s; };
/** boato: rumore bassissimo più onda che scende */
const boato = (c: Caso, sec: number, tau: number, f = 95): Suono => satura(insieme(sec, [tonfo(sec, f * 1.8, f * 0.42, tau, 0.09), 1], [decade(filtro(rumore(sec, c), 'basso', (t) => 130 + 1100 * Math.exp(-t / 0.15), 0.8), tau * 0.8), 2]), 2);
const fiamma = (c: Caso, sec: number, punti: [number, number][]): Suono => {
  const s = insieme(sec, [filtro(rumore(sec, c), 'banda', (t) => 360 + 130 * Math.sin(t * 23) + 90 * Math.sin(t * 9.1), 0.7), 1.1], [filtro(rumore(sec, c), 'banda', 1900, 0.6), 0.22]);
  for (let i = 0; i < sec * 16; i++) metti(s, soffio(0.012, c, c.tra(1800, 5200), 2, [[0, 1], [0.012, 0]]), c.numero() * sec * 0.95, c.tra(0.2, 0.9));
  return inviluppo(s, punti);
};
/** accordo che cresce: la "luce" di un potenziamento */
const luce = (c: Caso, sec: number, note: number[], punti: [number, number][]): Suono => { const s = vuoto(sec); for (const f of note) for (const d of [-0.003, 0.0035]) { const g = c.tra(0, 6); metti(s, crea(sec, (t) => { const w = P2 * f * (1 + d) * t + g; return Math.sin(w) + 0.35 * Math.sin(2 * w) * Math.min(1, t * 2) + 0.12 * Math.sin(3 * w); }), 0, 0.35); } return inviluppo(s, punti); };
const LA = 440, no = (semi: number) => LA * 2 ** (semi / 12); // nota a tot semitoni dal La
const RE5 = no(5), MI5 = no(7), FAd5 = no(9), LA5 = no(12), SI5 = no(14), RE6 = no(17), SI4 = no(2), LA4 = no(0), RE4 = no(-7), FAd4 = no(-3), RE3 = no(-19), SI3 = no(-10);

// ------------------------------------------------------------ passi e corpo
r('passo_terra', 5, 4, 0.34, (c) => insieme(0.2, [tonfo(0.12, 130 * c.tra(0.9, 1.15), 70, 0.03), 0.8], [soffio(0.1, c, 700 * c.tra(0.8, 1.2), 0.8, [[0, 0], [0.008, 1], [0.1, 0]]), 0.9], [soffio(0.07, c, 2300, 1, [[0, 0], [0.02, 1], [0.07, 0]]), 0.25, 0.05]));
r('passo_erba', 5, 4, 0.3, (c) => { const s = insieme(0.26, [tonfo(0.1, 110, 65, 0.025), 0.5], [soffio(0.18, c, (t) => 3600 + 3000 * Math.sin(t * 17), 0.8, [[0, 0], [0.03, 1], [0.18, 0]]), 0.5]); for (let i = 0; i < 7; i++) metti(s, soffio(0.025, c, c.tra(2500, 6500), 1.5, [[0, 0], [0.004, 1], [0.025, 0]]), c.tra(0.01, 0.16), c.tra(0.2, 0.6)); return s; });
r('passo_pietra', 5, 4, 0.32, (c) => insieme(0.22, [soffio(0.008, c, 3800, 0.9, [[0, 1], [0.008, 0]]), 0.8], [modi(0.15, serie(560 * c.tra(0.85, 1.2), 'pietra', 0.018), c), 0.8], [tonfo(0.09, 170, 95, 0.02), 0.7], [soffio(0.09, c, 2600, 1, [[0, 0], [0.03, 1], [0.09, 0]]), 0.22, 0.05]), { eco: 0.3 });
r('passo_legno', 4, 4, 0.34, (c) => insieme(0.25, [modi(0.22, serie(175 * c.tra(0.88, 1.15), 'legno', 0.04), c), 1], [soffio(0.02, c, 1800, 0.8, [[0, 1], [0.02, 0]]), 0.5], [tonfo(0.1, 120, 80, 0.03), 0.5]), { eco: 0.25 });
r('schivata', 4, 1, 0.6, (c) => insieme(0.45, [soffio(0.34, c, (t) => 500 + 1900 * Math.exp(-(((t - 0.11) / 0.08) ** 2)), 1.1, [[0, 0], [0.09, 1], [0.34, 0]]), 1], [soffio(0.2, c, 5200, 0.8, [[0, 0], [0.06, 1], [0.2, 0]]), 0.22], [tonfo(0.12, 140, 70, 0.035), 0.5, 0.26], [modula(soffio(0.3, c, 1300, 0.8, [[0, 0], [0.1, 1], [0.3, 0]]), (t) => 0.5 + 0.5 * Math.sin(t * P2 * 38)), 0.5]));
r('schivata_perfetta', 1, 1, 0.7, (c) => coda(insieme(0.9, [soffio(0.4, c, (t) => 2600 - 5200 * t, 1.2, [[0, 0], [0.05, 1], [0.4, 0]]), 1], [luce(c, 0.8, [SI4, FAd5, SI5], [[0, 0], [0.15, 1], [0.8, 0]]), 0.22], [tonfo(0.7, 90, 45, 0.2), 0.7]), 0.7, 0.5));
r('salto', 3, 3, 0.35, (c) => insieme(0.25, [soffio(0.18, c, (t) => 700 + 5000 * t, 1, [[0, 0], [0.05, 1], [0.18, 0]]), 0.7], [tonfo(0.08, 140, 90, 0.02), 0.6]));
r('atterra', 3, 3, 0.45, (c) => insieme(0.3, [tonfo(0.2, 150, 55, 0.05), 1], [soffio(0.14, c, 900, 0.7, [[0, 1], [0.14, 0]]), 0.7], [sassi(c, 0.25, 6, 1500, 3500), 0.4]));

// ------------------------------------------------------------ combattimento
r('fendente', 6, 2, 0.5, (c) => aria(c, c.tra(0.2, 0.26), c.tra(1500, 2200), 0.5));
r('fendente_forte', 4, 1, 0.62, (c) => insieme(0.55, [aria(c, 0.34, c.tra(1050, 1350), 1, 0.2), 1], [tonfo(0.3, 85, 48, 0.09), 0.35, 0.08]));
r('fendente_leggero', 4, 2, 0.42, (c) => aria(c, c.tra(0.13, 0.17), c.tra(2500, 3400), 0.25, 0.2));
r('freccia', 4, 2, 0.5, (c) => insieme(0.5, [corda(118 * c.tra(0.94, 1.06), 0.3, c, { luce: 0.8, tenuta: 0.93 }), 0.9], [soffio(0.34, c, (t) => 3800 - 5200 * t, 2.4, [[0, 0], [0.03, 1], [0.34, 0]]), 0.7, 0.02], [modi(0.15, serie(240, 'legno', 0.03), c), 0.5]));
r('mancato', 3, 3, 0.35, (c) => aria(c, 0.22, 2700, 0.2, 0.05));
r('colpo', 6, 1, 0.75, (c) => insieme(0.42, [carne(c), 1], [metallo(c, 1240, 0.05, 0.3), 0.35], [aria(c, 0.14, 2400, 0.3, 0.1), 0.35]));
r('colpo_critico', 3, 1, 0.92, (c) => coda(insieme(0.6, [carne(c, 1.7), 1], [metallo(c, 760, 0.11, 0.5), 0.6, 0.012], [tonfo(0.5, 130, 38, 0.13), 0.9], [soffio(0.05, c, 5200, 0.7, [[0, 1], [0.05, 0]]), 0.6], [metallo(c, 1510, 0.08, 0.4), 0.3, 0.055]), 0.35, 0.3));
r('colpo_osso', 5, 1, 0.75, (c) => { const s = insieme(0.4, [soffio(0.012, c, 4200, 0.8, [[0, 1], [0.012, 0]]), 0.8], [modi(0.3, serie(620 * c.tra(0.85, 1.2), 'osso', 0.028), c), 0.9], [tonfo(0.15, 160, 80, 0.04), 0.7]); for (let i = 0; i < 4; i++) metti(s, modi(0.1, serie(c.tra(900, 1900), 'osso', 0.012), c), c.tra(0.03, 0.2), 0.35); return s; });
r('colpo_pietra', 5, 1, 0.8, (c) => insieme(0.55, [soffio(0.012, c, 5200, 0.7, [[0, 1], [0.012, 0]]), 0.9], [modi(0.5, serie(410 * c.tra(0.88, 1.14), 'pietra', 0.05), c), 0.8], [metallo(c, 1900, 0.06, 0.35), 0.45], [tonfo(0.25, 140, 60, 0.06), 0.8], [sassi(c, 0.45, 9, 1300, 3800), 0.6, 0.03]), { eco: 0.3 });
r('colpito', 5, 1, 0.8, (c) => insieme(0.36, [satura(tonfo(0.3, 145 * c.tra(0.9, 1.1), 55, 0.08), 2.5), 0.8], [soffio(0.16, c, 620, 0.9, [[0, 1], [0.16, 0]]), 1.7], [soffio(0.06, c, 2100, 0.8, [[0, 1], [0.06, 0]]), 1], [modi(0.25, serie(330 * c.tra(0.9, 1.1), 'barra', 0.05), c), 0.18]));
r('parata', 4, 1, 0.7, (c) => insieme(0.7, [metallo(c, 890, 0.12, 0.7), 0.8], [metallo(c, 1330, 0.09, 0.5), 0.4, 0.006], [tonfo(0.15, 180, 90, 0.04), 0.7]), { eco: 0.3 });
r('veleno', 3, 4, 0.3, (c) => insieme(0.3, [soffio(0.25, c, (t) => 700 + 500 * Math.sin(t * 70), 3, [[0, 0], [0.03, 1], [0.25, 0]]), 1], [soffio(0.2, c, 3300, 1, [[0, 0], [0.05, 1], [0.2, 0]]), 0.3]));
r('pericolo', 2, 1, 0.75, (c) => coda(insieme(0.75, [modula(archi(FAd4 / 4, 0.7, c, 9), (t) => Math.exp(-t / 0.35)), 1.3], [soffio(0.6, c, (t) => 250 + 1500 * t, 1.4, [[0, 0], [0.5, 1], [0.6, 0]]), 0.7], [tonfo(0.4, 120, 58, 0.12), 0.9], [modi(0.6, serie(310, 'barra', 0.12), c), 0.2]), 0.3, 0.25), { portata: 60 });
r('battito', 1, 1, 0.55, () => insieme(0.5, [tonfo(0.25, 82, 46, 0.06), 1], [tonfo(0.25, 74, 42, 0.07), 0.75, 0.2], [tonfo(0.1, 190, 110, 0.02), 0.25], [tonfo(0.1, 170, 100, 0.02), 0.2, 0.2]));
r('morte', 2, 1, 0.8, (c) => coda(insieme(1.5, [tonfo(0.5, 110, 38, 0.15), 1], [soffio(0.35, c, 480, 0.8, [[0, 1], [0.35, 0]]), 0.9], [metallo(c, 700, 0.12, 0.4), 0.35, 0.24], [archi(RE3 / 2, 1.5, c, 5), 0.6], [archi(no(-21) , 1.4, c, 4), 0.45, 0.1]), 1.2, 0.5));
r('rialzato', 1, 1, 0.65, (c) => coda(insieme(1.4, [luce(c, 1.3, [RE4, LA4, RE5], [[0, 0], [0.6, 1], [1.3, 0]]), 0.5], [soffio(1, c, (t) => 500 + 1800 * t, 1, [[0, 0], [0.7, 1], [1, 0]]), 0.5], [campanelle(c, 1, [LA4, RE5, FAd5], 0.12, 0.4), 0.4, 0.35]), 0.9, 0.5));
r('cura', 3, 2, 0.45, (c) => coda(insieme(0.8, [campanelle(c, 0.8, [RE5, FAd5, LA5].map((f) => f * (c.prova(0.5) ? 1 : 0.75)), 0.07, 0.25), 0.5], [soffio(0.6, c, 2100, 0.8, [[0, 0], [0.2, 1], [0.6, 0]]), 0.35], [luce(c, 0.7, [RE4, LA4], [[0, 0], [0.15, 1], [0.7, 0]]), 0.3]), 0.5, 0.4));
r('pozione', 3, 2, 0.5, (c) => { const s = insieme(0.75, [modi(0.12, [[900, 0.02, 1], [2100, 0.012, 0.5]], c), 0.8]); for (let i = 0; i < 4; i++) { const f = c.tra(260, 380) + i * 45; metti(s, tonfo(0.09, f * 0.7, f * 1.5, 0.03, 0.02), 0.13 + i * 0.12, 0.9); metti(s, soffio(0.07, c, f * 3, 2, [[0, 0], [0.02, 1], [0.07, 0]]), 0.13 + i * 0.12, 0.4); } return s; });
r('stordito', 1, 2, 0.45, (c) => coda(insieme(0.7, [modi(0.7, serie(520, 'campana', 0.15, 0.7), c), 0.4], [tonfo(0.3, 150, 60, 0.07), 0.8]), 0.3, 0.3));

// ------------------------------------------------------------ Guerriero: ogni abilità ha il suo gesto
r('ab_colpo_spaccaguardia', 2, 1, 0.8, (c) => insieme(0.75, [aria(c, 0.26, 1200, 0.9, 0.2), 0.7], [carne(c, 1.5), 0.9, 0.18], [metallo(c, 640, 0.13, 0.7), 0.7, 0.18], [sassi(c, 0.35, 9, 900, 2400), 0.5, 0.2]));
r('ab_ruota_tempesta', 2, 1, 0.8, (c) => { const s = insieme(1.35, [soffio(1.2, c, (t) => 600 + 450 * Math.sin(t * P2 * 2.6), 0.8, [[0, 0], [0.5, 0.8], [0.95, 1], [1.2, 0]]), 0.6]); for (let i = 0; i < 3; i++) metti(s, aria(c, 0.34, 1100 + i * 260, 0.9, 0.22), i * 0.3, 0.7 + i * 0.15); return metti(s, tonfo(0.4, 110, 42, 0.12), 0.9, 0.8); });
r('ab_carica_leone', 2, 1, 0.85, (c) => insieme(1.0, [gola(0.6, c, { f: (t) => 92 + 50 * Math.sin(Math.min(1, t / 0.35) * Math.PI), formanti: [[430, 3, 1], [1050, 4, 0.7], [2300, 4, 0.25]], rauco: 0.8, soffio: 0.5, punti: [[0, 0], [0.12, 1], [0.6, 0]] }), 0.8], [soffio(0.5, c, (t) => 300 + 2600 * t, 0.9, [[0, 0], [0.4, 1], [0.5, 0]]), 0.9], [carne(c, 1.8), 1, 0.4], [boato(c, 0.55, 0.13), 0.7, 0.4]));
r('ab_fendente_sole', 2, 1, 0.9, (c) => coda(insieme(1.5, [luce(c, 0.7, [LA4, RE5, FAd5], [[0, 0], [0.42, 1], [0.7, 0]]), 0.28], [aria(c, 0.32, 1500, 0.8, 0.25), 0.8, 0.2], [boato(c, 1, 0.25, 110), 1, 0.42], [metallo(c, 880, 0.22, 0.6), 0.4, 0.42], [fiamma(c, 0.9, [[0, 1], [0.9, 0]]), 0.6, 0.44], [sassi(c, 0.7, 12, 700, 2200), 0.5, 0.47]), 0.9, 0.4), { portata: 60 });
r('ab_furia_guerriera', 2, 1, 0.8, (c) => coda(insieme(1.2, [gola(0.85, c, { f: (t) => 118 + 42 * Math.sin(Math.min(1, t / 0.6) * Math.PI * 0.8), formanti: [[560, 3.5, 1], [1150, 4, 0.8], [2500, 4, 0.35]], rauco: 0.65, soffio: 0.4, punti: [[0, 0], [0.1, 1], [0.55, 0.8], [0.85, 0]] }), 0.9], [tonfo(0.4, 95, 48, 0.12), 0.9], [tonfo(0.4, 95, 48, 0.12), 0.9, 0.28], [fiamma(c, 0.9, [[0, 0], [0.3, 1], [0.9, 0]]), 0.45, 0.2]), 0.5, 0.35));
r('ab_lama_ardente', 2, 1, 0.75, (c) => coda(insieme(1.3, [modi(1.2, serie(980, 'lama', 0.28, 0.72), c), 0.3], [soffio(0.4, c, (t) => 1400 + 9000 * t, 1.5, [[0, 0], [0.3, 1], [0.4, 0]]), 0.5], [fiamma(c, 1.1, [[0, 0], [0.12, 1], [1.1, 0]]), 1, 0.25], [tonfo(0.3, 120, 60, 0.09), 0.6, 0.27]), 0.4, 0.3));
r('ab_urlo_guerra', 2, 1, 0.9, (c) => coda(insieme(1.2, [gola(1.0, c, { f: (t) => 105 + 75 * Math.sin(Math.min(1, t / 0.7) * Math.PI * 0.75), formanti: [[620, 3, 1], [1080, 3.5, 0.9], [2600, 4, 0.4]], rauco: 0.5, soffio: 0.35, punti: [[0, 0], [0.07, 1], [0.7, 0.85], [1, 0]] }), 1], [boato(c, 0.8, 0.2, 80), 0.7, 0.05], [soffio(0.7, c, (t) => 1800 - 2000 * t, 0.7, [[0, 0], [0.08, 1], [0.7, 0]]), 0.5, 0.05]), 0.9, 0.5), { portata: 60 });
r('ab_pestone_sismico', 2, 1, 0.92, (c) => coda(insieme(1.3, [boato(c, 1.2, 0.3, 105), 1.2], [soffio(0.03, c, 2600, 0.7, [[0, 1], [0.03, 0]]), 0.7], [modi(0.5, serie(190, 'pietra', 0.07), c), 0.6], [sassi(c, 1, 24, 500, 2100), 0.8, 0.05]), 0.5, 0.3), { portata: 60 });
r('ab_affondo_ruggente', 2, 1, 0.82, (c) => insieme(0.95, [aria(c, 0.24, 1400, 0.9, 0.2), 0.8], [carne(c, 1.3), 0.9, 0.17], [gola(0.45, c, { f: (t) => 98 + 60 * t, formanti: [[480, 3, 1], [1200, 4, 0.6]], rauco: 0.85, soffio: 0.45, punti: [[0, 0], [0.06, 1], [0.45, 0]] }), 0.55, 0.2], [aria(c, 0.26, 1150, 1, 0.2), 0.8, 0.33], [carne(c, 1.7), 1, 0.52], [metallo(c, 700, 0.08, 0.5), 0.4, 0.52]));
r('ab_pelle_bronzo', 2, 1, 0.75, (c) => coda(insieme(1.5, [modi(1.4, serie(146, 'campana', 0.42, 0.8), c), 0.55], [modi(1, serie(392, 'barra', 0.2), c), 0.3, 0.07], [tonfo(0.3, 130, 70, 0.08), 0.7], [soffio(0.5, c, (t) => 3200 - 4000 * t, 1, [[0, 0], [0.05, 1], [0.5, 0]]), 0.25]), 0.7, 0.35));
r('ab_spirito_indomito', 2, 1, 0.7, (c) => coda(insieme(1.5, [luce(c, 1.4, [RE4, LA4, RE5], [[0, 0], [0.35, 1], [1.4, 0]]), 0.4], [tonfo(0.35, 82, 46, 0.09), 0.9, 0.1], [tonfo(0.35, 82, 46, 0.09), 0.7, 0.36], [soffio(1.1, c, (t) => 700 + 700 * t, 1, [[0, 0], [0.4, 1], [1.1, 0]]), 0.45]), 0.7, 0.4));

// ------------------------------------------------------------ altre classi: famiglie per elemento e per tipo
const elementi: Record<string, (c: Caso, sec: number) => Suono> = {
  lama: (c, sec) => { const s = vuoto(sec); for (let i = 0; i < 4; i++) metti(s, aria(c, 0.13, c.tra(2300, 3400), 0.25, 0.25), i * 0.075, 0.8); return s; },
  ombra: (c, sec) => insieme(sec, [soffio(sec, c, (t) => 900 - 500 * (t / sec) + 160 * Math.sin(t * 41), 2.2, [[0, 0], [sec * 0.3, 1], [sec, 0]]), 1], [archi(SI3 / 2, Math.max(1, sec), c, 4), 0.5], [soffio(sec, c, 5200, 1.2, [[0, 0], [sec * 0.5, 1], [sec, 0]]), 0.15]),
  fulmine: (c, sec) => { const s = insieme(sec, [soffio(0.03, c, 5200, 0.6, [[0, 1], [0.03, 0]]), 1], [boato(c, sec, 0.16, 120), 0.8, 0.015]); for (let i = 0; i < 22; i++) metti(s, soffio(0.02, c, c.tra(1800, 7500), 1.2, [[0, 1], [0.02, 0]]), sec * 0.7 * c.numero() ** 2, c.tra(0.2, 0.9)); return s; },
  vento: (c, sec) => insieme(sec, [soffio(sec, c, (t) => 500 + 1700 * Math.sin((Math.PI * t) / sec) ** 2, 1.5, [[0, 0], [sec * 0.4, 1], [sec, 0]]), 1.2], [soffio(sec, c, 260, 1, [[0, 0], [sec * 0.4, 1], [sec, 0]]), 0.6]),
  fuoco: (c, sec) => insieme(sec, [fiamma(c, sec, [[0, 0], [0.05, 1], [sec, 0]]), 1.2], [boato(c, sec, 0.14, 90), 0.7]),
  luce: (c, sec) => insieme(sec, [campanelle(c, sec, [SI4, FAd5, SI5, RE6], 0.05, 0.28), 0.5], [soffio(sec, c, (t) => 1600 + 2600 * (t / sec), 1.2, [[0, 0], [sec * 0.25, 1], [sec, 0]]), 0.45], [luce(c, sec, [SI3, FAd4], [[0, 0], [0.1, 1], [sec, 0]]), 0.25]),
  spirito: (c, sec) => insieme(sec, [gola(sec, c, { f: (t) => 210 + 25 * Math.sin(t * 9), formanti: [[380, 7, 1], [860, 8, 0.6], [2400, 8, 0.2]], rauco: 0.1, soffio: 1.1, punti: [[0, 0], [sec * 0.35, 1], [sec, 0]] }), 1], [modi(sec, serie(330, 'campana', 0.2, 0.7), c), 0.22]),
};
for (const [nome, el] of Object.entries(elementi)) {
  r(`ab_${nome}_attacco`, 3, 1, 0.75, (c) => coda(insieme(0.85, [el(c, 0.6), 0.9], [carne(c, 1.2), 0.55, 0.14]), 0.35, 0.3));
  r(`ab_${nome}_area`, 2, 1, 0.82, (c) => coda(insieme(1.35, [el(c, 1.0), 1], [el(c, 0.7), 0.5, 0.16], [boato(c, 0.9, 0.2, 90), 0.6, 0.12]), 0.6, 0.35), { portata: 55 });
  r(`ab_${nome}_potenzia`, 2, 1, 0.65, (c) => coda(insieme(1.3, [modula(el(c, 1.1), (t) => Math.min(1, t * 2.5)), 0.7], [luce(c, 1.2, [SI3, FAd4, SI4], [[0, 0], [0.4, 1], [1.2, 0]]), 0.3], [tonfo(0.3, 100, 55, 0.09), 0.5, 0.3]), 0.6, 0.4));
}

// ------------------------------------------------------------ bestie
const lupoF: [number, number, number][] = [[520, 3, 1], [1250, 4, 0.7], [2700, 4, 0.3]];
r('lupo_ringhio', 4, 2, 0.6, (c) => gola(c.tra(0.6, 0.9), c, { f: (t) => 78 + 10 * Math.sin(t * 21) + 14 * t, formanti: lupoF, rauco: 0.95, soffio: 0.45, punti: [[0, 0], [0.12, 1], [0.45, 0.8], [0.8, 0]] }));
r('lupo_morso', 4, 2, 0.65, (c) => insieme(0.5, [gola(0.32, c, { f: (t) => 130 + 170 * Math.exp(-(((t - 0.09) / 0.06) ** 2)), formanti: [[650, 3, 1], [1500, 4, 0.8], [3000, 4, 0.3]], rauco: 0.7, soffio: 0.4, punti: [[0, 0], [0.05, 1], [0.32, 0]] }), 1], [modi(0.06, serie(1500, 'osso', 0.008), c), 0.35, 0.17]));
r('lupo_guaito', 4, 2, 0.55, (c) => { const alt = c.tra(0.9, 1.15); return gola(0.34, c, { f: (t) => alt * (420 + 520 * Math.sin(Math.min(1, t / 0.26) * Math.PI)), formanti: [[900, 2.5, 1], [1900, 4, 0.7], [3300, 4, 0.3]], rauco: 0.16, soffio: 0.12, punti: [[0, 0], [0.03, 1], [0.18, 0.7], [0.34, 0]] }); });
r('lupo_ululato', 3, 2, 0.6, (c) => { const alt = c.tra(0.88, 1.1); return coda(gola(2.6, c, { f: (t) => alt * (290 + 190 * Math.min(1, t / 0.5) ** 0.6 - 25 * Math.max(0, t - 1.2) - (t > 2 ? 230 * (t - 2) : 0) + 5 * Math.sin(t * 31)), formanti: [[480, 2.2, 1], [980, 5, 0.4], [2100, 6, 0.1]], rauco: 0.05, soffio: 0.07, punti: [[0, 0], [0.35, 0.8], [1.1, 1], [2.6, 0]] }), 1.4, 0.55); }, { portata: 120, eco: 0.6 });
r('lupo_morte', 2, 2, 0.6, (c) => insieme(1.1, [gola(0.85, c, { f: (t) => 520 * Math.exp(-t * 1.9) + 80 + 40 * Math.sin(t * 40), formanti: lupoF, rauco: 0.35, soffio: 0.35, punti: [[0, 0], [0.05, 1], [0.85, 0]] }), 1], [tonfo(0.25, 100, 48, 0.07), 0.8, 0.7], [soffio(0.2, c, 800, 0.8, [[0, 1], [0.2, 0]]), 0.4, 0.7]));
r('cinghiale_verso', 4, 2, 0.6, (c) => { const s = vuoto(0.8); for (let i = 0; i < 3; i++) metti(s, gola(0.2, c, { f: (t) => 62 + 50 * Math.sin((t / 0.2) * Math.PI) * c.tra(0.98, 1.02), formanti: [[330, 3, 1], [820, 4, 0.8], [1900, 3, 0.35]], rauco: 0.9, soffio: 0.8, punti: [[0, 0], [0.04, 1], [0.2, 0]] }), i * c.tra(0.2, 0.25), 1 - i * 0.15); return s; });
r('cinghiale_dolore', 3, 2, 0.55, (c) => gola(0.5, c, { f: (t) => 330 + 420 * Math.sin(Math.min(1, t / 0.4) * Math.PI) * c.tra(0.99, 1.01), formanti: [[1000, 2, 1], [2200, 3, 0.8], [3600, 4, 0.4]], rauco: 0.4, soffio: 0.3, punti: [[0, 0], [0.04, 1], [0.5, 0]] }));
r('cinghiale_morte', 2, 2, 0.6, (c) => insieme(1.2, [gola(0.8, c, { f: (t) => 90 + 560 * Math.exp(-t * 3), formanti: [[700, 2, 1], [1800, 3, 0.7]], rauco: 0.6, soffio: 0.4, punti: [[0, 0], [0.05, 1], [0.8, 0]] }), 1], [tonfo(0.35, 90, 42, 0.1), 1.2, 0.72]));
r('orso_verso', 3, 2, 0.75, (c) => coda(gola(1.3, c, { f: (t) => 52 + 34 * Math.sin(Math.min(1, t / 1.1) * Math.PI) + 4 * Math.sin(t * 26), formanti: [[290, 2.5, 1], [640, 3, 0.9], [1500, 3, 0.4], [2700, 3, 0.15]], rauco: 0.85, soffio: 0.7, punti: [[0, 0], [0.25, 1], [0.8, 0.9], [1.3, 0]] }), 0.5, 0.25), { portata: 70 });
r('orso_dolore', 3, 2, 0.65, (c) => gola(0.55, c, { f: (t) => 70 + 70 * Math.sin(Math.min(1, t / 0.45) * Math.PI), formanti: [[380, 2.5, 1], [900, 3, 0.8], [1900, 3, 0.3]], rauco: 0.8, soffio: 0.5, punti: [[0, 0], [0.05, 1], [0.55, 0]] }));
r('orso_morte', 2, 2, 0.75, (c) => insieme(1.9, [gola(1.3, c, { f: (t) => 92 * Math.exp(-t * 0.6), formanti: [[300, 2.5, 1], [700, 3, 0.8], [1500, 3, 0.3]], rauco: 0.8, soffio: 0.8, punti: [[0, 0], [0.12, 1], [1.3, 0]] }), 1], [boato(c, 0.7, 0.16, 85), 1.1, 1.05]));
r('ossa_verso', 4, 2, 0.55, (c) => { const s = vuoto(0.8); for (let i = 0; i < 11; i++) metti(s, modi(0.1, serie(c.tra(480, 1500), 'osso', c.tra(0.008, 0.022)), c), c.numero() * 0.6, c.tra(0.3, 1)); return metti(s, gola(0.7, c, { f: () => 70, formanti: [[600, 5, 0.6], [1700, 5, 0.5]], rauco: 0.6, soffio: 2, punti: [[0, 0], [0.3, 1], [0.7, 0]] }), 0, 0.5); });
r('ossa_morte', 3, 2, 0.7, (c) => { const s = insieme(1.4, [tonfo(0.2, 120, 60, 0.05), 0.6, 0.1]); for (let i = 0; i < 26; i++) metti(s, modi(0.14, serie(c.tra(380, 1700), 'osso', c.tra(0.01, 0.03)), c), 1.1 * c.numero() ** 1.4, c.tra(0.2, 1)); return s; });
r('bestia_verso', 4, 2, 0.5, (c) => gola(0.4, c, { f: (t) => 260 + 260 * Math.sin(Math.min(1, t / 0.33) * Math.PI), formanti: [[950, 3, 1], [2100, 4, 0.8], [3400, 4, 0.3]], rauco: 0.5, soffio: 0.4, punti: [[0, 0], [0.05, 1], [0.4, 0]] }));
r('bestia_dolore', 4, 2, 0.5, (c) => gola(0.26, c, { f: (t) => 620 + 420 * Math.sin((t / 0.26) * Math.PI), formanti: [[1200, 2.5, 1], [2500, 4, 0.6]], rauco: 0.2, soffio: 0.2, punti: [[0, 0], [0.03, 1], [0.26, 0]] }));
r('bestia_morte', 3, 2, 0.55, (c) => insieme(0.9, [gola(0.6, c, { f: (t) => 150 + 620 * Math.exp(-t * 3.4), formanti: [[1000, 2.5, 1], [2300, 4, 0.6]], rauco: 0.35, soffio: 0.35, punti: [[0, 0], [0.04, 1], [0.6, 0]] }), 1], [tonfo(0.2, 110, 60, 0.05), 0.7, 0.55]));
r('uomo_sforzo', 4, 2, 0.5, (c) => gola(0.3, c, { f: (t) => 128 * c.tra(0.99, 1.01) + 45 * Math.exp(-t / 0.08), formanti: [[610, 4, 1], [1100, 5, 0.7], [2500, 5, 0.25]], rauco: 0.35, soffio: 0.5, punti: [[0, 0], [0.03, 1], [0.3, 0]] }));
r('uomo_dolore', 4, 2, 0.5, (c) => { const a = c.tra(0.85, 1.15); return gola(0.36, c, { f: (t) => a * (170 + 70 * Math.sin((t / 0.36) * Math.PI)), formanti: [[720, 4, 1], [1200, 5, 0.8], [2600, 5, 0.3]], rauco: 0.4, soffio: 0.35, punti: [[0, 0], [0.025, 1], [0.36, 0]] }); });
r('uomo_morte', 3, 2, 0.55, (c) => insieme(1.1, [gola(0.75, c, { f: (t) => 185 * Math.exp(-t * 0.9), formanti: [[640, 4, 1], [1050, 5, 0.7], [2500, 5, 0.2]], rauco: 0.5, soffio: 0.7, punti: [[0, 0], [0.05, 1], [0.75, 0]] }), 1], [tonfo(0.3, 100, 45, 0.08), 0.9, 0.68], [metallo(c, 900, 0.05, 0.3), 0.3, 0.7]));

// ------------------------------------------------------------ Pietra Mistica
r('pietra_annuncio', 1, 1, 0.8, (c) => coda(insieme(2, [boato(c, 1.6, 0.5, 60), 0.9], [modi(2, serie(98, 'campana', 0.6, 0.8), c), 0.5], [soffio(1.8, c, (t) => 2600 - 900 * t, 5, [[0, 0], [0.8, 1], [1.8, 0]]), 0.3]), 1.5, 0.5), { portata: 300 });
r('pietra_cade', 1, 1, 0.95, (c) => { // tre secondi che crescono: sibilo che scende, fuoco, vibrazione
  const su = (t: number) => (t / 3) ** 2.4;
  const s = insieme(3, [modula(filtro(rumore(3, c), 'banda', (t) => 3400 * Math.exp(-t * 0.62), 3.2), su), 1.3], [modula(filtro(rumore(3, c), 'banda', (t) => 1500 * Math.exp(-t * 0.5), 6), (t) => su(t) * (0.8 + 0.2 * Math.sin(t * 47))), 1],
    [modula(filtro(rumore(3, c), 'basso', (t) => 90 + 150 * t, 0.9), (t) => su(t) * (0.75 + 0.25 * Math.sin(t * P2 * (7 + t * 4)))), 3.2], [modula(fiamma(c, 3, [[0, 1], [3, 1]]), su), 0.9]);
  return satura(modula(s, (t) => (t > 2.96 ? Math.max(0, (3 - t) / 0.04) : 1)), 1.3);
}, { portata: 300 });
r('pietra_impatto', 1, 1, 1, (c) => coda(satura(insieme(2.6, [boato(c, 2.4, 0.6, 88), 1.5], [soffio(0.06, c, 2400, 0.5, [[0, 1], [0.06, 0]]), 1.3], [tonfo(2, 60, 31, 0.55, 0.15), 1.2], [modi(1, serie(150, 'pietra', 0.16), c), 0.9], [soffio(1.4, c, (t) => 1500 * Math.exp(-t * 2) + 200, 0.6, [[0, 1], [1.4, 0]]), 1], [sassi(c, 2.4, 60, 350, 2300), 1.1, 0.12]), 1.6), 2.6, 0.55, 0.5), { portata: 300 });
// il sigillo della Cripta: i segni si accendono, la lastra si stacca, tre secondi di pietra che striscia e il tonfo in fondo. Gli istanti sono quelli di creaSigilli (mondo/cripta.ts)
// le cose che si fanno stando fermi (effetti/canti.ts): un tocco per battito, non un suono lungo, così se si interrompono tace anche il suono
r('canto_luce', 1, 1, 0.42, (c) => coda(insieme(1.5, [campanelle(c, 1.1, [RE5, LA5], 0.09, 0.5), 0.5], [luce(c, 1.4, [RE4, LA4, RE5], [[0, 0], [0.45, 1], [1.4, 0]]), 0.32], [soffio(1.2, c, (t) => 700 + 2200 * t, 1.1, [[0, 0], [0.8, 1], [1.2, 0]]), 0.3]), 0.9, 0.5));
r('canto_luce_via', 1, 1, 0.75, (c) => coda(insieme(1.6, [soffio(0.9, c, (t) => 600 + 6000 * t * t, 1, [[0, 0.2], [0.35, 1], [0.9, 0]]), 1], [luce(c, 1.5, [RE4, LA4, RE5, FAd5], [[0, 0.3], [0.1, 1], [1.5, 0]]), 0.5], [campanelle(c, 1.2, [RE5, FAd5, LA5, RE6], 0.055, 0.6), 0.55, 0.05], [tonfo(0.6, 110, 48, 0.16), 0.7]), 1.3, 0.55));
r('canto_cuore', 1, 1, 0.55, (c) => coda(insieme(1.4, [tonfo(0.28, 92, 52, 0.07), 1], [tonfo(0.26, 84, 48, 0.07), 0.6, 0.19], [luce(c, 1.3, [RE4, FAd4, LA4], [[0, 0], [0.2, 1], [1.3, 0]]), 0.45], [soffio(0.8, c, (t) => 500 + 900 * t, 1, [[0, 0], [0.25, 1], [0.8, 0]]), 0.3]), 0.8, 0.45));
r('canto_corno', 1, 1, 0.75, (c) => coda(satura(insieme(2.2, [archi(RE3, 2, c, 7), 0.8], [archi(RE3 / 2, 2, c, 5), 0.6], [luce(c, 1.9, [RE3, RE3 * 1.5, RE4], [[0, 0], [0.12, 1], [1.2, 0.8], [1.9, 0]]), 0.7], [soffio(0.3, c, 900, 0.9, [[0, 0], [0.05, 1], [0.3, 0]]), 0.4]), 1.6), 1.6, 0.55), { portata: 60 });
r('canto_corno_via', 1, 1, 0.85, (c) => coda(satura(insieme(2.6, [luce(c, 2.4, [RE3, LA4 / 2, RE4, LA4], [[0, 0.2], [0.08, 1], [1.4, 0.7], [2.4, 0]]), 0.8], [archi(RE3, 2.4, c, 7), 0.7], [metallo(c, 330, 0.5, 0.5), 0.5], [tonfo(0.8, 95, 40, 0.22), 1], [soffio(1, c, (t) => 500 + 2500 * t, 1, [[0, 0.5], [0.2, 1], [1, 0]]), 0.5]), 1.5), 1.9, 0.55), { portata: 60 });
r('sigillo_apre', 1, 1, 0.9, (c) => coda(satura(insieme(3.9, [luce(c, 1.6, [RE4, LA4, RE5], [[0, 0], [0.4, 1], [1.6, 0]]), 0.45], [boato(c, 1, 0.3, 95), 1.1, 0.7], [soffio(2.7, c, (t) => 260 + 90 * Math.sin(t * 23) + 60 * Math.sin(t * 57), 0.9, [[0, 0], [0.2, 1], [2.4, 0.8], [2.7, 0]]), 1.1, 0.75], [soffio(2.6, c, (t) => 1500 + 500 * Math.sin(t * 31), 0.8, [[0, 0], [0.15, 0.8], [2.3, 0.5], [2.6, 0]]), 0.35, 0.78], [sassi(c, 2.4, 40, 420, 2400), 0.7, 0.8], [tonfo(0.8, 95, 40, 0.24), 1.2, 3.2], [modi(0.6, serie(170, 'pietra', 0.12), c), 0.8, 3.2]), 1.4), 1.4, 0.5), { portata: 70 });
// ------------------------------------------------------------ fuochi d'artificio del Borgo: il razzo che soffia e fischia salendo, il botto che arriva sordo dall'alto, il crepitio
r('fuochi_sale', 3, 3, 0.42, (c) => { const s = c.tra(0.9, 1.1); return insieme(1.3, [soffio(1.2, c, (t) => 1500 + 1500 * t, 1.1, [[0, 0], [0.05, 1], [0.7, 0.45], [1.2, 0]]), 1], [crea(1.15, (t) => Math.sin(P2 * (780 * s * t + 420 * s * t * t) + 1.6 * Math.sin(P2 * 31 * t)) * Math.min(1, t / 0.1) * Math.max(0, 1 - t / 1.12) ** 0.7), 0.10], [sassi(c, 0.9, 22, 2200, 5200), 0.28]); }, { portata: 90, eco: 0.25 });
r('fuochi_botto', 3, 2, 0.9, (c) => coda(insieme(2.2, [boato(c, 1.7, 0.34, 92), 1.2], [soffio(0.05, c, 1700, 0.6, [[0, 1], [0.05, 0]]), 0.85], [tonfo(1.1, 74, 34, 0.3, 0.1), 0.9], [soffio(1.3, c, (t) => 720 - 380 * t, 0.7, [[0, 0], [0.03, 1], [0.3, 0.35], [1.3, 0]]), 0.6]), 1.6, 0.45), { portata: 160, eco: 0.5 });
r('fuochi_crepita', 3, 4, 0.4, (c) => { const s = vuoto(1.9); for (let i = 0; i < 70; i++) metti(s, soffio(0.014, c, c.tra(2600, 7200), 1.4, [[0, 1], [0.014, 0]]), 1.7 * c.numero() ** 1.3, c.tra(0.25, 1)); return coda(s, 0.5, 0.35); }, { portata: 90, eco: 0.3 });
// ------------------------------------------------------------ Cripta e Tre Torri: scudo, forziere, corno, torri, fiaccola, furia di un capo
/** corno d'osso: la nota parte un filo sotto e sale, le armoniche si aprono con il fiato */
const corno = (c: Caso, f: number, sec: number, su = 0.12): Suono => { const g = Array.from({ length: 14 }, () => c.tra(0, 6)); return inviluppo(insieme(sec, [crea(sec, (t) => { const w = P2 * f * (t - 0.012 * Math.exp(-t / 0.06)) + 0.035 * Math.sin(P2 * 4.6 * t) * Math.min(1, t / 0.6), forza = Math.min(1, t / (su * 1.6)) * (0.82 + 0.18 * Math.sin(P2 * 2.3 * t)); let s = 0; for (let k = 1; k <= 14; k++) s += Math.sin(w * k + g[k - 1]! * 0.05) * k ** -0.75 * Math.exp(-k * (0.62 - 0.42 * forza)); return s; }), 1], [soffio(sec, c, f * 5.5, 1.2, [[0, 0], [0.03, 1], [0.2, 0.25], [sec, 0.12]]), 0.12]), [[0, 0], [su, 1], [sec * 0.72, 0.9], [sec, 0]]); };
r('scudo_runico', 1, 1, 0.75, (c) => coda(insieme(1.6, [tonfo(0.9, 118, 72, 0.24), 0.9], [modi(1.5, serie(294, 'campana', 0.5, 0.75), c), 0.6, 0.02], [luce(c, 1.4, [RE4, LA4, RE5], [[0, 0], [0.2, 1], [1.4, 0]]), 0.5], [soffio(0.8, c, (t) => 500 + 1600 * t, 1, [[0, 0], [0.12, 1], [0.8, 0]]), 0.5]), 1.1, 0.4), { portata: 50 });
r('scudo_rotto', 2, 1, 0.9, (c) => coda(satura(insieme(1.6, [boato(c, 0.8, 0.2, 105), 0.9], [modi(0.7, serie(410 * c.tra(0.94, 1.06), 'pietra', 0.09), c), 0.9], [metallo(c, 520, 0.22, 0.6), 0.7], [sassi(c, 1.3, 34, 900, 5200), 0.9, 0.05], [luce(c, 1, [RE5, LA4, RE4], [[0, 1], [0.5, 0.3], [1, 0]]), 0.3]), 1.4), 0.8, 0.35), { portata: 55 });
r('forziere_apre', 1, 1, 0.8, (c) => coda(insieme(3.2, [metallo(c, 640, 0.09, 0.7), 0.9], [tonfo(0.16, 180, 90, 0.04), 0.8, 0.12], [modula(soffio(1, c, (t) => 330 + 120 * t + 40 * Math.sin(t * 61), 9, [[0, 0], [0.1, 1], [0.85, 0.8], [1, 0]]), (t) => 0.55 + 0.45 * Math.sin(t * 74)), 1.6, 0.3], [luce(c, 1.8, [RE4, LA4, RE5, FAd5], [[0, 0], [0.5, 1], [1.8, 0]]), 0.6, 1.1], [campanelle(c, 1.6, [LA4, RE5, FAd5, LA5], 0.1, 0.6), 0.5, 1.25]), 1.2, 0.35), { portata: 40 });
r('corno_guerra', 1, 1, 0.95, (c) => coda(satura(insieme(3.6, [corno(c, RE3 / 2, 3.4, 0.2), 1], [corno(c, RE3, 3.2, 0.26), 0.55, 0.05], [corno(c, RE3 * 1.5 / 2, 2.2, 0.3), 0.4, 1.2]), 1.5), 2, 0.5), { portata: 260 });
r('torre_presa', 1, 1, 0.85, (c) => coda(insieme(2.4, [boato(c, 0.8, 0.22, 90), 0.9], [corno(c, RE3, 0.55, 0.05), 0.7, 0.05], [corno(c, LA4 / 2, 1.5, 0.06), 0.9, 0.5], [modi(1.6, serie(RE4, 'campana', 0.5, 0.7), c), 0.4, 0.5]), 1.2, 0.4), { portata: 160 });
r('torre_persa', 1, 1, 0.8, (c) => coda(insieme(2.4, [boato(c, 1, 0.3, 70), 1], [corno(c, LA4 / 2, 0.55, 0.06), 0.7, 0.05], [corno(c, RE3 * 1.06, 1.6, 0.09), 0.9, 0.5]), 1.3, 0.4), { portata: 160 });
r('fiaccola', 2, 2, 0.6, (c) => insieme(1.2, [soffio(0.5, c, (t) => 500 + 1700 * Math.exp(-(((t - 0.16) / 0.1) ** 2)), 0.8, [[0, 0], [0.14, 1], [0.5, 0]]), 1], [fiamma(c, 1.1, [[0, 0], [0.12, 1], [1.1, 0]]), 0.9, 0.08], [tonfo(0.25, 120, 60, 0.07), 0.6, 0.06]), { portata: 35 });
r('furia_capo', 1, 1, 0.95, (c) => coda(satura(insieme(2, [gola(1.5, c, { f: (t) => 74 + 40 * Math.sin(Math.min(1, t / 1.4) * Math.PI), formanti: [[420, 3, 1], [900, 4, 0.7], [2100, 4, 0.35]], rauco: 0.8, soffio: 0.6, punti: [[0, 0], [0.16, 1], [1.1, 0.9], [1.5, 0]] }), 1], [boato(c, 1.6, 0.5, 60), 1, 0.12], [soffio(1.2, c, (t) => 300 + 900 * t, 0.9, [[0, 0], [0.4, 1], [1.2, 0]]), 0.5]), 1.8), 1.6, 0.45), { portata: 80 });
r('pietra_canto', 1, 2, 0.4, (c) => { const s = vuoto(7); for (const [f, v] of [[SI3 / 2, 0.8], [SI3, 0.55], [FAd4, 0.42], [SI4 * 1.003, 0.2], [RE5, 0.1]] as const) { const g = c.tra(0, 6), l = c.tra(0.12, 0.31); metti(s, crea(7, (t) => { const w = P2 * f * t + 0.8 * Math.sin(P2 * l * t + g); return (Math.sin(w) + 0.25 * Math.sin(2.01 * w) + 0.1 * Math.sin(3.98 * w)) * (0.6 + 0.4 * Math.sin(P2 * l * 1.6 * t + g)); }), 0, v); } metti(s, modula(filtro(rumore(7, c), 'banda', (t) => 1250 + 300 * Math.sin(t * 1.3), 9), (t) => 0.6 + 0.4 * Math.sin(t * 2.1)), 0, 0.7); return s; }, { anello: 1.2, portata: 40 });
r('pietra_ondata', 2, 1, 0.8, (c) => coda(insieme(1.6, [archi(SI3 / 2, 1.5, c, 8), 0.9], [archi(FAd4 / 2, 1.4, c, 8), 0.7, 0.08], [boato(c, 1.2, 0.3, 75), 1], [soffio(1.1, c, (t) => 400 + 1400 * t, 1.3, [[0, 0], [0.8, 1], [1.1, 0]]), 0.6]), 1, 0.45), { portata: 90 });
r('pietra_crepa', 5, 2, 0.65, (c) => insieme(0.7, [soffio(0.02, c, 3400, 0.7, [[0, 1], [0.02, 0]]), 1], [modi(0.4, serie(230 * c.tra(0.85, 1.2), 'pietra', 0.06), c), 0.8], [sassi(c, 0.6, 16, 700, 3200), 0.9, 0.02]), { portata: 60 });
r('pietra_rotta', 1, 1, 1, (c) => coda(satura(insieme(2.6, [boato(c, 1.8, 0.4, 100), 1.3], [soffio(0.08, c, 3600, 0.5, [[0, 1], [0.08, 0]]), 1.2], [modi(1.3, serie(210, 'pietra', 0.2), c), 0.8], [sassi(c, 2, 75, 500, 3600), 1.2, 0.03], [campanelle(c, 2.1, [SI4, RE5, FAd5, SI5, RE6], 0.075, 0.55), 0.55, 0.3], [luce(c, 2, [SI3, RE4, FAd4], [[0, 0], [0.4, 1], [2, 0]]), 0.3, 0.25]), 1.3), 2.2, 0.5), { portata: 200 });

// ------------------------------------------------------------ premi e Fabbro. Parenti del tema: La Re Mi Si La
r('livello', 1, 1, 0.85, (c) => { const s = vuoto(3); ([[LA4, 0], [RE5, 0.2], [MI5, 0.32], [SI5, 0.46]] as const).forEach(([f, t]) => { metti(s, corda(f, 2.2, c, { luce: 0.75, tenuta: 0.998 }), t, 0.8); metti(s, corda(f / 2, 2.2, c, { luce: 0.5, tenuta: 0.998 }), t, 0.6); }); metti(s, flauto(RE5, 1.7, c), 0.62, 0.22); metti(s, flauto(LA5, 1.7, c), 0.62, 0.16); metti(s, modi(2.2, serie(RE4, 'campana', 0.6, 0.75), c), 0.6, 0.35); metti(s, tonfo(0.6, 110, 52, 0.18), 0.6, 0.8); return coda(s, 1.4, 0.45); }, { portata: 40 });
r('esperienza', 4, 4, 0.16, (c) => campanelle(c, 0.45, [c.scegli([RE6, SI5, LA5]), c.scegli([RE6 * 1.122, RE6 * 1.26])], 0.05, 0.12));
r('raccolta', 4, 2, 0.45, (c) => insieme(0.35, [soffio(0.16, c, 1500, 0.8, [[0, 0], [0.03, 1], [0.16, 0]]), 0.8], [modi(0.2, serie(300 * c.tra(0.9, 1.1), 'legno', 0.03), c), 0.6, 0.1], [tonfo(0.1, 160, 90, 0.03), 0.6, 0.1]));
r('aurei', 5, 2, 0.45, (c) => { const s = vuoto(0.7), n = c.intero(4, 6); for (let i = 0; i < n; i++) { const f = c.tra(2350, 3300); metti(s, modi(0.4, [[f, 0.06, 0.6], [f * 1.52, 0.045, 0.45], [f * 2.33, 0.025, 0.3], [f * 0.53, 0.02, 0.25]], c), i * c.tra(0.03, 0.07), c.tra(0.5, 1)); metti(s, soffio(0.006, c, 7000, 0.8, [[0, 1], [0.006, 0]]), i * 0.05, 0.3); } return s; });
r('bottino_comune', 3, 3, 0.35, (c) => insieme(0.25, [modi(0.2, serie(420 * c.tra(0.9, 1.1), 'legno', 0.03), c), 0.8], [soffio(0.08, c, 1700, 0.8, [[0, 1], [0.08, 0]]), 0.4]));
r('bottino_fine', 2, 2, 0.45, (c) => coda(campanelle(c, 0.8, [FAd5, SI5], 0.07, 0.25), 0.4, 0.3));
r('bottino_raro', 1, 1, 0.65, (c) => coda(insieme(1.6, [campanelle(c, 1.5, [SI4, FAd5, SI5, RE6], 0.09, 0.45), 0.7], [luce(c, 1.4, [SI3, FAd4], [[0, 0], [0.3, 1], [1.4, 0]]), 0.3]), 1, 0.45));
r('bottino_leggendario', 1, 1, 0.85, (c) => { const s = vuoto(3); [LA4, RE5, MI5, SI5, LA5, RE6].forEach((f, i) => metti(s, corda(f, 2, c, { luce: 0.8, tenuta: 0.998 }), i * 0.16, 0.8)); metti(s, modi(2.4, serie(RE3 * 2, 'campana', 0.7, 0.8), c), 0.8, 0.5); metti(s, luce(c, 2.2, [RE4, LA4, FAd5], [[0, 0], [0.6, 1], [2.2, 0]]), 0.5, 0.35); return coda(s, 1.8, 0.5); }, { portata: 60 });
const incudine = (c: Caso, f: number): Suono => insieme(1.1, [soffio(0.01, c, 5200, 0.7, [[0, 1], [0.01, 0]]), 1], [modi(1.1, serie(f * c.tra(0.97, 1.03), 'barra', 0.2, 0.7), c), 0.6], [modi(0.6, serie(f * 1.51, 'lama', 0.1, 0.7), c), 0.3], [tonfo(0.15, 210, 95, 0.035), 0.9]);
r('fabbro_martello', 4, 1, 0.6, (c) => incudine(c, 910), { eco: 0.4, portata: 60 });
r('fabbro_riuscito', 1, 1, 0.8, (c) => coda(insieme(2.6, [modi(2.5, serie(RE5 / 2 * 2, 'campana', 0.8, 0.78), c), 0.6], [campanelle(c, 1.8, [LA5, RE6], 0.13, 0.5), 0.35, 0.12], [soffio(0.4, c, 4200, 0.8, [[0, 1], [0.4, 0]]), 0.15]), 1.4, 0.4));
r('fabbro_fallito', 2, 1, 0.7, (c) => insieme(1.3, [soffio(1.1, c, (t) => 5200 * Math.exp(-t * 1.6) + 600, 0.7, [[0, 0], [0.03, 1], [1.1, 0]]), 0.8], [modi(0.4, serie(260, 'barra', 0.035), c), 0.7], [tonfo(0.3, 110, 50, 0.08), 0.9], [fiamma(c, 1, [[0, 0.6], [1, 0]]), 0.4]));
r('fabbro_piu9', 1, 1, 0.95, (c) => { const s = insieme(4, [modi(4, serie(RE4 / 2, 'campana', 1.3, 0.85), c), 0.7], [boato(c, 1, 0.25, 90), 0.8], [luce(c, 3.2, [RE4, LA4, RE5, FAd5], [[0, 0], [0.9, 1], [3.2, 0]]), 0.35, 0.2]);[LA4, RE5, MI5, SI5, LA5, FAd5, MI5, LA5].forEach((f, i) => { metti(s, corda(f, 1.8, c, { luce: 0.8, tenuta: 0.998 }), 0.45 + i * 0.17, 0.65); }); return coda(s, 2, 0.5); }, { portata: 60 });

// ------------------------------------------------------------ interfaccia: carta, legno, cuoio, seta
r('ui_tocco', 4, 2, 0.28, (c) => insieme(0.1, [modi(0.09, serie(760 * c.tra(0.93, 1.07), 'legno', 0.012), c), 0.8], [soffio(0.012, c, 3000, 0.8, [[0, 1], [0.012, 0]]), 0.4]));
r('ui_apri', 2, 2, 0.38, (c) => insieme(0.4, [soffio(0.28, c, (t) => 900 + 3200 * t, 0.9, [[0, 0], [0.1, 1], [0.28, 0]]), 0.8], [modula(soffio(0.25, c, 420, 2, [[0, 0], [0.08, 1], [0.25, 0]]), (t) => 0.5 + 0.5 * Math.sin(t * P2 * 55)), 0.8], [modi(0.12, serie(330, 'legno', 0.02), c), 0.5, 0.2]));
r('ui_chiudi', 2, 2, 0.34, (c) => insieme(0.32, [soffio(0.2, c, (t) => 2600 - 8000 * t, 0.9, [[0, 0], [0.05, 1], [0.2, 0]]), 0.8], [tonfo(0.12, 190, 110, 0.03), 0.6, 0.12], [modi(0.12, serie(280, 'legno', 0.02), c), 0.5, 0.12]));
r('ui_errore', 2, 2, 0.4, (c) => insieme(0.35, [modi(0.2, serie(165, 'legno', 0.035), c), 1], [modi(0.2, serie(147, 'legno', 0.035), c), 0.9, 0.11], [soffio(0.03, c, 900, 1, [[0, 1], [0.03, 0]]), 0.4]));
r('ui_invito', 1, 1, 0.5, (c) => coda(insieme(0.9, [corda(RE5, 0.85, c, { luce: 0.6 }), 0.8], [corda(LA5, 0.7, c, { luce: 0.6 }), 0.7, 0.13]), 0.4, 0.3));
r('ui_annuncio', 1, 1, 0.5, (c) => coda(insieme(1.6, [modi(1.6, serie(LA4 / 2, 'campana', 0.45, 0.72), c), 0.6], [corda(RE4, 1.2, c, { luce: 0.6 }), 0.5, 0.1]), 0.8, 0.35));
r('ui_dado', 3, 1, 0.5, (c) => { const s = vuoto(0.9); let t = 0.02, d = 0.05; for (let i = 0; i < 8; i++) { metti(s, modi(0.09, serie(c.tra(820, 1250), 'osso', 0.012), c), t, 1 - i * 0.09); metti(s, modi(0.12, serie(c.tra(170, 210), 'legno', 0.025), c), t, 0.6 - i * 0.05); t += d; d *= c.tra(1.1, 1.35); } return s; });
r('ui_indossa', 3, 2, 0.45, (c) => insieme(0.4, [soffio(0.2, c, 1300, 0.8, [[0, 0], [0.05, 1], [0.2, 0]]), 0.8], [metallo(c, 1500, 0.04, 0.4), 0.5, 0.12], [tonfo(0.1, 170, 90, 0.03), 0.6, 0.12]));
r('ui_impara', 1, 1, 0.55, (c) => coda(insieme(1.3, [soffio(0.25, c, (t) => 2200 + 3000 * t, 0.9, [[0, 0], [0.1, 1], [0.25, 0]]), 0.5], [corda(LA4, 1.1, c, { luce: 0.7 }), 0.7, 0.15], [corda(MI5, 1.0, c, { luce: 0.7 }), 0.7, 0.27], [corda(SI5, 0.9, c, { luce: 0.7 }), 0.6, 0.39]), 0.7, 0.35));

// ------------------------------------------------------------ luoghi: letti continui, punti, eventi rari
r('fuoco', 1, 3, 0.4, (c) => fiamma(c, 6, [[0, 1], [6, 1]]), { anello: 0.8, portata: 22 });
r('letto_vento', 2, 2, 0.3, (c) => { const a = c.tra(0, 6), s = filtro(rumore(11, c), 'banda', (t) => 330 + 130 * Math.sin(t * 0.57 + a) + 70 * Math.sin(t * 1.31), 0.8); metti(s, modula(filtro(rumore(11, c), 'banda', (t) => 2900 + 700 * Math.sin(t * 0.8 + a), 0.7), (t) => 0.55 + 0.45 * Math.sin(t * 0.9 + a)), 0, 0.16); return modula(s, (t) => 0.7 + 0.3 * Math.sin(t * 0.73 + a)); }, { anello: 2 });
r('letto_acqua', 1, 3, 0.35, (c) => { const s = insieme(7, [filtro(rumore(7, c), 'banda', 900, 0.6), 0.5], [filtro(rumore(7, c), 'banda', 2700, 0.7), 0.25]); for (let i = 0; i < 90; i++) { const f = c.tra(380, 1300); metti(s, tonfo(0.06, f * 0.8, f * 1.3, 0.016, 0.02), c.numero() * 6.9, c.tra(0.1, 0.4)); } return s; }, { anello: 0.8, portata: 28 });
r('letto_villaggio', 1, 3, 0.3, (c) => { // brusio di voci lontane senza parole, legni, stoffe
  const s = vuoto(12); for (let i = 0; i < 26; i++) { const b = c.tra(105, 235), q = c.tra(0.25, 0.7), g = c.tra(0, 6); metti(s, gola(q, c, { f: (t) => b * (1 + 0.12 * Math.sin(t * 11 + g)), formanti: [[c.tra(350, 750), 5, 1], [c.tra(900, 1900), 7, 0.5]], rauco: 0.12, soffio: 0.25, punti: [[0, 0], [q * 0.3, 1], [q, 0]] }), c.numero() * 11.3, c.tra(0.1, 0.4)); }
  for (let i = 0; i < 7; i++) metti(s, modi(0.2, serie(c.tra(180, 420), 'legno', 0.03), c), c.numero() * 11.6, c.tra(0.05, 0.13));
  return metti(filtro(coda(s, 0, 0.5), 'basso', 1700, 0.7).slice(0, s.length), filtro(rumore(12, c), 'banda', 420, 0.6), 0, 0.06); }, { anello: 1.5 });
r('letto_grilli', 1, 4, 0.2, (c) => crea(8, (t) => { let y = 0; for (let k = 0; k < 3; k++) { const p = (t * (1.05 + k * 0.13) + k * 0.37) % 1; if (p < 0.42) y += Math.sin(P2 * (3900 + k * 370) * t) * Math.max(0, Math.sin(p / 0.42 * Math.PI)) * Math.max(0, Math.sin(P2 * 29 * p)) ** 2 * (0.5 - k * 0.1); } return y + (c.numero() - 0.5) * 0.015; }), { anello: 0.6 });
r('letto_pioggia', 1, 4, 0.3, (c) => { const s = filtro(rumore(8, c), 'banda', 3200, 0.5); metti(s, filtro(rumore(8, c), 'banda', 900, 0.6), 0, 0.35); for (let i = 0; i < 160; i++) metti(s, tonfo(0.03, c.tra(900, 2600), c.tra(700, 1800), 0.004, 0.01), c.numero() * 7.9, c.tra(0.05, 0.25)); return s; }, { anello: 1 });
r('tuono', 3, 4, 0.7, (c, v) => coda(insieme(3.2, [boato(c, 3, 1.1, 60 + v * 14), 1.2], [modula(filtro(rumore(3, c), 'basso', (t) => 900 * Math.exp(-t * 0.9) + 90, 0.7), (t) => Math.exp(-t * 0.8) * (0.6 + 0.4 * Math.sin(t * 9 + v))), 1]), 0.9, 0.5), { portata: 400 });
r('uccello', 6, 4, 0.22, (c, v) => { const s = vuoto(1.3), base = [2500, 3300, 2900, 4100, 2200, 3600][v % 6], n = c.intero(3, 7); let t = 0.02; for (let i = 0; i < n; i++) { const d = c.tra(0.05, 0.13), su = c.tra(-0.3, 0.45), f = base * c.tra(0.85, 1.2); let fa = 0; metti(s, inviluppo(crea(d, (x) => { fa += (P2 * f * (1 + su * (x / d) + 0.05 * Math.sin(x * 260))) / 32000; return Math.sin(fa) + 0.12 * Math.sin(2 * fa); }), [[0, 0], [d * 0.25, 1], [d, 0]]), t, c.tra(0.5, 1)); t += d + c.tra(0.02, 0.1); } return coda(s, 0.5, 0.35); }, { portata: 60 });
r('corvo', 3, 4, 0.3, (c) => { const s = vuoto(1); for (let i = 0; i < 2; i++) metti(s, gola(0.3, c, { f: (t) => 330 + 60 * Math.sin(t * 10), formanti: [[1100, 3, 1], [1800, 4, 0.8], [3100, 4, 0.3]], rauco: 0.75, soffio: 0.4, punti: [[0, 0], [0.05, 1], [0.3, 0]] }), i * 0.42, 1 - i * 0.2); return coda(s, 0.7, 0.4); }, { portata: 80 });
r('gallina', 3, 4, 0.22, (c) => { const s = vuoto(1.1); let t = 0; for (let i = 0; i < 4; i++) { metti(s, gola(0.1, c, { f: (x) => 420 + 1700 * x, formanti: [[1100, 3, 1], [2500, 4, 0.5]], rauco: 0.3, soffio: 0.2, punti: [[0, 0], [0.02, 1], [0.1, 0]] }), t, 0.7); t += c.tra(0.13, 0.28); } return s; }, { portata: 35 });
r('ramo', 3, 4, 0.25, (c) => insieme(0.5, [modi(0.2, serie(520 * c.tra(0.8, 1.2), 'legno', 0.02), c), 1], [soffio(0.35, c, 3400, 0.7, [[0, 0], [0.08, 1], [0.35, 0]]), 0.4, 0.05]));
r('stoffa', 3, 4, 0.22, (c) => modula(soffio(0.8, c, 900, 0.8, [[0, 0], [0.2, 1], [0.8, 0]]), (t) => 0.4 + 0.6 * Math.abs(Math.sin(t * P2 * 6.5 + Math.sin(t * 9)))));

// ------------------------------------------------------------ strumenti della musica (una nota ogni tanto, il resto si intona). Le altezze sono quelle delle registrazioni (tools/suoni/ricette.mjs, pacco musica); il calcolo resta di riserva se il file non arriva
export const STRUMENTI: Record<string, { note: number[]; fai(f: number, c: Caso): Suono }> = {
  cetra: { note: [-21, -14, -7, 0, 7, 14], fai: (f, c) => insieme(2.8, [corda(f, 2.8, c, { luce: 0.62, tenuta: 0.9985, pizzico: 0.13 }), 1], [corda(f * 1.002, 2.8, c, { luce: 0.4, tenuta: 0.998, pizzico: 0.3 }), 0.5], [soffio(0.012, c, 3000, 0.8, [[0, 1], [0.012, 0]]), 0.12]) },
  liuto: { note: [-28, -17, -14], fai: (f, c) => insieme(2.4, [corda(f, 2.4, c, { luce: 0.3, tenuta: 0.998, pizzico: 0.25 }), 1], [tonfo(0.15, f * 2, f, 0.04), 0.25], [modi(0.2, serie(190, 'legno', 0.03), c), 0.12]) },
  flauto: { note: [-5, 3, 7, 15], fai: (f, c) => flauto(f, 3.2, c) },
  /** flauto di bambù basso, per la notte e la Cripta */ bambu: { note: [-14], fai: (f, c) => flauto(f, 3.2, c) },
  /** violino a due corde */ erhu: { note: [-7, -1, 5, 11, 17], fai: (f, c) => archi(f, 4, c, 6) },
  arpa: { note: [-7, 7, 17], fai: (f, c) => corda(f, 2.8, c, { luce: 0.45, tenuta: 0.9985, pizzico: 0.4 }) },
  archi: { note: [-33, -26, -19, -9, -2, 5], fai: (f, c) => archi(f, 5.5, c, 4.5) },
  voci: { note: [-23, -18], fai: (f, c) => { const s = vuoto(5); for (let i = 0; i < 3; i++) metti(s, gola(5, c, { f: (t) => f * (1 + [-0.004, 0.001, 0.005][i] + 0.004 * Math.sin(t * 29 + i)), formanti: [[430, 5, 1], [820, 7, 0.5], [2500, 8, 0.08]], rauco: 0.04, soffio: 0.06, punti: [[0, 0], [0.7, 1], [4, 0.9], [5, 0]] }), 0, 0.5); return s; } },
  campana: { note: [-2], fai: (f, c) => modi(3.5, serie(f, 'campana', 0.9, 0.7), c) },
};
export const PERCUSSIONI: Record<string, (c: Caso) => Suono> = {
  tamburone: (c) => insieme(1.3, [tonfo(1.2, 118, 52, 0.28, 0.04), 1], [modi(0.6, [[96, 0.12, 0.4], [151, 0.08, 0.3], [210, 0.05, 0.2]], c), 0.5], [soffio(0.04, c, 1400, 0.7, [[0, 1], [0.04, 0]]), 0.4]),
  tamburo: (c) => insieme(0.5, [tonfo(0.45, 230, 138, 0.09, 0.02), 1], [modi(0.3, [[260, 0.05, 0.4], [395, 0.035, 0.3]], c), 0.6], [soffio(0.025, c, 2400, 0.7, [[0, 1], [0.025, 0]]), 0.5]),
  bordo: (c) => insieme(0.2, [modi(0.18, serie(690, 'legno', 0.02), c), 1], [soffio(0.01, c, 4200, 0.8, [[0, 1], [0.01, 0]]), 0.4]),
  sonagli: (c) => { const s = vuoto(0.3); for (let i = 0; i < 9; i++) metti(s, modi(0.12, [[c.tra(4200, 8200), 0.02, 0.5], [c.tra(5200, 9800), 0.014, 0.4]], c), 0.05 * c.numero() ** 1.5, c.tra(0.3, 1)); return metti(s, soffio(0.1, c, 6500, 0.8, [[0, 1], [0.1, 0]]), 0, 0.25); },
  gong: (c) => modula(modi(4, [[68, 1.3, 1], [103, 1.1, 0.7], [147, 0.9, 0.6], [213, 0.8, 0.5], [331, 0.6, 0.45], [472, 0.5, 0.35], [689, 0.4, 0.3], [1013, 0.3, 0.2]], c), (t) => Math.min(1, 0.4 + t * 5)),
};
for (const [nome, s] of Object.entries(STRUMENTI)) s.note.forEach((n) => r(`mu_${nome}_${n}`, 1, 1, 1, (c) => s.fai(no(n), c)));
for (const [nome, f] of Object.entries(PERCUSSIONI)) r(`mu_${nome}`, 2, 1, 1, f);

/** Suoni che esistono solo registrati (tools/suoni/ricette.mjs): prendono volume e priorità da un parente calcolato, che si usa se il file non arriva. */
export const COME: Record<string, string> = {
  voce_m_colpo: 'uomo_sforzo', voce_m_lungo: 'uomo_sforzo', voce_m_dolore: 'uomo_dolore', voce_m_morte: 'uomo_morte', voce_f_colpo: 'uomo_sforzo', voce_f_lungo: 'uomo_sforzo', voce_f_dolore: 'uomo_dolore', voce_f_morte: 'uomo_morte',
  colpo_ferro: 'colpo', ui_pagina: 'ui_apri', arma_presa: 'ui_indossa', arma_riposta: 'ui_indossa', armatura_messa: 'ui_indossa', armatura_tolta: 'ui_indossa',
  ab_lama_volante: 'ab_lama_attacco', ab_lame_gemelle: 'ab_lama_attacco', ab_passo_ombra: 'ab_ombra_attacco', ab_pioggia_lame: 'ab_lama_area', ab_velo_notte: 'ab_ombra_potenzia', ab_veleno_lunare: 'ab_ombra_potenzia',
  ab_freccia_perforante: 'ab_vento_attacco', ab_raffica: 'ab_vento_attacco', ab_cielo_frecce: 'ab_vento_area', ab_occhio_falco: 'ab_vento_potenzia', ab_respiro_vento: 'ab_vento_potenzia',
  gallo: 'gallina', rapace_verso: 'bestia_verso', rapace_morte: 'bestia_morte', insetto_verso: 'ossa_verso', insetto_morte: 'ossa_morte', spettro_verso: 'bestia_verso', spettro_morte: 'bestia_morte', cervo_verso: 'bestia_verso', volpe_verso: 'bestia_verso', volpe_attacco: 'bestia_verso', zoccolo: 'passo_terra', passo_sabbia: 'passo_terra', passo_acqua: 'passo_erba', cavallo_nitrito: 'lupo_ringhio', cavallo_sbuffo: 'lupo_ringhio', piccone: 'colpo_pietra', tuffo: 'raccolta', erba_colta: 'raccolta',
};
for (const [id, parente] of Object.entries(COME)) R[id] = { ...R[parente], varianti: 0 };
/** gli strati dei colpi (audio/colpi.ts): le dosi le mette chi li compone. Se non arrivano, al loro posto suona il colpo intero calcolato */
for (const id of 'netto corpo polpa schiocco ferro scheggia legno schianto aria filo vento stoffa maglia cade scocco dardo cristallo'.split(' ')) R['s_' + id] = { ...R.colpo, varianti: 0, vol: 1 };

export const RICETTE: Readonly<Record<string, Ricetta>> = R;
/** cuoce una variante: stesso id e stessa variante = stesso suono, sempre */
export function cuoci(id: string, variante: number): Suono {
  const ric = R[id]; let h = 2166136261 ^ variante; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return rifinisci(ric.fai(creaCaso(h), variante), 0.89, ric.anello);
}
