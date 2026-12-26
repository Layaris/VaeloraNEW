// LE DUE SQUADRE: prima il numero, poi i livelli, poi le classi. Chi è in gruppo resta insieme finché le squadre restano pari.
import type { Squadra } from '@vaelora/protocol';

export interface Iscritto { id: number; livello: number; classe: string; /** chi ha lo stesso numero sta nello stesso gruppo */ gruppo?: number }
/** differenza di persone che si accetta per non dividere un gruppo */ const PARI = 1;
type Unita = Iscritto[];
interface Conto { n: number; livelli: number; classi: Record<string, number> }

const conta = (l: Iscritto[]): Conto => { const c: Conto = { n: 0, livelli: 0, classi: {} }; for (const x of l) { c.n++; c.livelli += x.livello; c.classi[x.classe] = (c.classi[x.classe] ?? 0) + 1; } return c; };
/** quanto sono diverse: una persona conta più di ogni livello, il livello medio più delle classi */
function sbilancio(a: Conto, b: Conto): number {
  let classi = 0; for (const k of new Set([...Object.keys(a.classi), ...Object.keys(b.classi)])) classi += Math.abs((a.classi[k] ?? 0) - (b.classi[k] ?? 0));
  return Math.abs(a.n - b.n) * 1000 + Math.abs(a.livelli - b.livelli) * 1 + classi * 3;
}
const unita = (l: readonly Iscritto[]): Unita[] => {
  const g = new Map<string, Unita>(); for (const x of [...l].sort((a, b) => a.id - b.id)) { const k = x.gruppo === undefined ? 's' + x.id : 'g' + x.gruppo; const u = g.get(k); if (u) u.push(x); else g.set(k, [x]); } return [...g.values()];
};
const forza = (u: Unita) => u.reduce((n, x) => n + x.livello, 0);

/** Sempre lo stesso risultato per gli stessi iscritti. */
export function faiSquadre(iscritti: readonly Iscritto[]): Map<number, Squadra> {
  const lati: [Unita[], Unita[]] = [[], []], quanto = () => sbilancio(conta(lati[0].flat()), conta(lati[1].flat()));
  // i gruppi grandi per primi, ognuno dove serve di più
  const n = [0, 0], liv = [0, 0]; for (const u of unita(iscritti).sort((a, b) => b.length - a.length || forza(b) - forza(a) || a[0]!.id - b[0]!.id)) { const s = n[0]! !== n[1]! ? (n[0]! < n[1]! ? 0 : 1) : liv[0]! <= liv[1]! ? 0 : 1; lati[s]!.push(u); n[s]! += u.length; liv[s]! += forza(u); }
  // un gruppo si divide solo se altrimenti i numeri non tornano: esce uno alla volta, dal gruppo più grande
  while (Math.abs(n[0]! - n[1]!) > PARI) { const da = n[0]! > n[1]! ? 0 : 1, l = lati[da]!, u = l.reduce((p, q) => (q.length > p.length ? q : p)), x = u.pop()!; if (!u.length) l.splice(l.indexOf(u), 1); lati[1 - da]!.push([x]); n[da]!--; n[1 - da]!++; }
  // livelli e classi: si scambiano due unità della stessa misura finché migliora
  let ora = quanto(); for (let giro = 0; giro < 6; giro++) {
    let fatto = false; for (let i = 0; i < lati[0].length; i++) for (let j = 0; j < lati[1].length; j++) { const a = lati[0][i]!, b = lati[1][j]!; if (a.length !== b.length) continue; lati[0][i] = b; lati[1][j] = a; const poi = quanto(); if (poi < ora) { ora = poi; fatto = true; } else { lati[0][i] = a; lati[1][j] = b; } }
    if (!fatto) break;
  }
  const r = new Map<number, Squadra>(); lati.forEach((l, s) => l.flat().forEach((x) => r.set(x.id, s as Squadra))); return r;
}
/** Più iscritti di quanti ne tiene un campo: si fanno più guerre, uguali tra loro. I gruppi restano insieme. */
export function dividi(iscritti: readonly Iscritto[], massimo: number): Iscritto[][] {
  const quante = Math.max(1, Math.ceil(iscritti.length / massimo)), r: Iscritto[][] = Array.from({ length: quante }, () => []);
  for (const u of unita(iscritti).sort((a, b) => b.length - a.length || a[0]!.id - b[0]!.id)) for (const x of u.length <= massimo - Math.min(...r.map((l) => l.length)) ? [u] : u.map((y) => [y])) r.reduce((p, q) => (q.length < p.length ? q : p)).push(...x);
  return r;
}
