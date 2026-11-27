import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { I18n } from '../core/i18n';

// The Google Business Profile pin from the earlier site, always in English (language en, region US) on every locale.
const MAP_SRC = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d546711.1667731383!2d-121.71751815493515!3d38.62928851375894!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x4651ecc286c73805%3A0x469413940171f536!2sLiudmyla%20Petruk%20Notary!5e0!3m2!1sen!2sus!4v1775253374215!5m2!1sen!2sus';

/** Service-area map: an embedded Google map, loaded only when it nears the viewport. The city list stays the reference. */
@Component({
  selector: 'lp-area-map',
  template: `<figure class="map map-google"><iframe [src]="src" [title]="t().area.mapTitle" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe><figcaption>{{ t().area.mapCaption }}</figcaption></figure>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AreaMap {
  protected readonly t = inject(I18n).t;
  // A fixed, hard-coded Google URL (never user input), so trusting it as a resource URL is safe.
  protected readonly src = inject(DomSanitizer).bypassSecurityTrustResourceUrl(MAP_SRC);
}
