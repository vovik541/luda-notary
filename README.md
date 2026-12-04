# Liudmyla Petruk · Mobile Notary website

The website of Liudmyla Petruk, a mobile notary in Greater Sacramento, in English, Ukrainian and Russian.
Live at **https://mobilenotary-sacramento.com**. All the code is in [`web/`](web/). A longer guide in Ukrainian: [README.uk.md](README.uk.md).

## How it works

- **Pages** are built ahead of time into plain HTML files (Angular, prerendered), so they load fast and work without JavaScript.
- **Hosting** is Cloudflare Pages, project `liudmyla-petruk-notary`. Cloudflare builds it from the `luda-prod` branch of `INVO-UA/mobilenotary-sacramento` on every push; that branch holds a copy of `web/` at its root.
- **Forms** (request a visit, inquiries) go to a small server function (`web/functions/api`). It checks for bots with Cloudflare Turnstile and emails the request to Liudmyla through Resend.
- **Short links** such as `/go/ig-post-24` and the admin page `/admin/` let Liudmyla see which post or ad a client came from. They are stored in a Cloudflare D1 database.

## How to update the site

1. Edit the text in `web/src/app/content/`: `en.ts` is English, `uk.ts` Ukrainian, `ru.ts` Russian. Change all three the same way.
2. Check it locally (Node 24):
   ```bash
   cd web
   npm ci
   npm run build
   npm run dev:pages     # open http://127.0.0.1:8790
   ```
3. Commit here, copy the changed files from `web/` into the `luda-prod` branch of `INVO-UA/mobilenotary-sacramento` and push it. Cloudflare publishes the site in about two minutes.

Every other branch gets its own preview address, `https://<branch>.liudmyla-petruk-notary.pages.dev`, which is handy for showing changes before they go live.

## Settings (`web/wrangler.jsonc`)

| Variable | What it does |
|---|---|
| `SITE_ENV` | `preview` = draft: hidden from Google. `production` = the real, indexable site |
| `LDA_PUBLISHED` | `true` shows the Legal Document Assistant pages, `false` hides them |
| `RESEND_FROM_EMAIL` | The address form emails are sent from (its domain is verified in Resend) |
| `RESEND_TO_EMAIL` | The inbox that receives the form requests |
| `DB` | The D1 database `liudmyla-links` (short links and the admin login) |

Secrets are never kept in this repository. They are set in Cloudflare (Pages project → Settings → Variables and Secrets):

| Secret | What it is for |
|---|---|
| `RESEND_API_KEY` | Sending emails |
| `TURNSTILE_SECRET_KEY` | The bot check on forms |
| `FORM_SECRET` | Any long random string, protects forms from spam |
| `ADMIN_INITIAL_PASSWORD` | First password for `/admin/`. Liudmyla changes it there after the first sign-in |

For local testing, put the same secrets in a `web/.dev.vars` file (it is ignored by git).

## Draft or production

The site runs in **production** since December 3, 2026: indexable by Google, main address `https://www.mobilenotary-sacramento.com` (the bare domain redirects there), Legal Document Assistant pages shown (`LDA_PUBLISHED` `"true"`, also in the production build).

To build a draft instead (hidden from Google), reverse these together:

1. In `web/wrangler.jsonc`, set `SITE_ENV` to `"preview"`.
2. In Cloudflare, change the Pages build command to `npm run build`.

Production refuses to send forms unless all four secrets are set.
