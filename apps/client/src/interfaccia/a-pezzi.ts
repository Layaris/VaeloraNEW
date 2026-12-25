// Un lavoro lungo sulla pagina, fatto a pezzi: ogni passo è breve, e dopo pochi millesimi si lascia respirare il gioco (docs/36-fluidita.md: nessun pezzo sopra 8).
/** dopo quanti millesimi non si comincia un altro passo */ export const PEZZO = 4;
const respiro = () => new Promise<void>((r) => setTimeout(r, 4));
/** segna riceve quanto è durato ogni pezzo */
export async function aPezzi(passi: Iterator<unknown>, segna: (ms: number) => void = () => {}, adesso = () => performance.now(), attendi: () => Promise<void> = respiro): Promise<void> {
  for (;;) { const da = adesso(); let finito = false; do finito = !!passi.next().done; while (!finito && adesso() - da < PEZZO); segna(adesso() - da); if (finito) return; await attendi(); }
}
