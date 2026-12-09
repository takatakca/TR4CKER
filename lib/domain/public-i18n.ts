// TR4CKER's public pages (customer tracking /t/…, courier /c/…) speak French, English and Spanish.
// Order: the visitor's own choice (cookie tr4cker_lang, set by /api/track/lang), then the suite's lang cookie, then the
// browser's language, then French. The merchant dashboard keeps the suite's FR/EN (shared kit).
import config from '../../config/app.config.json';

export type PLang = 'fr' | 'en' | 'es';
export const PLANGS: PLang[] = ['fr', 'en', 'es'];
export const LANG_COOKIE = 'tr4cker_lang';
export const LANG_NAMES: Record<PLang, string> = { fr: 'Français', en: 'English', es: 'Español' };

const isPLang = (v: unknown): v is PLang => v === 'fr' || v === 'en' || v === 'es';

export function publicLang(own: string | null | undefined, shared: string | null | undefined, acceptLanguage: string | null | undefined): PLang {
  if (isPLang(own)) return own;
  if (isPLang(shared)) return shared;
  for (const part of String(acceptLanguage ?? '').split(',')) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isPLang(code)) return code;
  }
  return 'fr';
}

/** One text in the three languages. */
export const tr = (lang: PLang, fr: string, en: string, es: string) => (lang === 'en' ? en : lang === 'es' ? es : fr);
export const locale = (lang: PLang) => (lang === 'en' ? 'en-CA' : lang === 'es' ? 'es-CA' : 'fr-CA');

/** Only a TR4CKER private link may be the way back after a language change (no open redirect). */
export function safeBack(v: unknown): string | null {
  const s = String(v ?? '');
  return /^\/(t|c)\/[0-9a-f-]{36}\.[A-Za-z0-9_-]{20,40}$/.test(s) ? s : null;
}

/** Québec Law 25: the person in charge of protecting personal information, and how to reach them (config/app.config.json). */
export const PRIVACY = config.privacy as { officer: string; email: string; phone: string; policyFr: string; policyEn: string };
