// Le voci del Borgo (dati/voci.json): che cosa dice la gente in piazza. Solo colore.
import dati from '../../../dati/voci.json' with { type: 'json' };
export const VOCI = dati as unknown as { acceso: boolean; vicino: number; pausa: [number, number]; resta: number; perLettera: number; risposta: number; guardaDopo: number; dueOgni: number; due: string[][] };
