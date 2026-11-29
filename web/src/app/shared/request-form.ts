import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { I18n } from '../core/i18n';
import { SITE } from '../content/site';
import { type ErrorCode, NOTARY_FIELDS, type RequestInput, formatPhone, sanitizeName, todayInCalifornia, validateRequest, zipInArea } from './request-schema';
import { RequestClient, newKey } from './request-client';

type State = { kind: 'form' } | { kind: 'sending' } | { kind: 'sent'; dryRun: boolean } | { kind: 'failed'; reason: 'offline' | 'server' | 'rate' };
type Field = (typeof NOTARY_FIELDS)[number];
type Fields = { name?: string; need?: string; zip?: string; phone?: string; consent?: boolean };
const STORE = 'lp-request-notary-v2';
const digitsOf = (s: string) => s.replace(/\D/g, '');

/**
 * Notary visit request in one step: name, what to notarize, ZIP and phone, plus consent to be contacted and to the
 * Terms and Privacy Policy. Validation follows the same rules as the API (request-schema.ts):
 * - a field shows its error once the visitor has left it (or pressed Send), then updates live while they fix it;
 * - the name keeps only letters, the ZIP only five digits, the phone is formatted as (916) 555-0100 while typing;
 * - on Send, a one-line summary says what is missing or wrong and the first such field gets focus;
 * - a ZIP outside Greater Sacramento is a note, never an error.
 * Anti-bot: honeypot, signed time-trap token and Turnstile (when configured), all checked by the API.
 * The draft and its idempotency key live in sessionStorage (this tab only), so a retry never double-sends.
 * Without JavaScript the form posts to the API, which validates again and redirects to a result page.
 */
@Component({
  selector: 'lp-request-form',
  template: `
    <section class="book" id="request" aria-labelledby="bk-h"><div class="wrap book-grid">
      <div class="book-head">
        <h2 data-sig-stop id="bk-h">{{ t().request.h2 }}</h2>
        <p>{{ t().request.intro }}</p>
        <p class="small">{{ t().request.preferTalk }} <a [href]="'tel:' + site.tel">{{ site.phone }}</a>.</p>
      </div>
      <form class="book-form" method="post" action="/api/request" [attr.novalidate]="ready() ? '' : null" (submit)="submit($event)" (focusin)="client.warmUp()" #form>
        <input type="hidden" name="service" value="notary"><input type="hidden" name="locale" [value]="i18n.locale()">
        <div class="hp" aria-hidden="true"><label>Company <input name="company" tabindex="-1" autocomplete="off"></label></div>
        <div class="req-fields" [hidden]="isFinal()">
          <div class="row">
            <div class="field">
              <label for="rq-name">{{ t().request.name }}</label>
              <input id="rq-name" name="name" type="text" autocomplete="name" maxlength="80" required [value]="f().name ?? ''" [class.is-invalid]="show('name')"
                [attr.aria-invalid]="show('name') ? 'true' : null" [attr.aria-describedby]="show('name') ? 'rq-name-err' : null"
                (input)="onName($event)" (blur)="touch('name')">
              @if (show('name')) { <p class="field-error" id="rq-name-err">{{ msg('name') }}</p> }
            </div>
            <div class="field">
              <label for="rq-need">{{ t().request.need }}</label>
              <input id="rq-need" name="need" type="text" autocomplete="off" maxlength="120" required [placeholder]="t().request.needPlaceholder" [value]="f().need ?? ''" [class.is-invalid]="show('need')"
                [attr.aria-invalid]="show('need') ? 'true' : null" [attr.aria-describedby]="show('need') ? 'rq-need-err' : null"
                (input)="set('need', $any($event.target).value)" (blur)="touch('need')">
              @if (show('need')) { <p class="field-error" id="rq-need-err">{{ msg('need') }}</p> }
            </div>
          </div>
          <div class="row">
            <div class="field">
              <label for="rq-zip">{{ t().request.zip }}</label>
              <input id="rq-zip" name="zip" type="text" inputmode="numeric" autocomplete="postal-code" placeholder="95650" required [value]="f().zip ?? ''" [class.is-invalid]="show('zip')"
                [attr.aria-invalid]="show('zip') ? 'true' : null" [attr.aria-describedby]="show('zip') ? 'rq-zip-err' : outside() ? 'rq-zip-note' : null"
                (input)="onZip($event)" (blur)="touch('zip')">
              @if (show('zip')) { <p class="field-error" id="rq-zip-err">{{ msg('zip') }}</p> }
              @else if (outside()) { <p class="field-note" id="rq-zip-note">{{ t().request.zipNote }}</p> }
            </div>
            <div class="field">
              <label for="rq-phone">{{ t().request.phone }}</label>
              <input id="rq-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" spellcheck="false" placeholder="(916) 555-0100" required [value]="f().phone ?? ''" [class.is-invalid]="show('phone')"
                [attr.aria-invalid]="show('phone') ? 'true' : null" [attr.aria-describedby]="show('phone') ? 'rq-phone-err' : null"
                (focus)="lastPhone = $any($event.target).value" (input)="onPhone($event)" (blur)="touch('phone')">
              @if (show('phone')) { <p class="field-error" id="rq-phone-err">{{ msg('phone') }}</p> }
            </div>
          </div>
          <p class="small">{{ travelNote }}</p>
          <div class="consent" [class.is-invalid]="show('consent')">
            <input id="rq-consent" name="consent" type="checkbox" required [checked]="!!f().consent"
              [attr.aria-invalid]="show('consent') ? 'true' : null" [attr.aria-describedby]="show('consent') ? 'rq-consent-err' : null" (change)="onConsent($event)">
            <label for="rq-consent">{{ t().request.consent[0] }}<a [href]="i18n.href('/terms/')" target="_blank" rel="noopener">{{ t().request.consent[1] }}</a>{{ t().request.consent[2] }}<a [href]="i18n.href('/privacy/')" target="_blank" rel="noopener">{{ t().request.consent[3] }}</a>{{ t().request.consent[4] }}</label>
          </div>
          @if (show('consent')) { <p class="field-error consent-error" id="rq-consent-err">{{ msg('consent') }}</p> }
          <div class="turnstile-slot" #turnstile></div>
          <p class="small">{{ t().request.privacy }}</p>
          <div class="step-nav">
            <button class="btn btn-primary" type="submit" [attr.aria-busy]="state().kind === 'sending'" [disabled]="state().kind === 'sending'">{{ state().kind === 'sending' ? t().request.sending : t().request.send }}</button>
          </div>
        </div>
        @if (state(); as s) {
          @if (s.kind === 'sent') {
            <div class="req-state step-done" tabindex="-1" #result>
              <p class="done-title">{{ t().request.sentTitle }}</p>
              <p class="done-sum">{{ summary() }}</p>
              <p>{{ t().request.sentNext }}</p>
              @if (s.dryRun) { <p class="small">{{ t().request.dryRun }}</p> }
              <div class="req-fallback"><a class="link" [href]="'tel:' + site.tel">{{ t().request.callNow }}</a><button type="button" class="step-back" (click)="reset()">{{ t().request.again }}</button></div>
            </div>
          } @else if (s.kind === 'failed') {
            <div class="req-state step-done is-error" tabindex="-1" #result>
              <p class="done-title">{{ t().request.failedTitle }}</p>
              @if (s.reason === 'rate') { <p>{{ t().request.rateLimited }}</p> } @else {
                @if (s.reason === 'offline') { <p>{{ t().request.offline }}</p> }
                <p>{{ t().request.failedBody }}</p>
              }
              <div class="req-fallback">
                <button type="button" class="btn btn-primary" (click)="retry()">{{ t().request.retry }}</button>
                <a [href]="'tel:' + site.tel">{{ t().request.callNow }}</a>
                <a [href]="smsHref()">{{ t().request.text }}</a>
                <a [href]="mailHref()">{{ t().request.emailLink }}</a>
              </div>
            </div>
          }
        }
        <p class="form-status" role="status" aria-live="polite">{{ status() }}</p>
      </form>
    </div></section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestForm {
  protected readonly i18n = inject(I18n);
  protected readonly client = inject(RequestClient);
  protected readonly t = this.i18n.t;
  protected readonly site = SITE;
  protected readonly travelNote = this.i18n.fmt(this.t().request.travelNote, { flat: SITE.travel.flat, miles: SITE.travel.flatMiles, perMile: SITE.travel.perMile, base: SITE.travel.base });
  protected readonly state = signal<State>({ kind: 'form' });
  protected readonly f = signal<Fields>({});
  protected readonly touched = signal<Partial<Record<Field, boolean>>>({});
  /** Errors the API returned for values the browser accepted (rare); cleared when the field changes. */
  private readonly serverErrors = signal<Partial<Record<Field, ErrorCode>>>({});
  protected readonly status = signal('');
  protected readonly isFinal = computed(() => this.state().kind === 'sent' || this.state().kind === 'failed');
  private readonly errors = computed(() => ({ ...this.serverErrors(), ...(validateRequest(this.raw(), todayInCalifornia()).errors as Partial<Record<Field, ErrorCode>>) }));
  protected readonly outside = computed(() => /^\d{5}$/.test(this.f().zip ?? '') && !zipInArea(this.f().zip ?? ''));
  /** Until the app is running, the browser's own checks (required fields, the box) stop an empty or partial send. */
  protected readonly ready = signal(false);
  protected lastPhone = '';
  private key = '';
  private turnstileToken: string | null = null;
  private readonly form = viewChild.required<ElementRef<HTMLFormElement>>('form');
  private readonly turnstileEl = viewChild.required<ElementRef<HTMLElement>>('turnstile');
  private readonly resultEl = viewChild<ElementRef<HTMLElement>>('result');

  constructor() {
    afterNextRender(() => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(STORE) ?? 'null') as { f: Fields; key: string } | null;
        if (saved) { this.f.set(saved.f); this.key = saved.key; }
      } catch { /* storage unavailable: keep an in-memory draft */ }
      this.key ||= newKey();
      this.ready.set(true);
      this.client.renderTurnstile(this.turnstileEl().nativeElement, (tok) => (this.turnstileToken = tok));
    });
  }

  private raw() {
    return { ...this.f(), service: 'notary', locale: this.i18n.locale(), lang: this.i18n.locale(), key: this.key };
  }

  // ---------- fields ----------
  protected set<K extends keyof Fields>(name: K, value: Fields[K]) {
    this.f.update((f) => ({ ...f, [name]: value }));
    if (this.serverErrors()[name as Field]) this.serverErrors.update((e) => ({ ...e, [name]: undefined }));
    if (this.status()) this.status.set('');
    this.persist();
  }

  protected touch(name: Field) { if (!this.touched()[name]) this.touched.update((t) => ({ ...t, [name]: true })); }
  protected show(name: Field) { return !!this.touched()[name] && !!this.errors()[name]; }
  protected msg(name: Field) { const code = this.errors()[name]; return code ? this.t().request.errors[code] : ''; }

  /** Letters, spaces, hyphens and apostrophes only; anything else is dropped as it is typed or pasted. */
  protected onName(e: Event) {
    const el = e.target as HTMLInputElement, clean = sanitizeName(el.value);
    if (clean !== el.value) { const pos = Math.max(0, (el.selectionStart ?? clean.length) - (el.value.length - clean.length)); el.value = clean; el.setSelectionRange(pos, pos); }
    this.set('name', clean);
  }

  /** Digits only, at most five. */
  protected onZip(e: Event) {
    const el = e.target as HTMLInputElement, clean = digitsOf(el.value).slice(0, 5);
    if (clean !== el.value) el.value = clean;
    this.set('zip', clean);
    if (clean.length === 5) this.touch('zip');
  }

  /**
   * Live "(916) 555-0100": at most ten digits (a leading 1 or +1 country code is dropped), the caret kept after the same
   * digit, and Backspace over "(", ")", " " or "-" removes the digit before it instead of doing nothing.
   */
  protected onPhone(e: Event) {
    const el = e.target as HTMLInputElement, raw = el.value, caret = el.selectionStart ?? raw.length;
    let digits = digitsOf(raw), before = digitsOf(raw.slice(0, caret)).length;
    // U.S. area codes never start with 1: a leading 1 is the country code (typed or pasted as +1), so it is dropped
    if (digits.startsWith('1')) { digits = digits.slice(1); before = Math.max(0, before - 1); }
    const type = (e as InputEvent).inputType ?? '';
    if (type === 'deleteContentBackward' && digits === digitsOf(this.lastPhone) && raw.length < this.lastPhone.length && before > 0) {
      digits = digits.slice(0, before - 1) + digits.slice(before);
      before -= 1;
    }
    digits = digits.slice(0, 10);
    before = Math.min(before, digits.length);
    const out = formatPhone(digits);
    el.value = out;
    let pos = 0, seen = 0;
    while (pos < out.length && seen < before) { if (/\d/.test(out[pos])) seen++; pos++; }
    el.setSelectionRange(pos, pos);
    this.lastPhone = out;
    this.set('phone', out);
    if (digits.length === 10) this.touch('phone');
  }

  protected onConsent(e: Event) {
    this.set('consent', (e.target as HTMLInputElement).checked);
    this.touch('consent');
  }

  // ---------- submit ----------
  protected async submit(e: Event) {
    e.preventDefault();
    if (this.state().kind === 'sending') return;
    this.touched.set(Object.fromEntries(NOTARY_FIELDS.map((k) => [k, true])));
    const errs = this.errors();
    const bad = NOTARY_FIELDS.filter((k) => errs[k]);
    if (bad.length) {
      this.status.set(this.problemSummary(bad));
      this.focus(bad[0]);
      return;
    }
    this.status.set('');
    this.state.set({ kind: 'sending' });
    const res = await this.client.send(this.input(), this.turnstileToken);
    if (res.kind === 'sent') {
      this.state.set({ kind: 'sent', dryRun: res.dryRun });
      try { sessionStorage.removeItem(STORE); } catch { /* ignore */ }
    } else if (res.kind === 'invalid') {
      this.state.set({ kind: 'form' });
      const fields = res.fields as Partial<Record<Field, ErrorCode>>;
      this.serverErrors.set(fields);
      const keys = NOTARY_FIELDS.filter((k) => fields[k]);
      this.status.set(keys.length ? this.problemSummary(keys) : this.t().request.errors.step);
      if (keys[0]) this.focus(keys[0]);
    } else if (res.kind === 'turnstile') {
      this.state.set({ kind: 'form' });
      this.status.set(this.t().request.turnstile);
      window.turnstile?.reset();
    } else {
      this.state.set({ kind: 'failed', reason: res.kind === 'rate' ? 'rate' : res.offline ? 'offline' : 'server' });
    }
    requestAnimationFrame(() => this.resultEl()?.nativeElement.focus());
  }

  /** "Please fill in: Your name, Phone. Please check: ZIP code." plus the agreement box, in screen order. */
  private problemSummary(bad: Field[]) {
    const t = this.t().request, errs = this.errors();
    const label = (k: Field) => ({ name: t.name, need: t.need, zip: t.zip, phone: t.phone, consent: '' })[k].replace(/[?:]\s*$/, '');
    const missing = bad.filter((k) => k !== 'consent' && errs[k] === 'required').map(label);
    const invalid = bad.filter((k) => k !== 'consent' && errs[k] !== 'required').map(label);
    const parts: string[] = [];
    if (missing.length) parts.push(this.i18n.fmt(t.errors.summaryMissing, { fields: missing.join(', ') }));
    if (invalid.length) parts.push(this.i18n.fmt(t.errors.summaryInvalid, { fields: invalid.join(', ') }));
    if (bad.includes('consent')) parts.push(t.errors.summaryConsent);
    return parts.join(' ');
  }

  private input(): RequestInput { return validateRequest(this.raw(), todayInCalifornia()).value; }

  protected retry() {
    this.state.set({ kind: 'form' });
    requestAnimationFrame(() => this.form().nativeElement.requestSubmit());
  }

  protected reset() {
    this.f.set({});
    this.touched.set({});
    this.serverErrors.set({});
    this.key = newKey();
    this.persist();
    this.state.set({ kind: 'form' });
  }

  protected summary() {
    const v = this.input();
    return [v.need, `ZIP ${v.zip}`, v.name].filter(Boolean).join(' · ');
  }

  protected smsHref() {
    const body = this.i18n.fmt(this.t().request.smsBody, { summary: this.summary(), name: this.input().name });
    return `sms:${SITE.tel}?&body=${encodeURIComponent(body)}`;
  }

  protected mailHref() {
    return `mailto:${SITE.email}?subject=${encodeURIComponent(this.t().request.h2)}&body=${encodeURIComponent(`${this.summary()}\n${this.input().phone}`)}`;
  }

  private focus(name: Field) {
    const el = this.form().nativeElement.querySelector<HTMLElement>(`[name="${name}"]`);
    el?.focus();
    el?.scrollIntoView({ block: 'center', behavior: 'auto' });
  }

  private persist() {
    try { sessionStorage.setItem(STORE, JSON.stringify({ f: this.f(), key: this.key })); } catch { /* ignore */ }
  }
}
