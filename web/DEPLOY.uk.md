# Як підняти сайт на Cloudflare: коротко

Усі команди виконуються з папки `web/`. Потрібен Node 24: див. «Requirements» у [README](README.md). Подробиці теж там.

## 1. Увійти в Cloudflare

```bash
npx wrangler login
```

## 2. Створити базу даних (короткі посилання й адмінка)

```bash
npx wrangler d1 create liudmyla-links
```

1. Команда виведе `database_id`. Встав його у [`wrangler.jsonc`](wrangler.jsonc) замість `00000000-0000-0000-0000-000000000000`.
2. Створи таблиці (усі 4 міграції):

```bash
npm run db:migrate
```

## 3. Створити проєкт Pages і задеплоїти

Перший раз:

```bash
npx wrangler pages project create liudmyla-petruk-notary --production-branch master
```

Далі кожен деплой:

```bash
npm run deploy
```

Інший варіант: автозбірка з GitHub при кожному push. Налаштування описані в README, розділ «Git integration».

## 4. Підключити базу до проєкту

Цей крок потрібен лише для автозбірки з GitHub, бо при `npm run deploy` база береться з `wrangler.jsonc`.

У Cloudflare: Workers & Pages → проєкт → Settings → Bindings → Add → D1 database.
- Змінна: `DB`
- База: `liudmyla-links`
- Додати і для Production, і для Preview.

## 5. Змінні та секрети

У Cloudflare: Workers & Pages → проєкт → Settings → Variables and Secrets. Або командою:

```bash
npx wrangler pages secret put НАЗВА
```

| Назва | Тип | Обов'язкова? | Що це |
|---|---|---|---|
| `ADMIN_INITIAL_PASSWORD` | секрет | так | Пароль до `/admin/` для першого входу. Потім Людмила міняє його в адмінці |
| `RESEND_API_KEY` | секрет | так* | Ключ Resend для надсилання листів |
| `RESEND_FROM_EMAIL` | змінна у `wrangler.jsonc` | так* | Від кого лист. Домен має бути підтверджений у Resend |
| `RESEND_TO_EMAIL` | змінна у `wrangler.jsonc` | так* | Куди приходять заявки з форми |
| `FORM_SECRET` | секрет | так* | Будь-який довгий випадковий рядок (захист форми від ботів) |
| `TURNSTILE_SECRET_KEY` | секрет | так* | Секретний ключ Cloudflare Turnstile (капча) |
| `ADMIN_EMAIL` | змінна у `wrangler.jsonc` | ні | Куди надсилати новий пароль на «Забули пароль?». Якщо не вказати, піде на `RESEND_TO_EMAIL` |
| `ADMIN_USERNAME` | змінна у `wrangler.jsonc` | ні | Логін до адмінки. За замовчуванням `liudmyla` |

\* Поки сайт у режимі чернетки, форма працює й без Resend: вона перевіряє дані, але нічого не надсилає. У режимі production без цих ключів форма не працює.

`SITE_ENV` і `LDA_PUBLISHED` у панелі не задаються: вони записані у `wrangler.jsonc`.

**Turnstile:** створи віджет для доменів сайту в Cloudflare → Turnstile. Публічний ключ (site key) встав в [`angular.json`](angular.json) у поле `TURNSTILE_SITE_KEY`, секретний додай як `TURNSTILE_SECRET_KEY`.

Після зміни змінних задеплой ще раз (`npm run deploy`).

## 6. Свій домен

Workers & Pages → проєкт → Custom domains → додати домен. Підключай лише в день запуску.

Потім додай обмеження частоти запитів до форми. Security → WAF → Rate limiting rules:
- `URI Path` дорівнює `/api/request` і `Request Method` дорівнює `POST`;
- не більше 5 запитів за 1 хвилину з однієї IP;
- дія: Block.

## 7. Запуск: з чернетки в production

Змінюється одночасно:
1. У `wrangler.jsonc`: `"SITE_ENV": "production"`, `"LDA_PUBLISHED": "false"`.
2. Збірка: `npm run build:production`. Для автозбірки з GitHub цю команду ставиш у налаштуваннях проєкту.
3. Перевір, що всі обов'язкові секрети з таблиці додані.

## 8. Перевірити

- Сайт відкривається, форма надсилає лист.
- `/admin/`: увійти (`liudmyla` + `ADMIN_INITIAL_PASSWORD`), одразу змінити пароль, створити тестове посилання.
- Відкрити `/go/…` з телефона: в адмінці має з'явитися +1 клік.

**Якщо забули пароль, а доступу до пошти немає:**

```bash
npx wrangler d1 execute liudmyla-links --remote --command "DELETE FROM admin"
```

Після цього знову працює `ADMIN_INITIAL_PASSWORD`. Якщо старий забули, спершу задай новий секрет.
