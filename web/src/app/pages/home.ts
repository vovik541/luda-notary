import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from '../core/i18n';
import { Seo } from '../core/seo';
import { CITIES, SITE } from '../content/site';
import { Enter, Reveal } from '../shared/motion';
import { SignatureLine } from '../shared/signature-line';
import { ReviewsCarousel } from '../shared/reviews-carousel';
import { FaqChat } from '../shared/faq-chat';
import { RequestForm } from '../shared/request-form';
import { AreaMap } from '../shared/area-map';

/**
 * Home: the approved A3 page, section by section, as the entry to the multi-page site: every service card links to
 * its own page. Heavy islands hydrate only when they reach the viewport.
 */
@Component({
  selector: 'lp-home',
  imports: [Enter, Reveal, SignatureLine, ReviewsCarousel, FaqChat, RequestForm, AreaMap],
  template: `
    <main id="main" class="has-sig">
      <lp-signature-line />
      <section class="hero">
        <div class="wrap hero-grid">
          <div class="hero-text">
            <h1><span lpEnter [order]="0">{{ t().hero.h1[0] }}</span>{{ ' ' }}<span lpEnter [order]="1">{{ t().hero.h1[1] }}</span></h1>
            <div class="hero-intro">
              <h2>{{ t().hero.intro.notaryH }}</h2>
              <p>{{ t().hero.intro.notary }}</p>
              @if (lda) {
                <h2>{{ t().hero.intro.ldaH }}</h2>
                <p>{{ t().hero.intro.lda }}</p>
                <ul class="hero-addr" translate="no">@for (a of site.ldaOffices; track a) { <li>{{ a }}</li> }</ul>
                <p>{{ t().hero.intro.confirm }}</p>
                <div class="lda-notice" role="note" aria-labelledby="ldan-h"><h3 id="ldan-h">{{ t().hero.ldaNotice.h }}</h3>@for (l of t().hero.ldaNotice.p; track l) { <p>{{ l }}</p> }</div>
              }
              <p>{{ t().hero.intro.langs }}</p>
            </div>
            <div class="actions"><a class="btn btn-primary" href="#request">{{ t().cta.notary }}</a>@if (lda) { <a class="link" [href]="i18n.href('/document-assistance/') + '#inquiry'">{{ t().cta.lda }}</a> } @else { <a class="link" [href]="'tel:' + site.tel">{{ t().common.call }} {{ site.phone }}</a> }</div>
            <p class="small hero-note">{{ t().hero.note }}</p>
            <ul class="facts">@for (f of t().hero.facts; track f.t) { <li><strong>{{ f.t }}</strong>{{ f.d }}</li> }</ul>
          </div>
          <figure class="hero-fig">
            <span class="ghost" aria-hidden="true" translate="no">Petruk</span>
            <span class="block" aria-hidden="true"></span>
            <span class="corner" aria-hidden="true"></span>
            <img class="cut" lpEnter="rise" [order]="1" src="/img/liudmyla-cutout-desk.webp" srcset="/img/liudmyla-cutout-desk-480.webp 480w, /img/liudmyla-cutout-desk-600.webp 600w, /img/liudmyla-cutout-desk-720.webp 720w, /img/liudmyla-cutout-desk.webp 1089w" sizes="(max-width: 1100px) min(83vw, 620px), 580px" width="1089" height="1364" [alt]="t().hero.portraitAlt">
            <figcaption class="cred" [class.cred-two]="lda">
              <div><strong>{{ t().hero.cred[0] }}</strong><span>{{ t().hero.cred[1] }}</span><span>{{ t().hero.cred[2] }}</span></div>
              @if (lda) { <div><strong>{{ t().hero.ldaCred[0] }}</strong><span>{{ t().hero.ldaCred[1] }}</span><span>{{ t().hero.ldaCred[2] }}</span></div> }
            </figcaption>
          </figure>
        </div>
      </section>

      <section class="branches" id="services" aria-labelledby="sv-h"><div class="wrap">
        <h2 data-sig-stop id="sv-h">{{ t().services.h2 }}</h2>
        <div class="svc-cards">
          @for (c of cards; track c.key) {
            <article class="svc-card" lpReveal>
              <p class="br-tag">{{ c.copy.tag }}</p>
              <h3>{{ c.copy.t }}</h3>
              <p>{{ c.copy.d }}</p>
              <p class="svc-price">{{ c.copy.price }}</p>
              <p class="svc-links"><a class="link" [href]="c.cta">{{ c.ctaLabel }}</a><a [href]="c.page">{{ t().common.learnMore }}<span class="sr-only">: {{ c.copy.t }}</span></a></p>
            </article>
          }
        </div>
      </div></section>

      <section class="ways" aria-labelledby="w-h"><div class="wrap ways-grid">
        <h2 data-sig-stop id="w-h">{{ t().ways.h2 }}</h2>
        <div class="way" lpReveal><h3>{{ t().ways.mobile.t }}</h3><p>{{ waysMobile }}</p></div>
        @if (lda) { <div class="way" lpReveal><h3>{{ t().ways.office.t }}</h3><p>{{ waysOffice }}</p></div> }
      </div></section>

      <section class="trust" aria-labelledby="t-h"><div class="wrap trust-grid">
        <img class="trust-pic" src="/img/liudmyla-cutout-head.webp" srcset="/img/liudmyla-cutout-head-240.webp 240w, /img/liudmyla-cutout-head.webp 480w" sizes="(max-width: 600px) 200px, (max-width: 1100px) 260px, 360px" width="480" height="584" [alt]="t().trust.alt" loading="lazy">
        <div>
          <h2 data-sig-stop id="t-h">{{ t().trust.h2 }}</h2>
          <p class="trust-name" translate="no">{{ t().trust.name }}</p>
          <h3 class="ledger-h">{{ t().trust.notaryH }}</h3>
          <dl class="ledger" lpReveal>@for (r of t().trust.notaryRows; track r.dt) { <div><dt>{{ r.dt }}</dt><dd>{{ r.dd }}</dd></div> }</dl>
          @if (lda) {
            <h3 class="ledger-h">{{ t().trust.ldaH }}</h3>
            <dl class="ledger" lpReveal>@for (r of t().trust.ldaRows; track r.dt) { <div><dt>{{ r.dt }}</dt><dd>{{ r.dd }}</dd></div> }</dl>
            <p class="small">{{ t().trust.ldaAddress }}</p>
          }
          <p class="small">{{ contact }}</p>
        </div>
      </div></section>

      <section class="area" id="area" aria-labelledby="a-h"><div class="wrap area-grid">
        <div>
          <h2 data-sig-stop id="a-h">{{ t().area.h2 }}</h2>
          <div class="county"><h3>{{ t().area.sacramento }}</h3><p>@for (c of sac; track c.slug; let last = $last) { <span [class.base]="c.base" translate="no">{{ c.name }}</span>@if (!last) { <span class="sep" aria-hidden="true"> · </span> } }</p></div>
          <div class="county"><h3>{{ t().area.placer }}</h3><p>@for (c of placer; track c.slug; let last = $last) { <span [class.base]="c.base" translate="no">{{ c.name }}</span>@if (!last) { <span class="sep" aria-hidden="true"> · </span> } }</p></div>
          <p class="small">{{ t().area.note }} <a [href]="i18n.href('/service-area/')">{{ t().area.more }}</a></p>
        </div>
        <lp-area-map />
      </div></section>

      <section class="fees" id="fees" aria-labelledby="f-h"><div class="wrap fees-grid">
        <h2 data-sig-stop id="f-h">{{ t().fees.h2 }}</h2>
        <dl class="fee-list" lpReveal>
          @for (r of t().fees.notary.slice(0, 3); track r.dt) { <div><dt>{{ r.dt }}</dt><dd>{{ r.dd }}</dd></div> }
          @if (lda) { <div><dt>{{ t().fees.lda.dt }}</dt><dd>{{ t().fees.lda.dd }}</dd></div> }
          <div><dt>{{ t().fees.quotes.dt }}</dt><dd>{{ t().fees.quotes.dd }}</dd></div>
          @for (r of t().fees.notary.slice(3); track r.dt) { <div><dt>{{ r.dt }}</dt><dd>{{ r.dd }}</dd></div> }
        </dl>
        <p class="small fee-example">{{ t().fees.example }} {{ t().fees.confirm }}</p>
        <div class="fee-policy"><h3>{{ t().fees.policyH }}</h3>@for (para of t().fees.policy; track $index) { <p class="small">{{ para }}</p> }</div>
      </div></section>

      <section class="about" id="about" aria-labelledby="ab-h"><div class="wrap about-grid">
        <h2 data-sig-stop id="ab-h">{{ t().about.h2 }}</h2>
        <p class="about-lead" lpReveal>{{ t().about.lead }}</p>
        <p lpReveal>{{ t().about.body }} <a class="link" [href]="i18n.href('/about/')">{{ t().about.more }}</a></p>
      </div></section>

      @defer (on viewport; hydrate on viewport) { <lp-reviews-carousel /> } @placeholder { <div style="min-height: 520px"></div> }

      <section class="faq" id="faq" aria-labelledby="fq-h"><div class="wrap">
        <h2 data-sig-stop id="fq-h">{{ t().faq.h2 }}</h2>
        @defer (on viewport; hydrate on viewport) { <lp-faq-chat [items]="faq" [note]="t().faq.headNote" /> } @placeholder { <div style="min-height: 440px"></div> }
      </div></section>

      @defer (on viewport; hydrate on viewport) { <lp-request-form /> } @placeholder { <div style="min-height: 720px"></div> }

      <section class="contact" id="contact" aria-labelledby="c-h"><div class="wrap contact-grid">
        <h2 data-sig-stop id="c-h">{{ t().contact.h2 }}</h2>
        <div><a class="phone" [href]="'tel:' + site.tel">{{ site.phone }}</a><p>{{ t().contact.body }}<br>{{ t().common.hours }} · <a [href]="'mailto:' + site.email">{{ site.email }}</a></p></div>
      </div></section>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly site = SITE;
  protected readonly lda = LDA_PUBLISHED;
  protected readonly cards = [
    { key: 'notary', copy: this.t().services.items.notary, page: this.i18n.href('/notary/'), cta: '#request', ctaLabel: this.t().cta.notary },
    ...(this.lda ? [{ key: 'lda', copy: this.t().services.items.lda, page: this.i18n.href('/document-assistance/'), cta: this.i18n.href('/document-assistance/') + '#inquiry', ctaLabel: this.t().cta.lda }] : []),
    { key: 'apostille', copy: this.t().services.items.apostille, page: this.i18n.href('/apostille/'), cta: this.i18n.href('/apostille/') + '#inquiry', ctaLabel: this.t().cta.apostille },
    { key: 'translation', copy: this.t().services.items.translation, page: this.i18n.href('/certified-translation/'), cta: this.i18n.href('/certified-translation/') + '#inquiry', ctaLabel: this.t().cta.translation },
  ];
  protected readonly waysMobile = this.i18n.fmt(this.t().ways.mobile.d, { flat: SITE.travel.flat, miles: SITE.travel.flatMiles, base: SITE.travel.base, perMile: SITE.travel.perMile });
  protected readonly contact = this.i18n.fmt(this.t().trust.contact, { phone: SITE.phone });
  protected readonly waysOffice = this.t().ways.office.d;
  protected readonly sac = CITIES.filter((c) => c.county === 'sacramento');
  protected readonly placer = CITIES.filter((c) => c.county === 'placer');
  protected readonly faq = [...this.t().faq.items.slice(0, 4), ...(this.lda ? [this.t().faq.ldaItem] : []), this.t().faq.moreItem, ...this.t().faq.items.slice(4)];

  constructor() {
    const m = this.t().meta.home;
    inject(Seo).set({ title: m.title, description: m.description, path: '/' });
  }
}
