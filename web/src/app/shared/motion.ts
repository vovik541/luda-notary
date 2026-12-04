import { Directive, ElementRef, afterNextRender, inject, input } from '@angular/core';

export const EASE = 'cubic-bezier(.2,.7,.2,1)';
export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Section reveal (prototype [data-reveal]): children rise in once when the block enters the viewport.
 * Content is fully visible in the prerendered HTML; the animation only starts after hydration and uses fill
 * 'backwards', so nothing stays hidden if it is interrupted. Reduced motion: no animation.
 */
@Directive({ selector: '[lpReveal]' })
export class Reveal {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  constructor() {
    afterNextRender(() => {
      if (reducedMotion()) return;
      const host = this.el.nativeElement;
      // Already on screen at hydration: leave it alone rather than flash it.
      if (host.getBoundingClientRect().top < innerHeight * 0.9) return;
      const io = new IntersectionObserver((entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        [...host.children].forEach((c, i) => c.animate(
          [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }],
          { duration: 700, delay: i * 80, easing: EASE, fill: 'backwards' }));
      }), { rootMargin: '0px 0px -10% 0px' });
      io.observe(host);
    });
  }
}

/**
 * Hero entrance (prototype [data-enter]): headline lines and the portrait. CTA buttons are never animated.
 * Pure CSS (.enter in site.css), so it runs from the first paint of the prerendered page. Running it from JavaScript
 * after hydration hid text that was already on screen and showed it again, which delayed the largest paint (LCP).
 * Reduced motion: no animation (the CSS sits in a no-preference media query).
 */
@Directive({
  selector: '[lpEnter]',
  host: { class: 'enter', '[class.enter-rise]': "lpEnter() === 'rise'", '[style.animation-delay.ms]': 'order() * 70' },
})
export class Enter {
  readonly lpEnter = input<'up' | 'rise' | ''>('up');
  readonly order = input(0);
}
