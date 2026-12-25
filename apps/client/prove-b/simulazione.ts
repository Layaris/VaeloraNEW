// Vista dall'alto per provare tutta la simulazione senza grafica 3D. Pagina di lavoro: i testi non passano dai file di lingua.
import type { Classe, Comando, Evento, FormaPericolo, Regno, RigaFoto, SchedaEntita, StatoGiocatore, StatoGruppo, Trasporto } from '@vaelora/protocol';
import { caricaMappa } from '@vaelora/mappe';
import { creaTrasportoLocale } from '../../../packages/sim/src/locale.ts';

const q = new URLSearchParams(location.search), mappa = caricaMappa('valle_lumeria');
const rete = q.get('rete');
const nuova = async (): Promise<Trasporto> => rete ? (await import('../../../packages/sim/src/rete.ts')).creaTrasportoRete(rete) : creaTrasportoLocale(mappa.id, { daZero: q.has('nuovo'), seme: q.has('seme') ? +q.get('seme')! : undefined });
const filo = await nuova();

type Vista = SchedaEntita & Partial<RigaFoto> & { dx: number; dz: number };
const viste = new Map<number, Vista>(), registro: string[] = [];
const numeri: { x: number; z: number; testo: string; colore: string; nato: number }[] = [];
const pericoli: { forma: FormaPericolo; x: number; z: number; dir: number; durata: number; nato: number }[] = [];
let io = 0, stato: StatoGiocatore | null = null, gruppo: StatoGruppo | null = null, scarto = 0, bersaglio: number | null = null;
let eventi = 0, inviati = 0, correzioni = 0, zoom = +(q.get('zoom') ?? 15), n = 0, op = 0;
const conteggio: Record<string, number> = {};
const secondi = () => performance.now() / 1000, oraServer = () => secondi() + scarto;
const manda = (c: Comando) => { inviati++; filo.invia(c); };
const scrivi = (r: string) => { registro.unshift(r); registro.length = Math.min(registro.length, 40); };
const nome = (id?: number) => (id === undefined ? '' : id === io ? 'tu' : viste.get(id)?.nome ?? '#' + id);
const numero = (id: number, testo: string, colore: string) => { const e = viste.get(id); if (e) numeri.push({ x: e.x, z: e.z, testo, colore, nato: secondi() }); };

filo.allaRicezione((e: Evento) => {
  eventi++; conteggio[e.t] = (conteggio[e.t] ?? 0) + 1;
  switch (e.t) {
    case 'benvenuto': viste.clear(); io = e.io; stato = e.stato; scarto = e.ora - secondi(); scrivi(`benvenuto ${e.stato.nome}, livello ${e.stato.livello}`); (window as any).PRONTO = true; break;
    case 'appare': viste.set(e.e.id, { ...e.e, dx: e.e.x, dz: e.e.z }); break;
    case 'sparisce': viste.delete(e.id); if (bersaglio === e.id) bersaglio = null; break;
    case 'foto': for (const r of e.righe) { const v = viste.get(r.id); if (v) { const { vita, ...resto } = r; Object.assign(v, resto, { vita: vita * v.vitaMax }); } } break;
    case 'mossa': if (e.chi === io) scrivi(`mossa ${e.mossa} (${e.durata.toFixed(2)} s)`); break;
    case 'pericolo': pericoli.push({ ...e, nato: secondi() }); break;
    case 'colpo': { const v = viste.get(e.a); if (v) v.vita = e.vita; numero(e.a, e.tipo === 'mancato' ? 'mancato' : (e.tipo === 'cura' ? '+' : '') + Math.round(e.danno) + (e.critico ? '!' : ''), e.tipo === 'cura' ? '#7fe08a' : e.a === io ? '#ff7a6b' : e.critico ? '#ffd23f' : '#fff'); break; }
    case 'effetto': if (e.attivo) numero(e.su, e.id, '#9fc6ff'); break;
    case 'caduto': scrivi(`caduto: ${nome(e.chi)} per mano di ${nome(e.da)}`); break;
    case 'rialzato': scrivi(`rialzato: ${nome(e.chi)}`); break;
    case 'esperienza': scrivi(`esperienza +${e.quanta} (catena ${e.catena}, gruppo ${e.bonusGruppo})`); break;
    case 'livello': { const v = viste.get(e.chi); if (v) v.livello = e.livello; scrivi(`LIVELLO ${e.livello}: ${nome(e.chi)}`); break; }
    case 'pietra': scrivi(`pietra ${e.fase} liv. ${e.livello} a ${Math.round(e.x)},${Math.round(e.z)}${e.ondata ? ' ondata ' + e.ondata : ''}`); break;
    case 'stato': if (stato) Object.assign(stato, e.stato); break;
    case 'gruppo': gruppo = e.gruppo; scrivi(e.invito ? `invito in gruppo da ${e.invito.nome}` : `gruppo: ${e.gruppo?.membri.length ?? 0}`); break;
    case 'esito': if (e.op !== 'abilita') scrivi(`esito ${e.op}: ${e.ok ? 'sì' : 'no'} ${e.motivo ?? ''}`); break;
    case 'correggi': { correzioni++; const v = viste.get(io); if (v) { v.x = e.x; v.z = e.z; } break; }
    case 'chat': scrivi(`[${e.canale}] ${e.da}: ${e.testo}`); break;
    case 'annuncio': scrivi(`annuncio ${e.chiave} ${JSON.stringify(e.valori ?? {})}`); break;
    case 'eco': scarto = e.ora - secondi(); break;
  }
});
manda({ t: 'entra', nome: q.get('nome') ?? 'Prova', classe: (q.get('classe') ?? 'guerriero') as Classe, corpo: 'f', regno: (q.get('regno') ?? 'solenne') as Regno });

const tasti = new Set<string>();
const punta = { x: 0, y: 0 };
const nemici = () => { const me = viste.get(io); return me ? [...viste.values()].filter((e) => e.id !== io && (e.tipo === 'mostro' || e.tipo === 'pietra' || e.ostile) && e.vita > 0 && e.azione !== 'morto').sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)) : []; };
const verso = () => { const me = viste.get(io), b = viste.get(bersaglio ?? -1); if (!me) return 0; return b ? Math.atan2(b.x - me.x, b.z - me.z) : me.dir; };
const piuVicino = (tipo: string) => { const me = viste.get(io)!; return [...viste.values()].filter((e) => e.tipo === tipo).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; };
const mira = () => { if (!viste.has(bersaglio ?? -1)) { bersaglio = nemici()[0]?.id ?? null; manda({ t: 'bersaglio', id: bersaglio }); } return bersaglio ?? undefined; };
const attacca = () => { const b = mira(); manda({ t: 'attacca', n: ++n, dir: verso(), ...(b !== undefined && { bersaglio: b }) }); };
const azioni: Record<string, () => void> = {
  ' ': attacca, shift: () => manda({ t: 'schiva', n: ++n, dir: direzione() ?? verso() }), q: () => manda({ t: 'pozione', tipo: 'vita' }), r: () => manda({ t: 'pozione', tipo: 'mana' }),
  e: () => { for (const b of viste.values()) if (b.tipo === 'bottino') manda({ t: 'raccogli', id: b.id }); }, f: () => { const p = piuVicino('png'); if (p) manda({ t: 'interagisci', id: p.id }); },
  tab: () => { const v = nemici(); bersaglio = v[(v.findIndex((e) => e.id === bersaglio) + 1) % (v.length || 1)]?.id ?? null; manda({ t: 'bersaglio', id: bersaglio }); }, v: () => manda({ t: 'rialzati', dove: 'villaggio' }),
};
for (let i = 1; i <= 6; i++) azioni[i] = () => {
  const id = stato?.barra[i - 1] ?? stato?.abilita[i - 1]?.id; if (!id) return;
  const b = mira(), v = viste.get(b ?? -1); manda({ t: 'abilita', n: ++n, id, dir: verso(), ...(b !== undefined && { bersaglio: b }), ...(v && { punto: { x: v.x, z: v.z } }) });
};
window.addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); if (azioni[k]) { e.preventDefault(); if (!e.repeat || k === ' ') azioni[k](); } tasti.add(k); });
window.addEventListener('keyup', (e) => tasti.delete(e.key.toLowerCase())); window.addEventListener('blur', () => tasti.clear());
window.addEventListener('wheel', (e) => { zoom = Math.min(40, Math.max(1.5, zoom * (e.deltaY < 0 ? 1.15 : 0.87))); });
window.addEventListener('pointermove', (e) => { punta.x = e.clientX; punta.y = e.clientY; }); window.addEventListener('pointerdown', attacca);
/** nord (-Z) in alto, est (+X) a destra */
const asse = () => ({ x: +tasti.has('d') - +tasti.has('a'), z: +tasti.has('s') - +tasti.has('w') });
const direzione = () => { const a = asse(); return a.x || a.z ? Math.atan2(a.x, a.z) : null; };
let fermo = true;
setInterval(() => {
  const me = viste.get(io); if (!me) return;
  const a = asse(), l = Math.hypot(a.x, a.z) || 1;
  if (!a.x && !a.z && fermo) return; fermo = !a.x && !a.z;
  // Questa pagina non fa previsione: come posizione prevista manda quella ricevuta, un po' avanti.
  filo.invia({ t: 'muovi', n: ++n, dx: a.x / l, dz: a.z / l, x: me.x, z: me.z }); inviati++;
}, 50);
setInterval(() => manda({ t: 'eco', ms: Math.round(performance.now()) }), 2000);

const tela = document.getElementById('tela') as HTMLCanvasElement, g = tela.getContext('2d')!;
const COLORI: Record<string, string> = { giocatore: '#5fc3ff', mostro: '#e2574c', png: '#f0c95a', pietra: '#c07bff', bottino: '#8ef0a0' };
function forma(f: FormaPericolo) {
  g.beginPath();
  if (f.tipo === 'cerchio') g.arc(0, 0, f.raggio, 0, 7);
  else if (f.tipo === 'anello') { g.arc(0, 0, f.raggio, 0, 7); g.arc(0, 0, f.interno, 0, 7, true); }
  else if (f.tipo === 'cono') { g.moveTo(0, 0); g.arc(0, 0, f.raggio, Math.PI / 2 - f.angolo / 2, Math.PI / 2 + f.angolo / 2); g.closePath(); }
  else g.rect(-f.larghezza / 2, 0, f.larghezza, f.lunghezza);
}
function disegna() {
  requestAnimationFrame(disegna);
  const d = devicePixelRatio, w = innerWidth, h = innerHeight; if (tela.width !== w * d) { tela.width = w * d; } if (tela.height !== h * d) tela.height = h * d;
  g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#26332a'; g.fillRect(0, 0, w, h);
  const me = viste.get(io); if (!me) return;
  for (const e of viste.values()) { e.dx += (e.x - e.dx) * 0.3; e.dz += (e.z - e.dz) * 0.3; }
  const ora = secondi();
  g.save(); g.translate(w / 2, h / 2); g.scale(zoom, zoom); g.translate(-me.dx, -me.dz); g.lineWidth = 1.5 / zoom;
  g.strokeStyle = '#ffffff10'; g.beginPath(); for (let i = -256; i <= 256; i += 16) { g.moveTo(i, -256); g.lineTo(i, 256); g.moveTo(-256, i); g.lineTo(256, i); } g.stroke();
  g.strokeStyle = '#d8c27a'; g.strokeRect(-mappa.lato / 2, -mappa.lato / 2, mappa.lato, mappa.lato);
  for (const s of mappa.sicure) { g.fillStyle = '#7fc8ff14'; g.beginPath(); g.arc(s.x, s.z, s.raggio, 0, 7); g.fill(); }
  g.fillStyle = '#5b6258'; for (const o of mappa.ostacoli) { g.beginPath(); if (o.f === 'cerchio') g.arc(o.x, o.z, o.r, 0, 7); else { g.save(); g.translate(o.x, o.z); g.rotate(-o.giro); g.rect(-o.mx, -o.mz, o.mx * 2, o.mz * 2); g.restore(); } g.fill(); }
  for (let i = pericoli.length; i--;) {
    const p = pericoli[i], t = (ora - p.nato) / p.durata; if (t > 1.15) { pericoli.splice(i, 1); continue; }
    g.save(); g.translate(p.x, p.z); g.rotate(-p.dir); forma(p.forma); g.fillStyle = t >= 1 ? '#ffdf80cc' : `rgba(255,70,40,${0.18 + 0.35 * t})`; g.fill('evenodd'); g.strokeStyle = '#ff6a4a'; g.stroke(); g.restore();
  }
  for (const e of [...viste.values()].sort((a, b) => a.dz - b.dz)) {
    const r = e.tipo === 'pietra' ? 1.6 : e.tipo === 'bottino' ? 0.25 : 0.5, morto = e.azione === 'morto' || e.azione === 'a_terra';
    g.save(); g.translate(e.dx, e.dz); g.globalAlpha = morto ? 0.35 : 1;
    g.fillStyle = e.id === io ? '#ffffff' : COLORI[e.tipo]; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    if (e.azione === 'attacca' || e.azione === 'abilita') { g.strokeStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, r + 0.3, 0, 7); g.stroke(); }
    if (e.id === bersaglio) { g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, r + 0.5, 0, 7); g.stroke(); }
    if (e.tipo !== 'bottino') { g.strokeStyle = '#000'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(e.dir) * r * 1.6, Math.cos(e.dir) * r * 1.6); g.stroke(); }
    g.restore();
  }
  g.restore();
  const su = (x: number, z: number) => [w / 2 + (x - me.dx) * zoom, h / 2 + (z - me.dz) * zoom] as const;
  g.textAlign = 'center'; g.font = '11px system-ui';
  for (const e of viste.values()) {
    const [x, y] = su(e.dx, e.dz); if (x < -50 || y < -50 || x > w + 50 || y > h + 50) continue;
    g.fillStyle = '#e9e4d8'; g.fillText(e.tipo === 'bottino' || e.tipo === 'png' ? e.modello : `${e.nome} ${e.livello || ''}`, x, y - zoom - 9);
    if (e.tipo !== 'bottino' && e.tipo !== 'png') { g.fillStyle = '#000a'; g.fillRect(x - 18, y - zoom - 6, 36, 4); g.fillStyle = e.id === io ? '#6fdc7c' : '#e2574c'; g.fillRect(x - 18, y - zoom - 6, 36 * Math.max(0, Math.min(1, e.vita / e.vitaMax)), 4); }
  }
  for (let i = numeri.length; i--;) { const m = numeri[i], t = ora - m.nato; if (t > 1) { numeri.splice(i, 1); continue; } const [x, y] = su(m.x, m.z); g.globalAlpha = 1 - t * t; g.fillStyle = m.colore; g.font = 'bold 16px system-ui'; g.fillText(m.testo, x + ((i * 17) % 30) - 15, y - 20 - t * 40); g.globalAlpha = 1; }
}
requestAnimationFrame(disegna);
setInterval(() => {
  if (!stato) return; const s = stato, me = viste.get(io), t = oraServer(), roba = s.borsa.filter(Boolean);
  document.getElementById('scheda')!.textContent = [
    `${s.nome} · ${s.classe} · ${s.regno} · livello ${s.livello}`, `Vita ${Math.round(s.vita)}/${s.vitaMax}   Mana ${Math.round(s.mana)}/${s.manaMax}`, `Esperienza ${s.esp}/${s.espPerSalire}   Aurei ${s.aurei}`,
    `Attacco ${Math.round(s.attacco)}  Difesa ${Math.round(s.difesa)}  Critico ${(s.critico * 100).toFixed(1)}%`, `Schivate ${s.schivate.cariche}/${s.schivate.massimo}   Catena ${s.catena.uccisioni}   Pozioni ${s.pozioni.vita}/${s.pozioni.mana}`,
    ...s.abilita.slice(0, 6).map((a, i) => `${i + 1} ${a.id}${a.prontaA > t ? ` ${(a.prontaA - t).toFixed(1)} s` : ''}`), `Borsa ${roba.length}: ${roba.slice(-6).map((o) => o!.id + (o!.quanti > 1 ? 'x' + o!.quanti : '')).join(', ')}`,
    ...(gruppo ? [`Gruppo: ${gruppo.membri.map((m) => m.nome).join(', ')}`] : []), `Posizione ${me?.x.toFixed(1)}, ${me?.z.toFixed(1)}   viste ${viste.size}   correzioni ${correzioni}`, `ora ${t.toFixed(1)}   ${rete ? 'RETE' : 'locale'}`,
  ].join('\n');
  document.getElementById('registro')!.textContent = registro.join('\n');
}, 150);
Object.assign(window, { MANDA: manda, CHIUDI: () => filo.chiudi(), NUOVA_OP: () => `p${++op}-${Date.now()}`, STATO: () => ({ x: viste.get(io)?.x, z: viste.get(io)?.z, io, viste: viste.size, eventi, inviati, correzioni, pericoli: pericoli.length, conteggio, livello: stato?.livello, stato, tutte: [...viste.values()], registro }) });
