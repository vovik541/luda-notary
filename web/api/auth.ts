// Admin sign-in for one user (Liudmyla): username and password, no third-party service.
//
// - The password is stored in D1 (table `admin`, one row) as PBKDF2-SHA256 with a random salt, 100,000 iterations
//   (the Workers maximum). Never in plain text, never in source control.
// - First sign-in: while the table is empty, ADMIN_INITIAL_PASSWORD (a secret) and ADMIN_USERNAME (default "liudmyla")
//   create the row. After that only the stored hash counts, and the password is changed on /admin/.
//   Forgotten password: delete the row (README), then the initial password works again.
// - Session: an HttpOnly, SameSite=Strict cookie limited to /api/admin, valid 30 days, signed with HMAC using the stored
//   hash as the key. Changing the password therefore signs out every other device. The public site sets no cookies.
// - Brute force: after 10 wrong attempts in a row, sign-in is locked for 15 minutes.
// - Forgot password: a new random password is emailed to Liudmyla (ADMIN_EMAIL, else RESEND_TO_EMAIL). It works for one
//   hour next to the current one, and becomes the password when she signs in with it. So a stranger pressing the button
//   changes nothing: the current password keeps working. At most one email per 10 minutes.
import type { Env } from './handler';

const ITERATIONS = 100_000;
const SESSION_MS = 30 * 24 * 3600_000;
const MAX_FAILS = 10;
const LOCK_MS = 15 * 60_000;
const MIN_PASSWORD = 10;
const COOKIE = 'admin';

type Row = { username: string; hash: string; salt: string; fails: number; locked_until: number; pending_hash: string; pending_salt: string; pending_until: number; reset_at: number };
const RESET_VALID_MS = 3600_000;
const RESET_EVERY_MS = 10 * 60_000;

const HEADERS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex, nofollow' };
const json = (status: number, body: unknown, cookie?: string) => {
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', ...HEADERS });
  if (cookie) headers.append('set-cookie', cookie);
  return new Response(JSON.stringify(body), { status, headers });
};

const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => Uint8Array.from(s.match(/../g) ?? [], (h) => parseInt(h, 16));
const same = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < Math.min(a.length, b.length); i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

async function derive(password: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, key, 256));
}
async function sign(keyHex: string, msg: string) {
  const key = await crypto.subtle.importKey('raw', unhex(keyHex), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}
async function newHash(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { hash: await derive(password, salt), salt: hex(salt) };
}

const SELECT = 'SELECT username, hash, salt, fails, locked_until, pending_hash, pending_salt, pending_until, reset_at FROM admin WHERE id = 1';
async function account(db: D1Database, env: Env): Promise<Row | null> {
  const row = await db.prepare(SELECT).first<Row>();
  if (row || !env.ADMIN_INITIAL_PASSWORD) return row;
  const { hash, salt } = await newHash(env.ADMIN_INITIAL_PASSWORD);
  const username = (env.ADMIN_USERNAME || 'liudmyla').trim().toLowerCase();
  await db.prepare('INSERT OR IGNORE INTO admin (id, username, hash, salt, fails, locked_until, updated_at) VALUES (1, ?, ?, ?, 0, 0, ?)')
    .bind(username, hash, salt, Date.now()).run();
  return db.prepare(SELECT).first<Row>();
}

const readCookie = (request: Request) =>
  request.headers.get('cookie')?.split(/;\s*/).map((p) => p.split('=')).find(([k]) => k === COOKIE)?.[1] ?? '';
const cookieHeader = (url: URL, value: string, maxAgeS: number) =>
  `${COOKIE}=${value}; Path=/api/admin; Max-Age=${maxAgeS}; HttpOnly; SameSite=Strict${url.protocol === 'https:' ? '; Secure' : ''}`;
async function session(url: URL, row: Row) {
  const exp = Date.now() + SESSION_MS;
  return cookieHeader(url, `${exp}.${await sign(row.hash, `admin:${row.username}:${exp}`)}`, SESSION_MS / 1000);
}

/** The signed-in username, or null. */
export async function signedIn(request: Request, db: D1Database): Promise<string | null> {
  const [exp, sig] = readCookie(request).split('.');
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return null;
  const row = await db.prepare(SELECT).first<Row>();
  return row && same(sig, await sign(row.hash, `admin:${row.username}:${exp}`)) ? row.username : null;
}

export async function login(db: D1Database, env: Env, url: URL, body: Record<string, unknown>) {
  const row = await account(db, env);
  if (!row) return json(503, { error: 'not_configured' });
  const now = Date.now();
  if (row.locked_until > now) return json(429, { error: 'locked', until: row.locked_until });
  const username = String(body['username'] ?? '').trim().toLowerCase().slice(0, 100);
  const password = String(body['password'] ?? '').slice(0, 200);
  const passOk = same(await derive(password, unhex(row.salt)), row.hash); // always derived, so a wrong username takes as long
  const pendingOk = row.pending_until > now && !!row.pending_hash && same(await derive(password, unhex(row.pending_salt)), row.pending_hash);
  if ((!passOk && !pendingOk) || username !== row.username) {
    const r = await db.prepare('UPDATE admin SET fails = fails + 1 WHERE id = 1 RETURNING fails').first<{ fails: number }>();
    if ((r?.fails ?? 0) >= MAX_FAILS) {
      await db.prepare('UPDATE admin SET fails = 0, locked_until = ? WHERE id = 1').bind(now + LOCK_MS).run();
      return json(429, { error: 'locked', until: now + LOCK_MS });
    }
    return json(401, { error: 'wrong' });
  }
  if (pendingOk) { // the emailed password becomes the password; other devices are signed out
    await db.prepare("UPDATE admin SET hash = pending_hash, salt = pending_salt, pending_hash = '', pending_salt = '', pending_until = 0, fails = 0, locked_until = 0, updated_at = ? WHERE id = 1").bind(now).run();
    return json(200, { username: row.username, fromEmail: true }, await session(url, { ...row, hash: row.pending_hash, salt: row.pending_salt }));
  }
  await db.prepare('UPDATE admin SET fails = 0, locked_until = 0 WHERE id = 1').run();
  return json(200, { username: row.username }, await session(url, row));
}

export const logout = (url: URL) => json(200, { ok: true }, cookieHeader(url, '', 0));

export async function changePassword(db: D1Database, url: URL, body: Record<string, unknown>) {
  const row = await db.prepare(SELECT).first<Row>();
  if (!row) return json(503, { error: 'not_configured' });
  const current = String(body['current'] ?? '').slice(0, 200);
  const next = String(body['next'] ?? '');
  if (!same(await derive(current, unhex(row.salt)), row.hash)) return json(400, { error: 'current' });
  if (next.length < MIN_PASSWORD || next.length > 200) return json(400, { error: 'length', min: MIN_PASSWORD });
  if (next === current) return json(400, { error: 'unchanged' });
  const { hash, salt } = await newHash(next);
  await db.prepare("UPDATE admin SET hash = ?, salt = ?, pending_hash = '', pending_salt = '', pending_until = 0, fails = 0, locked_until = 0, updated_at = ? WHERE id = 1").bind(hash, salt, Date.now()).run();
  return json(200, { ok: true }, await session(url, { ...row, hash, salt })); // this device stays signed in, others are signed out
}

/** A readable random password, e.g. "k7mq-x3tp-9hwd" (no 0/o, 1/l/i). */
function randomPassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  const b = crypto.getRandomValues(new Uint8Array(12));
  return [...b].map((x) => abc[x % abc.length]).join('').replace(/(.{4})(?!$)/g, '$1-');
}

/** Always answers the same, so the button reveals nothing; sends at most one email per 10 minutes. */
export async function forgot(db: D1Database, env: Env, url: URL) {
  const done = json(200, { ok: true });
  const row = await account(db, env);
  const to = env.ADMIN_EMAIL || env.RESEND_TO_EMAIL;
  const now = Date.now();
  if (!row || now - row.reset_at < RESET_EVERY_MS) return done;
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (!(env.RESEND_API_KEY && env.RESEND_FROM_EMAIL && to) && !local) return done;
  const password = randomPassword();
  const { hash, salt } = await newHash(password);
  await db.prepare('UPDATE admin SET pending_hash = ?, pending_salt = ?, pending_until = ?, reset_at = ? WHERE id = 1').bind(hash, salt, now + RESET_VALID_MS, now).run();
  const text = `Новий пароль до адмінки ${url.origin}/admin/\n\nЛогін: ${row.username}\nПароль: ${password}\n\n`
    + 'Він діє одну годину. Поки ви ним не скористалися, старий пароль теж працює. Якщо ви не просили новий пароль, просто проігноруйте цей лист.\n\n'
    + `A new password for ${url.origin}/admin/ (username ${row.username}): ${password}\nValid for one hour; your current password keeps working until you sign in with the new one. If you did not ask for it, ignore this email.\n`;
  if (!(env.RESEND_API_KEY && env.RESEND_FROM_EMAIL && to)) {
    console.log(JSON.stringify({ event: 'admin_reset_dry_run', note: 'localhost only, no Resend secrets', password })); // never on a real host
    return done;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.RESEND_FROM_EMAIL, to: [to], subject: 'Новий пароль до адмінки · New admin password', text }),
  }).catch(() => null);
  if (!res?.ok) console.error(JSON.stringify({ event: 'admin_reset_email_failed', status: res?.status ?? 0 }));
  return done;
}
