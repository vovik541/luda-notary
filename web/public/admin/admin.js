// Admin page for short links: stats by period, channel, type and link; create and archive links. UI in Ukrainian and English.
// Talks to /api/admin/* (api/links.ts, api/auth.ts): sign-in with username and password, then a session cookie.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const shift = (d, n) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

// ---------- language ----------
const I18N = {
  uk: {
    title: 'Короткі посилання · адмінка', brand: 'Короткі посилання', logout: 'Вийти', stats: 'Статистика кліків',
    period: 'Період', d7: '7 днів', d30: '30 днів', d90: '90 днів', year: 'Рік', from: 'Від', to: 'До',
    channel: 'Канал', kind: 'Тип', all: 'усі', noKind: '(без типу)', other: 'інші',
    groupBy: 'Кольори графіка', gChannel: 'за каналом', gKind: 'за типом', gLink: 'за посиланням',
    chartAria: 'Кліки по днях', byChannel: 'По каналах', byKind: 'По типах', byLinkGroup: 'По посиланнях (топ)', byLink: 'По посиланнях',
    clicks: 'Кліки', share: 'Частка', thSource: 'Джерело', thShort: 'Коротке посилання', thTarget: 'Веде на',
    thPeriod: 'За період', thTotal: 'Усього', thCreated: 'Створено', statusAria: 'Які посилання показати', stActive: 'Активні', stArchived: 'Архів', stAll: 'Усі', del: 'Видалити',
    confirmDel: (n, c) => `Видалити посилання «${n}» разом з усією статистикою (${c} ${I18N.uk.clicksWord(c)} за весь час)? Цю дію не можна скасувати. Якщо посилання вже десь опубліковане, воно вестиме на головну сторінку.`,
    errDel: 'Не вдалося видалити посилання.', noArchived: 'В архіві немає посилань.', delHint: 'Видалити можна лише посилання з архіву.',
    newLink: 'Нове посилання',
    hint: 'Наприклад: канал <b>instagram</b>, тип <b>post</b>, мітка <b>24</b>. Посилання можна вставляти в пост, сторіз чи шапку профілю; кожен перехід додає +1 до цього джерела.',
    channelReq: 'Канал *', label: 'Мітка', customPath: 'Шлях сторінки', slug: 'Своє коротке ім’я', slugPh: 'автоматично: ig-post-24', create: 'Створити посилання',
    pHome: 'Головна', pHomeForm: 'Головна → форма запиту', pForm: 'Форма запиту', pNotary: 'Мобільний нотаріус', pApostille: 'Апостиль',
    pTranslation: 'Переклад', pLda: 'Допомога з документами (LDA)', pReviews: 'Відгуки', pAbout: 'Про мене', pContact: 'Контакти', pCustom: 'Інша сторінка…',
    foot: 'Рахуються переходи людей: попередні перегляди посилань (Instagram, Facebook, WhatsApp, Telegram) і роботи не рахуються. IP-адреси й кукі відвідувачів не зберігаються. Дні рахуються за часом Каліфорнії.',
    clicksWord: (n) => (n % 10 === 1 && n % 100 !== 11 ? 'клік' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'кліки' : 'кліків'),
    inPeriod: 'за період', activeLinks: 'активних посилань', bestDay: 'найбільше за день', chartCap: (a, b, w) => `${a} – ${b} · кліки ${w ? 'по тижнях' : 'по днях'}, наведіть на графік`,
    noClicksDay: 'Кліків не було', more: (n) => `і ще ${n}`, noLinks: 'Ще немає посилань.', noLinksCreate: 'Ще немає посилань. Створіть перше нижче.',
    copy: 'Копіювати', copied: 'Скопійовано', archive: 'В архів', restore: 'Повернути', archivedTag: 'в архіві',
    errDb: 'База ще не підключена (D1, див. README).',
    errLoad: 'Не вдалося завантажити статистику. Спробуйте оновити сторінку.', errArchive: 'Не вдалося змінити посилання.',
    errChannel: 'Вкажіть канал, наприклад instagram.', errSlugTaken: 'Таке коротке ім’я вже зайняте, оберіть інше.',
    errSlug: 'Коротке ім’я: лише латинські літери, цифри й дефіс.', errTarget: 'Шлях сторінки має починатися з / (наприклад /service-area/).',
    errCreate: 'Не вдалося створити посилання.', done: (l) => `Готово: ${l} (скопійовано)`,
    forgot: 'Забули пароль?', forgotSent: 'Якщо вхід налаштований, новий пароль надіслано на пошту Людмили. Він діє одну годину; старий пароль теж працює, доки ви не увійдете з новим. Повторно надіслати можна через 10 хвилин.',
    fromEmail: 'Ви увійшли з паролем із листа. Тепер це ваш пароль; нижче можна змінити його на свій.',
    signIn: 'Вхід', username: 'Логін', password: 'Пароль', signInBtn: 'Увійти',
    errWrong: 'Неправильний логін або пароль.', errLocked: (t) => `Забагато невдалих спроб. Спробуйте знову о ${t}.`,
    errNotConfigured: 'Вхід ще не налаштований: немає початкового пароля (див. README).', errSignedOut: 'Сесія завершилась. Увійдіть знову.',
    pwTitle: 'Зміна пароля', pwHint: 'Щонайменше 10 символів. Після зміни на інших пристроях доведеться увійти знову.',
    pwCurrent: 'Поточний пароль', pwNew: 'Новий пароль', pwRepeat: 'Новий пароль ще раз', pwShow: 'Показати паролі', pwSave: 'Змінити пароль',
    pwDone: 'Пароль змінено.', pwErrCurrent: 'Поточний пароль неправильний.', pwErrLength: 'Новий пароль має бути щонайменше 10 символів.',
    pwErrRepeat: 'Нові паролі не збігаються.', pwErrSame: 'Новий пароль такий самий, як поточний.', pwErr: 'Не вдалося змінити пароль.',
    help: 'Що це?',
    errDup: (l) => `Таке посилання вже є: ${l} (скопійовано). Друге однакове не створюється.`,
    errDupArchived: (l) => `Таке посилання вже є, але в архіві: ${l} (скопійовано). Поверніть його в таблиці вище.`,
    hChannel: 'Де ви розміщуєте посилання: instagram, facebook, tiktok, flyer (листівка), business-card (візитка)… Обов’язкове. Пишіть щоразу однаково (наприклад, завжди instagram), щоб кліки з одного каналу рахувалися разом.',
    hKind: 'Формат публікації: post, story, reel, bio (шапка профілю), ad (реклама), message (повідомлення). Можна залишити порожнім.',
    hLabel: 'Ваша позначка, щоб розрізняти посилання одного каналу: номер поста, місяць, тема (24, nov, apostille). Можна залишити порожнім.',
    hTarget: 'Сторінка сайту, яка відкриється після переходу. Варіанти з формою запиту відкривають сторінку одразу на формі. Джерело зберігається, поки відвідувач не закриє вкладку, навіть якщо він перейде на інші сторінки.',
    hCustom: 'Будь-яка сторінка цього сайту. Шлях починається з /, наприклад /service-area/. Потрібен лише для варіанта «Інша сторінка…».',
    hSlug: 'Частина адреси після /go/, наприклад /go/ig-post-24. Лише малі латинські літери, цифри й дефіс. Можна залишити порожнім: тоді воно складеться з каналу, типу й мітки. Після створення змінити не можна. Однакових посилань (той самий канал, тип, мітка і сторінка) не буває: замість дубля адмінка покаже вже наявне.',
    focusOn: 'Графік лише для посилання', focusClear: 'Показати всі', chartBtn: 'Графік', search: 'Пошук', searchPh: 'instagram, 24, ig-post…',
    pages: 'Сторінки', prev: '← Назад', next: 'Далі →', pageOf: (a, b, n) => `${a}–${b} з ${n}`, noMatch: 'Нічого не знайдено.',
  },
  en: {
    title: 'Short links · admin', brand: 'Short links', logout: 'Log out', stats: 'Click stats',
    period: 'Period', d7: '7 days', d30: '30 days', d90: '90 days', year: 'Year', from: 'From', to: 'To',
    channel: 'Channel', kind: 'Type', all: 'all', noKind: '(no type)', other: 'other',
    groupBy: 'Chart colors', gChannel: 'by channel', gKind: 'by type', gLink: 'by link',
    chartAria: 'Clicks per day', byChannel: 'By channel', byKind: 'By type', byLinkGroup: 'By link (top)', byLink: 'By link',
    clicks: 'Clicks', share: 'Share', thSource: 'Source', thShort: 'Short link', thTarget: 'Opens',
    thPeriod: 'In period', thTotal: 'All time', thCreated: 'Created', statusAria: 'Which links to show', stActive: 'Active', stArchived: 'Archive', stAll: 'All', del: 'Delete',
    confirmDel: (n, c) => `Delete the link “${n}” with all its stats (${c} ${c === 1 ? 'click' : 'clicks'} all time)? This cannot be undone. If the link is already published somewhere, it will open the home page.`,
    errDel: 'Could not delete the link.', noArchived: 'There are no archived links.', delHint: 'Only archived links can be deleted.',
    newLink: 'New link',
    hint: 'For example: channel <b>instagram</b>, type <b>post</b>, label <b>24</b>. Put the link in a post, a story or your profile bio; every visit adds +1 to that source.',
    channelReq: 'Channel *', label: 'Label', customPath: 'Page path', slug: 'Custom short name', slugPh: 'automatic: ig-post-24', create: 'Create link',
    pHome: 'Home', pHomeForm: 'Home → request form', pForm: 'Request form', pNotary: 'Mobile notary', pApostille: 'Apostille',
    pTranslation: 'Translation', pLda: 'Document assistance (LDA)', pReviews: 'Reviews', pAbout: 'About', pContact: 'Contact', pCustom: 'Other page…',
    foot: 'Only visits by people are counted: link previews (Instagram, Facebook, WhatsApp, Telegram) and bots are not. Visitors’ IP addresses and cookies are not stored. Days follow California time.',
    clicksWord: (n) => (n === 1 ? 'click' : 'clicks'),
    inPeriod: 'in this period', activeLinks: 'active links', bestDay: 'busiest day', chartCap: (a, b, w) => `${a} – ${b} · clicks per ${w ? 'week' : 'day'}, hover the chart for details`,
    noClicksDay: 'No clicks', more: (n) => `and ${n} more`, noLinks: 'No links yet.', noLinksCreate: 'No links yet. Create the first one below.',
    copy: 'Copy', copied: 'Copied', archive: 'Archive', restore: 'Restore', archivedTag: 'archived',
    errDb: 'The database is not connected yet (D1, see README).',
    errLoad: 'Could not load the stats. Try reloading the page.', errArchive: 'Could not update the link.',
    errChannel: 'Enter a channel, for example instagram.', errSlugTaken: 'That short name is taken. Choose another.',
    errSlug: 'Short name: Latin letters, digits and hyphens only.', errTarget: 'The page path must start with / (for example /service-area/).',
    errCreate: 'Could not create the link.', done: (l) => `Done: ${l} (copied)`,
    forgot: 'Forgot password?', forgotSent: 'If sign-in is set up, a new password has been sent to Liudmyla’s email. It is valid for one hour; the current password keeps working until you sign in with the new one. You can ask again in 10 minutes.',
    fromEmail: 'You signed in with the password from the email. It is now your password; you can change it to your own below.',
    signIn: 'Sign in', username: 'Username', password: 'Password', signInBtn: 'Sign in',
    errWrong: 'Wrong username or password.', errLocked: (t) => `Too many failed attempts. Try again at ${t}.`,
    errNotConfigured: 'Sign-in is not set up yet: there is no initial password (see README).', errSignedOut: 'Your session ended. Sign in again.',
    pwTitle: 'Change password', pwHint: 'At least 10 characters. Other devices will need to sign in again after the change.',
    pwCurrent: 'Current password', pwNew: 'New password', pwRepeat: 'Repeat new password', pwShow: 'Show passwords', pwSave: 'Change password',
    pwDone: 'Password changed.', pwErrCurrent: 'The current password is wrong.', pwErrLength: 'The new password must be at least 10 characters.',
    pwErrRepeat: 'The new passwords do not match.', pwErrSame: 'The new password is the same as the current one.', pwErr: 'Could not change the password.',
    help: 'What is this?',
    errDup: (l) => `This link already exists: ${l} (copied). A second identical one is not created.`,
    errDupArchived: (l) => `This link already exists but is archived: ${l} (copied). Restore it in the table above.`,
    hChannel: 'Where you put the link: instagram, facebook, tiktok, flyer, business-card… Required. Spell it the same way every time (always instagram, for example) so clicks from one channel add up together.',
    hKind: 'The format: post, story, reel, bio (profile bio), ad, message. Can be left empty.',
    hLabel: 'Your own tag to tell links of one channel apart: a post number, a month, a topic (24, nov, apostille). Can be left empty.',
    hTarget: 'The page of the site that opens. The request-form options open the page right at the form. The source is kept until the visitor closes the tab, even if they move to other pages.',
    hCustom: 'Any page of this site. The path starts with /, for example /service-area/. Needed only for “Other page…”.',
    hSlug: 'The part of the address after /go/, as in /go/ig-post-24. Lowercase Latin letters, digits and hyphens only. Can be left empty: it is then made from the channel, type and label. It cannot be changed later. There are never two identical links (same channel, type, label and page): the admin shows the existing one instead.',
    focusOn: 'Chart for one link only:', focusClear: 'Show all', chartBtn: 'Chart', search: 'Search', searchPh: 'instagram, 24, ig-post…',
    pages: 'Pages', prev: '← Previous', next: 'Next →', pageOf: (a, b, n) => `${a}–${b} of ${n}`, noMatch: 'Nothing found.',
  },
};
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
let lang = store.get('admin-lang') ?? (/^(uk|ru)/i.test(navigator.language) ? 'uk' : 'en');
if (!I18N[lang]) lang = 'uk';
const t = (k, ...a) => { const v = I18N[lang][k] ?? I18N.uk[k] ?? k; return typeof v === 'function' ? v(...a) : v; };
const locale = () => (lang === 'uk' ? 'uk-UA' : 'en-US');
const fmtDay = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale(), { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtLong = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });

function applyLang() {
  document.documentElement.lang = lang;
  document.title = t('title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml);
  for (const el of document.querySelectorAll('[data-i18n-ph]')) el.placeholder = t(el.dataset.i18nPh);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  for (const sel of ['#channel', '#kind']) { const o = $(sel).options[0]; if (o && o.value === '') o.textContent = t('all'); }
  if (data) { fillFilters(); render(); }
}

// ---------- data ----------
let data = null;
let sort = { key: 'period', dir: -1 };
let focus = null; // link id whose chart is shown alone
let page = 0;
let status = 'active'; // links table: active | archived | all
const PER_PAGE = 15;
let geo = null; // chart geometry for hover
const NONE = '~none', OTHER = '~other';
// Distinct, print-safe colors that sit with the site palette (navy, gold, brick); "other" is grey.
const COLORS = ['#1b3358', '#c08a3e', '#2f7a78', '#a8432f', '#6f8fc9', '#6b7d2e', '#7a4e7e', '#d4a5a0'];
const OTHER_COLOR = '#a7a39b';

async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { 'content-type': 'application/json', ...(opts.headers ?? {}) }, credentials: 'same-origin' });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.endsWith('/login')) { showLogin(t('errSignedOut')); }
  if (!res.ok) throw Object.assign(new Error(body.error || String(res.status)), { status: res.status, body });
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
    if (e.status !== 401) alert(e.message === 'no_database' ? t('errDb') : t('errLoad'));
    return;
  }
  if (!$('#from').value) { $('#from').value = data.from; $('#to').value = data.to; }
  fillFilters();
  render();
}

const kindName = (k) => (k === NONE ? t('noKind') : k);
const linkName = (l) => [l.channel, l.kind, l.label].filter(Boolean).join(' · ');

function options(sel, values, nameOf) {
  const cur = sel.value;
  sel.innerHTML = `<option value="">${esc(t('all'))}</option>` + values.map((v) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(nameOf(v))}</option>`).join('');
  if (cur && !values.includes(cur)) sel.value = '';
}

function fillFilters() {
  const channel = $('#channel').value;
  options($('#channel'), [...new Set(data.links.map((l) => l.channel))].sort(), (v) => v);
  const kinds = [...new Set(data.links.filter((l) => !channel || l.channel === channel).map((l) => l.kind || NONE))].sort((a, b) => (a === NONE) - (b === NONE) || a.localeCompare(b));
  options($('#kind'), kinds, kindName);
}

function render() {
  const channel = $('#channel').value, kind = $('#kind').value, group = $('#group').value;
  const filtered = data.links.filter((l) => (!channel || l.channel === channel) && (!kind || (l.kind || NONE) === kind));
  if (focus !== null && !data.links.some((l) => l.id === focus)) focus = null;
  const focused = focus === null ? null : data.links.find((l) => l.id === focus);
  const links = focused ? [focused] : filtered;
  $('#focus').hidden = !focused;
  if (focused) $('#focus-name').textContent = `${linkName(focused)} (/go/${focused.slug})`;
  const byId = new Map(links.map((l) => [l.id, l]));

  // group key, name and color
  const keyOf = (l) => (group === 'channel' ? l.channel : group === 'kind' ? (l.kind || NONE) : String(l.id));
  const nameOf = (k) => (k === OTHER ? t('other') : group === 'kind' ? kindName(k) : group === 'link' ? linkName(byId.get(Number(k)) ?? {}) : k);
  const groupTotals = new Map();
  for (const l of links) groupTotals.set(keyOf(l), (groupTotals.get(keyOf(l)) ?? 0) + l.clicks);
  const ranked = [...groupTotals].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
  const colorOf = new Map();
  ranked.forEach(([k], i) => colorOf.set(k, i < COLORS.length - 1 || ranked.length === COLORS.length ? COLORS[i] : OTHER_COLOR));
  const bucket = (k) => (colorOf.get(k) === OTHER_COLOR ? OTHER : k);
  const colorFor = (k) => (k === OTHER ? OTHER_COLOR : colorOf.get(k) ?? OTHER_COLOR);

  // days → per-link clicks
  const series = [];
  const index = new Map();
  for (let d = data.from; d <= data.to; d = shift(d, 1)) { index.set(d, series.length); series.push({ d, total: 0, groups: new Map(), links: [] }); }
  for (const r of data.days) {
    const l = byId.get(r.link_id), i = index.get(r.day);
    if (!l || i === undefined) continue;
    const s = series[i], g = bucket(keyOf(l));
    s.total += r.clicks;
    s.groups.set(g, (s.groups.get(g) ?? 0) + r.clicks);
    s.links.push([l, r.clicks, g]);
  }
  const order = [...ranked.map(([k]) => bucket(k)).filter((k, i, a) => a.indexOf(k) === i)];

  const total = links.reduce((s, l) => s + l.clicks, 0);
  const best = series.reduce((a, b) => (b.total > a.total ? b : a), { d: '', total: 0 });
  $('#totals').innerHTML = `<div><b>${total}</b><span>${t('clicksWord', total)} ${t('inPeriod')}</span></div>
    <div><b>${links.filter((l) => l.clicks > 0).length}</b><span>${t('activeLinks')}</span></div>
    <div><b>${best.total ? fmtDay(best.d) : '—'}</b><span>${t('bestDay')}${best.total ? ` (${best.total})` : ''}</span></div>`;

  // over 45 days the daily lines are too jagged to show a trend, so they are summed per 7 days
  const weekly = series.length > 45;
  const plot = !weekly ? series : series.reduce((acc, s, i) => {
    if (i % 7 === 0) acc.push({ d: s.d, end: s.d, total: 0, groups: new Map(), links: [] });
    const w = acc[acc.length - 1];
    w.end = s.d; w.total += s.total; w.links.push(...s.links);
    for (const [k, v] of s.groups) w.groups.set(k, (w.groups.get(k) ?? 0) + v);
    return acc;
  }, []);
  chart(plot, order, colorFor, nameOf, weekly);
  $('#legend').innerHTML = order.map((k) => {
    const n = k === OTHER ? ranked.filter(([x]) => bucket(x) === OTHER).reduce((s, [, v]) => s + v, 0) : groupTotals.get(k);
    return `<li><i class="sw" style="background:${colorFor(k)}"></i>${esc(nameOf(k))} <span>${n}</span></li>`;
  }).join('');

  // breakdown by the chosen grouping (every group, uncollapsed)
  $('#breakdown-title').textContent = t(group === 'channel' ? 'byChannel' : group === 'kind' ? 'byKind' : 'byLinkGroup');
  $('#breakdown-col').textContent = t(group === 'channel' ? 'channel' : group === 'kind' ? 'kind' : 'thSource');
  const rows = [...groupTotals].sort((a, b) => b[1] - a[1]).slice(0, group === 'link' ? 10 : undefined);
  $('#breakdown tbody').innerHTML = rows.length
    ? rows.map(([k, n]) => `<tr><td><i class="sw" style="background:${n ? colorFor(bucket(k)) : 'transparent'}"></i>${esc(nameOf(k))}</td><td class="num">${n}</td><td><span class="share" style="width:${total ? Math.max(2, Math.round((n / total) * 160)) : 0}px"></span>${total ? Math.round((n / total) * 100) : 0}%</td></tr>`).join('')
    : `<tr><td colspan="3" class="empty">${t('noLinks')}</td></tr>`;

  // links table
  const cmp = {
    source: (a, b) => linkName(a).localeCompare(linkName(b)),
    period: (a, b) => a.clicks - b.clicks || a.total - b.total,
    total: (a, b) => a.total - b.total || a.clicks - b.clicks,
    created: (a, b) => a.created_at - b.created_at,
  }[sort.key];
  const q = $('#search').value.trim().toLowerCase();
  const matching = filtered
    .filter((l) => (status === 'all' || (status === 'archived') === !!l.archived) && (!q || [l.channel, l.kind, l.label, l.slug, l.target].some((v) => String(v ?? '').toLowerCase().includes(q))))
    .sort((a, b) => a.archived - b.archived || sort.dir * cmp(a, b) || b.created_at - a.created_at);
  const pages = Math.max(1, Math.ceil(matching.length / PER_PAGE));
  page = Math.min(page, pages - 1);
  const shown = matching.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
  $('#pager').innerHTML = matching.length > PER_PAGE
    ? `<button type="button" class="mini" data-page="${page - 1}" ${page === 0 ? 'disabled' : ''}>${t('prev')}</button>
       <span>${t('pageOf', page * PER_PAGE + 1, page * PER_PAGE + shown.length, matching.length)}</span>
       <button type="button" class="mini" data-page="${page + 1}" ${page >= pages - 1 ? 'disabled' : ''}>${t('next')}</button>`
    : '';
  for (const th of document.querySelectorAll('#links th[aria-sort]')) {
    th.setAttribute('aria-sort', th.querySelector('[data-sort]').dataset.sort === sort.key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none');
  }
  $('#links tbody').innerHTML = shown.length
    ? shown.map((l) => {
        const short = `${location.origin}/go/${l.slug}`;
        const c = l.clicks ? colorFor(bucket(keyOf(l))) : 'transparent';
        return `<tr class="${l.archived ? 'archived' : ''}${l.id === focus ? ' focused' : ''}">
          <td class="src"><i class="sw" style="background:${c}"></i><b>${esc(l.channel)}</b>${l.kind ? ` · ${esc(l.kind)}` : ''}${l.label ? ` · ${esc(l.label)}` : ''}${l.archived ? `<small>${t('archivedTag')}</small>` : ''}</td>
          <td><span class="short"><code>/go/${esc(l.slug)}</code><button type="button" class="mini" data-copy="${esc(short)}">${t('copy')}</button></span></td>
          <td><a href="${esc(l.target)}" target="_blank" rel="noopener">${esc(l.target)}</a></td>
          <td class="num">${l.clicks}</td><td class="num">${l.total}</td>
          <td class="date">${new Date(l.created_at).toLocaleDateString(locale())}</td>
          <td><span class="acts"><button type="button" class="mini" data-focus="${l.id}" aria-pressed="${l.id === focus}">${t('chartBtn')}</button><button type="button" class="mini" data-archive="${l.id}" data-to="${l.archived ? 0 : 1}">${l.archived ? t('restore') : t('archive')}</button>${l.archived ? `<button type="button" class="mini danger" data-delete="${l.id}">${t('del')}</button>` : ''}</span></td>
        </tr>`;
      }).join('')
    : `<tr><td colspan="7" class="empty">${q ? t('noMatch') : status === 'archived' ? t('noArchived') : t('noLinksCreate')}</td></tr>`;
}

/**
 * A smooth SVG path through the points (monotone cubic, Fritsch–Carlson): the curve never overshoots a value, so it
 * shows no peak that did not happen and never dips below zero.
 */
function smooth(p) {
  const f = (v) => v.toFixed(1);
  if (p.length < 3) return p.map(([px, py], i) => `${i ? 'L' : 'M'}${f(px)},${f(py)}`).join('');
  const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  let out = `M${f(p[0][0])},${f(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (p[i + 1][0] - p[i][0]) / 3;
    out += `C${f(p[i][0] + dx)},${f(p[i][1] + m[i] * dx)} ${f(p[i + 1][0] - dx)},${f(p[i + 1][1] - m[i + 1] * dx)} ${f(p[i + 1][0])},${f(p[i + 1][1])}`;
  }
  return out;
}

// ---------- chart: one line per source (channel, type or link), clicks per day; hover shows each line's value ----------
function chart(series, order, colorFor, nameOf, weekly = false) {
  const svg = $('#chart'), W = svg.clientWidth || 800, H = 220, pad = { l: 30, r: 10, t: 12, b: 24 };
  let max = 1;
  for (const s of series) for (const k of order) max = Math.max(max, s.groups.get(k) ?? 0);
  const step = Math.ceil(max / 4) || 1, top = step * 4;
  const n = series.length, span = W - pad.l - pad.r;
  const x = (i) => pad.l + (n === 1 ? span / 2 : (span * i) / (n - 1));
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  let out = '';
  for (let v = 0; v <= top; v += step) out += `<line class="grid" x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  const every = Math.ceil(n / Math.max(2, Math.floor(W / 70)));
  series.forEach((s, i) => { if (i % every === 0) out += `<text class="axis" x="${x(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : x(i) > W - pad.r - 30 ? 'end' : 'middle'}">${fmtDay(s.d)}</text>`; });
  out += `<line id="hover-col" class="hover-line" x1="0" x2="0" y1="${pad.t}" y2="${H - pad.b}" visibility="hidden"/>`;
  // the biggest source is drawn last, on top
  for (const k of [...order].reverse()) {
    const pts = series.map((s, i) => [x(i), y(s.groups.get(k) ?? 0)]);
    out += `<path class="line" d="${smooth(pts)}" stroke="${colorFor(k)}"/>`;
    if (n <= 40) out += series.map((s, i) => (s.groups.get(k) ? `<circle class="pt" cx="${x(i)}" cy="${y(s.groups.get(k))}" r="2.5" fill="${colorFor(k)}"/>` : '')).join('');
  }
  out += '<g id="hover-dots"></g>';
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = out;
  geo = { W, x, y, n, series, order, colorFor, nameOf };
  $('#chart-cap').textContent = t('chartCap', fmtDay(data.from), fmtDay(data.to), weekly);
  hideTip();
}

function showTip(e) {
  if (!geo) return;
  const svg = $('#chart'), r = svg.getBoundingClientRect();
  const px = (e.clientX - r.left) * (geo.W / r.width);
  let i = 0;
  for (let j = 1; j < geo.n; j++) if (Math.abs(geo.x(j) - px) < Math.abs(geo.x(i) - px)) i = j;
  const s = geo.series[i];
  if (!s) return hideTip();
  const col = $('#hover-col');
  col.setAttribute('x1', geo.x(i)); col.setAttribute('x2', geo.x(i)); col.setAttribute('visibility', 'visible');
  $('#hover-dots').innerHTML = geo.order.map((k) => `<circle cx="${geo.x(i)}" cy="${geo.y(s.groups.get(k) ?? 0)}" r="4.5" fill="${geo.colorFor(k)}" stroke="#fff" stroke-width="2"/>`).join('');
  const rows = geo.order.map((k) => [k, s.groups.get(k) ?? 0]).sort((a, b) => b[1] - a[1]);
  $('#tip').innerHTML = `<b>${esc(s.end && s.end !== s.d ? `${fmtDay(s.d)} – ${fmtDay(s.end)}` : fmtLong(s.d))}</b><span class="tip-total">${s.total ? `${s.total} ${t('clicksWord', s.total)}` : t('noClicksDay')}</span>`
    + (rows.length ? `<ul>${rows.map(([k, v]) => `<li${v ? '' : ' class="zero"'}><i class="sw" style="background:${geo.colorFor(k)}"></i><span>${esc(geo.nameOf(k))}</span><b>${v}</b></li>`).join('')}</ul>` : '');
  const tip = $('#tip'), box = $('#chart-box').getBoundingClientRect();
  tip.hidden = false;
  const cx = r.left - box.left + geo.x(i) * (r.width / geo.W);
  const left = cx + 16 + tip.offsetWidth > box.width ? cx - 16 - tip.offsetWidth : cx + 16;
  tip.style.left = `${Math.max(0, left)}px`;
  tip.style.top = `${r.top - box.top + 4}px`;
}
function hideTip() { $('#tip').hidden = true; $('#hover-col')?.setAttribute('visibility', 'hidden'); const d = $('#hover-dots'); if (d) d.innerHTML = ''; }


// ---------- sign-in ----------
function showLogin(msg = '') {
  $('#app').hidden = true; $('#logout').hidden = true; $('#login-view').hidden = false;
  const m = $('#login-msg'); m.className = msg ? 'form-msg err' : 'form-msg'; m.textContent = msg;
  $('#l-user').focus();
}
function showApp(username) {
  $('#login-view').hidden = true; $('#app').hidden = false; $('#logout').hidden = false;
  $('#pw-user').value = username;
  load();
}
async function start() {
  try { const me = await api('/api/admin/me'); showApp(me.username); }
  catch (e) { if (e.status === 401) showLogin(); else alert(e.message === 'no_database' ? t('errDb') : t('errLoad')); }
}
const timeOf = (ms) => new Date(ms).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

// ---------- events ----------
document.addEventListener('DOMContentLoaded', () => {
  applyLang();
  for (const b of document.querySelectorAll('[data-lang]')) b.addEventListener('click', () => { lang = b.dataset.lang; store.set('admin-lang', lang); applyLang(); });

  for (const b of document.querySelectorAll('.chips button')) {
    b.addEventListener('click', () => {
      document.querySelectorAll('.chips button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const to = data?.today ?? new Date().toISOString().slice(0, 10);
      $('#to').value = to; $('#from').value = shift(to, -(Number(b.dataset.days) - 1));
      load();
    });
  }
  const custom = () => { document.querySelectorAll('.chips button').forEach((x) => x.setAttribute('aria-pressed', 'false')); load(); };
  $('#from').addEventListener('change', custom);
  $('#to').addEventListener('change', custom);
  $('#channel').addEventListener('change', () => { fillFilters(); render(); });
  $('#kind').addEventListener('change', render);
  $('#group').addEventListener('change', render);
  for (const b of document.querySelectorAll('#status button')) {
    b.addEventListener('click', () => {
      status = b.dataset.status; page = 0;
      document.querySelectorAll('#status button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      data && render();
    });
  }
  $('#search').addEventListener('input', () => { page = 0; data && render(); });
  $('#pager').addEventListener('click', (e) => { const b = e.target.closest('[data-page]'); if (b) { page = Number(b.dataset.page); render(); } });
  $('#focus-clear').addEventListener('click', () => { focus = null; render(); });
  addEventListener('resize', () => data && render());

  const svg = $('#chart');
  svg.addEventListener('pointermove', showTip);
  svg.addEventListener('pointerdown', showTip);
  svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hideTip(); });
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#chart')) hideTip(); });

  $('#links thead').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sort]');
    if (!b || !data) return;
    sort = sort.key === b.dataset.sort ? { key: sort.key, dir: -sort.dir } : { key: b.dataset.sort, dir: b.dataset.sort === 'source' ? 1 : -1 };
    render();
  });

  $('#links').addEventListener('click', async (e) => {
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      await navigator.clipboard?.writeText(copy.dataset.copy).catch(() => {});
      copy.textContent = t('copied'); setTimeout(() => { copy.textContent = t('copy'); }, 1500);
      return;
    }
    const fb = e.target.closest('[data-focus]');
    if (fb) {
      const id = Number(fb.dataset.focus);
      focus = focus === id ? null : id;
      render();
      if (focus !== null) $('#stats-top').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }
    const delb = e.target.closest('[data-delete]');
    if (delb) {
      const l = data.links.find((x) => x.id === Number(delb.dataset.delete));
      if (!l || !confirm(t('confirmDel', `${linkName(l)} · /go/${l.slug}`, l.total))) return;
      delb.disabled = true;
      try { await api(`/api/admin/links/${l.id}/delete`, { method: 'POST', body: '{}' }); if (focus === l.id) focus = null; await load(); }
      catch { alert(t('errDel')); delb.disabled = false; }
      return;
    }
    const arch = e.target.closest('[data-archive]');
    if (arch) {
      arch.disabled = true;
      try { await api(`/api/admin/links/${arch.dataset.archive}`, { method: 'POST', body: JSON.stringify({ archived: arch.dataset.to === '1' }) }); await load(); }
      catch { alert(t('errArchive')); arch.disabled = false; }
    }
  });

  // help toggletips next to the new-link fields
  const closeHelp = (except) => document.querySelectorAll('.help[aria-expanded="true"]').forEach((b) => { if (b !== except) { b.setAttribute('aria-expanded', 'false'); document.getElementById(b.getAttribute('aria-controls')).hidden = true; } });
  for (const b of document.querySelectorAll('.help')) {
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      closeHelp(b);
      b.setAttribute('aria-expanded', String(open));
      document.getElementById(b.getAttribute('aria-controls')).hidden = !open;
    });
  }
  document.addEventListener('click', (e) => { if (!e.target.closest('.help, .help-text')) closeHelp(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeHelp(); });

  $('#f-target').addEventListener('change', () => { $('#custom-wrap').hidden = $('#f-target').value !== 'custom'; });

  $('#create').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), msg = $('#create-msg');
    const target = f.get('target') === 'custom' ? String(f.get('custom')).trim() : f.get('target');
    msg.className = 'form-msg'; msg.textContent = '';
    if (!String(f.get('channel')).trim()) { msg.className = 'form-msg err'; msg.textContent = t('errChannel'); return; }
    try {
      const row = await api('/api/admin/links', { method: 'POST', body: JSON.stringify({ channel: f.get('channel'), kind: f.get('kind'), label: f.get('label'), target, slug: f.get('slug') }) });
      const link = `${location.origin}/go/${row.slug}`;
      await navigator.clipboard?.writeText(link).catch(() => {});
      msg.className = 'form-msg ok'; msg.textContent = t('done', link);
      e.target.reset(); $('#custom-wrap').hidden = true;
      await load();
    } catch (err) {
      if (err.message === 'duplicate' && err.body?.slug) {
        const link = `${location.origin}/go/${err.body.slug}`;
        await navigator.clipboard?.writeText(link).catch(() => {});
        msg.className = 'form-msg err'; msg.textContent = t(err.body.archived ? 'errDupArchived' : 'errDup', link);
        $('#search').value = err.body.slug; if (err.body.archived) { status = 'all'; document.querySelectorAll('#status button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.status === 'all'))); } page = 0; render();
        return;
      }
      const key = { slug_taken: 'errSlugTaken', slug: 'errSlug', target: 'errTarget', channel: 'errChannel' }[err.message];
      msg.className = 'form-msg err'; msg.textContent = t(key ?? 'errCreate');
    }
  });

  $('#login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), m = $('#login-msg'), btn = e.target.querySelector('button');
    m.className = 'form-msg'; m.textContent = ''; btn.disabled = true;
    try {
      const me = await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ username: f.get('username'), password: f.get('password') }) });
      e.target.reset(); showApp(me.username);
      if (me.fromEmail) { const m2 = $('#pw-msg'); m2.className = 'form-msg ok'; m2.textContent = t('fromEmail'); }
    } catch (err) {
      m.className = 'form-msg err';
      m.textContent = err.message === 'locked' ? t('errLocked', timeOf(err.body.until)) : err.message === 'not_configured' ? t('errNotConfigured') : err.message === 'wrong' ? t('errWrong') : t('errLoad');
      $('#l-pass').select();
    } finally { btn.disabled = false; }
  });
  $('#forgot').addEventListener('click', async (e) => {
    e.target.disabled = true;
    await api('/api/admin/forgot', { method: 'POST', body: '{}' }).catch(() => {});
    const m = $('#login-msg'); m.className = 'form-msg ok'; m.textContent = t('forgotSent');
    setTimeout(() => { e.target.disabled = false; }, 10000);
  });
  // The name in the header signs out and opens the site's home page.
  $('#home').addEventListener('click', async (e) => {
    e.preventDefault();
    await api('/api/admin/logout', { method: 'POST', body: '{}' }).catch(() => {});
    location.href = '/';
  });
  $('#logout').addEventListener('click', async () => {
    await api('/api/admin/logout', { method: 'POST', body: '{}' }).catch(() => {});
    data = null; showLogin();
  });
  $('#pw-show').addEventListener('change', (e) => { for (const id of ['#pw-cur', '#pw-new', '#pw-rep']) $(id).type = e.target.checked ? 'text' : 'password'; });
  $('#password').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target), m = $('#pw-msg');
    const fail = (k) => { m.className = 'form-msg err'; m.textContent = t(k); };
    if (String(f.get('next')).length < 10) return fail('pwErrLength');
    if (f.get('next') !== f.get('repeat')) return fail('pwErrRepeat');
    try {
      await api('/api/admin/password', { method: 'POST', body: JSON.stringify({ current: f.get('current'), next: f.get('next') }) });
      const user = $('#pw-user').value; e.target.reset(); $('#pw-user').value = user;
      for (const id of ['#pw-cur', '#pw-new', '#pw-rep']) $(id).type = 'password';
      m.className = 'form-msg ok'; m.textContent = t('pwDone');
    } catch (err) {
      fail({ current: 'pwErrCurrent', length: 'pwErrLength', unchanged: 'pwErrSame' }[err.message] ?? 'pwErr');
    }
  });

  start();
});
