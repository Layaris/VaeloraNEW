// Il mio colpo si sente quando lo vedo; la conferma del server arriva dopo (con la rete anche 200-600 millesimi). Qui si tiene il conto di quello che ha già suonato, perché la conferma non lo faccia suonare di nuovo.
type Id = number;
/** oltre questi secondi una conferma non è più attesa: il server ha detto di no, o si è persa */ const ATTESA = { gesto: 2, tocco: 1.2 };
/** un critico saputo più tardi di così non si aggiunge più: sembrerebbe un altro colpo */ const CRITICO = 0.5;
/** base1, base2… sono la stessa cosa quando si chiede "l'ho già suonata?" */ export const serie = (m: string) => (m.startsWith('base') ? 'base' : m);

export function creaUnaVolta() {
  let gesti: { mossa: string; t: number }[] = []; const tocchi = new Map<string, { mossa: string; t: number; critico: boolean; vero: boolean }[]>();
  const chiave = (da: Id, a: Id) => da + '>' + a, vivi = (da: Id, a: Id, ora: number) => { const k = chiave(da, a), l = (tocchi.get(k) ?? []).filter((x) => ora - x.t < ATTESA.tocco); if (l.length) tocchi.set(k, l); else tocchi.delete(k); return l; };
  return {
    pulisci() { gesti = []; tocchi.clear(); },
    /** il mio gesto parte adesso, sotto le dita */ gesto(nome: string, ora: number) { gesti.push({ mossa: serie(nome), t: ora }); if (gesti.length > 12) gesti.shift(); },
    /** il server racconta la mia mossa: vero se non l'ho ancora suonata. Ogni conferma toglie il suo gesto, anche se nel frattempo ne sono partiti altri */
    mossaDalServer(nome: string, ora: number): boolean { gesti = gesti.filter((g) => ora - g.t < ATTESA.gesto); const i = gesti.findIndex((g) => g.mossa === serie(nome)); if (i < 0) return true; gesti.splice(i, 1); return false; },
    /** un corpo reagisce. vero: lo dice il server; falso: l'ho visto io, la conferma arriverà. Ritorna se va suonato */
    tocco(da: Id, a: Id, nome: string, critico: boolean, vero: boolean, ora: number): boolean {
      const l = vivi(da, a, ora), m = serie(nome); if (vero && l.some((x) => !x.vero && x.mossa === m)) return false; // è la conferma, arrivata tanto tardi che il corpo reagisce di nuovo: il colpo si è già sentito
      if (tocchi.size > 80) tocchi.clear(); l.push({ mossa: m, t: ora, critico, vero }); tocchi.set(chiave(da, a), l); return true;
    },
    /** il server racconta un colpo: vero se bisogna aggiungere lo schianto del critico, che prima non si poteva sapere */
    critico(da: Id, a: Id, nome: string, critico: boolean, ora: number): boolean {
      const l = vivi(da, a, ora), m = serie(nome); let i = l.findIndex((x) => x.vero && ora - x.t < 0.001); if (i < 0) i = l.findIndex((x) => !x.vero && x.mossa === m); if (i < 0) return false; const [x] = l.splice(i, 1); return critico && !x.critico && ora - x.t < CRITICO;
    },
  };
}
