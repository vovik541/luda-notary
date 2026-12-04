import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { I18n } from '../core/i18n';
import { Seo } from '../core/seo';
import { SITE } from '../content/site';
import type { LegalText } from '../content/en';

/** Resolves legal text for this build: LDA-only text appears only while document assistance is published, otherwise its `else` variant (if any). */
function keep(items: readonly LegalText[] | undefined): string[] {
  return (items ?? []).flatMap((x) => (typeof x === 'string' ? [x] : LDA_PUBLISHED ? [x.lda] : x.else ? [x.else] : []));
}

/** Privacy, terms, the legal disclaimer and accessibility (route data `kind`). The UK and RU versions say they are
 *  translations and that the English original applies, with a link to it.
 *  Sections marked `lda`, and LDA-only sentences, appear only while document assistance is published; terms are numbered after filtering. */
@Component({
  selector: 'lp-legal',
  template: `
    <main id="main">
      <section class="page-head"><div class="wrap">
        <p class="crumb"><a [href]="i18n.href('/')">{{ t().common.home }}</a> / {{ title }}</p>
        <h1>{{ title }}</h1>
        @if (kind === 'terms') { <p class="lede">{{ t().legal.termsUpdated }}</p> } @else if (kind === 'privacy') { <p class="lede">{{ t().legal.updated }}</p> } @else if (kind === 'accessibility') { <p class="lede">{{ t().legal.accessibilityReviewed }}</p> }
      </div></section>
      <section><div class="wrap split">
        <div>@if (i18n.locale() !== 'en') { <p class="translation-note" role="note">{{ t().legal.translationNote }} <a [href]="i18n.href('/' + kind + '/', 'en')" hreflang="en">{{ t().legal.translationLink }}</a></p> }</div>
        <div class="prose legal">
          @for (para of intro; track $index) { <p>{{ para }}</p> }
          @for (s of sections; track s.h; let i = $index) {
            <h2>@if (kind === 'terms') { {{ i + 1 }}. }{{ s.h }}</h2>
            @for (para of s.p; track $index) { <p>{{ para }}</p> }
            @if (s.list.length) { <ul>@for (item of s.list; track $index) { <li>{{ item }}</li> }</ul> }
            @for (para of s.after; track $index) { <p>{{ para }}</p> }
          }
        </div>
      </div></section>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LegalPage {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly kind = inject(ActivatedRoute).snapshot.data['kind'] as 'privacy' | 'terms' | 'disclaimer' | 'accessibility';
  protected readonly title = this.t().footer[this.kind];
  protected readonly intro = this.kind === 'terms' ? keep(this.t().legal.termsIntro) : [];
  protected readonly sections = this.t().legal[this.kind]
    .filter((s) => LDA_PUBLISHED || !s.lda)
    .map((s) => ({ h: s.h, p: keep(s.p), list: keep(s.list), after: keep(s.after) }));
  constructor() {
    const m = this.t().meta[this.kind];
    inject(Seo).set({ title: m.title, description: m.description, path: `/${this.kind}/` });
  }
}

/** Result pages for the no-JavaScript form path (/request/sent/, /request/error/). Never indexed. */
@Component({
  selector: 'lp-result',
  template: `
    <main id="main"><section class="result"><div class="wrap">
      <h1>{{ ok ? t().result.sentH1 : t().result.errorH1 }}</h1>
      <p>{{ ok ? t().result.sentP : t().result.errorP }}</p>
      <div class="result-actions">
        <a class="btn btn-primary" [href]="'tel:' + site.tel">{{ t().request.callNow }} {{ site.phone }}</a>
        <a [href]="'sms:' + site.tel">{{ t().request.text }}</a>
        <a class="link" [href]="i18n.href('/')">{{ t().result.back }}</a>
      </div>
    </div></section></main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResultPage {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly site = SITE;
  protected readonly ok = inject(ActivatedRoute).snapshot.data['ok'] as boolean;
  constructor() {
    const m = this.ok ? this.t().meta.sent : this.t().meta.error;
    inject(Seo).set({ title: m.title, description: m.description, path: this.ok ? '/request/sent/' : '/request/error/', noindex: true });
  }
}

/** Per-locale 404 page; postbuild copies it to {locale}/404.html so Workers serve it with a real 404 status. */
@Component({
  selector: 'lp-not-found',
  template: `
    <main id="main"><section class="result"><div class="wrap">
      <h1>{{ t().notFound.h1 }}</h1>
      <p>{{ t().notFound.p }}</p>
      <div class="result-actions">
        <a class="link" [href]="i18n.href('/')">{{ t().common.home }}</a>
        <a class="link" [href]="i18n.href('/notary/')">{{ t().nav.notary }}</a>
        <a class="link" [href]="i18n.href('/contact/')">{{ t().nav.contact }}</a>
        <a class="link" [href]="i18n.href('/reviews/')">{{ t().nav.reviews }}</a>
        <a class="link" [href]="i18n.href('/') + '#request'">{{ t().nav.request }}</a>
      </div>
    </div></section></main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPage {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  constructor() {
    const m = this.t().meta.notFound;
    inject(Seo).set({ title: m.title, description: m.description, path: '/', noindex: true });
  }
}
