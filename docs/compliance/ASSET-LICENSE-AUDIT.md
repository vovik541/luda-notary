# Asset and licence audit (draft site)

27 Nov 2026 · scope: `web/` (the site that ships) · a technical compliance check, not legal advice.

## Summary

| Status | Count |
|---|---|
| PASS | 6 |
| ACTION REQUIRED | 0 (both found during this audit were fixed: OFL texts and JS licence notices are now served) |
| REVIEW REQUIRED | 5 |

**No CRITICAL findings.**

Before launch:
- Client confirmation is still needed for the portrait photos and the monogram logo (R1, R2).
- The way Google reviews are reproduced should be checked (R3).

## Inventory

| Asset / package | Path | Source | Licence | Commercial use | Obligations | Status | Evidence |
|---|---|---|---|---|---|---|---|
| Literata (8 WOFF2 subsets) | `web/public/fonts/literata-*.woff2` | Google Fonts / googlefonts/literata | SIL OFL 1.1 | Yes | Keep copyright notice and licence with the font | PASS | `web/public/licenses/Literata-OFL.txt` (copied from upstream OFL.txt) |
| Inter (4 WOFF2 subsets) | `web/public/fonts/inter-*.woff2` | Google Fonts / rsms/inter | SIL OFL 1.1 | Yes | Same | PASS | `web/public/licenses/Inter-OFL.txt` (upstream LICENSE.txt) |
| EMS Allure outlines (signature line) | `web/src/app/shared/sig-glyphs.ts` | EMS Allure SVG font (Evil Mad Scientist), derivative of Allura (TypeSETit) | SIL OFL 1.1 | Yes | Keep notice. The glyphs are used as drawing data, not shipped as a font | PASS | Metadata in `design-exploration/assets/fonts/EMSAllure.svg`; `web/public/licenses/EMSAllure-Allura-OFL.txt` |
| Angular, rxjs, tslib and the rest of the bundled runtime | `web/node_modules` → JS bundles | npm | MIT, Apache-2.0, 0BSD, BSD-2/3, ISC | Yes | Keep notices with the distributed JS | PASS | Angular generates `3rdpartylicenses.txt`; postbuild serves it at `/licenses/third-party-javascript.txt` |
| Build and dev tools (wrangler, Angular CLI, vitest, …) | `devDependencies` | npm | Various permissive | Yes | Not distributed to visitors | PASS | `web/package.json` |
| Service-area map | `web/src/app/shared/area-map.ts` | Google Maps embed (iframe, the client's own map) | Google Maps terms | Yes, under the terms | Keep Google attribution; mention in the privacy policy | PASS for disclosure (privacy text updated) | iframe in source; `_headers` CSP frame-src |
| Portrait photos (2 cut-outs) | `web/public/img/liudmyla-cutout-*.webp` | Client-supplied photos; background removed during design work | Unknown: photographer's rights not documented | Unverified | Need written confirmation that the client may use them commercially | REVIEW REQUIRED (R1) | — |
| Monogram logo, favicons, OG image | `web/public/brand/*` | From the earlier site and design rounds | Unknown provenance | Unverified | Need the origin of the monogram (who drew it, and whether it was generated) | REVIEW REQUIRED (R2) | — |
| Google reviews (23) | `web/src/app/content/reviews.ts` | Reviews published on the client's Google profile | Reviewers hold copyright; Google's terms apply | Common practice, unverified | Shown as written, with names as published, source and link | REVIEW REQUIRED (R3) | `reviews.ts`; reviews page links to Google |
| Cloudflare Turnstile (when enabled) | loaded from `challenges.cloudflare.com` | Cloudflare service | Service terms | Yes, under the terms | Mention in the privacy policy | REVIEW REQUIRED (R4) | `_headers` CSP; `request-client.ts` |
| Resend (email delivery) | server side, `api/handler.ts` | Resend service | Service terms | Yes, under the terms | Named in the privacy policy | PASS for disclosure; terms not reviewed (R5) | `legal.privacy` in the content files |

## Review required

- **R1 · Portraits.** Who took the photos? Does the client have the right to use them commercially? Ideally get a short written OK from the photographer, or confirm she took them herself.
- **R2 · Monogram and brand images.** Where did the monogram come from: drawn for her, taken from a template, or AI-generated? If generated, record the tool and its terms. Trademark clearance of "Mila Petruk · Notary & Document Help" has not been done.
- **R3 · Reviews.**
  - Reproducing full Google reviews on your own site is widespread, but the reviewers did not license their text to the client.
  - Lower-risk options:
    - excerpts with a link (already the case for long reviews);
    - the client asking key reviewers for permission;
    - an official Google embed.
  - Decide before launch.
- **R4 · Turnstile.** Add a line to the privacy policy once Turnstile is switched on (it processes the visitor's IP address and browser signals).
- **R5 · Service terms.** Resend and Cloudflare terms have not been reviewed in detail.

## Self-hosting

**Static resources** (fonts, images, scripts and styles) are all served from the site itself: no Google Fonts or CDN requests.

**Remaining third-party requests:**
- Cloudflare Turnstile (anti-spam, only when configured);
- Google Maps embed (service-area map, loads when scrolled into view);
- outbound links to Google (profile and reviews).

## Release checklist

- [x] Fonts: OFL texts shipped (`/licenses/`)
- [x] Bundled JS: licence notices shipped (`/licenses/third-party-javascript.txt`)
- [x] No icon libraries; no stock or AI images on the site
- [ ] Portraits: rights confirmed by the client (R1)
- [ ] Monogram and brand images: provenance recorded (R2)
- [ ] Reviews: reproduction approach decided (R3)
- [ ] Privacy policy: Turnstile line added when enabled (R4)
