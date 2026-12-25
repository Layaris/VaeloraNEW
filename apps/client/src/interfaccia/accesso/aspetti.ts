/** quanti ce ne sono e di che colore sono i campioni: gli stessi di personaggi/fattezze.ts (la prova li confronta) */
export const ASPETTI = { volti: ['fiero', 'robusto', 'affilato', 'giovane', 'aquilino'], tinte: ['#1d1512', '#3a1a12', '#6b3a20', '#c39a55', '#9a3517', '#c9ccd2'], pelli: ['#d2a07a', '#eac5a4', '#a86f4c', '#6b4030'],
  /** i tagli di ogni corpo, il primo è quello di base */ tagli: { guerriero: ['folti', 'coda_alta', 'sciolti'], guerriera: ['coda_lunga', 'caschetto', 'sciolti'], ninja: ['codino', 'coda_lunga', 'corti'], ninja_f: ['codino', 'crocchia', 'treccia'] } } as const;
/** i nomi dei tagli: chi non ha ancora un corpo suo porta quello del Guerriero o della Guerriera */
export const tagliDi = (classe: string, corpo: string): readonly string[] => ASPETTI.tagli[classe === 'ninja' ? (corpo === 'f' ? 'ninja_f' : 'ninja') : corpo === 'f' ? 'guerriera' : 'guerriero'];
