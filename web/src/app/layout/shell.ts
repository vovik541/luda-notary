import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { I18n } from '../core/i18n';
import { SITE } from '../content/site';
import type { Locale } from '../core/locale';
import type { Dict } from '../content/en';
import { Header } from './header';
import { Footer } from './footer';

/** One per locale (route data `locale`): sets the page language before any page renders. */
@Component({
  selector: 'lp-shell',
  imports: [RouterOutlet, Header, Footer],
  template: `
    <a class="skip" href="#main">{{ t().common.skip }}</a>
    @if (preview) { <div class="proto-bar" role="note"><span>{{ t().common.previewBar }}</span></div> }
    <lp-header />
    <router-outlet />
    <lp-footer />
    <!-- Phones: a small text/call pill. It appears only after the first screen and hides while a form,
         the contact block or the footer is on screen, since those carry their own buttons. -->
    <nav class="mbar" [class.on]="barOn()" [attr.aria-label]="t().common.call">
      <a [href]="'sms:' + site.tel">{{ t().request.text }}</a>
      <a class="mbar-call" [href]="'tel:' + site.tel">{{ t().common.call }}</a>
    </nav>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  protected readonly i18n = inject(I18n);
  protected readonly site = SITE;
  protected readonly t = this.i18n.t;
  protected readonly preview = SITE_ENV !== 'production';

  protected readonly barOn = signal(false);

  constructor() {
    const data = inject(ActivatedRoute).snapshot.data;
    this.i18n.use(data['locale'] as Locale, data['dict'] as Dict);

    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      let frame = 0;
      const update = () => {
        frame = 0;
        const h = window.innerHeight;
        const pastFirstScreen = window.scrollY > h * 0.8;
        const ownButtonsVisible = [...document.querySelectorAll('#request, #inquiry, .contact, .foot')].some((el) => {
          const r = el.getBoundingClientRect();
          return r.top < h && r.bottom > 0;
        });
        this.barOn.set(pastFirstScreen && !ownButtonsVisible);
      };
      const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      update();
      destroyRef.onDestroy(() => {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        cancelAnimationFrame(frame);
      });
    });
  }
}
