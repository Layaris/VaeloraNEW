// Tutto insieme, senza dati finti: simulazione vera (Worker o server), interfaccia vera, suoni veri. Il mondo è solo disegnato dall'alto.
//  ?classe=ninja&nome=Aria   ?nuovo = da zero   ?rete=ws://127.0.0.1:8796/zona/valle_lumeria/1   ?tocco=1
import type { Classe, Evento, RigaFoto, SchedaEntita } from '@vaelora/protocol';
import { caricaMappa } from '@vaelora/mappe';
import { creaTrasportoLocale } from '../../../packages/sim/src/locale.ts';
import { creaTrasportoRete } from '../../../packages/sim/src/rete.ts';
import { creaAudio } from '../src/audio/index.ts';
import type { AzioneGioco } from '../src/contratti.ts';
import { apriFila, dopo } from '../src/grafica/dopo.ts';
import { creaInterfaccia } from '../src/interfaccia/index.ts';

const q = new URLSearchParams(location.search), mappa = caricaMappa('valle_lumeria'), rete = q.get('rete'), tocco = q.has('tocco') || matchMedia('(pointer: coarse)').matches;
const filo = rete ? creaTrasportoRete(rete) : creaTrasportoLocale(mappa.id, { daZero: q.has('nuovo') }), audio = creaAudio();
type Vista = SchedaEntita & Partial<RigaFoto> & { dx: number; dz: number };
const viste = new Map<number, Vista>(), conteggio: Record<string, number> = {};
let io = 0, bersaglio: number | null = null, n = 0, metri = 22, attacca = false, prossimo = 0, muove = { x: 0, z: 0 }, meta: { x: number; z: number } | null = null, mandato = 0, combattoFino = 0, yaw = Math.PI;
const me = () => viste.get(io), adesso = () => performance.now() / 1000, dista = (e: { x: number; z: number }) => Math.hypot(e.x - (me()?.x ?? 0), e.z - (me()?.z ?? 0));
const nemico = (raggio: number) => [...viste.values()].filter((e) => (e.tipo === 'mostro' || e.tipo === 'pietra') && e.azione !== 'morto' && dista(e) < raggio).sort((a, b) => dista(a) - dista(b))[0];
function mira() { const b = bersaglio === null ? undefined : viste.get(bersaglio); if (!b || b.azione === 'morto' || dista(b) > 14) bersaglio = nemico(10)?.id ?? null; const t = bersaglio === null ? undefined : viste.get(bersaglio), m = me(); return { t, dir: t && m ? Math.atan2(t.x - m.x, t.z - m.z) : m?.dir ?? 0 }; }
function passo(forza = false) {
  const m = me(); if (!m) return; let { x, z } = muove; if (meta && !x && !z) { const d = dista(meta); if (d < 1) meta = null; else { x = (meta.x - m.x) / d; z = (meta.z - m.z) / d; } }
  const fermo = !x && !z; if (!forza && (adesso() < mandato + 0.1 || (fermo && m.azione !== 'corre' && m.azione !== 'cammina'))) return; mandato = adesso(); filo.invia({ t: 'muovi', n: ++n, dx: x, dz: z, x: m.x, z: m.z });
}
function azione(a: AzioneGioco) {
  void audio.sblocca(); const s = ui.stato;
  switch (a.a) {
    // la telecamera guarda verso yaw: avanti = (sin, cos); la destra di chi guarda è (-cos, sin)
    case 'muovi': { const f = [Math.sin(yaw), Math.cos(yaw)], d = [-Math.cos(yaw), Math.sin(yaw)]; muove = { x: f[0] * a.y + d[0] * a.x, z: f[1] * a.y + d[1] * a.x }; if (a.x || a.y) meta = null; passo(true); break; }
    case 'camera': yaw -= a.dx * 0.005; break;
    case 'zoom': metri = Math.max(8, Math.min(60, metri + a.d)); break;
    case 'attacca': attacca = a.premuto; break;
    case 'abilita': { const id = s?.barra[a.casella]; if (!id) break; const { t, dir } = mira(); filo.invia({ t: 'abilita', n: ++n, id, dir, ...(t && { bersaglio: t.id, punto: { x: t.x, z: t.z } }) }); break; }
    case 'schiva': filo.invia({ t: 'schiva', n: ++n, dir: muove.x || muove.z ? Math.atan2(muove.x, muove.z) : me()?.dir ?? 0 }); break;
    case 'salta': { const m = me(); if (m) filo.invia({ t: 'muovi', n: ++n, dx: muove.x, dz: muove.z, x: m.x, z: m.z, salto: true }); break; }
    case 'pozione': filo.invia({ t: 'pozione', tipo: a.tipo }); break;
    case 'bersaglio': bersaglio = nemico(30)?.id ?? null; filo.invia({ t: 'bersaglio', id: bersaglio }); break;
    case 'raccogli': { const b = [...viste.values()].filter((e) => e.tipo === 'bottino').sort((x, y) => dista(x) - dista(y))[0]; if (b) filo.invia({ t: 'raccogli', id: b.id }); break; }
    case 'interagisci': { const p = [...viste.values()].filter((e) => e.tipo === 'png' && dista(e) < 5).sort((x, y) => dista(x) - dista(y))[0]; if (p) filo.invia({ t: 'interagisci', id: p.id }); break; }
    case 'vai': meta = { x: a.x, z: a.z }; break;
  }
}
const ui = creaInterfaccia(document.getElementById('radice')!, { invia: (c) => filo.invia(c), azione, tocco, volumi: (v) => Object.assign(audio.volumi, v) });
window.addEventListener('pointerdown', () => void audio.sblocca(), { once: true });
/** le Pietre annunciate a tutti e non ancora rotte */ const pietre = new Map<number, { x: number; z: number; livello: number }>();
filo.allaRicezione((e: Evento) => {
  conteggio[e.t] = (conteggio[e.t] ?? 0) + 1;
  switch (e.t) {
    case 'benvenuto': viste.clear(); io = e.io; bersaglio = null; break;
    case 'pietra': if (e.fase === 'rotta') pietre.delete(e.id); else pietre.set(e.id, { x: e.x, z: e.z, livello: e.livello }); break;
    case 'appare': viste.set(e.e.id, { ...e.e, dx: e.e.x, dz: e.e.z }); break;
    case 'foto': for (const r of e.righe) { const v = viste.get(r.id); if (v) Object.assign(v, r, { vita: r.vita * v.vitaMax }); } break;
    case 'colpo': if (e.a === io || e.da === io) combattoFino = adesso() + 5; break;
    case 'correggi': { const m = me(); if (m) { m.x = m.dx = e.x; m.z = m.dz = e.z; } break; }
    case 'caduto': { const v = viste.get(e.chi); if (v) v.azione = 'morto'; if (e.chi === io) { attacca = false; meta = null; } if (e.chi === bersaglio) bersaglio = null; break; }
    case 'rialzato': { const v = viste.get(e.chi); if (v) { v.x = v.dx = e.x; v.z = v.dz = e.z; v.azione = 'fermo'; } break; }
  }
  const chi = 'a' in e && typeof e.a === 'number' ? e.a : 'chi' in e && typeof e.chi === 'number' ? e.chi : 'su' in e ? e.su : undefined, v = chi === undefined ? undefined : viste.get(chi);
  audio.evento(e, v && { x: v.x, y: 0, z: v.z }); ui.evento(e); if (e.t === 'sparisce') { viste.delete(e.id); if (bersaglio === e.id) bersaglio = null; }
});
filo.invia({ t: 'entra', nome: q.get('nome') ?? 'Aldric', classe: (q.get('classe') ?? 'guerriero') as Classe, corpo: 'm', regno: 'solenne' });

const tela = document.getElementById('terra') as HTMLCanvasElement, g = tela.getContext('2d')!; let prima = performance.now(), dtMassimo = 0, quadri = 0;
/** punto del mondo → pixel CSS: ruotato come la telecamera, visto dall'alto */
function schermo(x: number, z: number): [number, number] { const m = me(), k = innerHeight / metri, a = x - (m?.dx ?? 0), b = z - (m?.dz ?? 0); return [innerWidth / 2 + (-Math.cos(yaw) * a + Math.sin(yaw) * b) * k, innerHeight / 2 - (Math.sin(yaw) * a + Math.cos(yaw) * b) * k]; }
const COLORI = { giocatore: '#f3ead2', mostro: '#c8483a', png: '#e8c050', pietra: '#ff8a2a', bottino: '#8fe08a' };
function quadro(t: number) {
  requestAnimationFrame(quadro); const dt = Math.min(0.1, (t - prima) / 1000); prima = t; quadri++; dtMassimo = Math.max(dtMassimo, dt); const w = innerWidth, h = innerHeight, k = h / metri; if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
  for (const e of viste.values()) { const a = Math.min(1, dt * 12); e.dx += (e.x - e.dx) * a; e.dz += (e.z - e.dz) * a; } passo();
  if (attacca && !ui.finestraAperta && adesso() > prossimo) { prossimo = adesso() + 0.15; const { t: b, dir } = mira(); filo.invia({ t: 'attacca', n: ++n, dir, ...(b && { bersaglio: b.id }) }); }
  g.fillStyle = '#4a5a34'; g.fillRect(0, 0, w, h); const m = me(); if (m) { g.strokeStyle = '#5c6d42'; g.beginPath(); for (let i = -40; i <= 40; i += 4) { const cx = Math.round(m.dx / 4) * 4, cz = Math.round(m.dz / 4) * 4; g.moveTo(...schermo(cx + i, cz - 40)); g.lineTo(...schermo(cx + i, cz + 40)); g.moveTo(...schermo(cx - 40, cz + i)); g.lineTo(...schermo(cx + 40, cz + i)); } g.stroke(); }
  for (const e of viste.values()) { const [x, y] = schermo(e.dx, e.dz), r = (e.tipo === 'pietra' ? 1.6 : e.tipo === 'bottino' ? 0.25 : 0.5) * k; g.globalAlpha = e.azione === 'morto' ? 0.35 : 1; g.fillStyle = COLORI[e.tipo]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (e.tipo !== 'bottino') { const [a, b] = schermo(e.dx + Math.sin(e.dir), e.dz + Math.cos(e.dir)); g.strokeStyle = '#1a130a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); } } g.globalAlpha = 1;
  if (!m) return; const inLotta = adesso() < combattoFino, borgo = mappa.sicure.some((s) => Math.hypot(m.x - s.x, m.z - s.z) < s.raggio);
  audio.ambiente(borgo ? 'borgo' : 'valle'); audio.aggiorna(dt, { x: m.dx, y: 0, z: m.dz, dir: yaw }, inLotta);
  ui.aggiorna(dt, { sulloSchermo(id, alza) { const e = viste.get(id); if (!e) return null; const [x, y] = schermo(e.dx, e.dz); return x < 0 || y < 0 || x > w || y > h ? null : { x, y: y - alza * k * 0.6, distanza: dista(e) }; }, io: { x: m.dx, z: m.dz, dir: m.dir, dirCamera: yaw }, bersaglio, luogo: borgo ? 'Borgo di Lumeria' : 'Valle di Lumeria', canale: 'Canale 1' });
}
requestAnimationFrame(quadro); setTimeout(() => { dopo(async () => {}); /* aperta vuota, la fila non riparte più (dopo.ts): nel gioco vero c'è sempre qualcosa in coda, qui no */ void apriFila(); }, 700); // come nel gioco: quello che può aspettare, dopo l'ingresso
// solo per guardare: chi prova passa da tasti e pulsanti
Object.assign(window, { GUARDA: () => ({ io, x: me()?.x, z: me()?.z, stato: ui.stato, viste: [...viste.values()], pietre: [...pietre.values()], conteggio, bersaglio, audio: audio.misure(), quadri, dtMassimo }), META: () => meta, CHIUDI: () => filo.chiudi(), UI: ui });
