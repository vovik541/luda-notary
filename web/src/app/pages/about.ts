import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from '../core/i18n';
import { Seo } from '../core/seo';
import { SITE } from '../content/site';
import { Reveal } from '../shared/motion';

/** About Liudmyla Petruk: the owner's bio (plan §15), credentials and why work with her. */
@Component({
  selector: 'lp-about',
  imports: [Reveal],
  template: `
    <main id="main">
      <section class="page-head"><div class="wrap">
        <p class="crumb"><a [href]="i18n.href('/')">{{ t().common.home }}</a> / {{ t().nav.about }}</p>
        <h1>{{ p.h1 }}</h1>
        <p class="sub">{{ p.sub }}</p>
      </div></section>
      <section class="page-sec"><div class="wrap about-page-grid">
        <img src="/img/liudmyla-cutout-head.webp" srcset="/img/liudmyla-cutout-head-240.webp 240w, /img/liudmyla-cutout-head.webp 480w" sizes="(max-width: 1100px) 260px, 360px" width="480" height="584" [alt]="p.portraitAlt" loading="lazy">
        <div class="prose" lpReveal>@for (para of p.body; track $index) { <p>{{ para }}</p> }</div>
      </div></section>
      <section class="page-sec" aria-labelledby="why-h"><div class="wrap split">
        <div><h2 id="why-h">{{ p.whyH2 }}</h2><p class="about-lead">{{ p.whyLead }}</p></div>
        <div class="prose" lpReveal>@for (para of p.why; track $index) { <p>{{ para }}</p> }</div>
      </div></section>
      <section class="trust" aria-labelledby="ac-h"><div class="wrap" style="padding-block: 72px">
        <h2 id="ac-h">{{ t().trust.h2 }}</h2>
        <h3 class="ledger-h">{{ t().trust.notaryH }}</h3>
        <dl class="ledger">@for (r of t().trust.notaryRows; track r.dt) { <div><dt>{{ r.dt }}</dt><dd>{{ r.dd }}</dd></div> }</dl>
        @if (lda) {
          <h3 class="ledger-h">{{ t().trust.ldaH }}</h3>
          <dl class="ledger">@for (r of t().trust.ldaRows; track r.dt) { <div><dt>{{ r.dt }}</dt><dd>{{ r.dd }}</dd></div> }</dl>
          <p class="small">{{ t().trust.ldaAddress }}</p>
        }
        <p class="small">{{ contact }}</p>
        <div class="actions" style="margin-top: 32px"><a class="btn btn-primary" [href]="i18n.href('/') + '#request'">{{ t().cta.notary }}</a><a class="link" [href]="i18n.href('/contact/')">{{ t().nav.contact }}</a></div>
      </div></section>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutPage {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly p = this.t().aboutPage;
  protected readonly lda = LDA_PUBLISHED;
  protected readonly contact = this.i18n.fmt(this.t().trust.contact, { phone: SITE.phone });
  constructor() {
    const t = this.t();
    inject(Seo).set({ title: t.meta.about.title, description: t.meta.about.description, path: '/about/', breadcrumb: [{ name: t.common.home, path: '/' }, { name: t.nav.about, path: '/about/' }] });
  }
}
