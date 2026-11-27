import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from '../core/i18n';
import { Seo } from '../core/seo';
import { SITE } from '../content/site';
import { Reveal } from '../shared/motion';

/** Contact: phone first, then where each service happens (mobile notary vs LDA appointments). */
@Component({
  selector: 'lp-contact',
  imports: [Reveal],
  template: `
    <main id="main">
      <section class="page-head"><div class="wrap">
        <p class="crumb"><a [href]="i18n.href('/')">{{ t().common.home }}</a> / {{ t().nav.contact }}</p>
        <h1>{{ p.h1 }}</h1>
        <p class="lede">{{ p.lede }}</p>
        <div class="actions"><a class="btn btn-primary" [href]="'tel:' + site.tel">{{ t().common.call }} {{ site.phone }}</a><a class="link" [href]="'sms:' + site.tel">{{ t().footer.textFirst }}</a></div>
      </div></section>
      <section class="page-sec"><div class="wrap contact-cards">
        <div lpReveal><h2>{{ p.mobileH }}</h2><p>{{ p.mobile }}</p><a class="link" [href]="i18n.href('/') + '#request'">{{ t().cta.notary }}</a></div>
        @if (lda) { <div lpReveal><h2>{{ p.officeH }}</h2><p>{{ p.office }}</p><a class="link" [href]="i18n.href('/document-assistance/') + '#inquiry'">{{ t().cta.ldaAppointment }}</a></div> }
        <div lpReveal><h2>{{ p.hoursH }}</h2><p>{{ t().common.hours }}<br>{{ t().common.weekends }}</p></div>
        <div lpReveal><h2>{{ p.writeH }}</h2><p><a [href]="'mailto:' + site.email">{{ site.email }}</a></p></div>
      </div></section>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactPage {
  protected readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly p = this.t().contactPage;
  protected readonly site = SITE;
  protected readonly lda = LDA_PUBLISHED;
  constructor() {
    const t = this.t();
    inject(Seo).set({ title: t.meta.contact.title, description: t.meta.contact.description, path: '/contact/', breadcrumb: [{ name: t.common.home, path: '/' }, { name: t.nav.contact, path: '/contact/' }] });
  }
}
