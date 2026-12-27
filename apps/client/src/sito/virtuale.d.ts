/** scritto da tools/sito/vite.mjs: le frasi dell'ingresso e quello che sanno fare le classi, dai file di lingua e da dati/ */
declare module 'virtual:soglia' {
  type Ramo = { [k: string]: string | Ramo };
  interface ClasseSoglia { id: import('@vaelora/protocol').Classe; armi: string[]; vie: { id: string; nome: string; stile: string }[] }
  interface Lingua { soglia: Ramo; accesso: Ramo; chiusa: Ramo; classe: Ramo; regno: Ramo; armi: Record<string, string>; classi: ClasseSoglia[] }
  const testi: { it: Lingua; en: Lingua; livelloVia: number; aperti: string[] };
  export default testi;
}
