# Сайт Людмили Петрук (мобільний нотаріус, Сакраменто)

Сайт тримає **Cloudflare Pages**. Сторінки заздалегідь зібрані як статичні HTML на Angular, мови EN, UK і RU. Невеликий бекенд на Pages Functions обслуговує форму заявки, адмінку та короткі посилання. Увесь код лежить у [`web/`](web/).

## Де що лежить

| Шлях | Що там |
|---|---|
| `web/src/app/content/` | Усі тексти сайту: `en.ts` (основний), `uk.ts`, `ru.ts`, відгуки `reviews.ts`, факти й міста `site.ts` |
| `web/src/app/pages/`, `layout/`, `shared/` | Сторінки, шапка й футер, форми та інші компоненти |
| `web/api/` | Бекенд: форма заявки (`handler.ts`), адмінка й посилання (`links.ts`), вхід (`auth.ts`) |
| `web/functions/` | Точки входу Pages Functions: `/api/*` і `/go/*` |
| `web/migrations/` | Таблиці бази D1 |
| `web/public/` | Фото, шрифти, іконки, сторінка адмінки |
| `web/scripts/` | `postbuild.mjs` збирає 404, редіректи, заголовки, robots і sitemap; `check-site.mjs` перевіряє сайт |

## Хостинг

- **Cloudflare:** акаунт Office.morinha, проєкт Pages `liudmyla-petruk-notary`, адреса https://liudmyla-petruk-notary.pages.dev
- **Що деплоїться:** гілка `luda-prod` у репо `INVO-UA/mobilenotary-sacramento`, куди скопійований вміст `web/`. Кожен пуш у цю гілку збирає й публікує сайт автоматично.
- **Налаштування збірки в Pages:** команда `npm run build` (чернетка) або `npm run build:production` (запуск), папка результату `dist/site/browser`.
- **База:** D1 `liudmyla-links`, регіон Western North America, прив'язана як `DB`.

## Ключі та налаштування

### Секрети: вводяться тільки в Cloudflare (Pages → Settings → Variables and secrets, тип Secret)

| Ключ | Для чого | Що буде без нього |
|---|---|---|
| `RESEND_API_KEY` | Надсилати листи через Resend: заявки з форми та «Забули пароль?» | Форма працює «насухо»: перевіряє дані й нічого не надсилає. У production відмовляє |
| `FORM_SECRET` | Будь-який довгий випадковий рядок. Ним підписується токен форми, щоб боти не слали заявки миттєво | У production форма не працює |
| `TURNSTILE_SECRET_KEY` | Секретний ключ капчі Cloudflare Turnstile, ним сервер перевіряє, що заявку надіслала людина | Без перевірки капчі. У production форма не працює |
| `ADMIN_INITIAL_PASSWORD` | Пароль для першого входу в `/admin/`. Після входу Людмила міняє його в адмінці, і далі цей секрет не використовується | В адмінку не увійти |

Для локального запуску ці ж ключі кладуться у `web/.dev.vars`. Цей файл у git не потрапляє.

### Звичайні змінні: у файлі `web/wrangler.jsonc` (у панелі Cloudflare їх змінити не можна)

| Ключ | Значення | Для чого |
|---|---|---|
| `SITE_ENV` | `preview` або `production` | Режим сервера. У `production` без секретів форма відмовляє |
| `LDA_PUBLISHED` | `true` / `false` | Чи показувати послуги Legal Document Assistant. Зараз `true` |
| `RESEND_FROM_EMAIL` | `Mobile Notary Sacramento <appointment@notify.mobilenotary-sacramento.com>` | Від кого приходять листи. Домен підтверджений у Resend |
| `RESEND_TO_EMAIL` | пошта Людмили | Куди приходять заявки й новий пароль |
| `ADMIN_EMAIL` (необов'язково) | пошта | Куди слати новий пароль. Якщо не задано, піде на `RESEND_TO_EMAIL` |
| `ADMIN_USERNAME` (необов'язково) | логін | Логін в адмінку, за замовчуванням `liudmyla` |
| `DB` (binding) | база `liudmyla-links` | Короткі посилання, кліки, обліковий запис адмінки |

### Налаштування збірки: у файлі `web/angular.json` → `define` (окремо для кожної збірки)

| Ключ | Для чого |
|---|---|
| `SITE_ENV` | Режим сторінок: у `preview` всі сторінки `noindex` і вгорі плашка чернетки |
| `LDA_PUBLISHED` | Чи потрапляють сторінки LDA у збірку |
| `SITE_URL` | Основна адреса для canonical, hreflang і sitemap. Чернетка: адреса на `pages.dev`, production: `https://www.mobilenotary-sacramento.com` |
| `TURNSTILE_SITE_KEY` | Публічний ключ капчі. Віджет працює лише на доменах, дозволених у Cloudflare → Turnstile |

`SITE_ENV` і `LDA_PUBLISHED` мають збігатися в `wrangler.jsonc` і в збірці.

## Як це працює

- **Форма заявки:** запит іде на `POST /api/request`, і сервер перевіряє його по черзі: приховане поле для ботів, токен із часом (`FORM_SECRET`), капчу (`TURNSTILE_SECRET_KEY`), потім самі дані. Після цього Resend надсилає лист Людмилі. Подвійне натискання не дає двох листів.
- **Адмінка** `/admin/`: вхід логіном і паролем, сесія живе 30 днів. Після 10 невдалих спроб вхід блокується на 15 хвилин. «Забули пароль?» надсилає на пошту новий пароль, він діє одну годину.
- **Короткі посилання** `/go/назва`: Людмила створює їх в адмінці для Instagram, візиток тощо. Кожен перехід рахується (без IP і cookies), а в листі із заявкою видно, звідки прийшла людина.
- **Чернетка чи production:** чернетка (`npm run build`) закрита від Google і має плашку. Production (`npm run build:production`) індексується і генерує `sitemap.xml`; LDA показується (`LDA_PUBLISHED` `true`).

## Запуск: з чернетки в production

Змінити все одночасно:
1. У `web/wrangler.jsonc`: `"SITE_ENV": "production"`, `"LDA_PUBLISHED": "true"`.
2. У Pages → Settings → Build: команда `npm run build:production`.
3. Переконатися, що всі 4 секрети на місці, а домен сайту є у віджеті Turnstile.
4. Custom domains: `www.mobilenotary-sacramento.com` як основний, плюс редірект із кореневого домену на `www`.

## Команди (з папки `web/`, потрібен Node 24)

| Команда | Що робить |
|---|---|
| `npm ci` | Встановити залежності |
| `npm run build` / `npm run build:production` | Зібрати чернетку або production |
| `npm run dev:pages` | Локально віддає зібраний сайт разом з API на http://localhost:8790. Після кожної збірки перезапускати |
| `npm run check` | Перевірити запущений локальний сайт: редіректи, 404, мови, скріншоти |
| `npm run db:migrate:local` | Створити таблиці в локальній базі |

## Якщо забули пароль і немає доступу до пошти

У Cloudflare → D1 → `liudmyla-links` → Console виконати `DELETE FROM admin;`. Після цього знову спрацює `ADMIN_INITIAL_PASSWORD`; якщо старий пароль невідомий, спершу задайте новий секрет.

Короткий опис англійською: [`README.md`](README.md).
