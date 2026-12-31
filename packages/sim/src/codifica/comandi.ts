// Dal client al server. I comandi frequenti sono binari, gli altri JSON dentro una busta binaria.
// Il client è ostile: 'leggiComando' non lancia mai errori, ridà un oggetto nuovo con i soli campi previsti, oppure null.
import { QUANTE_FATTEZZE, type Comando } from '@vaelora/protocol';
import { Lettore, Scrittore } from './byte.ts';

/** docs/21.11: oltre questa misura si chiude il collegamento. */
export const MASSIMO_COMANDO = 4096;
const T = { json: 0, muovi: 1, salto: 2, attacca: 3, abilita: 4, schiva: 5, eco: 6 } as const;

export function scriviComando(c: Comando): Uint8Array<ArrayBuffer> {
  const s = new Scrittore();
  switch (c.t) {
    case 'muovi': s.u8(c.salto ? T.salto : T.muovi); s.var(c.n); s.i8(Math.round(c.dx * 127)); s.i8(Math.round(c.dz * 127)); s.pos(c.x, c.z); break;
    case 'attacca': s.u8(T.attacca); s.var(c.n); s.dir(c.dir); s.var(c.bersaglio === undefined ? 0 : c.bersaglio + 1); break;
    case 'abilita': s.u8(T.abilita); s.var(c.n); s.dir(c.dir); s.str(c.id); s.var(c.bersaglio === undefined ? 0 : c.bersaglio + 1); s.u8((c.punto ? 1 : 0) | (c.carico ? 2 : 0)); if (c.punto) s.pos(c.punto.x, c.punto.z); break;
    case 'schiva': s.u8(T.schiva); s.var(c.n); s.dir(c.dir); break;
    case 'eco': s.u8(T.eco); s.var(c.ms); break;
    default: s.u8(T.json); s.str(JSON.stringify(c));
  }
  return s.fine();
}

// ---- controlli: ognuno ridà il valore pulito o lancia
type Campo = (v: unknown) => unknown;
const no = (): never => { throw new Error('campo non valido'); };
const intero = (min: number, max: number): Campo => (v) => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : no());
const testo = (max: number, forma?: RegExp): Campo => (v) => (typeof v === 'string' && v.length > 0 && v.length <= max && (!forma || forma.test(v)) ? v : no());
const uno = (...valori: string[]): Campo => (v) => (typeof v === 'string' && valori.includes(v) ? v : no());
const lista = (f: Campo, max: number): Campo => (v) => (Array.isArray(v) && v.length <= max ? v.map((x) => f(x)) : no());
const forse = (f: Campo): Campo => (v) => (v === undefined ? undefined : f(v));
/** il viso scelto alla nascita: un numero fuori misura vale 0, e gli zeri non si scrivono */
const viso: Campo = (v) => {
  if (typeof v !== 'object' || v === null) return no();
  const r: Record<string, number> = {}; for (const [k, n] of Object.entries(QUANTE_FATTEZZE)) { const q = (v as Record<string, unknown>)[k]; if (typeof q === 'number' && Number.isInteger(q) && q > 0 && q < n) r[k] = q; }
  return Object.keys(r).length ? r : undefined;
};
const id = intero(0, 2 ** 48), numero = intero(0, 2 ** 48), codice = testo(64, /^[\w.:-]+$/), casella = intero(0, 999), quanti = intero(1, 9999);
const quanti0 = intero(0, 9999), misura = (min: number, max: number): Campo => (v) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : no());
const vero: Campo = (v) => (typeof v === 'boolean' ? v : no());
const posto = uno('arma', 'mano2', 'elmo', 'armatura', 'stivali', 'bracciali', 'collana', 'orecchini', 'cintura', 'anello', 'mantello');
/** quante lettere sul cartello di una bancarella */ const SCRITTA = 32; const prezzo = intero(1, 2 ** 40);
/** via i caratteri di controllo e quelli che rovesciano il testo */
export const PULISCI = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;
/** Completo per forza: un comando nuovo nel contratto senza la sua riga qui non passa il controllo dei tipi (e verrebbe scartato). */
/** Lettere, cifre, spazio, apostrofo e trattino; comincia con una lettera, da 2 a 16. La stessa regola vale da soli e in rete. */
const nome = testo(16, /^\p{L}[\p{L}\p{N} '-]{1,15}$/u);
/** una riga scritta da chi gioca, senza caratteri di controllo: la misura giusta la guarda chi decide */ const riga = (massimo: number): Campo => (v) => (typeof v === 'string' && v.length <= massimo ? v.replace(PULISCI, '').trim() : no());
export const nomeValido = (v: unknown): boolean => { try { nome(v); return true; } catch { return false; } };
const FORME: Record<Exclude<Comando['t'], 'muovi' | 'attacca' | 'abilita' | 'schiva' | 'eco'>, Record<string, Campo>> = {
  entra: { nome, classe: uno('guerriero', 'ninja', 'eclissario', 'sciamana'), corpo: uno('m', 'f'), regno: uno('solenne', 'umbrar'), fattezze: forse(viso), gettone: forse(testo(64, /^[\w-]{22,64}$/)) },
  bersaglio: { id: (v) => (v === null ? null : id(v)) }, raccogli: { id }, interagisci: { id },
  pozione: { tipo: uno('vita', 'mana') }, indossa: { casella }, togli: { posto }, sposta: { da: casella, a: casella }, butta: { casella, quanti }, blocca: { casella, si: vero }, ordina: {},
  usa: { op: codice, casella, su: forse(casella), cere: forse(lista(intero(0, 9), 4)), abilita: forse(codice), scelta: forse(testo(64)) }, rinnovo: { op: codice, nuove: vero }, dado: { id, scelta: uno('serve', 'vorrei', 'passo') },
  riacquista: { op: codice, uid: testo(64) }, magazzino: { op: codice, azione: uno('deposita', 'preleva', 'sposta'), da: casella, a: forse(casella) }, taschino: { op: codice, azione: uno('metti', 'togli', 'sposta'), da: casella, a: forse(casella) }, barra: { casella, id: (v) => (v === null ? null : codice(v)) }, veloce: { casella, id: (v) => (v === null ? null : codice(v)) }, autopozioni: { vita: misura(0, 0.99), mana: misura(0, 0.99) }, dividi: { casella, quanti },
  compra: { op: codice, negozio: codice, voce: codice, quanti }, vendi: { op: codice, casella, quanti }, potenzia: { op: codice, casella, aiuti: lista(codice, 8) }, frammento: { op: codice, azione: uno('metti', 'togli', 'ripara', 'fondi'), casella: forse(casella), quale: forse(intero(0, 9)), frammento: forse(codice) },
  villaggio: { op: codice, fai: uno('carro', 'stelle', 'pagina', 'fuochi', 'titolo'), luogo: forse(codice) }, tingi: { op: codice, id: (v) => (v === null ? null : codice(v)) }, caratteristica: { quale: uno('vit', 'int', 'for', 'des') }, impara: { abilita: codice }, via: { id: codice, op: forse(codice) }, variante: { op: codice, abilita: codice, quale: intero(0, 1) }, preset: { op: codice, azione: uno('salva', 'indossa'), quale: intero(0, 2) },
  gruppo: { azione: uno('invita', 'accetta', 'rifiuta', 'esci', 'espelli', 'capo', 'modo', 'ruolo', 'richiamo', 'vieni'), chi: forse(id), modo: forse(uno('equa', 'livello')), ruolo: (v) => (v === undefined || v === null ? v : codice(v)) },
  cerca: { azione: uno('elenco', 'annuncia', 'ritira', 'trova', 'lascia', 'chiedi', 'accogli', 'respingi'), testo: forse((v) => (typeof v === 'string' && v.length <= 200 ? v.replace(PULISCI, '').trim() : no())), attivita: forse(codice), da: forse(intero(1, 999)), a: forse(intero(1, 999)), ruolo: forse(uno('resiste', 'cura', 'colpisce')), aperto: forse(vero), chi: forse(id) },
  ignora: { op: codice, nome, si: vero }, segnala: { op: codice, nome, perche: uno('insulti', 'pubblicita', 'imbroglio', 'altro') },
  rialzati: { dove: uno('qui', 'villaggio') }, rialza: { chi: id }, missione: { op: codice, id: codice, azione: uno('prendi', 'consegna', 'lascia', 'parla'), scelta: forse(codice) }, azzera: { op: codice }, titolo: { op: codice, id: (v) => (v === null ? null : codice(v)) }, azzera_abilita: { op: codice }, gesto: { id: codice, con: forse(id) }, segnalibro: { op: codice, azione: uno('metti', 'togli', 'nome', 'vai'), quale: intero(0, 20), nome: forse((v) => (typeof v === 'string' && v.length <= 60 ? v.replace(PULISCI, '').trim() : no())) }, ricerca: { op: codice }, sella: {}, stalliere: { op: codice, fai: uno('prestito', 'prova', 'compra', 'nome'), nome: forse(nome) }, modo: { modo: uno('pace', 'regno', 'libera', 'vendetta') }, duello: { azione: uno('proponi', 'accetta', 'rifiuta', 'resa'), chi: forse(id), scommessa: forse(numero) }, scambio: { azione: uno('chiedi', 'accetta', 'rifiuta', 'metti', 'togli', 'aurei', 'pronto', 'conferma', 'annulla'), chi: forse(id), casella: forse(casella), quanti: forse(quanti), uid: forse(testo(64)), aurei: forse(numero), versione: forse(numero) }, mestiere: { fai: uno('lancia', 'tira', 'colpo', 'smetti'), cosa: forse(codice), verso: (v) => (v === undefined || v === null ? v : misura(-7, 7)(v)), n: forse(quanti0), x: forse(misura(-2, 2)), y: forse(misura(-2, 2)) }, lavoro: { op: codice, fai: uno('attrezzo', 'raffina', 'gioiello', 'cucina'), cosa: forse(codice), n: forse(quanti), lista: forse(lista(codice, 8)) }, saggio: { op: codice, azione: uno('libri'), caselle: lista(casella, 8), abilita: codice },
  osserva: { chi: id }, amico: { azione: uno('chiedi', 'accetta', 'rifiuta', 'togli', 'nota', 'elenco'), chi: forse(id), nome: forse(nome), nota: forse((v) => (typeof v === 'string' && v.length <= 60 ? v.replace(PULISCI, '').trim() : no())) },
  richieste: { cosa: uno('scambio', 'gruppo', 'duello', 'amicizia', 'sussurri', 'osserva', 'compagnia'), da: uno('tutti', 'amici', 'nessuno') }, assente: { si: vero },
  compagnia: { op: codice, azione: uno('stato', 'prepara', 'firma', 'strappa', 'fonda', 'invita', 'accetta', 'rifiuta', 'esci', 'espelli', 'comando', 'sciogli', 'grado', 'gradi', 'messaggio', 'motto', 'stendardo', 'vetrina', 'cerca', 'chiedi', 'ritira', 'accogli', 'respingi', 'dona_esp', 'dona_aurei', 'deposito', 'metti', 'prendi', 'tesoro', 'registro', 'gradi2', 'costruisci', 'sala', 'sfida', 'sfida_si', 'sfida_no', 'sfida_ritira', 'campo', 'diario'), quanti: forse(intero(1, 1e12)), casella: forse(casella), uid: forse(testo(64)), puo2: forse(lista(uno('vedere', 'prendere', 'tesoro', 'guerre', 'costruire'), 5)), limite: forse(intero(0, 99)), modo: forse(uno('campo', 'arena', 'stendardo', 'assedio')), misura: forse(intero(1, 1000)), posta: forse(intero(0, 1e9)), stanza: forse(testo(20)), nome: forse(riga(60)), sigla: forse(riga(20)), testo: forse(riga(400)), id: forse(id), grado: forse(intero(0, 20)), puo: forse(lista(uno('invitare', 'espellere', 'annunci'), 3)), stendardo: forse(lista(intero(0, 999), 6)), pagina: forse(casella),
    vetrina: forse((v) => { if (v === null) return null; const q = v as Record<string, unknown>; return { testo: riga(400)(q?.testo), stile: codice(q?.stile), orario: codice(q?.orario), lingua: codice(q?.lingua), livello: intero(1, 999)(q?.livello) }; }) },
  bancarella: { op: codice, azione: uno('apri', 'metti', 'togli', 'prezzo', 'chiudi', 'amplia', 'compra'), scritta: forse((v) => testo(SCRITTA)((testo(SCRITTA * 2)(v) as string).replace(PULISCI, '').trim())), banco: forse(intero(0, 20)), colore: forse(intero(0, 20)), merce: forse(lista((v) => { const m = v as Record<string, unknown>; return { casella: casella(m?.casella), quanti: quanti(m?.quanti), prezzo: prezzo(m?.prezzo) }; }, 80)), casella: forse(casella), quanti: forse(quanti), prezzo: forse(prezzo), uid: forse(testo(64)), chi: forse(id) },
  mercato: { op: codice, azione: uno('cerca', 'compra'), id: forse(lista(codice, 50)), tipo: forse(codice), livelloMin: forse(casella), livelloMax: forse(casella), piuMin: forse(casella), piuMax: forse(casella), prezzoMin: forse(prezzo), prezzoMax: forse(prezzo), incisioni: forse(lista((v) => { const i = v as Record<string, unknown>; return { tipo: testo(40)(i?.tipo), valore: misura(0, 1e6)(i?.valore) }; }, 5)), ordine: forse(uno('prezzo', 'prezzo_giu', 'livello')), pagina: forse(casella), di: forse(nome), uid: forse(testo(64)), prezzo: forse(prezzo) },
  allenamento: { op: codice, azione: uno('entra', 'esci'), via: forse(testo(40)) },
  posta: { op: codice, azione: uno('leggi', 'scrivi', 'prendi', 'butta'), n: forse(id), a: forse(nome), testo: forse(riga(200)), aurei: forse(intero(0, 2 ** 40)), casella: forse(casella), quanti: forse(quanti) },
  aste: { op: codice, azione: uno('aste', 'ordini', 'mie', 'valore', 'metti', 'offri', 'lascia', 'ordina', 'vendi', 'annulla', 'ritira'), id: forse(lista(codice, 50)), tipo: forse(codice), livelloMin: forse(casella), livelloMax: forse(casella), piuMin: forse(casella), prezzoMin: forse(prezzo), prezzoMax: forse(prezzo), incisioni: forse(lista((v) => { const i = v as Record<string, unknown>; return { tipo: testo(40)(i?.tipo), valore: misura(0, 1e6)(i?.valore) }; }, 5)), ordine: forse(uno('finisce', 'nuove', 'prezzo', 'prezzo_giu', 'livello')), pagina: forse(casella), n: forse(id), cosa: forse(codice), piu: forse(casella), casella: forse(casella), quanti: forse(quanti), prezzo: forse(prezzo), subito: forse(prezzo) },
  cripta: { op: codice, azione: uno('guarda', 'apri', 'rientra', 'esci', 'premio'), scelta: forse(intero(0, 9)) },
  guerra: { op: codice, azione: uno('guarda', 'partecipa', 'ritira', 'entra', 'esci', 'fiaccola') },
  famiglio: { op: codice, azione: uno('chiama', 'congeda', 'nome', 'blocca', 'riccio', 'prepara', 'fondi', 'nutri', 'accarezza', 'cova', 'scalda', 'schiudi', 'riprendi'), uid: forse(testo(64)), altro: forse(testo(64)), aspetto: forse(testo(64)), nome: forse(nome), si: forse(vero) },
  chat: { canale: uno('vicini', 'gruppo', 'compagnia', 'commercio', 'regno', 'privato'), a: forse(nome), mostra: forse((v) => { const m = v as Record<string, unknown>, uid = m?.uid === undefined ? {} : { uid: testo(64)(m.uid) }, chi = m?.chi === undefined ? {} : { chi: id(m.chi) }; return { cosa: uno('oggetto', 'posizione', 'gruppo', 'mostro')(m?.cosa), ...uid, ...chi }; }), testo: (v) => testo(200)((testo(400)(v) as string).replace(PULISCI, '').trim()) },
};
function pulisci(v: unknown): Comando {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return no();
  const t = (v as { t?: unknown }).t;
  if (typeof t !== 'string' || !Object.hasOwn(FORME, t)) return no();
  const r: Record<string, unknown> = { t };
  for (const [k, f] of Object.entries(FORME[t as keyof typeof FORME])) { const x = f(Object.hasOwn(v, k) ? (v as Record<string, unknown>)[k] : undefined); if (x !== undefined) r[k] = x; }
  return r as Comando;
}

export function leggiComando(b: ArrayBuffer | Uint8Array): Comando | null {
  const byte = b instanceof Uint8Array ? b : new Uint8Array(b);
  if (!byte.length || byte.length > MASSIMO_COMANDO) return null;
  try {
    const l = new Lettore(byte), tipo = l.u8();
    const bersaglio = () => { const n = l.var(); return n ? { bersaglio: n - 1 } : {}; };
    let c: Comando;
    switch (tipo) {
      case T.muovi: case T.salto: {
        const n = l.var(); let dx = l.i8() / 127, dz = l.i8() / 127; const lungo = Math.hypot(dx, dz);
        if (lungo > 1) { dx /= lungo; dz /= lungo; }                            // mai più veloce del dovuto
        c = { t: 'muovi', n, dx, dz, ...l.pos(), ...(tipo === T.salto && { salto: true }) }; break;
      }
      case T.attacca: c = { t: 'attacca', n: l.var(), dir: l.dir(), ...bersaglio() }; break;
      case T.abilita: {
        const n = l.var(), dir = l.dir(), id = codice(l.str(64)) as string, b = bersaglio(), f = l.u8(); if (f > 3) return null;
        c = { t: 'abilita', n, id, dir, ...b, ...(f & 1 && { punto: l.pos() }), ...(f & 2 && { carico: true }) }; break;
      }
      case T.schiva: c = { t: 'schiva', n: l.var(), dir: l.dir() }; break;
      case T.eco: c = { t: 'eco', ms: l.var() }; break;
      case T.json: c = pulisci(JSON.parse(l.str(MASSIMO_COMANDO))); break;
      default: return null;
    }
    return l.finito ? c : null;
  } catch { return null; }
}
