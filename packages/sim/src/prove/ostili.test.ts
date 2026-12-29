// Comandi ostili e uscite nel momento sbagliato: la simulazione non deve rompersi, regalare o duplicare niente.
import { expect, test } from 'vitest';
import type { Comando } from '@vaelora/protocol';
import { creaCaso } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { creaPartita, METE_VALLE, rotto } from './partita.ts';

const uidDi = (e: Entita) => [...e.g!.stato.borsa, ...Object.values(e.g!.stato.indossato)].filter((o) => !!o).map((o) => o!.uid);
/** ricchezza del mondo: nessun oggetto due volte, nessun numero rotto o negativo */
function integro(p: ReturnType<typeof creaPartita>, dove: string) {
  const tutti = [...p.m.entita.values()], uid = tutti.flatMap((e) => (e.g ? uidDi(e) : e.b?.oggetto ? [e.b.oggetto.uid] : []));
  expect(new Set(uid).size, dove + ': oggetto duplicato').toBe(uid.length);
  for (const e of tutti) {
    expect(rotto({ ...e, g: e.g?.stato, effetti: e.effetti }, `${dove} ${e.tipo}${e.id}`)).toBe(null);
    if (e.g) { const s = e.g.stato; expect(s.aurei, dove).toBeGreaterThanOrEqual(0); expect(Number.isInteger(s.aurei), dove + ': aurei non interi').toBe(true); for (const o of [...s.borsa, ...Object.values(s.indossato)]) if (o) { expect(o.quanti, dove).toBeGreaterThan(0); expect(Number.isInteger(o.quanti), dove).toBe(true); } for (const v of Object.values(s.caratteristiche)) expect(v, dove).toBeLessThanOrEqual(90); }
  }
}
const STRANI: unknown[] = [undefined, null, NaN, Infinity, -Infinity, -1, 0, 1, 0.5, 1e9, 2 ** 53, -0, '', 'x', '__proto__', 'constructor', 'toString', [], {}, true, [null], { x: NaN, z: 1 }, { length: 5 }];
const FORME: Record<string, string[]> = {
  muovi: ['n', 'dx', 'dz', 'x', 'z', 'salto'], attacca: ['n', 'dir', 'bersaglio'], abilita: ['n', 'id', 'dir', 'punto', 'bersaglio'], schiva: ['n', 'dir'], bersaglio: ['id'], raccogli: ['id'], interagisci: ['id'], pozione: ['tipo'], indossa: ['casella'], togli: ['posto'], sposta: ['da', 'a'], butta: ['casella', 'quanti'],
  sella: [], gesto: ['id', 'con'], segnalibro: ['op', 'azione', 'quale', 'nome'], ricerca: ['op'], stalliere: ['op', 'fai', 'nome'], mestiere: ['fai', 'cosa', 'verso', 'n', 'x', 'y'], lavoro: ['op', 'fai', 'cosa', 'n', 'lista'],
  tingi: ['op', 'id'], villaggio: ['op', 'fai', 'luogo'],
  compra: ['op', 'negozio', 'voce', 'quanti'], vendi: ['op', 'casella', 'quanti'], potenzia: ['op', 'casella', 'aiuti'], veloce: ['casella', 'id'], autopozioni: ['vita', 'mana'], dividi: ['casella', 'quanti'], frammento: ['op', 'azione', 'casella', 'quale', 'frammento'], caratteristica: ['quale'], impara: ['abilita'], via: ['id'], gruppo: ['azione', 'chi', 'modo', 'ruolo'], cerca: ['azione', 'testo', 'attivita', 'da', 'a', 'ruolo', 'aperto', 'chi'], rialzati: ['dove'], rialza: ['chi'], missione: ['op', 'id', 'azione', 'scelta'], azzera: ['op'], titolo: ['op', 'id'], azzera_abilita: ['op'], duello: ['azione', 'chi', 'scommessa'], scambio: ['azione', 'chi', 'casella', 'quanti', 'uid', 'aurei', 'versione'], saggio: ['op', 'azione', 'caselle', 'abilita'], blocca: ['casella', 'si'], ordina: [], usa: ['op', 'casella', 'su', 'cere', 'abilita'], rinnovo: ['op', 'nuove'], dado: ['id', 'scelta'], riacquista: ['op', 'uid'], magazzino: ['op', 'azione', 'da', 'a'], barra: ['casella', 'id'], chat: ['canale', 'testo', 'a', 'mostra'], osserva: ['chi'], amico: ['azione', 'chi', 'nome', 'nota'], richieste: ['cosa', 'da'], assente: ['si'], bancarella: ['op', 'azione', 'scritta', 'banco', 'colore', 'merce', 'casella', 'quanti', 'prezzo', 'uid', 'chi'],
};
const BUONI: Record<string, unknown[]> = { fai: ['lancia', 'tira', 'colpo', 'smetti', 'attrezzo', 'raffina', 'gioiello', 'cucina'], cosa: ['canna', 'piccone', 'rame', 'scambio', 'osserva'], n: [0, 1, 3], lista: [['trota_di_lumeria']], dir: [0, 2], casella: [0, 1, 2, 40, 179, 180], da: [0, 1, 2, 'amici', 'nessuno'], a: [3, 50, 179, 200], quanti: [1, 5], negozio: ['mercante_generale', 'fabbro', 'maestro_armi', 'mercante_stoffe'], voce: ['pozione_rossa_1', 'spada_1'], frammento: ['frammento_eco_della_furia_1', 'frammento_eco_del_muro_5'], azione: ['metti', 'ripara', 'fondi', 'togli', 'invita', 'accetta', 'espelli', 'esci', 'capo', 'modo', 'rifiuta', 'deposita', 'preleva', 'sposta', 'ruolo', 'prendi', 'consegna', 'lascia', 'libri', 'chiedi', 'metti', 'togli', 'aurei', 'pronto', 'conferma', 'annulla', 'proponi', 'resa', 'richiamo', 'vieni', 'elenco', 'annuncia', 'ritira', 'trova', 'accogli', 'respingi', 'vai', 'nome'], attivita: ['caccia', 'covi'], aperto: [true, false], scommessa: [0, 100, 100000], aurei: [0, 5, 1000], versione: [1, 2, 3, 4], modo: ['equa', 'livello'], id: ['colpo_spaccaguardia', 'via_lama', 'caccia_1', 'caccia_2', 1, 2, 3], posto: ['arma', 'elmo'], quale: ['vit', 'for'], tipo: ['vita', 'mana'], dove: ['qui', 'villaggio'], abilita: ['colpo_spaccaguardia', 'ruota_tempesta'], op: ['a', 'b'], aiuti: [[], ['pergamena']], chi: [1, 2, 3], ruolo: ['lama', 'roccia', null], su: [0, 1, 2, 40], scelta: ['arma', 'armatura'], caselle: [[0, 0, 0], [0, 1, 2]], cere: [[], [0, 1]], canale: ['vicini', 'gruppo', 'regno', 'privato'], nome: ['Ostile', 'Nessuno'], nota: ['', 'amico'], testo: ['ciao'], mostra: [{ cosa: 'oggetto', uid: 'x' }, { cosa: 'posizione' }, { cosa: 'gruppo' }, { cosa: 'mostro', chi: 4 }] };

test('ventimila comandi rovinati: nessun errore, nessun NaN, niente dal nulla', () => {
  const p = creaPartita({ seme: 21 }), c = creaCaso(99); for (let i = 0; i < 4; i++) p.aggiungi({ nome: 'Ostile', classe: (['guerriero', 'ninja', 'eclissario', 'sciamana'] as const)[i], mete: METE_VALLE }); p.avanza(1);
  for (const { id } of p.finti) p.m.s.giocatore.aurei(p.m.giocatori.get(id)!, 1e6);   // con i soldi in tasca gli scambi vanno a segno davvero
  const png = p.m.mappa.png, tipi = Object.keys(FORME), guasti = new Map<string, string>();
  for (let k = 0; k < 20000; k++) {
    const chi = c.scegli(p.finti), e = p.m.giocatori.get(chi.id)!, t = c.scegli(tipi), cmd: Record<string, unknown> = { t };
    for (const campo of FORME[t]) cmd[campo] = c.prova(0.45) ? c.scegli(STRANI) : c.scegli(BUONI[campo] ?? STRANI);
    if (k % 50 === 0) { const q = c.scegli(png); e.x = q.x + 1; e.z = q.z; }
    try { p.sim.comando(chi.id, cmd as unknown as Comando); } catch (x) { const m = `${t}: ${(x as Error).message}`; if (!guasti.has(m)) guasti.set(m, JSON.stringify(cmd)); }
    if (k % 20 === 0) { try { p.sim.passo(); } catch (x) { const m = 'passo dopo ' + t + ': ' + (x as Error).message; if (!guasti.has(m)) guasti.set(m, (x as Error).stack!.split('\n').slice(1, 3).join(' ')); } }
    for (const { id } of p.finti) { const g = p.m.giocatori.get(id)!, r = rotto(g.g!.stato) ?? rotto([g.x, g.z, g.vita, g.dir]); if (r && !guasti.has('numero rotto ' + r)) guasti.set('numero rotto ' + r, JSON.stringify(cmd)); }
    if (k % 1000 === 0 && !guasti.size) integro(p, 'comando ' + k);
  }
  expect([...guasti].map(([m, d]) => m + '  ' + d)).toEqual([]);
}, 60000);

test('uscire e rientrare cento volte: niente memoria che cresce, stesso personaggio', () => {
  const p = creaPartita({ seme: 8 }), f = p.aggiungi({ nome: 'Compagno' }); p.avanza(3);
  let id = p.sim.entra({ t: 'entra', nome: 'Pendolare', classe: 'ninja', corpo: 'f', regno: 'solenne' }), prima = JSON.stringify(p.sim.salva(id)!.stato.borsa); const entita = p.m.entita.size;
  for (let k = 0; k < 100; k++) {
    p.sim.comando(f.io, { t: 'gruppo', azione: 'invita', chi: id }); p.sim.comando(id, { t: 'attacca', n: k, dir: 0 }); p.avanza(0.1);
    const s = p.sim.esci(id)!; expect(p.sim.ritira(id)).toEqual([]); p.sim.comando(id, { t: 'rialzati', dove: 'qui' }); p.avanza(0.1); id = p.sim.entra({ t: 'entra', nome: 'Pendolare', classe: 'ninja', corpo: 'f', regno: 'solenne' }, JSON.parse(JSON.stringify(s)));
  }
  expect(JSON.stringify(p.sim.salva(id)!.stato.borsa)).toBe(prima); expect(p.m.entita.size).toBeLessThan(entita + 5); integro(p, 'rientri');
});

test('chi picchia la Pietra e se ne va non blocca i premi degli altri', () => {
  const p = creaPartita({ seme: 14 }); for (let i = 0; i < 3; i++) p.aggiungi({ nome: 'Lotta', pietre: true, meta: { x: 35, z: -110, raggio: 25 } }); p.avanza(0.5);
  for (const { id } of p.finti) { const e = p.m.giocatori.get(id)!; while (e.livello < 6) p.m.s.giocatore.esperienza(e, e.g!.stato.espPerSalire); e.x = 30; e.z = -108; }
  const id = p.m.s.pietre.faiCadere('branco', 35, -110); p.avanza(30); const via = p.finti.splice(0, 1)[0]; p.sim.esci(via.id);
  const prima = p.finti.map((x) => x.f.visti.esperienza); expect(p.avanza(300, () => p.m.ora > 40 && !p.m.entita.has(id))).toBe(true); p.avanza(1);
  expect(p.finti.some((x, i) => x.f.visti.esperienza - prima[i] > 400)).toBe(true); integro(p, 'pietra');
}, 30000);
