// Admin page for short links: stats by period, channel and link; create and archive links.
// Talks to /api/admin/* (api/links.ts), which only answers behind Cloudflare Access.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmtDay = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const shift = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const plural = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'клік' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'кліки' : 'кліків');

let data = null;
let days = 30;

async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { 'content-type': 'application/json', ...(opts.headers ?? {}) }, credentials: 'same-origin' });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.error || String(res.status)), { status: res.status });
  return body;
}

function alert(msg) { const a = $('#alert'); a.textContent = msg; a.hidden = !msg; }

async function load() {
  const q = new URLSearchParams();
  if ($('#from').value) q.set('from', $('#from').value);
  if ($('#to').value) q.set('to', $('#to').value);
  try {
    data = await api(`/api/admin/links?${q}`);
    alert('');
  } catch (e) {
    alert(e.status === 403 ? 'Немає доступу. Увійдіть через Cloudflare Access.' : e.message === 'no_database' ? 'База ще не підключена (D1, див. README).' : 'Не вдалося завантажити статистику. Спробуйте оновити сторінку.');
    return;
  }
  if (!$('#from').value) { $('#from').value = data.from; $('#to').value = data.to; }
  const ch = $('#channel'), cur = ch.value;
  const channels = [...new Set(data.links.map((l) => l.channel))].sort();
  ch.innerHTML = '<option value="">усі</option>' + channels.map((c) => `<option ${c === cur ? 'selected' : ''}>${esc(c)}</option>`).join('');
  render();
}

function render() {
  const channel = $('#channel').value;
  const showArchived = $('#show-archived').checked;
  const links = data.links.filter((l) => (!channel || l.channel === channel));
  const ids = new Set(links.map((l) => l.id));
  const byDay = new Map();
  for (let d = data.from; d <= data.to; d = shift(d, 1)) byDay.set(d, 0);
  for (const r of data.days) if (ids.has(r.link_id) && byDay.has(r.day)) byDay.set(r.day, byDay.get(r.day) + r.clicks);
  const total = links.reduce((s, l) => s + l.clicks, 0);
  const best = [...byDay].reduce((a, b) => (b[1] > a[1] ? b : a), ['', 0]);

  $('#totals').innerHTML = `<div><b>${total}</b><span>${plural(total)} за період</span></div>
    <div><b>${links.filter((l) => l.clicks > 0).length}</b><span>активних посилань</span></div>
    <div><b>${best[1] ? fmtDay(best[0]) : '—'}</b><span>найбільше за день${best[1] ? ` (${best[1]})` : ''}</span></div>`;
  chart([...byDay]);

  // by channel
  const per = new Map();
  for (const l of links) per.set(l.channel, (per.get(l.channel) ?? 0) + l.clicks);
  const rows = [...per].sort((a, b) => b[1] - a[1]);
  $('#by-channel tbody').innerHTML = rows.length
    ? rows.map(([c, n]) => `<tr><td>${esc(c)}</td><td class="num">${n}</td><td><span class="share" style="width:${total ? Math.max(2, Math.round((n / total) * 160)) : 0}px"></span>${total ? Math.round((n / total) * 100) : 0}%</td></tr>`).join('')
    : '<tr><td colspan="3" class="empty">Ще немає посилань.</td></tr>';

  // by link
  const shown = links.filter((l) => showArchived || !l.archived).sort((a, b) => a.archived - b.archived || b.clicks - a.clicks || b.created_at - a.created_at);
  $('#links tbody').innerHTML = shown.length
    ? shown.map((l) => {
        const short = `${location.origin}/go/${l.slug}`;
        return `<tr class="${l.archived ? 'archived' : ''}">
          <td class="src"><b>${esc(l.channel)}</b>${l.kind ? ` · ${esc(l.kind)}` : ''}${l.label ? ` · ${esc(l.label)}` : ''}<small>створено ${new Date(l.created_at).toLocaleDateString('uk-UA')}${l.archived ? ' · в архіві' : ''}</small></td>
          <td><span class="short"><code>/go/${esc(l.slug)}</code><button type="button" class="mini" data-copy="${esc(short)}">Копіювати</button></span></td>
          <td><a href="${esc(l.target)}" target="_blank" rel="noopener">${esc(l.target)}</a></td>
          <td class="num">${l.clicks}</td><td class="num">${l.total}</td>
          <td><button type="button" class="mini" data-archive="${l.id}" data-to="${l.archived ? 0 : 1}">${l.archived ? 'Повернути' : 'В архів'}</button></td>
        </tr>`;
      }).join('')
    : '<tr><td colspan="6" class="empty">Ще немає посилань. Створіть перше нижче.</td></tr>';
}

function chart(series) {
  const svg = $('#chart'), W = svg.clientWidth || 800, H = 200, pad = { l: 30, r: 6, t: 10, b: 24 };
  const max = Math.max(1, ...series.map((s) => s[1]));
  const step = Math.ceil(max / 4) || 1, top = step * 4;
  const bw = (W - pad.l - pad.r) / series.length;
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  let out = '';
  for (let v = 0; v <= top; v += step) out += `<line class="grid" x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  const every = Math.ceil(series.length / Math.max(2, Math.floor(W / 70)));
  series.forEach(([d, n], i) => {
    const x = pad.l + i * bw;
    if (n) out += `<rect class="bar-day" x="${x + bw * 0.15}" y="${y(n)}" width="${Math.max(1, bw * 0.7)}" height="${y(0) - y(n)}"><title>${fmtDay(d)}: ${n} ${plural(n)}</title></rect>`;
    if (i % every === 0) out += `<text class="axis" x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${fmtDay(d)}</text>`;
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = out;
  $('#chart-cap').textContent = `${fmtDay(data.from)} – ${fmtDay(data.to)} · кліки по днях`;
}

// ---------- events ----------
document.addEventListener('DOMContentLoaded', () => {
  for (const b of document.querySelectorAll('.chips button')) {
    b.addEventListener('click', () => {
      days = Number(b.dataset.days);
      document.querySelectorAll('.chips button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const to = data?.today ?? new Date().toISOString().slice(0, 10);
      $('#to').value = to; $('#from').value = shift(to, -(days - 1));
      load();
    });
  }
  const custom = () => { document.querySelectorAll('.chips button').forEach((x) => x.setAttribute('aria-pressed', 'false')); load(); };
  $('#from').addEventListener('change', custom);
  $('#to').addEventListener('change', custom);
  $('#channel').addEventListener('change', render);
  $('#show-archived').addEventListener('change', render);
  addEventListener('resize', () => data && render());

  $('#links').addEventListener('click', async (e) => {
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      await navigator.clipboard?.writeText(copy.dataset.copy).catch(() => {});
      copy.textContent = 'Скопійовано'; setTimeout(() => { copy.textContent = 'Копіювати'; }, 1500);
      return;
    }
    const arch = e.target.closest('[data-archive]');
    if (arch) {
      arch.disabled = true;
      try { await api(`/api/admin/links/${arch.dataset.archive}`, { method: 'POST', body: JSON.stringify({ archived: arch.dataset.to === '1' }) }); await load(); }
      catch { alert('Не вдалося змінити посилання.'); arch.disabled = false; }
    }
  });

  $('#target').addEventListener('change', () => { $('#custom-wrap').hidden = $('#target').value !== 'custom'; });

  $('#create').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), msg = $('#create-msg');
    const target = f.get('target') === 'custom' ? String(f.get('custom')).trim() : f.get('target');
    msg.className = 'form-msg'; msg.textContent = '';
    if (!String(f.get('channel')).trim()) { msg.className = 'form-msg err'; msg.textContent = 'Вкажіть канал, наприклад instagram.'; return; }
    try {
      const row = await api('/api/admin/links', { method: 'POST', body: JSON.stringify({ channel: f.get('channel'), kind: f.get('kind'), label: f.get('label'), target, slug: f.get('slug') }) });
      const link = `${location.origin}/go/${row.slug}`;
      await navigator.clipboard?.writeText(link).catch(() => {});
      msg.className = 'form-msg ok'; msg.textContent = `Готово: ${link} (скопійовано)`;
      e.target.reset(); $('#custom-wrap').hidden = true;
      await load();
    } catch (err) {
      const text = { slug_taken: 'Таке коротке ім\'я вже зайняте, оберіть інше.', slug: 'Коротке ім\'я: лише латинські літери, цифри й дефіс.', target: 'Шлях сторінки має починатися з / (наприклад /service-area/).', channel: 'Вкажіть канал.' }[err.message];
      msg.className = 'form-msg err'; msg.textContent = text ?? 'Не вдалося створити посилання.';
    }
  });

  load();
});
