import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { I18n } from '../core/i18n';
import { Seo } from '../core/seo';
import { SITE } from '../content/site';

const copy = {
  en: { scan: 'Scan to open my card', role: 'Mobile Notary Public', area: 'Sacramento & Placer Counties', save: 'Save contact', call: 'Call', sms: 'Text', email: 'Email', book: 'Request appointment', web: 'Website', reviews: 'Google reviews', share: 'Share card', copied: 'Link copied', manual: 'Copy the address from your browser to share.' },
  uk: { scan: 'Скануйте, щоб відкрити картку', role: 'Виїзний нотаріус', area: 'Округи Sacramento та Placer', save: 'Зберегти контакт', call: 'Зателефонувати', sms: 'SMS', email: 'Email', book: 'Записатися на прийом', web: 'Вебсайт', reviews: 'Відгуки Google', share: 'Поділитися карткою', copied: 'Посилання скопійовано', manual: 'Скопіюйте адресу з браузера, щоб поділитися.' },
  ru: { scan: 'Сканируйте, чтобы открыть карточку', role: 'Выездной нотариус', area: 'Округа Sacramento и Placer', save: 'Сохранить контакт', call: 'Позвонить', sms: 'SMS', email: 'Email', book: 'Записаться на приём', web: 'Сайт', reviews: 'Отзывы Google', share: 'Поделиться карточкой', copied: 'Ссылка скопирована', manual: 'Скопируйте адрес из браузера, чтобы поделиться.' },
};

@Component({
  selector: 'lp-business-card',
  template: `
    <main id="main" class="card-page">
      <article class="profile">
        <div class="portrait"><img src="/img/ecard.webp" [alt]="site.name" width="600" /></div>
        <div class="details">
          <div class="identity"><h1>{{ site.name }}</h1><p class="role">{{ c.role }}</p><p>{{ c.area }}</p></div>
          <a class="primary" [href]="vcard" download="Liudmyla-Petruk.vcf"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>{{ c.save }}</a>
          <div class="quick">
            <a [href]="'tel:' + site.tel"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4c0 2-2 2-3 2C10 20 4 14 3 6c0-2 1-3 2-3Z"/></svg>{{ c.call }}</a>
            <a [href]="'sms:' + site.tel"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 4h18v13H9l-6 4Z"/></svg>{{ c.sms }}</a>
            <a [href]="'mailto:' + site.email"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/></svg>{{ c.email }}</a>
          </div>
          <a class="primary" [href]="i18n.href('/') + '#request'">{{ c.book }}</a>
          <div class="quick"><a [href]="i18n.href('/')">{{ c.web }}</a><a [href]="site.googleReview">{{ c.reviews }}</a></div>
          <figure class="qr"><img [src]="qrPath" [alt]="c.scan" width="160" height="160" loading="lazy" /><figcaption>{{ c.scan }}</figcaption></figure>
          <button type="button" (click)="share()">{{ c.share }}</button>
          <p class="status" aria-live="polite">{{ status() }}</p>
          <nav aria-label="Language"><a href="/card/" lang="en">English</a> · <a href="/uk/card/" lang="uk">Українська</a> · <a href="/ru/card/" lang="ru">Русский</a></nav>
        </div>
      </article>
    </main>
  `,
  styles: [`
    .card-page{padding:clamp(24px,6vw,64px) 16px;background:#faf8f4;min-height:100dvh}
    .profile{max-width:480px;margin:auto;color:#303832}
    .portrait{background:#eee8df;border-radius:24px;overflow:hidden}
    .portrait img{width:100%;height:auto;display:block}
    .details{padding:28px 8px;text-align:center;display:grid;gap:18px}
    h1{font-size:clamp(2rem,7vw,2.8rem);font-weight:400;margin:0;line-height:1.15;letter-spacing:-.035em}
    p{margin:0;color:#716b62}.role{font-weight:500;color:#80643e}
    a,button{overflow-wrap:anywhere}
    .primary,.quick a,button{display:flex;align-items:center;justify-content:center;min-height:48px;border-radius:16px;padding:12px;text-decoration:none;font:inherit;font-weight:500}
    .primary{background:#343e38;color:#fff}.quick{display:flex;gap:12px}.quick a{flex:1;background:#eeeae2;color:#343e38}
    button{border:1px solid #d8d0c3;background:transparent;color:#343e38;cursor:pointer}
    .identity{display:grid;gap:7px;margin-bottom:8px}
    .primary,.quick a{gap:8px;box-sizing:border-box}
    svg{width:20px;height:20px;flex:none}
    .quick a{flex-direction:column;min-width:0;font-size:.88rem}
    .qr{margin:12px auto 0;display:grid;justify-items:center;gap:8px;color:#716b62;font-size:.85rem}
    .qr img{display:block;background:white;border-radius:12px;width:160px;height:160px}
    .status:empty{display:none}
    @media(max-width:360px){.quick{gap:6px}.quick a{padding:8px 4px}}
    nav{font-size:.85rem}nav a{color:#343e38}
    a:focus-visible,button:focus-visible{outline:3px solid #a47a30;outline-offset:3px}
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BusinessCardPage {
  protected readonly i18n = inject(I18n);
  protected readonly site = SITE;
  protected readonly c = copy[this.i18n.locale()];
  protected readonly status = signal('');
  protected readonly qrPath = '/img/card-qr-' + this.i18n.locale() + '.svg';
  protected readonly vcard = '/liudmyla-petruk.vcf';
  constructor() {
    inject(Seo).set({ title: SITE.name + ' · ' + this.c.role, description: this.c.role + ' · ' + this.c.area, path: '/card/' });
  }
  protected async share() {
    const url = window.location.origin + this.i18n.href('/card/');
    try {
      if (navigator.share) { await navigator.share({ title: SITE.name, url }); return; }
      await navigator.clipboard.writeText(url);
      this.status.set(this.c.copied);
    } catch { this.status.set(this.c.manual); }
  }
}
