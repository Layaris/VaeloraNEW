// Un giocatore finto: vede solo gli eventi e manda solo comandi, come un vero client. Serve alle prove e agli strumenti di misura.
import type { Classe, Comando, Evento, IdEntita, SchedaEntita, StatoGiocatore, StatoGruppo } from '@vaelora/protocol';

export interface OpzioniFinto {
  nome: string; classe?: Classe;
  /** punto attorno a cui cacciare */ meta?: { x: number; z: number; raggio: number };
  /** zone di caccia dal livello in su: si passa all'ultima adatta */ mete?: { livello: number; x: number; z: number; raggio: number }[];
  /** colpisce prima le Pietre che i mostri */ pietre?: boolean;
  /** livello massimo dei mostri da attaccare rispetto al proprio */ sopra?: number;
  via?: string; raccoglie?: boolean;
}
type Vista = SchedaEntita & { morto?: boolean };
const PORTATA = 2.2, INSEGUE = 45;

export function creaFinto(invia: (c: Comando) => void, o: OpzioniFinto) {
  const vede = new Map<IdEntita, Vista>(); let io = 0, stato: StatoGiocatore | null = null, gruppo: StatoGruppo | null = null, n = 0, x = 0, z = 0, ora = 0, morto = false, cadutoA = 0, ultimoMuovi = '', op = 0, pensa = 0, bloccato = 0, giro = 0, tentativi = 0, liberi = 0, px = 0, pz = 0;
  const visti = { uccisi: 0, morti: 0, raccolti: 0, esperienza: 0, eventi: 0, inviti: 0 };
  const dista = (e: { x: number; z: number }) => Math.hypot(e.x - x, e.z - z);
  const muovi = (dx: number, dz: number) => { const f = `${dx.toFixed(1)},${dz.toFixed(1)}`; if (f === ultimoMuovi) return; ultimoMuovi = f; invia({ t: 'muovi', n: ++n, dx, dz, x, z }); };
  function versoCui(e: { x: number; z: number }) { const d = dista(e) || 1; muovi((e.x - x) / d, (e.z - z) / d); }

  /** va verso un punto; se una casa o una roccia lo ferma, la aggira di lato: ogni volta più a lungo, e dopo due tentativi dall'altra parte */
  function cammina(e: { x: number; z: number }) {
    if (Math.hypot(x - px, z - pz) < 0.3) { if (++bloccato > 8) { bloccato = 0; tentativi++; giro = 6 * Math.min(6, tentativi); } } else { bloccato = 0; if (giro <= 0 && ++liberi > 40) { tentativi = 0; liberi = 0; } } px = x; pz = z;
    if (giro > 0) { giro--; const dir = Math.atan2(e.x - x, e.z - z), lato = Math.floor((tentativi - 1) / 2) % 2 ? -1 : 1; muovi(Math.cos(dir) * lato, -Math.sin(dir) * lato); } else versoCui(e);
  }

  return {
    visti, vede,
    get io() { return io; }, get stato() { return stato; }, get gruppo() { return gruppo; }, get morto() { return morto; }, get dove() { return { x, z }; },
    entra() { invia({ t: 'entra', nome: o.nome, classe: o.classe ?? 'guerriero', corpo: 'm', regno: 'solenne' }); },
    evento(e: Evento) {
      visti.eventi++;
      switch (e.t) {
        case 'benvenuto': io = e.io; stato = e.stato; ora = e.ora; vede.clear(); ultimoMuovi = ''; break;
        case 'appare': vede.set(e.e.id, { ...e.e }); if (e.e.id === io) { x = e.e.x; z = e.e.z; } break;
        case 'sparisce': vede.delete(e.id); break;
        case 'foto': ora = e.ora; for (const r of e.righe) { const v = vede.get(r.id); if (v) { v.x = r.x; v.z = r.z; v.vita = r.vita * v.vitaMax; v.morto = r.azione === 'morto'; } if (r.id === io) { x = r.x; z = r.z; } } break;
        case 'correggi': x = e.x; z = e.z; break;
        case 'stato': if (stato) Object.assign(stato, e.stato); break;
        case 'gruppo': if (e.invito) { visti.inviti++; invia({ t: 'gruppo', azione: 'accetta', chi: e.invito.da }); } else gruppo = e.gruppo; break;
        case 'caduto': { const v = vede.get(e.chi); if (v) v.morto = true; if (e.chi === io) { morto = true; cadutoA = ora; visti.morti++; } else if (e.da === io) visti.uccisi++; break; }
        case 'rialzato': if (e.chi === io) { morto = false; x = e.x; z = e.z; ultimoMuovi = ''; } break;
        case 'esperienza': visti.esperienza += e.quanta; break;
        case 'esito': if (e.op === 'raccogli' && e.ok) visti.raccolti++; break;
        default: break;
      }
    },
    /** decide 5 volte al secondo */
    passo(adesso: number) {
      if (!stato || adesso < pensa) return; pensa = adesso + 0.2; ora = Math.max(ora, adesso);
      if (morto) { if (ora - cadutoA > 6) invia({ t: 'rialzati', dove: 'villaggio' }); return; }
      if (stato.puntiCaratteristica > 0) invia({ t: 'caratteristica', quale: stato.livello % 2 ? 'for' : 'vit' });
      if (!stato.via && stato.livello >= 5 && o.via) invia({ t: 'via', id: o.via });
      if (stato.puntiAbilita > 0 && stato.via) { const a = stato.abilita.filter((y) => y.livello < 10)[Math.floor(op++) % Math.max(1, stato.abilita.length)]; if (a) invia({ t: 'impara', abilita: a.id }); }
      if (stato.vita < stato.vitaMax * 0.45 && stato.pozioni.vita > 0 && ora % 1 < 0.21) invia({ t: 'pozione', tipo: 'vita' });
      const zona = o.mete?.filter((q) => q.livello <= stato!.livello).at(-1) ?? o.meta;
      const lista = [...vede.values()].filter((e) => !e.morto), sopra = o.sopra ?? 3;
      if (o.raccoglie !== false) { const b = lista.find((e) => e.tipo === 'bottino' && dista(e) < 6); if (b) { if (dista(b) < 1.6) invia({ t: 'raccogli', id: b.id }); else { versoCui(b); return; } } }
      const voto = (e: Vista) => dista(e) - (o.pietre && e.tipo === 'pietra' ? 200 : 0);
      const nemici = lista.filter((e) => (e.tipo === 'mostro' && e.livello <= stato!.livello + sopra || e.tipo === 'pietra' && o.pietre) && dista(e) < INSEGUE && !(zona && Math.hypot(e.x - zona.x, e.z - zona.z) > zona.raggio)).sort((a, b) => voto(a) - voto(b) || a.id - b.id);
      const b = nemici[0];
      // riposo: con poca vita e nessuno addosso si aspetta
      if (stato.vita < stato.vitaMax * 0.4 && (!b || dista(b) > 9) && !o.pietre) { muovi(0, 0); return; }
      if (!b) { if (zona && Math.hypot(zona.x - x, zona.z - z) > 4) cammina(zona); else muovi(0, 0); return; }
      const raggio = b.tipo === 'pietra' ? 1.6 : 0.6, dir = Math.atan2(b.x - x, b.z - z);
      if (dista(b) > PORTATA + raggio) {
        cammina(b); return;
      }
      muovi(0, 0);
      const a = stato.abilita.find((y) => y.livello > 0 && y.prontaA <= ora && y.mana * stato!.manaMax <= stato!.mana);
      if (a) invia({ t: 'abilita', n: ++op, id: a.id, dir, bersaglio: b.id }); else invia({ t: 'attacca', n: ++op, dir, bersaglio: b.id });
    },
  };
}
export type Finto = ReturnType<typeof creaFinto>;
