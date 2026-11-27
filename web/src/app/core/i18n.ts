import { Injectable, computed, signal } from '@angular/core';
import type { Dict } from '../content/en';
import { type Locale, LOCALES, LOCALE_LABEL, localePath } from './locale';

/** Loads one language's copy; each dictionary is its own chunk, so a page ships only its language. */
export const loadDict = (l: Locale): Promise<Dict> =>
  l === 'uk' ? import('../content/uk').then((m) => glue(m.uk)) : l === 'ru' ? import('../content/ru').then((m) => glue(m.ru)) : import('../content/en').then((m) => m.en);

// Ukrainian and Russian typography: a one- or two-letter preposition or conjunction never ends a line.
// A no-break space after it keeps it with the next word in every heading and paragraph.
const SHORT = /(^|[\s(«])([а-яіїєґА-ЯІЇЄҐ]{1,2})\s+(?=\S)/g;
const glue = <T>(v: T): T =>
  typeof v === 'string' ? (v.replace(SHORT, '$1$2 ').replace(SHORT, '$1$2 ') as T)
  : Array.isArray(v) ? (v.map(glue) as T)
  : v && typeof v === 'object' ? (Object.fromEntries(Object.entries(v).map(([k, x]) => [k, glue(x)])) as T)
  : v;

/** Current page language and its copy, set once per page by the Shell from its route (locale + resolved dictionary). */
@Injectable({ providedIn: 'root' })
export class I18n {
  readonly locale = signal<Locale>('en');
  private readonly dict = signal<Dict | null>(null);
  readonly t = computed(() => this.dict()!);
  readonly locales = LOCALES.map((l) => ({ code: l, label: LOCALE_LABEL[l] }));

  use(locale: Locale, dict: Dict) {
    this.locale.set(locale);
    this.dict.set(dict);
  }

  /** Link to a page in the current language, e.g. href('/notary/') → '/uk/notary/'. */
  href(path = '/', locale: Locale = this.locale()) {
    return localePath(locale, path);
  }

  /** Replace {name} placeholders. */
  fmt(text: string, values: Record<string, string | number>) {
    return text.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ''));
  }
}
