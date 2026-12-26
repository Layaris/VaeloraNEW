// Una Compagnia finta per la pagina di prova (?refinta=1&compagnia=senza | invitato | carta | pronta | capo | membro): risponde come il server, senza regole. Quelle vere si provano in apps/server.
import type { Comando, DettagliCompagnia, Evento, InvitoCompagnia, PaginaVetrina, Stendardo } from '@vaelora/protocol';
import { GRADI, DATI } from '@vaelora/shared';
type C = Extract<Comando, { t: 'compagnia' }>; type E = Extract<Evento, { t: 'compagnia' }>;
const ora = () => Math.floor(Date.now() / 1000), MIA: Stendardo = [0, 4, 6, 3, 11, 1], SEGNO = { id: 7, sigla: 'BRMA', stendardo: MIA };

export function compagniaFinta(come: string, io: () => string, livello: number, manda: (e: Evento) => void) {
  const e: E = { t: 'compagnia', n: 1, mia: null, carta: null, inviti: [] }, F = DATI.compagnie.fondazione, invito = (id: number, genere: InvitoCompagnia['genere'], da: string, nome: string, sigla: string, stendardo: Stendardo): InvitoCompagnia => ({ id, genere, da, nome, sigla, stendardo, motto: '', ...(genere === 'entra' && { quanti: 8 }), scade: ora() + 80_000 });
  const riga = (nome: string, livello: number, classe: DettagliCompagnia['membri'][0]['classe'], grado: number, ore: number, dove = {}) => ({ nome, livello, classe, grado, collegato: ore < 0, visto: ora() - Math.max(0, ore) * 3600, ...dove });
  const dett: DettagliCompagnia = { membri: [riga(io(), livello, 'guerriero', come === 'capo' ? 0 : 6, -1, { mappa: 'valle_lumeria', canale: 1 }), riga('Mirelle', 33, 'sciamana', 1, -1, { mappa: 'valle_lumeria', canale: 1 }), riga('Kestrel', 35, 'ninja', 2, -1, { mappa: 'valle_lumeria', canale: 1 }), riga(come === 'capo' ? 'Aldebrando' : 'Oriana', 48, 'guerriero', come === 'capo' ? 2 : 0, come === 'capo' ? 3 : 24 * 47), riga('Vesna', 27, 'ninja', 6, -1, { mappa: 'porto_franco', canale: 2 }), riga('Massimiliano', 41, 'eclissario', 3, 30), riga('Ysolde', 12, 'sciamana', 7, 24 * 9), riga('Drusk', 19, 'eclissario', 7, 0)], richieste: [{ nome: 'Fiordaliso', livello: 22, classe: 'sciamana', quando: ora() - 7200 }, { nome: 'Tancredi', livello: 31, classe: 'guerriero', quando: ora() - 90_000 }] };
  const mia = (): NonNullable<E['mia']> => ({ ...SEGNO, nome: 'Brace Mattutina', motto: 'Chi arriva ultimo porta la legna', capo: dett.membri.find((m) => m.grado === 0)!.nome, quanti: dett.membri.length, massimo: 30, nata: ora() - 9e5, messaggio: { testo: 'Stasera alle nove si va insieme al Lago di Lumeria. Portate pozioni e un sasso per il falò.', da: 'Mirelle', quando: ora() - 8000 }, gradi: GRADI.map((g, i) => ({ puo: [...g.puo], ...(i === 3 && { nome: 'Forgiatore' }) })), grado: come === 'capo' ? 0 : 6, ...(come === 'capo' && { richieste: 2 }), ...(come === 'membro' && { assenza: { giorni: 47, a: 'Mirelle', tra: 13 } }) });
  if (come === 'capo' || come === 'membro') e.mia = mia(); if (come === 'invitato') e.inviti = [invito(11, 'entra', 'Mirelle', 'Brace Mattutina', 'BRMA', MIA), invito(12, 'firma', 'Rovena', 'Lanterne del Guado', 'LANT', [1, 3, 32, 7, 8, 1])];
  if (come === 'carta' || come === 'pronta') e.carta = { nome: 'Brace Mattutina', sigla: 'BRMA', motto: 'Chi arriva ultimo porta la legna', stendardo: MIA, firme: come === 'pronta' ? ['Mirelle', 'Kestrel', 'Aldebrando', 'Ysolde'].slice(0, F.firme) : ['Kestrel'], scade: ora() + 6.4 * 86_400 };
  const vetrina: PaginaVetrina['righe'] = ([['Lanterne del Guado', 'LANT', [1, 3, 32, 7, 8, 1], 12, 'tranquilla', 'sera', 'it', 1, 'Si gioca dopo cena, con calma. Chi inizia adesso trova compagnia.'], ['Corvi di Cenere', 'CORV', [3, 1, 20, 11, 3, 0], 30, 'guerra', 'notte', 'it', 45, 'Solo gente decisa.'], ['North Harbour', 'NHBR', [5, 2, 11, 6, 7, 0], 21, 'attiva', 'sempre', 'en', 20, 'Daily hunts, friendly people.'], ['Quercia Vecchia', 'QRCV', [6, 0, 14, 8, 1, 1], 4, 'tranquilla', 'giorno', 'it', 1, '']] as const).map(([nome, sigla, s, quanti, stile, orario, lingua, livello, testo], i) => ({ id: 20 + i, nome, sigla, stendardo: [...s] as unknown as Stendardo, motto: 'Le radici tengono', quanti, massimo: 30, vetrina: { testo, stile, orario, lingua, livello } }));
  const di = (nuovo?: number) => { e.n++; manda({ ...structuredClone(e), ...(nuovo && { nuovo }) }); };
  return {
    inizia: () => di(), SEGNO,
    invita() { e.inviti = [invito(11, 'entra', 'Mirelle', 'Brace Mattutina', 'BRMA', MIA)]; di(11); },
    comando(c: C) {
      const m = e.mia, chi = dett.membri.find((x) => x.nome === c.nome), si = (motivo?: string, dati?: unknown) => { di(); manda({ t: 'esito', op: c.op, ok: true, ...(motivo && { motivo }), ...(dati !== undefined && { dati }) }); };
      switch (c.azione) {
        case 'stato': return manda({ t: 'esito', op: c.op, ok: true, dati: structuredClone(dett) });
        case 'cerca': return manda({ t: 'esito', op: c.op, ok: true, dati: { pagina: 0, altre: false, righe: structuredClone(vetrina.filter((v) => !c.testo || v.nome.toLowerCase().includes(c.testo.toLowerCase()))) } });
        case 'chiedi': case 'ritira': for (const v of vetrina) if (v.id === c.id) v.chiesta = c.azione === 'chiedi'; return si(c.azione === 'chiedi' ? 'compagnia.chiesto' : undefined);
        case 'prepara': e.carta = { nome: c.nome!, sigla: c.sigla!.toUpperCase(), motto: c.testo ?? '', stendardo: c.stendardo!, firme: [], scade: ora() + 7 * 86_400 }; return si();
        case 'firma': return si('compagnia.firma_chiesta'); case 'invita': return si('compagnia.invitato'); case 'strappa': e.carta = null; return si();
        case 'fonda': { const f = [io(), ...e.carta!.firme]; dett.membri = dett.membri.filter((x) => f.includes(x.nome)); for (const n of f) if (!dett.membri.some((x) => x.nome === n)) dett.membri.push(riga(n, 38, 'guerriero', 6, -1, { mappa: 'valle_lumeria', canale: 1 })); dett.membri.forEach((x) => { x.grado = x.nome === io() ? 0 : 6; }); } e.mia = { ...mia(), ...e.carta!, id: 7, grado: 0, capo: io() }; delete e.mia.messaggio; e.carta = null; return si();
        case 'accetta': case 'rifiuta': e.inviti = e.inviti.filter((i) => i.id !== c.id); if (c.azione === 'accetta') { e.mia = mia(); e.inviti = []; } return si(c.azione === 'accetta' ? 'compagnia.sei_dentro' : undefined);
        case 'grado': chi!.grado = c.grado!; return si(); case 'espelli': dett.membri.splice(dett.membri.indexOf(chi!), 1); m!.quanti--; return si(); case 'comando': chi!.grado = 0; dett.membri[0]!.grado = 1; m!.grado = 1; m!.capo = chi!.nome; return si();
        case 'gradi': m!.gradi[c.grado!] = { puo: c.puo!, ...(c.testo !== '' && (c.testo ?? m!.gradi[c.grado!]!.nome) && { nome: c.testo ?? m!.gradi[c.grado!]!.nome! }) }; return si();
        case 'messaggio': m!.messaggio = { testo: c.testo!, da: io(), quando: ora() }; return si(); case 'motto': m!.motto = c.testo!; return si(); case 'stendardo': m!.stendardo = c.stendardo!; return si();
        case 'vetrina': if (c.vetrina) m!.vetrina = c.vetrina; else delete m!.vetrina; return si();
        case 'accogli': case 'respingi': dett.richieste = dett.richieste.filter((x) => x.nome !== c.nome); m!.richieste = dett.richieste.length; return si(); case 'esci': case 'sciogli': e.mia = null; return si();
      }
    },
  };
}
