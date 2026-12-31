import { expect, it } from 'vitest';
import { applica } from './opaco.ts';

// La folla e i mantelli usano lo stesso conto della luce senza la parte che riconosce pelle, capelli e stoffa. Il 30/12 due nomi nuovi c'erano solo da una parte: la scheda video rifiutava il programma e folla e mantelli sparivano, senza che nessuna prova se ne accorgesse.
it('chi non ha un corpo misurato conosce tutti i nomi che la luce usa', () => {
  const base = '#include <normal_fragment_maps>\n#include <lights_physical_fragment>\n#include <lights_fragment_maps>\n#include <lights_fragment_end>\n#include <aomap_fragment>';
  const senza = { fragmentShader: base, vertexShader: '', uniforms: {} }, con = { fragmentShader: base, vertexShader: '#include <begin_vertex>\n#include <project_vertex>', uniforms: {} };
  applica(senza as never, null); applica(con as never, { uTesta: { value: 0 } } as never);
  const riga = /^float (sPelle, [^;]+); vec3 (\w+)/m.exec(con.fragmentShader)!, nomi = [...riga[1]!.split(/,(?![^(]*\))/).map((n) => n.trim().split(' ')[0]!), riga[2]!, 'uTesta', 'vMt', 'vNt'];
  expect(nomi).toContain('eroeCapo'); const corpo = senza.fragmentShader.replace(/^const .*$/m, ''), noti = /^const .*$/m.exec(senza.fragmentShader)![0];
  for (const n of nomi) if (new RegExp(`\\b${n}\\b`).test(corpo)) expect(noti, n).toMatch(new RegExp(`\\b${n} =`));
});
