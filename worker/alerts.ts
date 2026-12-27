/** Free alerts on the owner's phone, sent through the phone's own browser. The alert itself carries no customer details: the phone asks for the words after it wakes, and only gets them while signed in. */
import type { Database } from './index.ts';

interface Key { priv: JsonWebKey; pub: string }
const b64 = (b: ArrayBuffer | Uint8Array | string) => btoa(typeof b === 'string' ? b : String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const curve = { name: 'ECDSA', namedCurve: 'P-256' };
/** Alerts may only go to the real services behind Chrome, Safari, Firefox and Edge. */
export const isPhone = (s: string) => { try { const u = new URL(s); return s.length < 1000 && u.protocol === 'https:' && !u.port && (u.hostname === 'fcm.googleapis.com' || /\.(push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(u.hostname)); } catch { return false; } };

/** The key is made once, inside the bakery's own database. Nobody has to set it up. */
export async function alertKey(db: Database): Promise<Key> {
  const read = async () => { const row = await db.prepare("SELECT value FROM secrets WHERE key = 'alerts'").first(); return row && (JSON.parse(row.value) as Key); };
  const old = await read();
  if (old) return old;
  const pair = (await crypto.subtle.generateKey(curve, true, ['sign', 'verify'])) as CryptoKeyPair;
  const made: Key = { priv: await crypto.subtle.exportKey('jwk', pair.privateKey), pub: b64((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer) };
  await db.prepare("INSERT INTO secrets (key, value) VALUES ('alerts', ?) ON CONFLICT(key) DO NOTHING").bind(JSON.stringify(made)).run();
  return (await read())!;
}
export async function alertPhones(db: Database, origin: string, en: string, hi: string) {
  const now = Date.now();
  const [{ results: phones }, key] = await Promise.all([db.prepare('SELECT endpoint FROM phones ORDER BY created DESC LIMIT 10').all(), alertKey(db)]);
  if (!phones.length) return;
  await db.batch([db.prepare('INSERT INTO alerts (at, en, hi) VALUES (?, ?, ?)').bind(new Date(now).toISOString(), en, hi), db.prepare('DELETE FROM alerts WHERE at < ?').bind(new Date(now - 86_400_000).toISOString())]);
  const sign = await crypto.subtle.importKey('jwk', key.priv, curve, false, ['sign']);
  await Promise.all(phones.map(async ({ endpoint }) => {
    const words = `${b64('{"typ":"JWT","alg":"ES256"}')}.${b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 43_200, sub: origin }))}`;
    const signed = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, sign, new TextEncoder().encode(words));
    const r = await fetch(endpoint, { method: 'POST', headers: { TTL: '43200', Urgency: 'high', 'Content-Length': '0', Authorization: `vapid t=${words}.${b64(signed)}, k=${key.pub}` } }).catch(() => null);
    if (r?.status === 404 || r?.status === 410) await db.prepare('DELETE FROM phones WHERE endpoint = ?').bind(endpoint).run(); // Alerts were turned off on that phone.
    else if (!r?.ok) console.error('alert', r?.status);
  }));
}
