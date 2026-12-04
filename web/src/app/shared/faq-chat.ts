import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { I18n } from '../core/i18n';
import { reducedMotion } from './motion';

export type QA = { q: string; a: string };
type Bubble = { id: number; who: 'her' | 'you'; text: string; typing?: boolean };

/**
 * FAQ as a chat with Liudmyla (prototype A3): a question becomes your bubble, a short typing pause, then her answer.
 * The first question arrives already answered, so the chat never opens empty (persona test, service pages).
 * The prerendered HTML holds the plain Q&A list (SEO, no-JS); the chat replaces it after hydration.
 * Reduced motion: the answer appears at once.
 */
@Component({
  selector: 'lp-faq-chat',
  template: `
    <div class="faq-chat">
      <div class="chat-qs" role="group" [attr.aria-label]="t().faq.questionsLabel">
        @for (item of items(); track item.q; let i = $index) {
          <button type="button" class="chat-q" [class.is-asked]="askedNow().has(i)" [class.is-current]="currentNow() === i" (click)="ask(i)">{{ item.q }}</button>
        }
      </div>
      <div class="chat-window">
        <div class="chat-head"><img src="/img/liudmyla-cutout-head-240.webp" width="240" height="292" alt="" loading="lazy"><p><b translate="no">{{ who() }}</b><span>{{ note() }}</span></p></div>
        <div class="chat-log" #log role="log" tabindex="0" aria-live="polite" [attr.aria-label]="t().faq.answersLabel">
          <p class="bubble from-her">{{ t().faq.greet }}</p>
          @for (b of shown(); track b.id) {
            @if (b.typing) {
              <p class="bubble from-her typing" aria-hidden="true"><i></i><i></i><i></i></p>
            } @else {
              <p class="bubble" [class.from-her]="b.who === 'her'" [class.from-you]="b.who === 'you'">{{ b.text }}</p>
            }
          }
        </div>
      </div>
      <dl class="chat-answers">
        @for (item of items(); track item.q) {
          <div><dt>{{ item.q }}</dt><dd>{{ item.a }}</dd></div>
        }
      </dl>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FaqChat {
  readonly items = input.required<QA[]>();
  readonly name = input<string | null>(null);
  readonly note = input('');
  private readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly who = computed(() => this.name() ?? (this.i18n.locale() === 'en' ? 'Liudmyla' : 'Людмила'));
  // null until the visitor asks something: until then the first question is shown answered.
  protected readonly bubbles = signal<Bubble[] | null>(null);
  protected readonly shown = computed<Bubble[]>(() => this.bubbles() ?? this.first());
  protected readonly asked = signal<Set<number> | null>(null);
  protected readonly askedNow = computed(() => this.asked() ?? new Set([0]));
  protected readonly current = signal<number | null>(null);
  protected readonly currentNow = computed(() => this.current() ?? 0);
  private readonly first = computed<Bubble[]>(() => { const f = this.items()[0]; return f ? [{ id: -2, who: 'you', text: f.q }, { id: -1, who: 'her', text: f.a }] : []; });
  private readonly log = viewChild.required<ElementRef<HTMLElement>>('log');
  private seq = 0;
  private timer = 0;

  protected ask(i: number) {
    const item = this.items()[i];
    this.current.set(i);
    this.asked.set(new Set(this.askedNow()).add(i));
    clearTimeout(this.timer);
    const without = this.shown().filter((b) => !b.typing);
    if (reducedMotion()) {
      this.bubbles.set([...without, { id: ++this.seq, who: 'you', text: item.q }, { id: ++this.seq, who: 'her', text: item.a }]);
      this.scroll();
      return;
    }
    const typingId = ++this.seq + 1;
    this.bubbles.set([...without, { id: this.seq, who: 'you', text: item.q }, { id: ++this.seq, who: 'her', text: '', typing: true }]);
    this.scroll();
    this.timer = window.setTimeout(() => {
      this.bubbles.update((list) => (list ?? []).map((b) => (b.id === typingId ? { id: ++this.seq, who: 'her', text: item.a } : b)));
      this.scroll();
    }, 700);
  }

  private scroll() {
    requestAnimationFrame(() => {
      const log = this.log().nativeElement;
      const last = log.lastElementChild;
      if (last && !reducedMotion()) last.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
      log.scrollTo({ top: log.scrollHeight, behavior: reducedMotion() ? 'auto' : 'smooth' });
    });
  }
}
