// Che file servono per vedere una persona vestita com'è, con le forme leggere: al fuoco si scaricano prima, e se intanto si entra si smette. La prova fuoco.prova.mjs controlla che non ne manchi nessuno.
import { aspettoArma, corredoPer, type NomeCorredo } from '../personaggi/corredi.ts';
import { OSSIDIANA } from '../personaggi/tinte.ts';
import { aspettoDi, CON_PEZZI, serieDi } from '../personaggi/vesti.ts';
import { corpoDi } from './corpi.ts';

const D = '/modelli/personaggi/', L = '/modelli/leggeri/personaggi/', TUTTI = ['guerriero', 'guerriera', 'ninja', 'ninja_f', 'eclissario', 'eclissario_f', 'sciamana', 'sciamana_f'];
/** con che cosa nasce ogni classe: ferro e mosse */
const NASCE: Record<string, [NomeCorredo, string]> = { ninja: ['pugnali', '_pugnali'], eclissario: ['spada_luna', '_eclissario'], sciamana: ['ventaglio', '_ventaglio'] };
const PESANTE: Record<string, string> = { guerriero: '', guerriera: '_f', ninja: '_n', ninja_f: '_nf', eclissario: '_e', eclissario_f: '_ef', sciamana: '_s', sciamana_f: '_sf' };
/** chi prende le immagini dell'armatura da un altro corpo */ const PRESTA: Record<string, string> = { guerriera: 'guerriero', ninja_f: 'ninja' };
const mosseDi = (c: NomeCorredo) => `${D}guerriero_mosse_${c === 'campana' ? 'ventaglio' : c === 'spada_luna' ? 'eclissario' : c}.glb`;

export function bagaglio(classe: string, corpo: string, arma?: string, armatura?: string): string[] {
  const id = corpoDi(classe, corpo, TUTTI), [ferro, mosse] = NASCE[id.replace(/_f$/, '')] ?? ['sciabola', ''], c = corredoPer(ferro as NomeCorredo, arma === 'mano' ? undefined : arma), via = [`${L}${id}_l1.glb`, `${L}${id}_l2.glb`, `${D}tagli_${id}.glb`]; /* il ferro e le mosse di nascita solo se sono quelli che ha in mano: altrimenti arrivano a gioco avviato (`caricaPersonaggio`) */ if (c === ferro) via.push(`${L}${ferro}.glb`, `${D}guerriero_mosse${mosse}.glb`);
  // una serie con un modello suo non aspetta l'arma ricca di quel tipo (`caricaCorredo(nome, id)`): bastano le mosse
  const ferroSuo = aspettoArma(arma)?.file; if (c !== ferro) via.push(...(ferroSuo ? [] : [`${L}${c}.glb`]), mosseDi(c));
  if (aspettoDi(armatura) !== null) for (const x of [id, PRESTA[id]]) if (x) via.push(`${PRESTA[x] ? D : L}pesante${PESANTE[x]}_l1.glb`, `${D}pesante${PESANTE[x]}_l2.glb`);
  // il ferro e i pezzi cuciti della serie che porta (dalla 32 in su c'è solo la tinta); i rari della Cripta hanno i loro
  const s = serieDi(armatura); if (ferroSuo) via.push(`/modelli/armi/${ferroSuo}.glb`);
  if (s !== null && (s === OSSIDIANA || CON_PEZZI.includes(s))) via.push(`/modelli/armature/${id}_${s === OSSIDIANA ? '20_cripta' : s}.glb`);
  return via;
}
/** le forme da vicino della sua armatura */ export const armaturaFine = (classe: string, corpo: string, armatura?: string) => { const id = corpoDi(classe, corpo, TUTTI); return aspettoDi(armatura) === null ? [] : [id, PRESTA[id]].filter((x) => !!x).map((x) => `${D}pesante${PESANTE[x!]}_l0.glb`); };
/** la forma da vicino del corpo: si scarica solo per chi si sceglie */ export const fineDi = (classe: string, corpo: string) => `${D}${corpoDi(classe, corpo, TUTTI)}_l0.glb`;
