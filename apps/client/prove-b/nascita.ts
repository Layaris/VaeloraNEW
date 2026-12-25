// La creazione del personaggio da sola, con un server finto: ?tocco=1 per il telefono.
import * as THREE from 'three';
import { creaIngresso } from '../src/interfaccia/accesso/ingresso.ts';
import { Corpi } from '../src/gioco/corpi.ts';
import { creaSpecchio } from '../src/gioco/specchio.ts';
import { preparaCaricatore } from '../src/grafica/carica.ts';
import * as personaggi from '../src/personaggi/index.ts';
localStorage.removeItem('vaelora.accesso'); const vera = fetch.bind(window); window.fetch = (async (u: RequestInfo | URL, o?: RequestInit) => { const s = String(u); if (!s.includes('/accesso/')) return vera(u, o); return new Response(JSON.stringify(s.endsWith('/ospite') ? { ok: true, gettone: 'a'.repeat(32) } : { ok: true, personaggi: [], email: null, ospite: true, scade: Date.now() + 9e8, dispositivi: [], avvisi: [] }), { headers: { 'Content-Type': 'application/json' } }); }) as typeof fetch;
preparaCaricatore(new THREE.WebGLRenderer(), 4); const corpi = new Corpi(personaggi as never, true); const w = window as unknown as { PRONTO: boolean; SCELTO: unknown };
void creaIngresso(document.body, { rete: 'ws://finta/zona', tocco: new URLSearchParams(location.search).has('tocco'), specchio: (q) => creaSpecchio(q, corpi), corpoPronto: (c, s) => corpi.suo(c, s) }).then((s) => { w.SCELTO = s.personaggio; }); w.PRONTO = true;
