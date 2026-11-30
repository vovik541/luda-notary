import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from '../core/i18n';
import { Seo } from '../core/seo';
import { Reveal } from '../shared/motion';
import { FaqChat } from '../shared/faq-chat';
import { InquiryForm } from '../shared/inquiry-form';

/** Apostille assistance: help submitting a document for an apostille; quote first. Not an LDA service. */
@Component({
  selector: 'lp-apostille',
  imports: [Reveal, FaqChat, InquiryForm],
  template: `
    <main id="main">
      <section class="page-head"><div class="wrap">
        <p class="crumb"><a [href]="i18n.href('/')">{{ t().common.home }}</a> / {{ p.h1 }}</p>
        <h1>{{ p.h1 }}</h1>
        <p class="lede">{{ p.lede }}</p>
        <div class="actions"><a class="btn btn-primary" href="#inquiry">{{ t().cta.apostille }}</a></div>
      </div></section>
      <section class="branches" aria-labelledby="ap-h"><div class="wrap split">
        <h2 id="ap-h">{{ p.whatH2 }}</h2>
        <ul class="svc" lpReveal>@for (s of p.what; track s.t) { <li><strong>{{ s.t }}</strong><span>{{ s.d }}</span></li> }</ul>
      </div></section>
      <section class="page-sec" aria-labelledby="apn-h"><div class="wrap split">
        <h2 id="apn-h">{{ p.noteH2 }}</h2>
        <p lpReveal>{{ p.note }}</p>
      </div></section>
      <section class="fees" aria-labelledby="apfee-h"><div class="wrap fees-grid">
        <h2 id="apfee-h">{{ p.feesH2 }}</h2>
        <dl class="fee-list" lpReveal>@for (r of p.fees; track r.dt) { <div><dt>{{ r.dt }}</dt><dd>{{ r.dd }}</dd></div> }</dl>
        <div class="fee-policy"><h3>{{ p.policyH2 }}</h3><ul>@for (item of p.policy; track $index) { <li class="small">{{ item }}</li> }</ul></div>
        <div class="fee-policy"><h3>{{ t().fees.closeH }}</h3><p class="small">{{ t().fees.close }}</p></div>
      </div></section>
      <section class="faq" aria-labelledby="apf-h"><div class="wrap">
        <h2 id="apf-h">{{ p.faqH2 }}</h2>
        @defer (on viewport; hydrate on viewport) { <lp-faq-chat [items]="p.faq" [note]="t().faq.headNote" /> } @placeholder { <div style="min-height: 440px"></div> }
      </div></section>
      @defer (on viewport; hydrate on viewport) { <lp-inquiry-form service="apostille" /> } @placeholder { <div style="min-height: 560px"></div> }
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApostillePage {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly p = this.t().apostillePage;
  constructor() {
    const t = this.t();
    inject(Seo).set({ title: t.meta.apostille.title, description: t.meta.apostille.description, path: '/apostille/', breadcrumb: [{ name: t.common.home, path: '/' }, { name: this.p.h1, path: '/apostille/' }] });
  }
}

/** Certified translation: by Liudmyla or a professional translator; fees and policy, quote first. */
@Component({
  selector: 'lp-translation',
  imports: [Reveal, FaqChat, InquiryForm],
  template: `
    <main id="main">
      <section class="page-head"><div class="wrap">
        <p class="crumb"><a [href]="i18n.href('/')">{{ t().common.home }}</a> / {{ p.h1 }}</p>
        <h1>{{ p.h1 }}</h1>
        <p class="lede">{{ p.lede }}</p>
        <div class="actions"><a class="btn btn-primary" href="#inquiry">{{ t().cta.translation }}</a></div>
      </div></section>
      <section class="page-sec" aria-labelledby="tf-h"><div class="wrap split">
        <h2 id="tf-h">{{ p.forH2 }}</h2>
        <ul class="plain-list" lpReveal>@for (f of p.for; track f) { <li>{{ f }}</li> }</ul>
      </div></section>
      <section class="page-sec" aria-labelledby="th-h"><div class="wrap split">
        <h2 id="th-h">{{ p.howH2 }}</h2>
        <div lpReveal>
          <ol class="steps-list">@for (s of p.how; track s.t) { <li><strong>{{ s.t }}</strong><span>{{ s.d }}</span></li> }</ol>
          <p class="small">{{ p.note }}</p>
        </div>
      </div></section>
      <section class="fees" aria-labelledby="tfee-h"><div class="wrap fees-grid">
        <h2 id="tfee-h">{{ p.feesH2 }}</h2>
        <dl class="fee-list" lpReveal>@for (r of p.fees; track r.dt) { <div><dt>{{ r.dt }}</dt><dd>{{ r.dd }}</dd></div> }</dl>
        <div class="fee-policy"><h3>{{ p.policyH2 }}</h3><ul>@for (item of p.policy; track $index) { <li class="small">{{ item }}</li> }</ul></div>
        <div class="fee-policy"><h3>{{ t().fees.closeH }}</h3><p class="small">{{ t().fees.close }}</p></div>
      </div></section>
      <section class="faq" aria-labelledby="tq-h"><div class="wrap">
        <h2 id="tq-h">{{ p.faqH2 }}</h2>
        @defer (on viewport; hydrate on viewport) { <lp-faq-chat [items]="p.faq" [note]="t().faq.headNote" /> } @placeholder { <div style="min-height: 440px"></div> }
      </div></section>
      @defer (on viewport; hydrate on viewport) { <lp-inquiry-form service="translation" /> } @placeholder { <div style="min-height: 560px"></div> }
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TranslationPage {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly p = this.t().translationPage;
  constructor() {
    const t = this.t();
    inject(Seo).set({ title: t.meta.translation.title, description: t.meta.translation.description, path: '/certified-translation/', breadcrumb: [{ name: t.common.home, path: '/' }, { name: this.p.h1, path: '/certified-translation/' }] });
  }
}
