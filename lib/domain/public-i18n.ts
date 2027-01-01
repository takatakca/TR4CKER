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

// The API answers in English (logs and tests); the public pages show these in the visitor's language.
const ERRORS: Record<string, [string, string]> = {
  'Pick up the order first.': ['Ramassez d’abord la commande.', 'Primero recoja el pedido.'],
  'Unknown link.': ['Lien inconnu ou expiré.', 'Enlace desconocido o vencido.'],
  'This delivery is closed.': ['Cette livraison est terminée ou annulée.', 'Esta entrega ya terminó o fue cancelada.'],
  'Bad position.': ['Position non valide.', 'Ubicación no válida.'],
  'Too many incorrect PIN attempts. Try again in 15 minutes.': ['Trop de codes erronés. Réessayez dans 15 minutes.', 'Demasiados códigos erróneos. Intente de nuevo en 15 minutos.'],
  'Incorrect PIN. Check the customer tracking page and try again.': ['Code erroné. Vérifiez la page de suivi du client et réessayez.', 'Código incorrecto. Revise la página de seguimiento del cliente e intente de nuevo.'],
  'Signature or photo not accepted (PNG or JPEG, 200 KB at most).': ['Signature ou photo refusée (PNG ou JPEG, 200 Ko au plus).', 'Firma o foto rechazada (PNG o JPEG, 200 KB como máximo).'],
  'Available after the delivery.': ['Possible après la livraison.', 'Disponible después de la entrega.'],
  'Thank you, your review is already saved.': ['Merci, votre avis est déjà enregistré.', 'Gracias, su opinión ya está guardada.'],
};
export function apiError(lang: PLang, message: unknown): string {
  const known = ERRORS[String(message)];
  if (lang === 'en') return typeof message === 'string' && message ? message : 'Something went wrong. Please try again.';
  return known ? known[lang === 'es' ? 1 : 0] : tr(lang, 'Une erreur est survenue. Réessayez.', '', 'Ocurrió un error. Intente de nuevo.');
}

/** Only a TR4CKER private link may be the way back after a language change (no open redirect). */
export function safeBack(v: unknown): string | null {
  const s = String(v ?? '');
  return /^\/(t|c)\/[0-9a-f-]{36}\.[A-Za-z0-9_-]{20,40}$/.test(s) ? s : null;
}

/** Québec Law 25: the person in charge of protecting personal information, and how to reach them (config/app.config.json). */
export const PRIVACY = config.privacy as { officer: string; email: string; phone: string; policyFr: string; policyEn: string };
