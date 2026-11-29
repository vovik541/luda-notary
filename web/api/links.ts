// Short links with click counts, stored in Cloudflare D1 (binding DB, schema in migrations/).
//
// GET  /go/{slug}                 count one click (not for bots, previews or HEAD) and 302 to the link's page with ?via=<slug>
// GET  /api/admin/links?from&to   all links with clicks in the range, clicks per day, per channel   (admin)
// POST /api/admin/links           create a link {channel, kind, label, target, slug?}; 409 duplicate if the same link exists (admin)
// POST /api/admin/links/{id}      {archived: boolean}                                                (admin)
// POST /api/admin/links/{id}/delete  delete an archived link and all its clicks                       (admin)
//
// POST /api/admin/login | logout | forgot   sign in / out / email a new password (api/auth.ts);  GET /api/admin/me;  POST /api/admin/password {current, next}
//
// Admin calls need the signed session cookie from api/auth.ts; every POST must also come from this origin.
// No personal data is stored: no IP address, no cookie, no visitor id. A click is a time, a day, a country, a device class.
import type { Env } from './handler';
import { changePassword, forgot, login, logout, signedIn } from './auth';
import { todayInCalifornia } from '../src/app/shared/request-schema';

const HEADERS = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'strict-origin-when-cross-origin' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...HEADERS } });

// Link previews and crawlers fetch a link without a person behind it. Instagram's in-app browser is a real visitor
// ("Instagram" in its user agent), so only Meta's crawlers are excluded, not Instagram itself.
const BOT = /bot\b|bot\/|crawl|spider|slurp|facebookexternalhit|facebookcatalog|meta-externalagent|meta-externalfetcher|whatsapp|telegrambot|discordbot|slackbot|twitterbot|linkedinbot|skypeuripreview|embedly|preview|headless|curl|wget|python|go-http|okhttp|axios|node-fetch|^$/i;

export const SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/;
const TARGET = /^\/[a-z0-9\-/]*(#[a-z0-9-]+)?$/i;

export async function handleGo(request: Request, env: Env, slug: string, waitUntil: (p: Promise<unknown>) => void): Promise<Response> {
  const url = new URL(request.url);
  const home = new Response(null, { status: 302, headers: { location: `${url.origin}/`, ...HEADERS } });
  slug = slug.toLowerCase();
  if (!SLUG.test(slug) || !env.DB) return home;
  const link = await env.DB.prepare('SELECT id, channel, kind, label, target FROM links WHERE slug = ?').bind(slug).first<{ id: number; channel: string; kind: string; label: string; target: string }>().catch(() => null);
  if (!link) return home;

  const ua = request.headers.get('user-agent') ?? '';
  const prefetch = /prefetch|prerender/i.test(`${request.headers.get('sec-purpose') ?? ''} ${request.headers.get('purpose') ?? ''}`);
  if (request.method === 'GET' && !prefetch && !BOT.test(ua)) {
    const cf = (request as Request & { cf?: { country?: string } }).cf;
    const device = /Mobi|Android|iPhone|iPad|iPod/i.test(ua) ? 'mobile' : 'desktop';
    waitUntil(env.DB.prepare('INSERT INTO clicks (link_id, at, day, country, device) VALUES (?, ?, ?, ?, ?)')
      .bind(link.id, Date.now(), todayInCalifornia(), String(cf?.country ?? '').slice(0, 2), device).run()
      .catch((e) => console.error(JSON.stringify({ event: 'click_failed', error: String(e).slice(0, 200) }))));
  }
  return new Response(null, { status: 302, headers: { location: destination(url.origin, link, slug), ...HEADERS } });
}

/**
 * The page the link opens, with only `?via=<slug>` added. The site reads it, keeps it in memory for the form and removes it
 * from the address bar, so a visitor who shares the page does not pass the source on.
 */
export function destination(origin: string, l: { target: string }, slug: string) {
  const [path, hash] = l.target.split('#');
  return `${origin}${path || '/'}?via=${encodeURIComponent(slug)}${hash ? `#${hash}` : ''}`;
}

/** "instagram / post / 24 (/go/ig-post-24)" for a form email; the slug alone if the link is unknown or there is no database. */
export async function describeSource(env: Env, slug: string): Promise<string> {
  slug = slug.toLowerCase();
  if (!SLUG.test(slug)) return '';
  const l = env.DB ? await env.DB.prepare('SELECT channel, kind, label FROM links WHERE slug = ?').bind(slug).first<{ channel: string; kind: string; label: string }>().catch(() => null) : null;
  return l ? `${[l.channel, l.kind, l.label].filter(Boolean).join(' / ')} (/go/${slug})` : `/go/${slug}`;
}

// ---------- Admin API ----------
export async function handleAdmin(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (request.method === 'POST') {
    const origin = request.headers.get('origin');
    if (!origin || origin !== url.origin) return json(403, { error: 'origin' });
  }
  const body = request.method === 'POST' ? ((await request.json().catch(() => null)) as Record<string, unknown> | null) : null;
  if (request.method === 'POST' && (!body || typeof body !== 'object')) return json(400, { error: 'body' });
  if (!env.DB) return json(503, { error: 'no_database' });

  if (url.pathname === '/api/admin/login' && request.method === 'POST') return login(env.DB, env, url, body!);
  if (url.pathname === '/api/admin/logout' && request.method === 'POST') return logout(url);
  if (url.pathname === '/api/admin/forgot' && request.method === 'POST') return forgot(env.DB, env, url);
  const user = await signedIn(request, env.DB);
  if (!user) return json(401, { error: 'signed_out' });
  if (url.pathname === '/api/admin/me' && request.method === 'GET') return json(200, { username: user });
  if (url.pathname === '/api/admin/password' && request.method === 'POST') return changePassword(env.DB, url, body!);

  if (url.pathname === '/api/admin/links' && request.method === 'GET') return listLinks(env.DB, url);
  if (url.pathname === '/api/admin/links' && request.method === 'POST') return createLink(env.DB, body!);
  // Delete a link with all its clicks; only an archived link, so nothing in use disappears by one wrong click.
  const del = url.pathname.match(/^\/api\/admin\/links\/(\d+)\/delete$/);
  if (del && request.method === 'POST') {
    const id = Number(del[1]);
    const row = await env.DB.prepare('SELECT archived FROM links WHERE id = ?').bind(id).first<{ archived: number }>();
    if (!row) return json(404, { error: 'not_found' });
    if (!row.archived) return json(409, { error: 'not_archived' });
    await env.DB.batch([env.DB.prepare('DELETE FROM clicks WHERE link_id = ?').bind(id), env.DB.prepare('DELETE FROM links WHERE id = ?').bind(id)]);
    return json(200, { ok: true });
  }
  const m = url.pathname.match(/^\/api\/admin\/links\/(\d+)$/);
  if (m && request.method === 'POST') {
    await env.DB.prepare('UPDATE links SET archived = ? WHERE id = ?').bind(body!['archived'] ? 1 : 0, Number(m[1])).run();
    return json(200, { ok: true });
  }
  return json(404, { error: 'not_found' });
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

async function listLinks(db: D1Database, url: URL) {
  const today = todayInCalifornia();
  const to = DAY.test(url.searchParams.get('to') ?? '') ? url.searchParams.get('to')! : today;
  const from = DAY.test(url.searchParams.get('from') ?? '') ? url.searchParams.get('from')! : shiftDay(to, -29);
  const [links, days, devices] = await db.batch([
    db.prepare(`SELECT l.id, l.slug, l.channel, l.kind, l.label, l.target, l.created_at, l.archived,
                  COALESCE(SUM(c.day BETWEEN ?1 AND ?2), 0) AS clicks, COUNT(c.id) AS total
                FROM links l LEFT JOIN clicks c ON c.link_id = l.id
                GROUP BY l.id ORDER BY l.archived, l.created_at DESC`).bind(from, to),
    db.prepare('SELECT day, link_id, COUNT(*) AS clicks FROM clicks WHERE day BETWEEN ?1 AND ?2 GROUP BY day, link_id ORDER BY day').bind(from, to),
    db.prepare('SELECT device, COUNT(*) AS clicks FROM clicks WHERE day BETWEEN ?1 AND ?2 GROUP BY device').bind(from, to),
  ]);
  return json(200, { from, to, today, links: links.results, days: days.results, devices: devices.results });
}

async function createLink(db: D1Database, b: Record<string, unknown>) {
  const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, max) : '');
  const channel = clean(b['channel'], 30), kind = clean(b['kind'], 30), label = clean(b['label'], 40);
  const target = typeof b['target'] === 'string' && TARGET.test(b['target']) ? b['target'] : '';
  if (!channel) return json(400, { error: 'channel' });
  if (!target) return json(400, { error: 'target' });
  // No two links with the same channel, type, label and page: the existing one is returned instead (also enforced by a unique index).
  const findSame = () => db.prepare('SELECT slug, archived FROM links WHERE channel = ? AND kind = ? AND label = ? AND target = ?').bind(channel, kind, label, target).first<{ slug: string; archived: number }>();
  const same = await findSame();
  if (same) return json(409, { error: 'duplicate', slug: same.slug, archived: !!same.archived });
  const ascii = (s: string) => s.normalize('NFKD').replace(/[^a-z0-9-]/g, '');
  let slug = typeof b['slug'] === 'string' && b['slug'].trim() ? b['slug'].trim().toLowerCase() : '';
  if (slug && !SLUG.test(slug)) return json(400, { error: 'slug' });
  if (!slug) {
    // A readable default: "ig-post-24" style, made unique with a short suffix when taken.
    const short: Record<string, string> = { instagram: 'ig', facebook: 'fb', tiktok: 'tt', youtube: 'yt', google: 'g', whatsapp: 'wa', telegram: 'tg' };
    const base = [short[channel] ?? ascii(channel).slice(0, 12), ascii(kind).slice(0, 12), ascii(label).slice(0, 16)].filter(Boolean).join('-').replace(/-+/g, '-').slice(0, 34) || 'link';
    slug = base;
    for (let i = 0; i < 5 && (await db.prepare('SELECT 1 FROM links WHERE slug = ?').bind(slug).first()); i++) slug = `${base}-${Math.random().toString(36).slice(2, 5)}`;
  }
  try {
    const row = await db.prepare('INSERT INTO links (slug, channel, kind, label, target, created_at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id, slug')
      .bind(slug, channel, kind, label, target, Date.now()).first<{ id: number; slug: string }>();
    return json(201, row);
  } catch (e) {
    if (!/UNIQUE/i.test(String(e))) return json(500, { error: 'db' });
    const dup = await findSame().catch(() => null); // created at the same moment from another tab
    return dup ? json(409, { error: 'duplicate', slug: dup.slug, archived: !!dup.archived }) : json(409, { error: 'slug_taken' });
  }
}

function shiftDay(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
