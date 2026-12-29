// Come si compone un colpo: il gioco mescola al volo pochi strati (contatto, corpo, materia, coda) e ogni volta il risultato è diverso (docs/38.5).
// Solo dosi: niente audio qui, così si prova e si misura fuori dal gioco. I tempi sono in secondi dal contatto: 0 = la lama tocca.
export type Parte = [id: string, volume: number, quando?: number, tono?: number];
export type Materia = 'carne' | 'osso' | 'guscio' | 'ferro' | 'pietra' | 'legno' | 'spirito';
export type Arma = 'spada' | 'spadone' | 'pugnali' | 'arco' | 'tocco';

/** di che cosa è fatto chi riceve, per famiglia di modello; il resto è carne */
const MATERIE: Record<string, Materia> = { scheletro: 'osso', re_scheletro: 'osso', mantide: 'guscio', scorpione: 'guscio', ragno: 'guscio', scarabeo: 'guscio', fantoccio: 'legno', albero: 'legno', driade: 'legno', golem: 'pietra', gigante: 'pietra', automa: 'ferro', cavaliere: 'ferro', spettro: 'spirito' };
export const materiaDi = (famiglia: string | undefined, corazzato: boolean): Materia => (corazzato ? 'ferro' : MATERIE[famiglia ?? ''] ?? 'carne');
export const armaDi = (id: string | undefined): Arma => (/^spadone|^martello|^lancia/.test(id ?? '') ? 'spadone' : /^pugnal/.test(id ?? '') ? 'pugnali' : /^arco/.test(id ?? '') ? 'arco' : /^spada|^sciabola|^lama/.test(id ?? '') ? 'spada' : 'tocco');

/** dosi per arma: quanto taglia, quanto pesa, quanto è alto */
const PESI: Record<Arma, { netto: number; corpo: number; tono: number }> = { spada: { netto: 1.2, corpo: 0.95, tono: 1 }, spadone: { netto: 0.85, corpo: 1.35, tono: 0.84 }, pugnali: { netto: 1.05, corpo: 0.62, tono: 1.2 }, arco: { netto: 0.5, corpo: 0.7, tono: 1.05 }, tocco: { netto: 0.45, corpo: 1, tono: 1 } };
/** lo strato della materia: che cosa si rompe, cede o suona */
const STRATO: Record<Materia, Parte[]> = {
  carne: [['s_polpa', 0.62, 0.012]],
  osso: [['s_schiocco', 1.15, 0.001], ['s_schiocco', 0.55, 0.045, 1.25]],
  guscio: [['s_schiocco', 0.6, 0.002, 1.2], ['s_polpa', 0.5, 0.015, 0.85]],
  ferro: [['s_ferro', 0.95, 0]],
  pietra: [['s_scheggia', 0.9, 0], ['s_ferro', 0.22, 0, 1.2]],
  legno: [['s_legno', 1.05, 0], ['s_schiocco', 0.4, 0.02, 0.7]],
  spirito: [['s_filo', 0.5, -0.15, 0.8]],
};
/** quanto passa del peso e del taglio in ogni materia */
const PASSA: Record<Materia, [netto: number, corpo: number]> = { carne: [1, 1], osso: [0.7, 0.65], guscio: [0.85, 0.7], ferro: [0.6, 0.6], pietra: [0.4, 0.65], legno: [0.45, 0.75], spirito: [0.7, 0.45] };

/** la lama tocca. forza: 1 = un colpo base, 1,3 = quello che chiude la serie o un'abilità */
/** giro: i colpi della serie non sono uguali. Il primo taglia, il secondo affonda più grave, quello che chiude pesa */ const GIRI: [netto: number, corpo: number, tono: number][] = [[1, 1, 1], [1.12, 0.9, 1.06], [0.95, 1.05, 0.94], [1, 1.1, 0.97]];
export function contatto(m: Materia, arma: Arma, forza = 1, critico = false, giro = 0): Parte[] {
  const a = PESI[arma], [ng, cg, tg] = GIRI[Math.min(3, giro)] ?? GIRI[0], n = PASSA[m][0] * ng, c = PASSA[m][1] * cg, t = (a.tono * tg) / (0.9 + 0.1 * forza), p: Parte[] = [[arma === 'arco' ? 's_dardo' : 's_netto', a.netto * n * (arma === 'arco' ? 2 : 1), 0, t], ['s_corpo', 0.95 * a.corpo * c * forza, 0, t]];
  for (const [id, v, q, k = 1] of STRATO[m]) p.push([id, v * (0.85 + 0.15 * forza), q, k * (0.5 + 0.5 * t)]);
  return critico ? [...p, ...schianto()] : p;
}
/** quello che un critico ha in più: arriva insieme al colpo, o subito dopo se lo dice la simulazione. Più grave, più lungo, più largo */
export const schianto = (): Parte[] => [['s_schianto', 1.25, 0.004], ['s_ferro', 0.3, 0.004, 0.8]];
/** chi gioca viene colpito: sordo, addosso, senza lama squillante */
export const addosso = (forte: boolean, ferro: boolean): Parte[] => [['s_corpo', forte ? 1.5 : 1.15, 0, forte ? 0.72 : 0.8], ['s_netto', 0.4, 0, 0.75], ferro ? ['s_ferro', 0.3, 0.002, 0.75] : ['s_polpa', 0.4, 0.012, 0.75]];
export const parata = (): Parte[] => [['s_ferro', 1.1, 0, 1.05], ['s_ferro', 0.5, 0.018, 0.8], ['s_corpo', 0.45, 0, 1.1]];

/** dove cade la cima dell'aria dentro la registrazione, e quanto prima del contatto deve passare: la lama è più veloce un attimo prima di toccare, e il contatto resta scoperto */
const CIMA = 0.15, PRIMA = 0.035;
const soffio = (id: string, volume: number, tono: number, dopo = 0): Parte => [id, volume, -CIMA / tono - PRIMA + dopo, tono];
/** il fendente. giro: quale colpo della serie; ultimo: quello che la chiude. Tempi dal contatto */
export function gesto(arma: Arma, ultimo = false, vuoto = false): Parte[] {
  if (arma === 'arco') return [['s_scocco', 1, -0.02], soffio('s_aria', 0.4, 1.5, 0.12)];
  const k = ultimo ? 0.9 : 1, v = vuoto ? 0.8 : 1;
  if (arma === 'pugnali') return [soffio('s_aria', 0.42 * v, 1.4 * k), soffio('s_filo', 0.2, 1.3)];
  if (arma === 'spadone') return [soffio('s_aria', 0.55 * v, 0.76 * k), soffio('s_vento', 0.65 * v, 0.9 * k), soffio('s_filo', 0.2, 0.8), soffio('s_stoffa', 0.3, 0.9, -0.05)];
  if (arma === 'tocco') return [soffio('s_aria', 0.5 * v, 1.05 * k), soffio('s_stoffa', 0.4, 1.1, -0.03)];
  return [soffio('s_aria', 0.52 * v, k), soffio('s_filo', 0.24, 1), ...(ultimo ? [soffio('s_vento', 0.5, 1)] : []), soffio('s_stoffa', 0.22, 1, -0.04)];
}
export const schivata = (): Parte[] => [['s_aria', 0.6, 0, 0.85], ['s_stoffa', 0.9, 0.03, 0.9], ['s_vento', 0.4, 0, 1.1]];
export const salto = (): Parte[] => [['s_stoffa', 0.7, 0, 1.1], ['s_aria', 0.22, 0, 1.2]];
/** quello che il corpo si porta addosso a ogni passo e a ogni colpo */
export const addobbo = (armatura: string | undefined, corre: boolean): Parte[] => (/corazza|giaco|maglia|piastre|pesante/.test(armatura ?? '') ? [['s_maglia', corre ? 0.3 : 0.18], ['s_stoffa', 0.12]] : [['s_stoffa', corre ? 0.26 : 0.13]]);
/** un corpo che cade a terra; tono dalla taglia */
export const cade = (tono = 1, osso = false): Parte[] => (osso ? [['s_schiocco', 0.6, 0], ['s_schiocco', 0.5, 0.07, 1.2], ['s_schiocco', 0.35, 0.16, 1.4], ['s_cade', 0.5, 0.02, 1.2]] : [['s_cade', 1, 0, tono]]);
/** i nomi che una volta erano un file solo e che adesso si compongono */
export const COMPOSTI: Record<string, () => Parte[]> = {
  colpo: () => contatto('carne', 'spada'), colpo_critico: () => contatto('carne', 'spada', 1.2, true), colpo_osso: () => contatto('osso', 'spada'), colpo_ferro: () => contatto('ferro', 'spada'), colpo_pietra: () => contatto('pietra', 'spada'), colpito: () => addosso(false, false), parata,
  fendente: () => gesto('spada'), fendente_forte: () => gesto('spadone'), fendente_leggero: () => gesto('pugnali'), mancato: () => gesto('spada', false, true), freccia: () => gesto('arco'), schivata, salto,
  // piccole cose del mondo e dell'interfaccia: legno, cuoio e stoffa già scaricati, solo più piccoli
  ramo: () => [['s_schiocco', 0.5, 0, 0.55], ['s_schiocco', 0.3, 0.07, 0.7]], stoffa: () => [['s_stoffa', 0.45, 0, 0.75], ['s_stoffa', 0.35, 0.22, 0.6]],
  ui_errore: () => [['s_legno', 0.32, 0, 0.95], ['s_legno', 0.26, 0.1, 0.78]], ui_indossa: () => [['s_stoffa', 0.7, 0, 1.1], ['s_maglia', 0.35, 0.06], ['s_legno', 0.2, 0.16, 0.8]],
  bottino_comune: () => [['s_stoffa', 0.4, 0, 1.3], ['s_legno', 0.34, 0.05, 1.2]], bottino_fine: () => [['s_legno', 0.36, 0.02, 1.1], ['s_maglia', 0.5, 0.04, 1.2]],
};
