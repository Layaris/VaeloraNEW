// I PREMI: esperienza, catena di caccia, Aurei e bottino quando cade un mostro o una Pietra Mistica (docs/01.4, 05.2, 30.2).
import { aureiMostro, BONUS_GRUPPO, curvaDi, DATI, espGruppo, MOSTRI, TIPI_MOSTRO } from '@vaelora/shared';
import type { Entita, Mondo } from '../nucleo.ts';
import { stelleDi } from '../villaggio/index.ts';

const { regole, gruppo, pietre, oggetti } = DATI;
const numeri = (testo: string) => (testo.match(/\d+/g) ?? []).map(Number);
/** "50 mostri normali...", "60 mostri normali", "bottino pieno fino a 10 livelli, metà fino a 15" */
const ESP_PIETRA = numeri(pietre.ricompense.esperienza)[0]!, AUREI_PIETRA = numeri(pietre.ricompense.aurei)[0]!;
const [PIENO, META] = numeri(pietre.differenzaLivello) as [number, number];
const CATENA = Object.entries(regole.farming.catena.soglie).map(([n, b]) => [Number(n), b] as const).sort((a, b) => b[0] - a[0]);
const BONUS_AUREI = gruppo.bonusAurei as unknown as Record<string, number>;
const PROB_AUREI = oggetti.cadute.aurei;
/** quanto vale il bottino secondo la distanza di livello */
const resa = (g: Entita, caduto: Entita) => { const d = Math.abs(g.livello - caduto.livello); return d <= PIENO ? 1 : d <= META ? 0.5 : 0; };
const expPerSalire = (l: number) => curvaDi(l).expPerSalire;

/** il forziere dell'Antico: quante volte si tira il bottino */
const FORZIERE = regole.farming.bottiniAntico;

/** la Pietra d'Oro dà solo Aurei, tanti; il ladro che ne esce ha nel sacco altrettanto */
const ORO = pietre.numeriSpeciali.aureiOro;

export interface Squadra { membri: Entita[]; modo: 'equa' | 'livello'; gruppo: number | null }

export function creaPremi(m: Mondo, squadraDi: (g: Entita) => Squadra, affiatamento: (g: Entita) => number, conta: (g: Entita, luogo: Entita) => boolean) {
  function catena(g: Entita): number {
    const c = g.g!.stato.catena;
    c.uccisioni = m.ora > c.scadeA ? 1 : c.uccisioni + 1; c.scadeA = m.ora + regole.farming.catena.secondi;
    c.bonus = CATENA.find(([n]) => c.uccisioni >= n)?.[1] ?? 0;
    m.sporca(g, 'catena'); return c.bonus;
  }
  return function premia(caduto: Entita): void {
    const danni = caduto.m?.danni ?? caduto.p?.danni; if (!danni) return;
    const pietra = caduto.tipo === 'pietra', sorpresa = caduto.m?.ia.sorpresa as string | undefined;
    const tipo = caduto.m ? TIPI_MOSTRO[sorpresa === 'antico' ? 'elite' : MOSTRI.get(caduto.m.dato)!.tipo]! : null;
    const oro = caduto.p?.lavoro.speciale === 'oro', meta = caduto.p?.lavoro.meta ? 0.5 : 1;   // Magma esplosa: metà bottino
    const moltEsp = oro ? 0 : pietra ? ESP_PIETRA : caduto.m!.moltEsp, vale = caduto.m ? caduto.m.moltEsp / (tipo!.esperienza || 1) : 1;   // il Dorato vale 30 mostri
    // danni raccolti per squadra: gruppo intero o giocatore solo
    const squadre = new Map<string, { danno: number; s: Squadra; di: Map<Entita, number> }>();
    let totale = 0;
    for (const [id, d] of danni) {
      const g = m.giocatori.get(id); if (!g || d <= 0) continue;
      const s = squadraDi(g), k = s.gruppo === null ? 's' + id : 'g' + s.gruppo;
      let q = squadre.get(k); if (!q) squadre.set(k, (q = { danno: 0, s, di: new Map() }));
      q.danno += d; q.di.set(g, d); totale += d;
    }
    if (!totale) return;
    let prima: (typeof squadre extends Map<any, infer T> ? T : never) | null = null;
    for (const q of squadre.values()) if (!prima || q.danno > prima.danno) prima = q;
    // chi aiuta da fuori prende la sua parte dal 15% in su; il resto va a chi ha fatto più danno
    let resto = 1; const pagate: [typeof prima & object, number][] = [];
    for (const q of squadre.values()) if (q !== prima && q.danno / totale >= regole.farming.quotaMinimaContributo) { pagate.push([q, q.danno / totale]); resto -= q.danno / totale; }
    pagate.unshift([prima!, resto]);

    let aurei = pietra ? AUREI_PIETRA * aureiMostro(caduto.livello) * (oro ? ORO : 1) * meta : sorpresa === 'ladro' ? AUREI_PIETRA * ORO * aureiMostro(caduto.livello) : m.caso.prova(PROB_AUREI) ? (aureiMostro(caduto.livello) * tipo!.aurei * vale) / PROB_AUREI : 0;
    aurei *= m.caso.tra(0.8, 1.2) * m.s.mondo.fermento(caduto, 'aurei');

    // il bottino è di chi ha fatto più danno; si decide prima dell'esperienza, che può far salire di livello
    const primi = prima!.s.gruppo === null ? prima!.s.membri : prima!.s.membri.filter((g) => conta(g, caduto));
    const aventi = pietra ? primi.filter((g) => resa(g, caduto) > 0) : primi;
    for (const [q, parte] of pagate) {
      let chi = q.s.gruppo === null ? q.s.membri : q.s.membri.filter((g) => conta(g, caduto));
      if (!chi.length) continue;
      for (const g of chi) m.annuncia('abbattuto', { chi: g, cosa: caduto }); if (caduto.m?.ia.soloMissione) continue;   // venuto solo per chi ha la missione: la fa avanzare e basta, senza bottino
      const livelli = chi.map((g) => g.livello), n = chi.length;
      const lontani = n > 1 && Math.max(...livelli) - Math.min(...livelli) > gruppo.differenzaMassimaLivelli;
      if (lontani) {   // il gruppo resta, l'esperienza non si divide: ognuno per il danno che ha fatto
        chi = chi.filter((g) => q.di.has(g));
        for (const g of q.s.membri) if (m.ora - (g.g!.gruppo.avviso ?? -99) > 60) { g.g!.gruppo.avviso = m.ora; m.manda({ t: 'annuncio', chiave: 'gruppo.livelli_distanti', valori: { massimo: gruppo.differenzaMassimaLivelli } }, { solo: g.id }); }
      }
      chi.forEach((g, k) => {
        const mia = lontani ? parte * (q.di.get(g)! / q.danno) : parte, aff = lontani || n === 1 ? 0 : affiatamento(g), cat = catena(g), quanti = lontani ? 1 : n, quota = resa(g, caduto);
        const esp = espGruppo({ mostroLv: caduto.livello, livelli: lontani ? [g.livello] : livelli, modo: q.s.modo, affiatamento: aff, moltTipo: moltEsp * mia * (1 + cat) * m.s.mondo.fermento(caduto, 'esperienza'), expPerSalire })[lontani ? 0 : k]! * (1 + g.effetti.reduce((s, f) => s + (f.stat?.esperienza ?? 0), m.s.famigli?.vale(g, 'esperienza') ?? 0)); m.s.famigli?.cresce(g, esp);
        const bonus = BONUS_GRUPPO[quanti] ?? 0;
        if (esp > 0) m.s.giocatore.esperienza(g, esp, { base: Math.round(esp / ((1 + bonus) * (1 + aff) * (1 + cat))), bonusGruppo: bonus, affiatamento: aff, catena: cat });
        const soldi = Math.round((aurei * mia * (1 + (BONUS_AUREI[quanti] ?? 0)) * (1 + cat) * quota * (1 + (m.s.oggetti.bonus?.(g).incisioni['aurei trovati %'] ?? 0) / 100 + (m.s.famigli?.vale(g, 'aurei') ?? 0) + stelleDi(m, g))) / quanti);
        if (soldi > 0) m.s.giocatore.aurei(g, soldi);
      });
    }
    if (caduto.m?.ia.soloMissione) return; if (oro || (meta < 1 && !m.caso.prova(meta))) { if (pietra && aventi.length) m.s.oggetti.bottinoDi(caduto, aventi, true); return; }
    if (aventi.length) for (let k = sorpresa === 'antico' ? FORZIERE : 1; k > 0; k--) m.s.oggetti.bottinoDi(caduto, aventi);
  };
}
