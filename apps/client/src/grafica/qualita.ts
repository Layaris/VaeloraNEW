// I quattro livelli di qualità (docs/20.18). Si parte bassi e si sale misurando (lezione PR1).
export type Qualita = 'bassa' | 'media' | 'alta' | 'ultra';

export interface Livello {
  pixelMax: number; scalaMin: number;
  ombre: number; raggioOmbre: number;
  bagliore: boolean; campioni: number; anisotropia: number;
  particelle: number;
}
export const LIVELLI: Record<Qualita, Livello> = {
  bassa: { pixelMax: 1, scalaMin: 0.6, ombre: 1024, raggioOmbre: 24, bagliore: false, campioni: 0, anisotropia: 2, particelle: 120 },
  media: { pixelMax: 1.5, scalaMin: 0.7, ombre: 1536, raggioOmbre: 32, bagliore: true, campioni: 2, anisotropia: 4, particelle: 400 },
  alta: { pixelMax: 2, scalaMin: 0.75, ombre: 2048, raggioOmbre: 42, bagliore: true, campioni: 4, anisotropia: 8, particelle: 900 },
  ultra: { pixelMax: 2, scalaMin: 0.85, ombre: 4096, raggioOmbre: 55, bagliore: true, campioni: 4, anisotropia: 16, particelle: 2000 },
};
export const ORDINE: Qualita[] = ['bassa', 'media', 'alta', 'ultra'];

/** Prima proposta, prudente: telefono = bassa, computer = media. Poi decide la misura. */
export function qualitaIniziale(): Qualita {
  const salvata = localStorage.getItem('vaelora.qualita') as Qualita | null;
  if (salvata && salvata in LIVELLI) return salvata;
  const tocco = matchMedia('(pointer: coarse)').matches;
  const memoria = (navigator as { deviceMemory?: number }).deviceMemory ?? 4;
  return tocco ? (memoria >= 8 ? 'media' : 'bassa') : 'media';
}
