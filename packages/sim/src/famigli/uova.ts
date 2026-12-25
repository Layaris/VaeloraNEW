// LE UOVA (docs/14.2, dati/famigli.json): chi le lascia, quanto sono rare, e la garanzia: dopo il triplo dei tentativi medi l'uovo arriva di sicuro.
import type { Oggetto, Rarita } from '@vaelora/protocol';
import { DATI, MOSTRI, type FonteUovo, raritaUovo, SPECIE, type SpecieFamiglio, uovoDi } from '@vaelora/shared';
import type { Entita, Mondo } from '../nucleo.ts';
import { type Caduta, fattoreLivello, personale } from '../oggetti/bottino.ts';
import { privato } from '../oggetti/privato.ts';

const G = DATI.famigli.uova.garanzia;
const CADONO = [...SPECIE.values()].filter((s) => s.fonte.uno && !s.fonte.spenta);

/** di che fonte è quello che è caduto. L'élite di un Covo conta per il Covo ripulito, non come mostro con un nome: ricompare ogni tre minuti */
function fontiDi(caduto: Entita): FonteUovo[] {
  if (caduto.tipo === 'pietra') return ['pietra']; if (!caduto.m) return []; if (caduto.m.ia?.covo) return ['covo'];
  const tipo = MOSTRI.get(caduto.m.dato)?.tipo; return tipo === 'elite' ? ['nome'] : tipo === 'capo' ? ['nome', 'capo'] : [];
}
const daTutti = (r: Rarita) => r === 'raro' || r === 'leggendario';   // come ogni raro: in gruppo si tira il dado (docs/01.6)

export function uovaDi(m: Mondo, caduto: Entita, di: Entita[]): Caduta[] {
  const fonti = fontiDi(caduto), fuori: Caduta[] = []; if (!fonti.length) return fuori;
  const chi = di.filter((e) => e.g), vale = (e: Entita) => fattoreLivello(caduto.livello - e.livello);
  const cade = (s: SpecieFamiglio, e: Entita, dado: boolean) => {
    const rarita = raritaUovo(s); fuori.push({ oggetto: m.s.oggetti.crea(uovoDi(s.id), { rarita }), di: e, dado });
    if (s.rarita === 'leggendario') m.manda({ t: 'annuncio', chiave: 'annuncio.uovo_leggendario', valori: { nome: e.nome, oggetto: s.nome } }, 'tutti');
  };
  for (const s of CADONO) {
    if (!fonti.includes(s.fonte.che) || caduto.livello < (s.fonte.dalLivello ?? 0)) continue; const uno = s.fonte.uno!;
    // un tentativo a testa dai capi, che danno a ognuno il suo; uno solo per tutti dal resto. Il conto della fortuna è di ognuno
    for (const gara of personale(caduto) ? chi.map((e) => [e]) : [chi]) {
      const buoni = gara.filter((e) => vale(e) > 0); if (!buoni.length) continue;
      for (const e of buoni) { const u = (privato(e).uova ??= {}); u[s.id] = (u[s.id] ?? 0) + vale(e); }
      const dado = daTutti(raritaUovo(s)) && buoni.length > 1, primo = m.caso.scegli(buoni);
      if (m.caso.prova(vale(primo) / uno)) { cade(s, primo, dado); if (!dado) azzera(primo, s.id); continue; }
      for (const e of buoni) if (privato(e).uova![s.id]! >= uno * G) { cade(s, e, false); azzera(e, s.id); }
    }
  }
  return fuori;
}
/** Dalla lenza: ogni pesce raro è un tentativo. Chi pesca è solo, quindi l'uovo è suo */
export function uovoPescato(m: Mondo, e: Entita, canna: number): Oggetto | null {
  for (const s of CADONO) {
    if (s.fonte.che !== 'pesca' || canna < (s.fonte.canna ?? 1)) continue; const u = (privato(e).uova ??= {}), uno = s.fonte.uno!; u[s.id] = (u[s.id] ?? 0) + 1;
    if (m.caso.prova(1 / uno) || u[s.id]! >= uno * G) { azzera(e, s.id); return m.s.oggetti.crea(uovoDi(s.id), { rarita: raritaUovo(s) }); }
  }
  return null;
}
/** ha avuto un uovo di questa specie: la sua fortuna riparte da zero */
export function azzera(e: Entita, specie: string) { const u = privato(e).uova; if (u) delete u[specie]; }
