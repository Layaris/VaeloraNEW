// Gettoni e impronte. Il server non conserva mai un gettone o un codice: solo la sua impronta SHA-256.
const ALFABETO = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
export async function impronta(testo: string): Promise<string> { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('vaelora:' + testo)))].map((b) => b.toString(16).padStart(2, '0')).join(''); }
/** come sopra ma con un segreto: serve a quello che si può indovinare provando, come gli indirizzi e-mail */
export async function improntaCon(segreto: string, testo: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(segreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(testo)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const base64 = (n: number) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
/** 128 bit: non si indovina e non dice niente */ export const nuovoConto = () => base64(16);
/** 192 bit */ export const nuovoSegreto = () => base64(24);
const LUNGO_CONTO = 22, LUNGO = 54;
/** Un gettone vero è conto + segreto. Le altre forme sono quelle dei conti di prova. */
export const leggiGettone = (g: string): { conto: string; segreto: string } | null => (g.length === LUNGO && /^[\w-]+$/.test(g) ? { conto: g.slice(0, LUNGO_CONTO), segreto: g.slice(LUNGO_CONTO) } : null);
/** senza preferenze per nessun carattere: si scarta quello che non divide in parti uguali */
function aCaso(alfabeto: string, quanti: number) { let s = ''; const tetto = 256 - (256 % alfabeto.length); while (s.length < quanti) for (const b of crypto.getRandomValues(new Uint8Array(quanti * 2))) if (b < tetto && s.length < quanti) s += alfabeto[b % alfabeto.length]; return s; }
/** docs/21.11: 6 cifre */ export const nuovoCodice = () => aCaso('0123456789', 6);
/** 20 caratteri senza quelli che si confondono (circa 98 bit), a gruppi di 5 */ export const nuovoRecupero = () => aCaso(ALFABETO, 20).replace(/(.{5})(?=.)/g, '$1-');
/** si perdona come è stato scritto: minuscole, spazi, trattini */ export const pulisciRecupero = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '');
